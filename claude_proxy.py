"""Server-side proxy helpers for Anthropic Claude Messages API calls.

Keeps ANTHROPIC_API_KEY strictly on the server, validates and sanitizes
incoming payloads, supports JSON and SSE streaming responses, and provides
thread-safe sliding-window rate limiting.
"""
from __future__ import annotations

import hmac
import hashlib
import json
import math
import re
import threading
import time
import urllib.error
import urllib.request
from dataclasses import dataclass
from typing import Any, Iterator

ANTHROPIC_MESSAGES_URL = "https://api.anthropic.com/v1/messages"
DEFAULT_ANTHROPIC_VERSION = "2023-06-01"
DEFAULT_MAX_TOKENS = 1024
DEFAULT_MAX_TOKENS_CAP = 8192
MAX_MESSAGES_COUNT = 50
MAX_TOTAL_TEXT_CHARS = 120_000
MAX_SYSTEM_CHARS = 16_000
MAX_IMAGE_BASE64_CHARS = 8 * 1024 * 1024

_MODEL_RE = re.compile(r"^[A-Za-z0-9._:-]{1,100}$")
_KEY_PATTERN_RE = re.compile(r"sk-ant-[A-Za-z0-9_-]{8,}")
_ALLOWED_IMAGE_TYPES = frozenset({"image/jpeg", "image/png", "image/webp", "image/gif"})
_FORBIDDEN_KEY_FIELDS = frozenset({"api_key", "apikey", "x-api-key", "x_api_key"})


class ClaudeProxyError(RuntimeError):
    """Sanitized error raised by the Claude proxy."""

    def __init__(self, message: str, status_code: int = 502, code: str = "claude_proxy_error"):
        super().__init__(message)
        self.status_code = status_code
        self.code = code


@dataclass(frozen=True)
class RateLimitResult:
    allowed: bool
    limit: int
    remaining: int
    reset_seconds: int
    retry_after: int = 0

    def headers(self) -> dict[str, str]:
        hdrs = {
            "X-RateLimit-Limit": str(self.limit),
            "X-RateLimit-Remaining": str(max(0, self.remaining)),
            "X-RateLimit-Reset": str(max(1, self.reset_seconds)),
        }
        if not self.allowed and self.retry_after > 0:
            hdrs["Retry-After"] = str(self.retry_after)
        return hdrs


class SlidingWindowRateLimiter:
    """Thread-safe in-memory sliding-window rate limiter with bounded memory."""

    def __init__(self, max_buckets: int = 10_000):
        self._buckets: dict[str, list[float]] = {}
        self._lock = threading.Lock()
        self._max_buckets = max(100, int(max_buckets))
        self._checks = 0

    def clear(self) -> None:
        with self._lock:
            self._buckets.clear()
            self._checks = 0

    def _prune_locked(self, now: float, max_age: int) -> None:
        stale = [
            key
            for key, timestamps in self._buckets.items()
            if not timestamps or (now - timestamps[-1]) >= max_age
        ]
        for key in stale:
            del self._buckets[key]
        if len(self._buckets) > self._max_buckets:
            # Drop oldest-active buckets first if cardinality spikes.
            ordered = sorted(
                self._buckets.items(),
                key=lambda item: item[1][-1] if item[1] else 0.0,
            )
            excess = len(self._buckets) - self._max_buckets
            for key, _ in ordered[:excess]:
                del self._buckets[key]

    def check_all(self, rules: list[tuple[str, int, int]]) -> RateLimitResult:
        """Atomically evaluate one or more (key, limit, window_seconds) rules.

        Records the request timestamp across all rules only when every rule allows it.
        Returns the tightest remaining quota on success, or the longest retry-after on block.
        """
        if not rules:
            return RateLimitResult(allowed=True, limit=0, remaining=0, reset_seconds=1)

        now = time.monotonic()
        with self._lock:
            self._checks += 1
            if self._checks % 256 == 0 or len(self._buckets) > self._max_buckets:
                max_window = max(max(1, int(w)) for _, _, w in rules)
                self._prune_locked(now, max_window)

            active_lists: list[tuple[str, int, int, list[float]]] = []
            blocking: list[RateLimitResult] = []

            for raw_key, raw_limit, raw_window in rules:
                limit = max(1, int(raw_limit))
                window = max(1, int(raw_window))
                key = str(raw_key)
                attempts = [t for t in self._buckets.get(key, ()) if (now - t) < window]
                self._buckets[key] = attempts
                active_lists.append((key, limit, window, attempts))

                if len(attempts) >= limit:
                    oldest = attempts[0]
                    retry_after = max(1, int(math.ceil(window - (now - oldest))))
                    blocking.append(
                        RateLimitResult(
                            allowed=False,
                            limit=limit,
                            remaining=0,
                            reset_seconds=retry_after,
                            retry_after=retry_after,
                        )
                    )

            if blocking:
                return max(blocking, key=lambda r: r.retry_after)

            tightest: RateLimitResult | None = None
            for key, limit, window, attempts in active_lists:
                attempts.append(now)
                self._buckets[key] = attempts
                remaining = max(0, limit - len(attempts))
                oldest = attempts[0]
                reset_seconds = max(1, int(math.ceil(window - (now - oldest))))
                candidate = RateLimitResult(
                    allowed=True,
                    limit=limit,
                    remaining=remaining,
                    reset_seconds=reset_seconds,
                )
                if tightest is None or candidate.remaining < tightest.remaining:
                    tightest = candidate

            return tightest or RateLimitResult(allowed=True, limit=0, remaining=0, reset_seconds=1)

    def check(self, key: str, limit: int, window: int) -> RateLimitResult:
        return self.check_all([(key, limit, window)])


