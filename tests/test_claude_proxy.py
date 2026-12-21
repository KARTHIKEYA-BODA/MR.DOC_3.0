"""Unit and HTTP integration tests for the authenticated, rate-limited Claude backend proxy."""
from __future__ import annotations

import io
import json
import os
import unittest
import urllib.error
from unittest.mock import patch

import claude_proxy
import server
from supabase_client import SupabaseClient, SupabaseConfig
from tests.test_supabase_integration import FakeSupabaseClient, _FakeSocket, _TestableHandler


class _FakeHTTPResponse:
    def __init__(self, payload_bytes: bytes):
        self._buf = io.BytesIO(payload_bytes)

    def read(self) -> bytes:
        return self._buf.read()

    def readline(self) -> bytes:
        return self._buf.readline()

    def close(self) -> None:
        pass

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        self.close()
        return False


class ClaudeProxyUnitTests(unittest.TestCase):
    def test_validate_claude_request_rejects_client_api_keys(self):
        for field in ("api_key", "apiKey", "x-api-key", "x_api_key"):
            with self.assertRaises(ValueError):
                claude_proxy.validate_claude_request(
                    {"prompt": "hello", field: "sk-ant-client-should-never-work"},
                    default_model="claude-sonnet-5-5",
                )

    def test_validate_claude_request_supports_messages_and_prompt_and_bounds(self):
        p1 = claude_proxy.validate_claude_request(
            {"prompt": "Hello Claude", "max_tokens": 512, "temperature": 0.3, "system": "Be concise."},
            default_model="claude-sonnet-5-5",
        )
        self.assertEqual(p1["model"], "claude-sonnet-5-5")
        self.assertEqual(p1["max_tokens"], 512)
        self.assertEqual(p1["messages"], [{"role": "user", "content": "Hello Claude"}])
        self.assertEqual(p1["system"], "Be concise.")
        self.assertEqual(p1["temperature"], 0.3)

        with self.assertRaises(ValueError):
            claude_proxy.validate_claude_request(
                {"prompt": "hi", "max_tokens": True},
                default_model="claude-sonnet-5-5",
            )
        with self.assertRaises(ValueError):
            claude_proxy.validate_claude_request(
                {"prompt": "hi", "model": "claude-opus-4-1"},
                default_model="claude-sonnet-5-5",
                allowed_models=("claude-sonnet-5-5",),
            )

    def test_sliding_window_rate_limiter_enforces_and_prunes(self):
        limiter = claude_proxy.SlidingWindowRateLimiter(max_buckets=120)
        with patch.object(claude_proxy.time, "monotonic", side_effect=[100.0, 100.1, 100.2, 161.0]):
            r1 = limiter.check_all([("user:a", 2, 60), ("ip:1", 5, 60)])
            r2 = limiter.check_all([("user:a", 2, 60), ("ip:1", 5, 60)])
            r3 = limiter.check_all([("user:a", 2, 60), ("ip:1", 5, 60)])
            r4 = limiter.check_all([("user:a", 2, 60), ("ip:1", 5, 60)])

        self.assertTrue(r1.allowed)
        self.assertEqual(r1.remaining, 1)
        self.assertTrue(r2.allowed)
        self.assertEqual(r2.remaining, 0)
        self.assertFalse(r3.allowed)
        self.assertGreaterEqual(r3.retry_after, 1)
        self.assertIn("Retry-After", r3.headers())
        self.assertTrue(r4.allowed)

    def test_upstream_errors_never_leak_api_key(self):
        secret = "sk-ant-api03-supersecretvalue12345"
        err_body = json.dumps({"error": {"message": f"Invalid key {secret}"}}).encode("utf-8")

        def failing_opener(req, timeout=0):
            raise urllib.error.HTTPError(
                req.full_url,
                401,
                "Unauthorized",
                {},
                io.BytesIO(err_body),
            )

        with self.assertRaises(claude_proxy.ClaudeProxyError) as ctx:
            claude_proxy.call_claude_messages(
                {"model": "claude-sonnet-5-5", "max_tokens": 100, "messages": [{"role": "user", "content": "hi"}]},
                api_key=secret,
                opener=failing_opener,
            )
        self.assertEqual(ctx.exception.status_code, 502)
        self.assertNotIn(secret, str(ctx.exception))
        self.assertNotIn("sk-ant-", str(ctx.exception))