def scrub_secret_text(text: str, api_key: str = "") -> str:
    cleaned = str(text or "")
    if api_key:
        cleaned = cleaned.replace(api_key, "[REDACTED]")
    return _KEY_PATTERN_RE.sub("[REDACTED]", cleaned)


def parse_proxy_auth_tokens(raw_single: str = "", raw_multi: str = "") -> tuple[str, ...]:
    tokens: list[str] = []
    for raw in (raw_single, raw_multi):
        for part in str(raw or "").split(","):
            tok = part.strip()
            if tok and tok not in tokens:
                tokens.append(tok)
    return tuple(tokens)


def authenticate_proxy_token(auth_header: str, configured_tokens: tuple[str, ...]) -> dict[str, Any] | None:
    """Verify an Authorization: Bearer <token> header against configured proxy tokens."""
    if not configured_tokens:
        return None
    header = str(auth_header or "").strip()
    if not header.lower().startswith("bearer "):
        return None
    supplied = header[7:].strip()
    if not supplied:
        return None
    matched = False
    for expected in configured_tokens:
        if hmac.compare_digest(supplied.encode("utf-8"), expected.encode("utf-8")):
            matched = True
    if not matched:
        return None
    digest = hashlib.sha256(supplied.encode("utf-8")).hexdigest()[:16]
    return {
        "user": {"id": f"token:{digest}", "email": "", "username": "API Token Client"},
        "access_token": "",
        "auth_mode": "proxy_token",
        "csrf_token": "",
    }


def _validate_content_blocks(content: Any, char_budget: list[int]) -> str | list[dict[str, Any]]:
    if isinstance(content, str):
        if not content.strip():
            raise ValueError("Message content cannot be empty.")
        char_budget[0] += len(content)
        if char_budget[0] > MAX_TOTAL_TEXT_CHARS:
            raise ValueError(f"Request text exceeds maximum size ({MAX_TOTAL_TEXT_CHARS} characters).")
        return content

    if not isinstance(content, list) or not content:
        raise ValueError("Each message's content must be a non-empty string or list of content blocks.")
    if len(content) > 20:
        raise ValueError("A message cannot contain more than 20 content blocks.")

    cleaned_blocks: list[dict[str, Any]] = []
    for block in content:
        if not isinstance(block, dict):
            raise ValueError("Each content block must be an object.")
        btype = block.get("type")
        if btype == "text":
            text = block.get("text")
            if not isinstance(text, str) or not text.strip():
                raise ValueError("Text content blocks must include a non-empty 'text' string.")
            char_budget[0] += len(text)
            if char_budget[0] > MAX_TOTAL_TEXT_CHARS:
                raise ValueError(f"Request text exceeds maximum size ({MAX_TOTAL_TEXT_CHARS} characters).")
            cleaned_blocks.append({"type": "text", "text": text})
        elif btype == "image":
            source = block.get("source")
            if not isinstance(source, dict) or source.get("type") != "base64":
                raise ValueError("Image blocks must use base64 source encoding.")
            media_type = str(source.get("media_type") or "").strip().lower()
            if media_type not in _ALLOWED_IMAGE_TYPES:
                raise ValueError("Unsupported image media_type for Claude.")
            data = source.get("data")
            if not isinstance(data, str) or not data.strip() or len(data) > MAX_IMAGE_BASE64_CHARS:
                raise ValueError("Image block data must be a valid base64 string within size limits.")
            cleaned_blocks.append({
                "type": "image",
                "source": {
                    "type": "base64",
                    "media_type": media_type,
                    "data": data.strip(),
                },
            })
        else:
            raise ValueError("Unsupported content block type; allowed types are 'text' and 'image'.")
    return cleaned_blocks


def validate_claude_request(
    data: Any,
    *,
    default_model: str,
    allowed_models: tuple[str, ...] = (),
    max_tokens_cap: int = DEFAULT_MAX_TOKENS_CAP,
) -> dict[str, Any]:
    """Validate and normalize a client request into a safe Anthropic Messages payload."""
    if not isinstance(data, dict):
        raise ValueError("Expected a JSON object.")

    for key in data:
        if str(key).strip().lower() in _FORBIDDEN_KEY_FIELDS:
            raise ValueError("Do not include API keys in client requests; keys are managed on the server.")

    char_budget = [0]
    raw_messages = data.get("messages")
    if raw_messages is None and isinstance(data.get("prompt"), str):
        prompt_text = data["prompt"]
        if not prompt_text.strip():
            raise ValueError("Prompt cannot be empty.")
        raw_messages = [{"role": "user", "content": prompt_text}]

    if not isinstance(raw_messages, list) or not raw_messages:
        raise ValueError("Provide a non-empty 'messages' list (or a 'prompt' string).")
    if len(raw_messages) > MAX_MESSAGES_COUNT:
        raise ValueError(f"A request cannot include more than {MAX_MESSAGES_COUNT} messages.")

    cleaned_messages: list[dict[str, Any]] = []
    for item in raw_messages:
        if not isinstance(item, dict):
            raise ValueError("Each message must be an object with 'role' and 'content'.")
        role = item.get("role")
        if role not in ("user", "assistant"):
            raise ValueError("Each message 'role' must be 'user' or 'assistant'.")
        cleaned_content = _validate_content_blocks(item.get("content"), char_budget)
        cleaned_messages.append({"role": role, "content": cleaned_content})

    model_raw = data.get("model", default_model)
    if not isinstance(model_raw, str) or not _MODEL_RE.fullmatch(model_raw.strip()):
        raise ValueError("Invalid Claude model identifier.")
    model = model_raw.strip()
    if allowed_models and model not in allowed_models:
        raise ValueError("The requested Claude model is not enabled on this server.")

    max_tokens_raw = data.get("max_tokens", DEFAULT_MAX_TOKENS)
    if isinstance(max_tokens_raw, bool) or not isinstance(max_tokens_raw, int):
        raise ValueError("'max_tokens' must be an integer.")
    if max_tokens_raw < 1 or max_tokens_raw > max_tokens_cap:
        raise ValueError(f"'max_tokens' must be between 1 and {max_tokens_cap}.")

    payload: dict[str, Any] = {
        "model": model,
        "max_tokens": max_tokens_raw,
        "messages": cleaned_messages,
    }

    if "system" in data and data["system"] is not None:
        system = data["system"]
        if isinstance(system, str):
            if len(system) > MAX_SYSTEM_CHARS:
                raise ValueError(f"'system' prompt must be at most {MAX_SYSTEM_CHARS} characters.")
            if system.strip():
                payload["system"] = system
        elif isinstance(system, list):
            if not system or len(system) > 10:
                raise ValueError("'system' block list must contain 1 to 10 text blocks.")
            sys_blocks: list[dict[str, Any]] = []
            sys_chars = 0
            for blk in system:
                if not isinstance(blk, dict) or blk.get("type") != "text" or not isinstance(blk.get("text"), str) or not blk["text"].strip():
                    raise ValueError("'system' blocks must be objects with type 'text' and non-empty text.")
                sys_chars += len(blk["text"])
                if sys_chars > MAX_SYSTEM_CHARS:
                    raise ValueError(f"'system' prompt must be at most {MAX_SYSTEM_CHARS} characters.")
                sys_blocks.append({"type": "text", "text": blk["text"]})
            payload["system"] = sys_blocks
        else:
            raise ValueError("'system' must be a string or a list of text blocks.")

    if "temperature" in data and data["temperature"] is not None:
        temp = data["temperature"]
        if isinstance(temp, bool) or not isinstance(temp, (int, float)) or not (0.0 <= float(temp) <= 1.0):
            raise ValueError("'temperature' must be a number between 0.0 and 1.0.")
        payload["temperature"] = float(temp)

    if "top_p" in data and data["top_p"] is not None:
        top_p = data["top_p"]
        if isinstance(top_p, bool) or not isinstance(top_p, (int, float)) or not (0.0 < float(top_p) <= 1.0):
            raise ValueError("'top_p' must be a number in (0.0, 1.0].")
        payload["top_p"] = float(top_p)

    if "top_k" in data and data["top_k"] is not None:
        top_k = data["top_k"]
        if isinstance(top_k, bool) or not isinstance(top_k, int) or not (1 <= top_k <= 500):
            raise ValueError("'top_k' must be an integer between 1 and 500.")
        payload["top_k"] = top_k

    if "stop_sequences" in data and data["stop_sequences"] is not None:
        stops = data["stop_sequences"]
        if not isinstance(stops, list) or len(stops) > 8 or any(not isinstance(s, str) or not s or len(s) > 200 for s in stops):
            raise ValueError("'stop_sequences' must be a list of up to 8 non-empty strings (<= 200 chars each).")
        payload["stop_sequences"] = list(stops)

    stream = data.get("stream", False)
    if not isinstance(stream, bool):
        raise ValueError("'stream' must be a boolean.")
    if stream:
        payload["stream"] = True

    return payload