class ClaudeProxyHttpIntegrationTests(unittest.TestCase):
    def setUp(self):
        self.fake_sb = FakeSupabaseClient()
        self.orig_sb = server.SUPABASE_CLIENT
        server.SUPABASE_CLIENT = self.fake_sb
        self.orig_key = server.ANTHROPIC_KEY
        self.orig_token = server.CLAUDE_PROXY_AUTH_TOKEN
        self.orig_tokens = server.CLAUDE_PROXY_AUTH_TOKENS
        server.ANTHROPIC_KEY = "sk-ant-server-side-secret-key-xyz"
        server.CLAUDE_PROXY_AUTH_TOKEN = ""
        server.CLAUDE_PROXY_AUTH_TOKENS = ""
        server.CLAUDE_RATE_LIMITER.clear()
        self.base = "http://127.0.0.1:8000"

    def tearDown(self):
        server.SUPABASE_CLIENT = self.orig_sb
        server.ANTHROPIC_KEY = self.orig_key
        server.CLAUDE_PROXY_AUTH_TOKEN = self.orig_token
        server.CLAUDE_PROXY_AUTH_TOKENS = self.orig_tokens
        server.CLAUDE_RATE_LIMITER.clear()

    def _req(self, method: str, path: str, body=None, headers=None):
        raw_body = json.dumps(body).encode("utf-8") if body is not None else b""
        hdrs = {"Host": "127.0.0.1:8000", "Origin": self.base}
        if body is not None:
            hdrs["Content-Type"] = "application/json"
            hdrs["Content-Length"] = str(len(raw_body))
        if headers:
            hdrs.update(headers)
        head = f"{method} {path} HTTP/1.1\r\n" + "".join(f"{k}: {v}\r\n" for k, v in hdrs.items()) + "\r\n"
        sock = _FakeSocket(head.encode("utf-8") + raw_body)
        handler = _TestableHandler.__new__(_TestableHandler)
        handler.rfile = sock.makefile("rb")
        handler.wfile = sock.makefile("wb")
        handler.connection = sock
        handler.client_address = ("127.0.0.1", 54321)
        handler.server = None
        handler.close_connection = True
        handler.directory = str(server.PUBLIC_ROOT)
        handler.raw_requestline = handler.rfile.readline()
        handler.parse_request()
        if method == "GET":
            handler.do_GET()
        elif method == "POST":
            handler.do_POST()
        raw_resp = sock._wfile.getvalue()
        header_bytes, _, resp_body = raw_resp.partition(b"\r\n\r\n")
        header_lines = header_bytes.decode("latin1").split("\r\n")
        status_code = int(header_lines[0].split(" ", 2)[1])
        resp_headers: dict[str, str] = {}
        set_cookies: list[str] = []
        for line in header_lines[1:]:
            if ":" not in line:
                continue
            k, v = line.split(":", 1)
            k_clean, v_clean = k.strip(), v.strip()
            if k_clean.lower() == "set-cookie":
                set_cookies.append(v_clean)
            resp_headers[k_clean] = v_clean
        return status_code, resp_body, resp_headers, set_cookies

    def _register_cookie_session(self):
        status, raw, _, set_cookies = self._req(
            "POST",
            "/api/auth/register",
            {"email": "claude.user@example.com", "username": "ClaudeUser", "password": "Password123!"},
        )
        self.assertEqual(status, 201)
        data = json.loads(raw)
        cookie_hdr = "; ".join(c.split(";", 1)[0] for c in set_cookies)
        return data["user"], data["csrfToken"], cookie_hdr

    def test_auth_config_never_exposes_anthropic_key(self):
        status, raw, _, _ = self._req("GET", "/api/auth/config")
        self.assertEqual(status, 200)
        text = raw.decode("utf-8")
        self.assertNotIn("sk-ant-", text)
        self.assertNotIn(server.ANTHROPIC_KEY, text)
        self.assertTrue(json.loads(text)["claudeConfigured"])

    def test_unauthenticated_requests_rejected_with_401(self):
        for route in ("/api/claude", "/api/claude/messages"):
            status, raw, _, _ = self._req("POST", route, {"prompt": "Hello"})
            self.assertEqual(status, 401)
            self.assertEqual(json.loads(raw)["code"], "auth_required")

    def test_cookie_session_requires_csrf_and_same_account_then_proxies(self):
        user, csrf, cookie_hdr = self._register_cookie_session()

        # Missing CSRF -> 403
        s_nocsrf, _, _, _ = self._req(
            "POST",
            "/api/claude/messages",
            {"prompt": "Hello"},
            headers={"Cookie": cookie_hdr},
        )
        self.assertEqual(s_nocsrf, 403)

        # Mismatched X-MrDoc-Account -> 409
        s_mismatch, _, _, _ = self._req(
            "POST",
            "/api/claude/messages",
            {"prompt": "Hello"},
            headers={"Cookie": cookie_hdr, "X-CSRF-Token": csrf, "X-MrDoc-Account": "other-user"},
        )
        self.assertEqual(s_mismatch, 409)

        captured_headers = {}
        captured_body = {}

        def fake_urlopen(req, timeout=0):
            captured_headers.update({k.lower(): v for k, v in req.header_items()})
            captured_body.update(json.loads(req.data.decode("utf-8")))
            return _FakeHTTPResponse(
                json.dumps({
                    "id": "msg_123",
                    "type": "message",
                    "role": "assistant",
                    "model": "claude-sonnet-5-5",
                    "content": [{"type": "text", "text": "Hello from Claude!"}],
                    "stop_reason": "end_turn",
                    "usage": {"input_tokens": 10, "output_tokens": 5},
                }).encode("utf-8")
            )

        with patch.object(claude_proxy.urllib.request, "urlopen", side_effect=fake_urlopen):
            status, raw, resp_hdrs, _ = self._req(
                "POST",
                "/api/claude/messages",
                {"messages": [{"role": "user", "content": "Hi Claude"}], "max_tokens": 256},
                headers={"Cookie": cookie_hdr, "X-CSRF-Token": csrf, "X-MrDoc-Account": user["id"]},
            )

        self.assertEqual(status, 200)
        body = json.loads(raw)
        self.assertTrue(body["success"])
        self.assertEqual(body["text"], "Hello from Claude!")
        self.assertEqual(captured_headers.get("x-api-key"), server.ANTHROPIC_KEY)
        self.assertNotIn(server.ANTHROPIC_KEY, raw.decode("utf-8"))
        self.assertEqual(captured_body["max_tokens"], 256)
        self.assertIn("X-RateLimit-Limit", resp_hdrs)
        self.assertIn("X-RateLimit-Remaining", resp_hdrs)

    def test_proxy_auth_token_works_without_supabase_and_rejects_bad_token(self):
        server.SUPABASE_CLIENT = SupabaseClient(
            SupabaseConfig(url="", publishable_key="", secret_key="", public_url=self.base)
        )
        server.CLAUDE_PROXY_AUTH_TOKEN = "proxy-secret-token-abc"

        s_bad, _, _, _ = self._req(
            "POST",
            "/api/claude",
            {"prompt": "Hello"},
            headers={"Authorization": "Bearer wrong-token"},
        )
        self.assertEqual(s_bad, 401)

        def fake_urlopen(req, timeout=0):
            return _FakeHTTPResponse(
                json.dumps({
                    "id": "msg_tok",
                    "type": "message",
                    "role": "assistant",
                    "model": "claude-sonnet-5-5",
                    "content": [{"type": "text", "text": "Token auth ok"}],
                    "stop_reason": "end_turn",
                    "usage": {"input_tokens": 5, "output_tokens": 4},
                }).encode("utf-8")
            )

        with patch.object(claude_proxy.urllib.request, "urlopen", side_effect=fake_urlopen):
            status, raw, _, _ = self._req(
                "POST",
                "/api/claude",
                {"prompt": "Ping"},
                headers={"Authorization": "Bearer proxy-secret-token-abc"},
            )
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(raw)["text"], "Token auth ok")

    def test_streaming_sse_and_rate_limiting(self):
        server.CLAUDE_PROXY_AUTH_TOKEN = "stream-token-xyz"
        sse_payload = (
            b"event: message_start\ndata: {\"type\":\"message_start\"}\n\n"
            b"event: content_block_delta\ndata: {\"type\":\"content_block_delta\",\"delta\":{\"type\":\"text_delta\",\"text\":\"Hi\"}}\n\n"
        )

        def fake_urlopen(req, timeout=0):
            return _FakeHTTPResponse(sse_payload)

        with patch.dict(os.environ, {"CLAUDE_RATE_LIMIT_MAX": "2", "CLAUDE_RATE_LIMIT_IP_MAX": "5", "CLAUDE_RATE_LIMIT_WINDOW": "60"}):
            with patch.object(claude_proxy.urllib.request, "urlopen", side_effect=fake_urlopen):
                s1, b1, h1, _ = self._req(
                    "POST",
                    "/api/claude/messages",
                    {"prompt": "Stream please", "stream": True},
                    headers={"Authorization": "Bearer stream-token-xyz"},
                )
                s2, _, h2, _ = self._req(
                    "POST",
                    "/api/claude/messages",
                    {"prompt": "Stream 2", "stream": True},
                    headers={"Authorization": "Bearer stream-token-xyz"},
                )
                s3, b3, h3, _ = self._req(
                    "POST",
                    "/api/claude/messages",
                    {"prompt": "Stream 3", "stream": True},
                    headers={"Authorization": "Bearer stream-token-xyz"},
                )

        self.assertEqual(s1, 200)
        self.assertIn("text/event-stream", h1.get("Content-Type", ""))
        self.assertIn(b"content_block_delta", b1)
        self.assertEqual(h1.get("X-RateLimit-Remaining"), "1")

        self.assertEqual(s2, 200)
        self.assertEqual(h2.get("X-RateLimit-Remaining"), "0")

        self.assertEqual(s3, 429)
        self.assertEqual(json.loads(b3)["code"], "rate_limited")
        self.assertIn("Retry-After", h3)
        self.assertEqual(h3.get("X-RateLimit-Remaining"), "0")

    def test_supabase_bearer_jwt_and_missing_server_key_and_client_key_rejection(self):
        signup = self.fake_sb.sign_up("jwt.user@example.com", "Password123!", username="JwtUser")
        jwt_token = signup["session"]["access_token"]

        # Client attempting to supply an API key in body -> 400
        s_client_key, b_client_key, _, _ = self._req(
            "POST",
            "/api/claude/messages",
            {"prompt": "Hello", "api_key": "sk-ant-client-forbidden"},
            headers={"Authorization": f"Bearer {jwt_token}"},
        )
        self.assertEqual(s_client_key, 400)
        self.assertIn("server", json.loads(b_client_key)["error"].lower())

        # Missing server ANTHROPIC_API_KEY -> 503
        server.ANTHROPIC_KEY = ""
        s_nokey, b_nokey, _, _ = self._req(
            "POST",
            "/api/claude/messages",
            {"prompt": "Hello"},
            headers={"Authorization": f"Bearer {jwt_token}"},
        )
        self.assertEqual(s_nokey, 503)
        self.assertEqual(json.loads(b_nokey)["code"], "claude_not_configured")

    def test_chat_endpoint_rate_limited(self):
        _, csrf_token, cookie_hdr = self._register_cookie_session()
        with patch.dict(os.environ, {"CLAUDE_RATE_LIMIT_MAX": "1", "CLAUDE_RATE_LIMIT_IP_MAX": "5", "CLAUDE_RATE_LIMIT_WINDOW": "60"}):
            with patch.object(server, "call_chat_provider", return_value="Hello there!"):
                s1, _, _, _ = self._req("POST", "/api/chat", {"prompt": "Hi", "voice": False}, headers={"Cookie": cookie_hdr, "X-CSRF-Token": csrf_token})
                s2, b2, h2, _ = self._req("POST", "/api/chat", {"prompt": "Hi again", "voice": False}, headers={"Cookie": cookie_hdr, "X-CSRF-Token": csrf_token})
        self.assertEqual(s1, 200)
        self.assertEqual(s2, 429)
        self.assertEqual(json.loads(b2)["code"], "rate_limited")
        self.assertIn("Retry-After", h2)


if __name__ == "__main__":
    unittest.main()