def sanitize_upstream_error(status_code: int, raw_body: bytes | str = "", api_key: str = "") -> ClaudeProxyError:
    """Convert an upstream Anthropic error into a safe client-facing error without leaking secrets."""
    upstream_msg = ""
    if raw_body:
        text = raw_body.decode("utf-8", errors="replace") if isinstance(raw_body, (bytes, bytearray)) else str(raw_body)
        try:
            parsed = json.loads(text)
            if isinstance(parsed, dict):
                err = parsed.get("error")
                if isinstance(err, dict) and isinstance(err.get("message"), str):
                    upstream_msg = err["message"].strip()
        except json.JSONDecodeError:
            upstream_msg = ""
    upstream_msg = scrub_secret_text(upstream_msg, api_key)[:300]

    if status_code in (401, 403):
        return ClaudeProxyError(
            "Upstream Claude API authentication failed. Verify the server-side ANTHROPIC_API_KEY.",
            status_code=502,
            code="upstream_auth_error",
        )
    if status_code == 429:
        return ClaudeProxyError(
            "Upstream Claude API rate limit reached. Please retry shortly.",
            status_code=429,
            code="upstream_rate_limited",
        )
    if status_code in (400, 422):
        detail = upstream_msg or "The Claude API request could not be processed."
        return ClaudeProxyError(detail, status_code=400, code="upstream_bad_request")
    if status_code in (500, 502, 503, 504, 529):
        return ClaudeProxyError(
            "Claude API is temporarily unavailable. Please try again shortly.",
            status_code=503,
            code="upstream_unavailable",
        )
    return ClaudeProxyError(
        "Claude API request failed. Please try again.",
        status_code=502,
        code="upstream_error",
    )


def call_claude_messages(
    payload: dict[str, Any],
    *,
    api_key: str,
    api_version: str = DEFAULT_ANTHROPIC_VERSION,
    timeout: int = 45,
    opener=None,
) -> dict[str, Any]:
    """Forward a validated non-streaming Messages payload to Anthropic using the server key."""
    clean_key = str(api_key or "").strip()
    if not clean_key:
        raise ClaudeProxyError(
            "Claude API is not configured on this server. Set ANTHROPIC_API_KEY in the server environment.",
            status_code=503,
            code="claude_not_configured",
        )

    active_opener = opener or urllib.request.urlopen
    outbound = dict(payload)
    outbound.pop("stream", None)
    req = urllib.request.Request(
        ANTHROPIC_MESSAGES_URL,
        data=json.dumps(outbound).encode("utf-8"),
        headers={
            "x-api-key": clean_key,
            "anthropic-version": api_version,
            "content-type": "application/json",
        },
        method="POST",
    )
    try:
        with active_opener(req, timeout=timeout) as resp:
            raw = resp.read()
    except urllib.error.HTTPError as err:
        err_body = b""
        try:
            err_body = err.read()
        except Exception:
            pass
        raise sanitize_upstream_error(getattr(err, "code", 502), err_body, clean_key) from None
    except urllib.error.URLError:
        raise ClaudeProxyError(
            "Could not reach the Claude API service. Please try again shortly.",
            status_code=503,
            code="upstream_unreachable",
        ) from None
    except TimeoutError:
        raise ClaudeProxyError(
            "Claude API request timed out. Please try again.",
            status_code=504,
            code="upstream_timeout",
        ) from None

    try:
        data = json.loads(raw.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError):
        raise ClaudeProxyError(
            "Claude API returned an unreadable response.",
            status_code=502,
            code="upstream_invalid_json",
        ) from None

    blocks = data.get("content") if isinstance(data.get("content"), list) else []
    text = "".join(
        b.get("text", "")
        for b in blocks
        if isinstance(b, dict) and b.get("type") == "text" and isinstance(b.get("text"), str)
    ).strip()

    return {
        "success": True,
        "id": data.get("id", ""),
        "type": data.get("type", "message"),
        "role": data.get("role", "assistant"),
        "model": data.get("model", outbound.get("model", "")),
        "content": blocks,
        "text": text,
        "stop_reason": data.get("stop_reason"),
        "stop_sequence": data.get("stop_sequence"),
        "usage": data.get("usage") if isinstance(data.get("usage"), dict) else {},
    }


def stream_claude_messages(
    payload: dict[str, Any],
    *,
    api_key: str,
    api_version: str = DEFAULT_ANTHROPIC_VERSION,
    timeout: int = 60,
    opener=None,
) -> Iterator[bytes]:
    """Open an Anthropic SSE stream using the server key and yield SSE frames."""
    clean_key = str(api_key or "").strip()
    if not clean_key:
        raise ClaudeProxyError(
            "Claude API is not configured on this server. Set ANTHROPIC_API_KEY in the server environment.",
            status_code=503,
            code="claude_not_configured",
        )

    active_opener = opener or urllib.request.urlopen
    outbound = dict(payload)
    outbound["stream"] = True
    req = urllib.request.Request(
        ANTHROPIC_MESSAGES_URL,
        data=json.dumps(outbound).encode("utf-8"),
        headers={
            "x-api-key": clean_key,
            "anthropic-version": api_version,
            "content-type": "application/json",
            "accept": "text/event-stream",
        },
        method="POST",
    )
    try:
        resp = active_opener(req, timeout=timeout)
    except urllib.error.HTTPError as err:
        err_body = b""
        try:
            err_body = err.read()
        except Exception:
            pass
        raise sanitize_upstream_error(getattr(err, "code", 502), err_body, clean_key) from None
    except urllib.error.URLError:
        raise ClaudeProxyError(
            "Could not reach the Claude API service. Please try again shortly.",
            status_code=503,
            code="upstream_unreachable",
        ) from None
    except TimeoutError:
        raise ClaudeProxyError(
            "Claude API request timed out. Please try again.",
            status_code=504,
            code="upstream_timeout",
        ) from None

    def _iter_frames() -> Iterator[bytes]:
        try:
            while True:
                line = resp.readline()
                if not line:
                    break
                decoded = scrub_secret_text(line.decode("utf-8", errors="replace"), clean_key)
                yield decoded.encode("utf-8")
        finally:
            try:
                resp.close()
            except Exception:
                pass

    return _iter_frames()
