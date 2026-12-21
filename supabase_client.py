"""Supabase Auth, Postgres REST, and Storage client for Mr.Doc.

Uses only Python standard library modules so the server keeps its zero-bloat
runtime while enforcing Supabase Auth sessions and Postgres Row Level Security.
"""
from __future__ import annotations

import hashlib
import hmac
import json
import os
import re
import secrets
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Any


class SupabaseError(RuntimeError):
    """Raised when a Supabase API call fails."""

    def __init__(self, message: str, status_code: int = 502, code: str = ""):
        super().__init__(message)
        self.status_code = status_code
        self.code = code


@dataclass(frozen=True)
class SupabaseConfig:
    url: str
    publishable_key: str
    secret_key: str
    public_url: str

    @classmethod
    def from_env(cls) -> "SupabaseConfig":
        url = os.environ.get("SUPABASE_URL", "").strip().rstrip("/")
        publishable_key = (
            os.environ.get("SUPABASE_PUBLISHABLE_KEY", "").strip()
            or os.environ.get("SUPABASE_ANON_KEY", "").strip()
        )
        secret_key = (
            os.environ.get("SUPABASE_SECRET_KEY", "").strip()
            or os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "").strip()
        )
        port = os.environ.get("PORT", "8000").strip() or "8000"
        public_url = os.environ.get("MRDOC_PUBLIC_URL", f"http://localhost:{port}").strip().rstrip("/")
        return cls(
            url=url,
            publishable_key=publishable_key,
            secret_key=secret_key,
            public_url=public_url,
        )

    @property
    def configured(self) -> bool:
        return bool(self.url and self.publishable_key)

    @property
    def admin_configured(self) -> bool:
        return bool(self.url and self.secret_key)


_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
_UUID_RE = re.compile(r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$")
_SAFE_FILENAME_RE = re.compile(r"[^A-Za-z0-9._-]+")
_EPHEMERAL_CSRF_FALLBACK = secrets.token_bytes(32)


def _valid_date_or_none(value: Any) -> str | None:
    if not isinstance(value, str):
        return None
    text = value.strip()
    if not _DATE_RE.fullmatch(text):
        return None
    try:
        parsed = datetime.strptime(text, "%Y-%m-%d")
        if parsed.strftime("%Y-%m-%d") != text:
            return None
    except ValueError:
        return None
    return text


def sanitize_filename(name: str) -> str:
    base = os.path.basename(str(name or "document").strip())
    cleaned = _SAFE_FILENAME_RE.sub("_", base).strip("._")
    return (cleaned or "document")[:100]


def _parse_iso_dt(value: Any) -> datetime | None:
    if not isinstance(value, str) or not value.strip():
        return None
    raw = value.strip()
    try:
        dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc)
    except ValueError:
        return None


def compute_dose_status(
    event: dict[str, Any],
    *,
    now_utc: datetime | None = None,
    missed_grace_minutes: int = 120,
) -> str:
    """Compute effective dose status on read without cron jobs."""
    raw_status = str(event.get("status") or "due").strip().lower()
    if raw_status == "taken":
        return "taken"
    if raw_status == "missed":
        return "missed"
    grace = max(1, min(1440, int(missed_grace_minutes or 120)))
    now_dt = now_utc or datetime.now(timezone.utc)
    if now_dt.tzinfo is None:
        now_dt = now_dt.replace(tzinfo=timezone.utc)
    due_ref = _parse_iso_dt(event.get("snoozedUntil") or event.get("snoozed_until")) if raw_status == "snoozed" else None
    if due_ref is None:
        due_ref = _parse_iso_dt(event.get("scheduledAt") or event.get("scheduled_at"))
    if due_ref is not None and now_dt >= due_ref + timedelta(minutes=grace):
        return "missed"
    return "snoozed" if raw_status == "snoozed" else "due"


def build_adherence_series(
    dose_events: list[dict[str, Any]],
    *,
    days: int = 7,
    now_utc: datetime | None = None,
    missed_grace_minutes: int = 120,
) -> list[dict[str, Any]]:
    """Build daily taken vs missed adherence counts for the past N days."""
    span = max(1, min(30, int(days or 7)))
    now_dt = now_utc or datetime.now(timezone.utc)
    if now_dt.tzinfo is None:
        now_dt = now_dt.replace(tzinfo=timezone.utc)
    today_date = now_dt.date()
    buckets: dict[str, dict[str, Any]] = {}
    for offset in range(span - 1, -1, -1):
        day_str = (today_date - timedelta(days=offset)).isoformat()
        buckets[day_str] = {"date": day_str, "taken": 0, "missed": 0, "due": 0, "snoozed": 0}
    for ev in dose_events or []:
        if not isinstance(ev, dict):
            continue
        sched = _parse_iso_dt(ev.get("scheduledAt") or ev.get("scheduled_at"))
        if not sched:
            continue
        day_str = sched.date().isoformat()
        if day_str not in buckets:
            continue
        eff = compute_dose_status(ev, now_utc=now_dt, missed_grace_minutes=missed_grace_minutes)
        if eff in buckets[day_str]:
            buckets[day_str][eff] += 1
    return list(buckets.values())


def generate_pkce_pair() -> tuple[str, str]:
    verifier = secrets.token_urlsafe(48)
    digest = hashlib.sha256(verifier.encode("ascii")).digest()
    challenge = (
        urllib.parse.quote(
            __import__("base64").urlsafe_b64encode(digest).rstrip(b"=").decode("ascii"),
            safe="",
        )
    )
    return verifier, challenge


def csrf_token_for_access_token(access_token: str, secret: str = "") -> str:
    key = secret.encode("utf-8") if secret else _EPHEMERAL_CSRF_FALLBACK
    digest = hmac.new(
        key,
        hashlib.sha256(access_token.encode("utf-8", "ignore")).digest(),
        hashlib.sha256,
    ).hexdigest()
    return digest


def _extract_error_message(raw_body: str, fallback: str) -> tuple[str, str]:
    try:
        parsed = json.loads(raw_body)
        if isinstance(parsed, dict):
            code = str(parsed.get("error_code") or parsed.get("code") or "")
            msg = (
                parsed.get("msg")
                or parsed.get("error_description")
                or parsed.get("message")
                or parsed.get("error")
                or fallback
            )
            return str(msg), code
    except json.JSONDecodeError:
        pass
    return fallback, ""


class SupabaseClient:
    """Thin HTTP client wrapping Supabase Auth, PostgREST, and Storage."""

    def __init__(self, config: SupabaseConfig | None = None):
        self.config = config or SupabaseConfig.from_env()
        self._user_cache: dict[str, tuple[float, dict[str, str]]] = {}
        self._user_cache_lock = threading.Lock()
        self._user_cache_ttl = 45.0
        self._user_cache_max = 2048

    def _require_configured(self, require_admin: bool = False) -> None:
        if not self.config.url:
            raise SupabaseError("SUPABASE_URL is not configured in .env.", status_code=503)
        if require_admin:
            if not self.config.secret_key:
                raise SupabaseError("SUPABASE_SECRET_KEY is not configured in .env.", status_code=503)
        elif not self.config.publishable_key:
            raise SupabaseError("SUPABASE_PUBLISHABLE_KEY is not configured in .env.", status_code=503)

    def _request(
        self,
        method: str,
        path: str,
        *,
        body: bytes | dict | list | None = None,
        headers: dict[str, str] | None = None,
        access_token: str | None = None,
        use_secret: bool = False,
        timeout: int = 20,
        expect_json: bool = True,
    ) -> Any:
        self._require_configured(require_admin=use_secret)
        url = f"{self.config.url}{path}"
        api_key = self.config.secret_key if use_secret else self.config.publishable_key
        req_headers: dict[str, str] = {"apikey": api_key}
        if use_secret and not access_token:
            req_headers["Authorization"] = f"Bearer {self.config.secret_key}"
        elif access_token:
            req_headers["Authorization"] = f"Bearer {access_token}"
        if headers:
            req_headers.update(headers)

        raw_data: bytes | None
        if isinstance(body, (dict, list)):
            raw_data = json.dumps(body, ensure_ascii=False).encode("utf-8")
            req_headers.setdefault("Content-Type", "application/json")
        else:
            raw_data = body

        req = urllib.request.Request(url, data=raw_data, headers=req_headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                resp_bytes = resp.read()
                if not expect_json:
                    return resp_bytes, dict(resp.headers.items())
                if not resp_bytes:
                    return None
                return json.loads(resp_bytes.decode("utf-8"))
        except urllib.error.HTTPError as err:
            err_body = err.read().decode("utf-8", errors="replace")
            msg, code = _extract_error_message(err_body, f"Supabase request failed (HTTP {err.code}).")
            raise SupabaseError(msg, status_code=err.code, code=code) from None
        except urllib.error.URLError:
            raise SupabaseError("Could not connect to Supabase. Check your network and SUPABASE_URL.", status_code=503) from None
        except TimeoutError:
            raise SupabaseError("Supabase request timed out. Please try again.", status_code=504) from None

    # -----------------------------------------------------------------------
    # Supabase Auth
    # -----------------------------------------------------------------------
    @staticmethod
    def serialize_user(raw_user: dict[str, Any] | None) -> dict[str, str]:
        user = raw_user or {}
        meta = user.get("user_metadata") if isinstance(user.get("user_metadata"), dict) else {}
        email = str(user.get("email") or "")
        username = (
            str(meta.get("username") or "").strip()
            or str(meta.get("full_name") or "").strip()
            or str(meta.get("name") or "").strip()
            or (email.split("@", 1)[0] if "@" in email else "Mr.Doc User")
        )
        return {
            "id": str(user.get("id") or ""),
            "email": email,
            "username": username,
        }

    def sign_up(self, email: str, password: str, username: str = "", redirect_to: str = "") -> dict[str, Any]:
        payload: dict[str, Any] = {
            "email": email,
            "password": password,
            "data": {"username": username, "full_name": username},
        }
        query = ""
        if redirect_to:
            query = "?" + urllib.parse.urlencode({"redirect_to": redirect_to})
        data = self._request("POST", f"/auth/v1/signup{query}", body=payload)
        # GoTrue returns either {user, session} or {id, email, ...} depending on autoconfirm.
        if isinstance(data, dict) and "access_token" in data:
            return {
                "user": self.serialize_user(data.get("user")),
                "session": data,
                "requires_confirmation": False,
            }
        user_obj = data.get("user") if isinstance(data, dict) and "user" in data else data
        session_obj = data.get("session") if isinstance(data, dict) else None
        return {
            "user": self.serialize_user(user_obj if isinstance(user_obj, dict) else {}),
            "session": session_obj,
            "requires_confirmation": not bool(session_obj and session_obj.get("access_token")),
        }

    def sign_in_with_password(self, email: str, password: str) -> dict[str, Any]:
        data = self._request(
            "POST",
            "/auth/v1/token?grant_type=password",
            body={"email": email, "password": password},
        )
        return {
            "user": self.serialize_user(data.get("user")),
            "session": data,
        }

    def get_oauth_authorize_url(self, provider: str, redirect_to: str, code_challenge: str = "") -> str:
        self._require_configured(require_admin=False)
        params = {
            "provider": provider,
            "redirect_to": redirect_to,
        }
        if code_challenge:
            params["code_challenge"] = code_challenge
            params["code_challenge_method"] = "s256"
        return f"{self.config.url}/auth/v1/authorize?{urllib.parse.urlencode(params)}"

    def exchange_pkce_code(self, auth_code: str, code_verifier: str) -> dict[str, Any]:
        data = self._request(
            "POST",
            "/auth/v1/token?grant_type=pkce",
            body={"auth_code": auth_code, "code_verifier": code_verifier},
        )
        return {
            "user": self.serialize_user(data.get("user")),
            "session": data,
        }

    def get_user(self, access_token: str) -> dict[str, str]:
        token = str(access_token or "")
        token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
        now = time.monotonic()
        with self._user_cache_lock:
            cached = self._user_cache.get(token_hash)
            if cached and cached[0] > now:
                return dict(cached[1])
            self._user_cache.pop(token_hash, None)
        data = self._request("GET", "/auth/v1/user", access_token=token)
        user = self.serialize_user(data if isinstance(data, dict) else {})
        with self._user_cache_lock:
            expired = [k for k, (exp, _) in self._user_cache.items() if exp <= now]
            for k in expired:
                self._user_cache.pop(k, None)
            while len(self._user_cache) >= self._user_cache_max:
                self._user_cache.pop(next(iter(self._user_cache)))
            self._user_cache[token_hash] = (now + self._user_cache_ttl, dict(user))
        return user

    def refresh_session(self, refresh_token: str) -> dict[str, Any]:
        data = self._request(
            "POST",
            "/auth/v1/token?grant_type=refresh_token",
            body={"refresh_token": refresh_token},
        )
        return {
            "user": self.serialize_user(data.get("user")),
            "session": data,
        }

    def sign_out(self, access_token: str) -> None:
        if not access_token:
            return
        token_hash = hashlib.sha256(str(access_token).encode("utf-8")).hexdigest()
        with self._user_cache_lock:
            self._user_cache.pop(token_hash, None)
        try:
            self._request("POST", "/auth/v1/logout", body={}, access_token=access_token)
        except SupabaseError:
            pass

    def request_password_reset(self, email: str, redirect_to: str = "") -> None:
        query = "?" + urllib.parse.urlencode({"redirect_to": redirect_to}) if redirect_to else ""
        self._request("POST", f"/auth/v1/recover{query}", body={"email": email})

    def update_user_password(self, access_token: str, new_password: str) -> dict[str, str]:
        data = self._request(
            "PUT",
            "/auth/v1/user",
            body={"password": new_password},
            access_token=access_token,
        )
        return self.serialize_user(data if isinstance(data, dict) else {})

    # -----------------------------------------------------------------------
    # Admin Auth helpers (server-only via SUPABASE_SECRET_KEY)
    # -----------------------------------------------------------------------
    def admin_list_users(self, page: int = 1, per_page: int = 100) -> list[dict[str, Any]]:
        data = self._request(
            "GET",
            f"/auth/v1/admin/users?page={page}&per_page={per_page}",
            use_secret=True,
        )
        return list(data.get("users") or []) if isinstance(data, dict) else []

    def admin_get_user_by_email(self, email: str) -> dict[str, Any] | None:
        target = email.strip().casefold()
        page = 1
        while True:
            users = self.admin_list_users(page=page, per_page=200)
            if not users:
                return None
            for user in users:
                if str(user.get("email") or "").strip().casefold() == target:
                    return user
            if len(users) < 200:
                return None
            page += 1

    def admin_create_user(
        self,
        email: str,
        password: str | None = None,
        user_metadata: dict[str, Any] | None = None,
        email_confirm: bool = True,
    ) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "email": email,
            "email_confirm": email_confirm,
            "user_metadata": user_metadata or {},
        }
        if password:
            payload["password"] = password
        return self._request("POST", "/auth/v1/admin/users", body=payload, use_secret=True)

    def admin_delete_user(self, user_id: str) -> None:
        self._request("DELETE", f"/auth/v1/admin/users/{urllib.parse.quote(user_id, safe='')}", use_secret=True)

    # -----------------------------------------------------------------------
    # PostgREST helpers & Workspace Persistence (RLS enforced for user calls)
    # -----------------------------------------------------------------------
    def _rest_select(
        self,
        table: str,
        filters: dict[str, str],
        *,
        order: str = "",
        access_token: str | None = None,
        use_secret: bool = False,
    ) -> list[dict[str, Any]]:
        params: list[tuple[str, str]] = [("select", "*")]
        for col, expr in filters.items():
            params.append((col, expr))
        if order:
            params.append(("order", order))
        qs = urllib.parse.urlencode(params)
        rows = self._request("GET", f"/rest/v1/{table}?{qs}", access_token=access_token, use_secret=use_secret)
        return rows if isinstance(rows, list) else []

    def _rest_upsert(
        self,
        table: str,
        rows: list[dict[str, Any]] | dict[str, Any],
        on_conflict: str,
        *,
        access_token: str | None = None,
        use_secret: bool = False,
    ) -> list[dict[str, Any]]:
        payload = rows if isinstance(rows, list) else [rows]
        if not payload:
            return []
        qs = urllib.parse.urlencode({"on_conflict": on_conflict})
        result = self._request(
            "POST",
            f"/rest/v1/{table}?{qs}",
            body=payload,
            headers={"Prefer": "resolution=merge-duplicates,return=representation"},
            access_token=access_token,
            use_secret=use_secret,
        )
        return result if isinstance(result, list) else []

    def _rest_delete(
        self,
        table: str,
        filters: dict[str, str],
        *,
        access_token: str | None = None,
        use_secret: bool = False,
    ) -> None:
        qs = urllib.parse.urlencode(list(filters.items()))
        self._request(
            "DELETE",
            f"/rest/v1/{table}?{qs}",
            headers={"Prefer": "return=minimal"},
            access_token=access_token,
            use_secret=use_secret,
        )

    def _delete_missing_ids(
        self,
        table: str,
        user_id: str,
        keep_ids: list[str],
        *,
        access_token: str | None = None,
        use_secret: bool = False,
    ) -> None:
        existing = self._rest_select(
            table,
            {"user_id": f"eq.{user_id}"},
            access_token=access_token,
            use_secret=use_secret,
        )
        keep_set = set(keep_ids)
        stale_ids = [str(row["id"]) for row in existing if str(row.get("id", "")) not in keep_set]
        for stale_id in stale_ids:
            self._rest_delete(
                table,
                {"user_id": f"eq.{user_id}", "id": f"eq.{stale_id}"},
                access_token=access_token,
                use_secret=use_secret,
            )

    def ensure_profile(
        self,
        user_id: str,
        email: str = "",
        username: str = "",
        *,
        access_token: str | None = None,
        use_secret: bool = False,
    ) -> dict[str, Any]:
        existing = self._rest_select(
            "profiles",
            {"user_id": f"eq.{user_id}"},
            access_token=access_token,
            use_secret=use_secret,
        )
        if existing:
            return existing[0]
        row = {
            "id": user_id,
            "user_id": user_id,
            "email": email,
            "username": username,
        }
        created = self._rest_upsert(
            "profiles",
            row,
            "user_id",
            access_token=access_token,
            use_secret=use_secret,
        )
        return created[0] if created else row

    @staticmethod
    def _record_to_row(user_id: str, rec: dict[str, Any], family_member_id: str = "", sort_order: int = 0) -> dict[str, Any]:
        conf = rec.get("ocrConfidence")
        conf_int = max(0, min(100, int(round(conf)))) if isinstance(conf, (int, float)) and not isinstance(conf, bool) else None
        severity = rec.get("documentedSeverity")
        if severity not in ("low", "medium", "serious"):
            severity = ""
        image_quality = rec.get("imageQuality")
        if image_quality not in ("good", "fair", "poor"):
            image_quality = "unknown"
        file_id = rec.get("fileId")
        if not isinstance(file_id, str) or not re.fullmatch(r"[0-9a-fA-F-]{36}", file_id):
            file_id = None
        confirmed_at = rec.get("confirmedByUserAt")
        if not isinstance(confirmed_at, str) or not confirmed_at.strip():
            confirmed_at = None
        return {
            "user_id": user_id,
            "id": str(rec["id"]),
            "family_member_id": family_member_id,
            "record_type": str(rec.get("recordType") or "Medical record"),
            "title": str(rec.get("title") or ""),
            "facility": str(rec.get("facility") or ""),
            "doctor_name": str(rec.get("doctorName") or ""),
            "patient_name": str(rec.get("patientName") or ""),
            "patient_age": str(rec.get("patientAge") or ""),
            "patient_gender": str(rec.get("patientGender") or ""),
            "record_date": _valid_date_or_none(rec.get("date")),
            "summary": str(rec.get("summary") or ""),
            "abnormal_explanation": str(rec.get("abnormalExplanation") or ""),
            "diagnoses": list(rec.get("diagnoses") or []),
            "medicines": list(rec.get("medicines") or []),
            "lab_tests": list(rec.get("labTests") or []),
            "self_care_tips": list(rec.get("selfCareTips") or []),
            "doctor_questions": list(rec.get("doctorQuestions") or []),
            "body_site": str(rec.get("bodySite") or ""),
            "injury_description": str(rec.get("injuryDescription") or ""),
            "cause": str(rec.get("cause") or ""),
            "injury_start_date": _valid_date_or_none(rec.get("injuryStartDate")),
            "documented_severity": severity,
            "verbatim_transcription": str(rec.get("verbatimTranscription") or ""),
            "secondary_ocr_text": str(rec.get("secondaryOcrText") or ""),
            "ocr_readers": list(rec.get("ocrReaders") or []),
            "secondary_ocr_status": str(rec.get("secondaryOcrStatus") or ""),
            "ocr_confidence": conf_int,
            "review_items": list(rec.get("reviewItems") or []),
            "review_required": bool(rec.get("reviewRequired", False)),
            "image_quality": image_quality,
            "source_languages": list(rec.get("sourceLanguages") or []),
            "medicines_confirmed": bool(rec.get("medicinesConfirmed", False)),
            "document_reviewed": bool(rec.get("documentReviewed", False)),
            "ocr_version": int(rec.get("ocrVersion") or 0),
            "confirmed_by_user_at": confirmed_at,
            "imported_from_file": bool(rec.get("importedFromFile", False)),
            "is_demo": bool(rec.get("isDemo", False)),
            "translations": dict(rec.get("translations") or {}),
            "fhir_bundle": rec.get("fhirBundle") if isinstance(rec.get("fhirBundle"), dict) else None,
            "file_id": file_id,
            "bill_file_id": str(rec["billFileId"]) if rec.get("billFileId") and _UUID_RE.fullmatch(str(rec.get("billFileId"))) else None,
            "doctor_said": str(rec.get("doctorSaid") or "")[:2000],
            "pharmacist_said": str(rec.get("pharmacistSaid") or "")[:2000],
            "routine_created_at": str(rec["routineCreatedAt"]) if rec.get("routineCreatedAt") else None,
            "sort_order": sort_order,
        }

    @staticmethod
    def _row_to_record(row: dict[str, Any], files_by_id: dict[str, dict[str, Any]], files_by_record: dict[str, dict[str, Any]]) -> dict[str, Any]:
        rec: dict[str, Any] = {
            "id": str(row.get("id") or ""),
            "recordType": str(row.get("record_type") or "Medical record"),
            "title": str(row.get("title") or ""),
            "facility": str(row.get("facility") or ""),
            "doctorName": str(row.get("doctor_name") or ""),
            "patientName": str(row.get("patient_name") or ""),
            "patientAge": str(row.get("patient_age") or ""),
            "patientGender": str(row.get("patient_gender") or ""),
            "date": str(row.get("record_date") or ""),
            "summary": str(row.get("summary") or ""),
            "abnormalExplanation": str(row.get("abnormal_explanation") or ""),
            "diagnoses": list(row.get("diagnoses") or []),
            "medicines": list(row.get("medicines") or []),
            "labTests": list(row.get("lab_tests") or []),
            "selfCareTips": list(row.get("self_care_tips") or []),
            "doctorQuestions": list(row.get("doctor_questions") or []),
            "bodySite": str(row.get("body_site") or ""),
            "injuryDescription": str(row.get("injury_description") or ""),
            "cause": str(row.get("cause") or ""),
            "injuryStartDate": str(row.get("injury_start_date") or ""),
            "documentedSeverity": str(row.get("documented_severity") or ""),
            "verbatimTranscription": str(row.get("verbatim_transcription") or ""),
            "secondaryOcrText": str(row.get("secondary_ocr_text") or ""),
            "ocrReaders": list(row.get("ocr_readers") or []),
            "secondaryOcrStatus": str(row.get("secondary_ocr_status") or ""),
            "ocrConfidence": row.get("ocr_confidence"),
            "reviewItems": list(row.get("review_items") or []),
            "reviewRequired": bool(row.get("review_required", False)),
            "imageQuality": str(row.get("image_quality") or "unknown"),
            "sourceLanguages": list(row.get("source_languages") or []),
            "medicinesConfirmed": bool(row.get("medicines_confirmed", False)),
            "documentReviewed": bool(row.get("document_reviewed", False)),
            "ocrVersion": int(row.get("ocr_version") or 0),
            "importedFromFile": bool(row.get("imported_from_file", False)),
            "isDemo": bool(row.get("is_demo", False)),
            "translations": dict(row.get("translations") or {}),
            "doctorSaid": str(row.get("doctor_said") or ""),
            "pharmacistSaid": str(row.get("pharmacist_said") or ""),
        }
        if row.get("bill_file_id"):
            rec["billFileId"] = str(row["bill_file_id"])
        if row.get("routine_created_at"):
            rec["routineCreatedAt"] = str(row["routine_created_at"])
        if row.get("confirmed_by_user_at"):
            rec["confirmedByUserAt"] = str(row["confirmed_by_user_at"])
        if row.get("fhir_bundle"):
            rec["fhirBundle"] = row["fhir_bundle"]
        file_meta = files_by_id.get(str(row.get("file_id") or "")) or files_by_record.get(rec["id"])
        if file_meta:
            rec["fileId"] = file_meta["id"]
            rec["filePath"] = file_meta["storage_path"]
            rec["storageBucket"] = file_meta["bucket_id"]
            rec["fileName"] = file_meta["file_name"]
            rec["fileMimeType"] = file_meta["mime_type"]
            rec["fileSize"] = file_meta["size_bytes"]
            rec["fileUrl"] = f"/api/files/download?fileId={urllib.parse.quote(str(file_meta['id']), safe='')}"
        return rec

    def load_workspace(
        self,
        user_id: str,
        *,
        access_token: str | None = None,
        use_secret: bool = False,
    ) -> tuple[dict[str, Any] | None, str | None]:
        """Load the user's workspace state from Postgres tables (RLS enforced)."""
        profiles = self._rest_select("profiles", {"user_id": f"eq.{user_id}"}, access_token=access_token, use_secret=use_secret)
        user_data_rows = self._rest_select("user_data", {"user_id": f"eq.{user_id}"}, access_token=access_token, use_secret=use_secret)
        family_rows = self._rest_select("family_members", {"user_id": f"eq.{user_id}"}, access_token=access_token, use_secret=use_secret)
        record_rows = self._rest_select("medical_records", {"user_id": f"eq.{user_id}"}, order="sort_order.asc,created_at.desc", access_token=access_token, use_secret=use_secret)
        chat_rows = self._rest_select("chats", {"user_id": f"eq.{user_id}"}, order="sort_order.asc", access_token=access_token, use_secret=use_secret)
        health_rows = self._rest_select("health_items", {"user_id": f"eq.{user_id}"}, access_token=access_token, use_secret=use_secret)
        reminder_rows = self._rest_select("reminders", {"user_id": f"eq.{user_id}"}, access_token=access_token, use_secret=use_secret)
        appointment_rows = self._rest_select("appointments", {"user_id": f"eq.{user_id}"}, order="date.asc", access_token=access_token, use_secret=use_secret)
        file_rows = self._rest_select("uploaded_files", {"user_id": f"eq.{user_id}"}, access_token=access_token, use_secret=use_secret)
        try:
            dose_rows = self._rest_select("dose_events", {"user_id": f"eq.{user_id}"}, order="scheduled_at.asc", access_token=access_token, use_secret=use_secret)
        except SupabaseError:
            dose_rows = []

        prof = profiles[0] if profiles else None
        ud_row = user_data_rows[0] if user_data_rows else None
        snapshot = (ud_row or {}).get("data_json") or {}
        snapshot = snapshot if isinstance(snapshot, dict) else {}
        saved_chats = {str(c.get("id")): c for c in snapshot.get("chats", []) if isinstance(c, dict)}
        saved_appointments = {str(a.get("id")): a for a in snapshot.get("appointments", []) if isinstance(a, dict)}
        has_normalized = any((record_rows, chat_rows, health_rows, reminder_rows, appointment_rows, family_rows)) or (
            prof is not None and (bool(prof.get("profile")) or bool(prof.get("onboarding_status")))
        )
        if not has_normalized:
            if ud_row and isinstance(ud_row.get("data_json"), dict) and ud_row["data_json"]:
                return ud_row["data_json"], ud_row.get("updated_at")
            return None, prof.get("updated_at") if prof else None

        files_by_id = {str(f["id"]): f for f in file_rows if f.get("id")}
        files_by_record = {str(f["record_id"]): f for f in file_rows if f.get("record_id")}

        saved_records = {str(r.get("id")): r for r in snapshot.get("records", []) if isinstance(r, dict)}
        personal_records = []
        family_records_map: dict[str, list[dict[str, Any]]] = {}
        for row in record_rows:
            rec = self._row_to_record(row, files_by_id, files_by_record)
            snap_rec = saved_records.get(rec["id"]) or {}
            if not rec.get("doctorSaid") and snap_rec.get("doctorSaid"):
                rec["doctorSaid"] = str(snap_rec["doctorSaid"])[:2000]
            if not rec.get("pharmacistSaid") and snap_rec.get("pharmacistSaid"):
                rec["pharmacistSaid"] = str(snap_rec["pharmacistSaid"])[:2000]
            if not rec.get("routineCreatedAt") and snap_rec.get("routineCreatedAt"):
                rec["routineCreatedAt"] = str(snap_rec["routineCreatedAt"])
            fam_id = str(row.get("family_member_id") or "")
            if fam_id:
                family_records_map.setdefault(fam_id, []).append(rec)
            else:
                personal_records.append(rec)

        family_members = []
        for row in family_rows:
            fam_id = str(row["id"])
            photo_file_id = str(row.get("photo_file_id") or "")
            photo = str(row.get("photo") or "")
            if photo_file_id and photo_file_id in files_by_id:
                photo = f"/api/files/download?fileId={urllib.parse.quote(photo_file_id, safe='')}"
            family_members.append({
                "id": fam_id,
                "relation": str(row.get("relation") or ""),
                "name": str(row.get("name") or ""),
                "age": str(row.get("age") or ""),
                "photo": photo,
                "records": family_records_map.get(fam_id, []),
            })

        chats = [
            {
                "id": str(row["id"]),
                "title": str(row.get("title") or "New chat"),
                "msgs": list(row.get("msgs") or []),
                "assistantState": row.get("assistant_state") or saved_chats.get(str(row["id"]), {}).get("assistantState") or {},
            }
            for row in chat_rows
        ]
        health_items = [
            {
                "id": str(row["id"]),
                "label": str(row.get("label") or ""),
                "bodySite": str(row.get("body_site") or ""),
                "cause": str(row.get("cause") or ""),
                "startedAt": str(row.get("started_at") or ""),
                "severity": str(row.get("severity") or "medium"),
                "healed": bool(row.get("healed", False)),
                "healedAt": str(row.get("healed_at") or ""),
                "recordId": str(row.get("record_id") or ""),
            }
            for row in health_rows
        ]
        reminders = [
            {
                "id": str(row["id"]),
                "type": str(row.get("type") or "medicine"),
                "recordId": str(row.get("record_id") or ""),
                "medicineIndex": int(row.get("medicine_index") if row.get("medicine_index") is not None else -1),
                "message": str(row.get("message") or ""),
                "days": list(row.get("days") or []),
                "startDate": str(row.get("start_date") or ""),
                "endDate": str(row.get("end_date") or ""),
                "time": str(row.get("time") or ""),
                "scheduledAt": str(row.get("scheduled_at") or ""),
                "firedAt": str(row.get("fired_at") or ""),
                "lastFired": str(row.get("last_fired") or ""),
                "takenDates": list(row.get("taken_dates") or []),
            }
            for row in reminder_rows
        ]
        appointments = [
            {
                "id": str(row["id"]),
                "date": str(row.get("date") or ""),
                "time": str(row.get("time") or ""),
                "clinician": str(row.get("clinician") or ""),
                "facility": str(row.get("facility") or ""),
                "tests": str(row.get("tests") or ""),
                "notes": str(row.get("notes") or ""),
                "reminderMinutes": (row.get("reminder_minutes") if row.get("reminder_minutes") is not None else saved_appointments.get(str(row["id"]), {}).get("reminderMinutes", 0)),
                "reminderFiredAt": str(row.get("reminder_fired_at") or saved_appointments.get(str(row["id"]), {}).get("reminderFiredAt") or ""),
                "emailSubjectTag": str(row.get("email_subject_tag") or saved_appointments.get(str(row["id"]), {}).get("emailSubjectTag") or ""),
                "emailStatus": str(row.get("email_status") or saved_appointments.get(str(row["id"]), {}).get("emailStatus") or ""),
            }
            for row in appointment_rows
        ]

        prof_profile = dict((prof or {}).get("profile") or {})
        if not prof_profile and isinstance(snapshot.get("profile"), dict):
            prof_profile = dict(snapshot["profile"])
        raw_onboarding = str((prof or {}).get("onboarding_status") or snapshot.get("onboardingStatus") or "")
        state: dict[str, Any] = {
            "profile": prof_profile,
            "profileId": str((prof or {}).get("profile_id") or user_id),
            "lang": str((prof or {}).get("lang") or snapshot.get("lang") or "en"),
            "voice": bool((prof or {}).get("voice", snapshot.get("voice", True))),
            "readerMode": bool((prof or {}).get("reader_mode", snapshot.get("readerMode", False))),
            "watchConnected": bool((prof or {}).get("watch_connected", snapshot.get("watchConnected", False))),
            "onboardingStatus": raw_onboarding,
            "curRecord": (prof or {}).get("cur_record") or None,
            "active": (prof or {}).get("active_chat_id") or None,
            "familyRole": str((prof or {}).get("family_role") or ""),
            "familyCustomName": str((prof or {}).get("family_custom_name") or ""),
            "familySelfName": str((prof or {}).get("family_self_name") or ""),
            "familySelfAge": str((prof or {}).get("family_self_age") or ""),
            "familySelfPhoto": str((prof or {}).get("family_self_photo") or ""),
            "familySelectedMemberId": str((prof or {}).get("family_selected_member_id") or ""),
            "records": personal_records,
            "chats": chats,
            "healthItems": health_items,
            "reminders": reminders,
            "doseEvents": [
                {
                    "id": str(row["id"]),
                    "recordId": str(row.get("record_id") or ""),
                    "reminderId": str(row.get("reminder_id") or ""),
                    "familyMemberId": str(row.get("family_member_id") or ""),
                    "medicineName": str(row.get("medicine_name") or ""),
                    "strength": str(row.get("strength") or ""),
                    "foodRule": str(row.get("food_rule") or ""),
                    "slotLabel": str(row.get("slot_label") or ""),
                    "scheduledAt": str(row.get("scheduled_at") or ""),
                    "status": compute_dose_status(row),
                    "markedAt": str(row.get("marked_at") or ""),
                    "snoozedUntil": str(row.get("snoozed_until") or ""),
                }
                for row in dose_rows
            ] if dose_rows else [
                {**ev, "status": compute_dose_status(ev)}
                for ev in (snapshot.get("doseEvents") if isinstance(snapshot.get("doseEvents"), list) else [])
                if isinstance(ev, dict) and ev.get("id")
            ],
            "appointments": appointments,
            "familyMembers": family_members,
            "operationReceipts": snapshot.get("operationReceipts", [])[-100:] if isinstance(snapshot.get("operationReceipts"), list) else [],
        }
        if isinstance(snapshot.get("firstVisitWelcome"), bool):
            state["firstVisitWelcome"] = snapshot["firstVisitWelcome"]
        if snapshot.get("voiceLang") in ("en", "hi", "te", "ta"):
            state["voiceLang"] = snapshot["voiceLang"]
        if snapshot.get("voiceStyle") in ("spark", "clone", "calm"):
            state["voiceStyle"] = snapshot["voiceStyle"]
        if snapshot.get("voiceEnergy") in ("soft", "balanced", "energetic"):
            state["voiceEnergy"] = snapshot["voiceEnergy"]
        if isinstance(snapshot.get("voicePace"), (int, float)):
            state["voicePace"] = snapshot["voicePace"]
        if prof and prof.get("onboarding_draft") is not None:
            state["onboardingDraft"] = prof["onboarding_draft"]
        updated_at = (ud_row or {}).get("updated_at") or (prof or {}).get("updated_at")
        return state, updated_at

    def save_workspace(
        self,
        user_id: str,
        data: dict[str, Any],
        *,
        access_token: str | None = None,
        use_secret: bool = False,
        email: str = "",
        username: str = "",
        expected_updated_at: str = "",
    ) -> str:
        """Persist the full workspace state into normalized Postgres tables + user_data."""
        if expected_updated_at:
            current_rows = self._rest_select("user_data", {"user_id": f"eq.{user_id}"}, access_token=access_token, use_secret=use_secret)
            current_updated_at = str((current_rows[0] if current_rows else {}).get("updated_at") or "")
            if current_updated_at and not self._same_instant(current_updated_at, expected_updated_at):
                raise SupabaseError(
                    "Newer workspace changes exist on another tab or device. Reload to avoid overwriting newer records.",
                    status_code=409,
                    code="workspace_conflict",
                )
        now_iso = datetime.now(timezone.utc).isoformat()
        lang = data.get("lang") if data.get("lang") in ("en", "hi", "te", "ta") else "en"
        onboarding_status = data.get("onboardingStatus") if data.get("onboardingStatus") in ("", "deferred", "complete") else ""
        family_role = data.get("familyRole") if data.get("familyRole") in ("", "father", "mother", "son", "daughter", "custom") else ""
        profile_id = str(data.get("profileId") or "")
        if not re.fullmatch(r"[0-9a-fA-F-]{36}", profile_id):
            profile_id = str(uuid.uuid4())

        profile_row: dict[str, Any] = {
            "id": user_id,
            "user_id": user_id,
            "profile_id": profile_id,
            "profile": data.get("profile") if isinstance(data.get("profile"), dict) else {},
            "lang": lang,
            "voice": bool(data.get("voice", True)),
            "reader_mode": bool(data.get("readerMode", False)),
            "watch_connected": bool(data.get("watchConnected", False)),
            "onboarding_status": onboarding_status,
            "onboarding_draft": data.get("onboardingDraft") if isinstance(data.get("onboardingDraft"), dict) else None,
            "cur_record": str(data.get("curRecord")) if data.get("curRecord") else None,
            "active_chat_id": str(data.get("active")) if data.get("active") else None,
            "family_role": family_role,
            "family_custom_name": str(data.get("familyCustomName") or ""),
            "family_self_name": str(data.get("familySelfName") or ""),
            "family_self_age": str(data.get("familySelfAge") or ""),
            "family_self_photo": str(data.get("familySelfPhoto") or "")[:500000],
            "family_selected_member_id": str(data.get("familySelectedMemberId") or ""),
        }
        if email:
            profile_row["email"] = email
        if username:
            profile_row["username"] = username
        self._rest_upsert("profiles", profile_row, "user_id", access_token=access_token, use_secret=use_secret)

        # Family members
        raw_family = data.get("familyMembers") if isinstance(data.get("familyMembers"), list) else []
        family_rows = []
        seen_relations = set()
        family_ids = []
        record_rows = []
        record_ids = []

        for item in raw_family:
            if not isinstance(item, dict) or not item.get("id") or not item.get("relation"):
                continue
            rel = str(item["relation"])
            if rel in seen_relations:
                continue
            seen_relations.add(rel)
            fam_id = str(item["id"])
            family_ids.append(fam_id)
            family_rows.append({
                "user_id": user_id,
                "id": fam_id,
                "relation": rel,
                "name": str(item.get("name") or ""),
                "age": str(item.get("age") or ""),
                "photo": str(item.get("photo") or "")[:500000],
            })
            for idx, rec in enumerate(item.get("records") or []):
                if isinstance(rec, dict) and rec.get("id"):
                    rid = str(rec["id"])
                    if rid not in record_ids:
                        record_ids.append(rid)
                        record_rows.append(self._record_to_row(user_id, rec, family_member_id=fam_id, sort_order=idx))

        self._delete_missing_ids("family_members", user_id, family_ids, access_token=access_token, use_secret=use_secret)
        if family_rows:
            self._rest_upsert("family_members", family_rows, "user_id,id", access_token=access_token, use_secret=use_secret)

        # Personal medical records
        raw_records = data.get("records") if isinstance(data.get("records"), list) else []
        for idx, rec in enumerate(raw_records):
            if isinstance(rec, dict) and rec.get("id"):
                rid = str(rec["id"])
                if rid not in record_ids:
                    record_ids.append(rid)
                    record_rows.append(self._record_to_row(user_id, rec, family_member_id="", sort_order=idx))
        self._delete_missing_ids("medical_records", user_id, record_ids, access_token=access_token, use_secret=use_secret)
        if record_rows:
            self._upsert_workspace_rows(
                "medical_records",
                record_rows,
                ("doctor_said", "pharmacist_said", "bill_file_id", "routine_created_at"),
                access_token=access_token,
                use_secret=use_secret,
            )

        # Chats
        raw_chats = data.get("chats") if isinstance(data.get("chats"), list) else []
        chat_rows = []
        chat_ids = []
        for idx, chat in enumerate(raw_chats):
            if isinstance(chat, dict) and chat.get("id"):
                cid = str(chat["id"])
                if cid not in chat_ids:
                    chat_ids.append(cid)
                    chat_rows.append({
                        "user_id": user_id,
                        "id": cid,
                        "title": str(chat.get("title") or "New chat"),
                        "msgs": list(chat.get("msgs") or []),
                        "assistant_state": chat.get("assistantState") if isinstance(chat.get("assistantState"), dict) else {},
                        "sort_order": idx,
                    })
        self._delete_missing_ids("chats", user_id, chat_ids, access_token=access_token, use_secret=use_secret)
        if chat_rows:
            self._upsert_workspace_rows("chats", chat_rows, ("assistant_state",), access_token=access_token, use_secret=use_secret)

        # Health items
        raw_items = data.get("healthItems") if isinstance(data.get("healthItems"), list) else []
        health_rows = []
        health_ids = []
        for item in raw_items:
            if isinstance(item, dict) and item.get("id"):
                hid = str(item["id"])
                if hid not in health_ids:
                    health_ids.append(hid)
                    sev = item.get("severity") if item.get("severity") in ("low", "medium", "serious") else "medium"
                    healed_at = item.get("healedAt")
                    if not isinstance(healed_at, str) or not healed_at.strip():
                        healed_at = None
                    health_rows.append({
                        "user_id": user_id,
                        "id": hid,
                        "record_id": str(item.get("recordId") or ""),
                        "label": str(item.get("label") or ""),
                        "body_site": str(item.get("bodySite") or ""),
                        "cause": str(item.get("cause") or ""),
                        "started_at": str(item.get("startedAt") or ""),
                        "severity": sev,
                        "healed": bool(item.get("healed", False)),
                        "healed_at": healed_at,
                    })
        self._delete_missing_ids("health_items", user_id, health_ids, access_token=access_token, use_secret=use_secret)
        if health_rows:
            self._rest_upsert("health_items", health_rows, "user_id,id", access_token=access_token, use_secret=use_secret)

        # Reminders
        raw_reminders = data.get("reminders") if isinstance(data.get("reminders"), list) else []
        reminder_rows = []
        reminder_ids = []
        for item in raw_reminders:
            if isinstance(item, dict) and item.get("id") and item.get("recordId") and item.get("time"):
                rm_id = str(item["id"])
                if rm_id not in reminder_ids:
                    reminder_ids.append(rm_id)
                    rtype = "care" if item.get("type") == "care" else "medicine"
                    med_idx = item.get("medicineIndex")
                    reminder_rows.append({
                        "user_id": user_id,
                        "id": rm_id,
                        "type": rtype,
                        "record_id": str(item["recordId"]),
                        "medicine_index": int(med_idx) if isinstance(med_idx, int) else -1,
                        "message": str(item.get("message") or ""),
                        "days": list(item.get("days") or []),
                        "start_date": _valid_date_or_none(item.get("startDate")),
                        "end_date": _valid_date_or_none(item.get("endDate")),
                        "time": str(item["time"]),
                        "scheduled_at": str(item.get("scheduledAt") or ""),
                        "fired_at": str(item.get("firedAt") or ""),
                        "last_fired": str(item.get("lastFired") or ""),
                        "taken_dates": list(item.get("takenDates") or []),
                    })
        self._delete_missing_ids("reminders", user_id, reminder_ids, access_token=access_token, use_secret=use_secret)
        if reminder_rows:
            self._rest_upsert("reminders", reminder_rows, "user_id,id", access_token=access_token, use_secret=use_secret)

        # Appointments
        raw_appts = data.get("appointments") if isinstance(data.get("appointments"), list) else []
        appt_rows = []
        appt_ids = []
        for item in raw_appts:
            if isinstance(item, dict) and item.get("id"):
                aid = str(item["id"])
                if aid not in appt_ids:
                    appt_ids.append(aid)
                    appt_rows.append({
                        "user_id": user_id,
                        "id": aid,
                        "date": _valid_date_or_none(item.get("date")),
                        "time": str(item.get("time") or ""),
                        "clinician": str(item.get("clinician") or ""),
                        "facility": str(item.get("facility") or ""),
                        "tests": str(item.get("tests") or ""),
                        "notes": str(item.get("notes") or ""),
                        "reminder_minutes": item.get("reminderMinutes") if item.get("reminderMinutes") in (0, 60, 120) else 0,
                        "reminder_fired_at": str(item.get("reminderFiredAt") or ""),
                        "email_subject_tag": str(item.get("emailSubjectTag") or ""),
                        "email_status": str(item.get("emailStatus") or ""),
                    })
        self._delete_missing_ids("appointments", user_id, appt_ids, access_token=access_token, use_secret=use_secret)
        if appt_rows:
            self._upsert_workspace_rows("appointments", appt_rows, ("reminder_minutes", "reminder_fired_at", "email_subject_tag", "email_status"), access_token=access_token, use_secret=use_secret)

        # Dose events (routine scheduled doses)
        raw_doses = data.get("doseEvents") if isinstance(data.get("doseEvents"), list) else []
        dose_rows = []
        dose_ids = []
        for item in raw_doses[:1500]:
            if not isinstance(item, dict) or not item.get("id") or not item.get("scheduledAt"):
                continue
            did = str(item["id"])[:120]
            if did in dose_ids:
                continue
            dose_ids.append(did)
            slot = str(item.get("slotLabel") or "").lower()
            if slot not in ("", "morning", "afternoon", "evening", "night", "sos"):
                slot = ""
            status = str(item.get("status") or "due").lower()
            if status not in ("due", "taken", "snoozed", "missed"):
                status = "due"
            dose_rows.append({
                "user_id": user_id,
                "id": did,
                "record_id": str(item.get("recordId") or "")[:120],
                "reminder_id": str(item.get("reminderId") or "")[:120],
                "family_member_id": str(item.get("familyMemberId") or "")[:120],
                "medicine_name": str(item.get("medicineName") or "")[:160],
                "strength": str(item.get("strength") or "")[:80],
                "food_rule": str(item.get("foodRule") or "")[:80],
                "slot_label": slot,
                "scheduled_at": str(item.get("scheduledAt")),
                "status": status,
                "marked_at": str(item["markedAt"]) if item.get("markedAt") else None,
                "snoozed_until": str(item["snoozedUntil"]) if item.get("snoozedUntil") else None,
            })
        try:
            self._delete_missing_ids("dose_events", user_id, dose_ids, access_token=access_token, use_secret=use_secret)
            if dose_rows:
                self._rest_upsert("dose_events", dose_rows, "user_id,id", access_token=access_token, use_secret=use_secret)
        except SupabaseError as dose_err:
            if dose_err.status_code not in (400, 404):
                raise

        # Legacy-compatible user_data snapshot
        ud_res = self._rest_upsert(
            "user_data",
            {"user_id": user_id, "data_json": data, "updated_at": now_iso},
            "user_id",
            access_token=access_token,
            use_secret=use_secret,
        )
        return str((ud_res[0] if ud_res else {}).get("updated_at") or now_iso)

    @staticmethod
    def _same_instant(ts_a: str, ts_b: str) -> bool:
        a = str(ts_a or "").strip()
        b = str(ts_b or "").strip()
        if not a or not b:
            return False
        if a == b:
            return True
        try:
            da = datetime.fromisoformat(a.replace("Z", "+00:00"))
            db = datetime.fromisoformat(b.replace("Z", "+00:00"))
            return abs((da - db).total_seconds()) < 1e-3
        except Exception:
            return False

    def _upsert_workspace_rows(self, table, rows, optional_columns, **kwargs):
        """Allow a rolling upgrade; the workspace snapshot retains new fields.

        Retry only an explicitly missing new column, never a network/auth failure.
        """
        try:
            return self._rest_upsert(table, rows, "user_id,id", **kwargs)
        except SupabaseError as error:
            missing_column = error.code in ("PGRST204", "42703") or (
                error.status_code == 400 and "column" in str(error).lower())
            if not missing_column or not any(column in str(error) for column in optional_columns):
                raise
            compatible = [{k: v for k, v in row.items() if k not in optional_columns} for row in rows]
            return self._rest_upsert(table, compatible, "user_id,id", **kwargs)

    def load_assistant_workspace(self, user_id, *, access_token):
        """Read the committed workspace in one owner-scoped request per turn."""
        rows = self._rest_select("user_data", {"user_id": f"eq.{user_id}"}, access_token=access_token)
        if rows and isinstance(rows[0].get("data_json"), dict):
            return rows[0]["data_json"]
        return self.load_workspace(user_id, access_token=access_token)[0] or {}

    def list_dose_events(
        self,
        user_id: str,
        *,
        access_token: str | None = None,
        use_secret: bool = False,
        missed_grace_minutes: int = 120,
    ) -> list[dict[str, Any]]:
        """Read user dose_events with on-read Missed computation (no cron)."""
        try:
            rows = self._rest_select(
                "dose_events",
                {"user_id": f"eq.{user_id}"},
                order="scheduled_at.asc",
                access_token=access_token,
                use_secret=use_secret,
            )
            return [
                {
                    "id": str(row["id"]),
                    "recordId": str(row.get("record_id") or ""),
                    "reminderId": str(row.get("reminder_id") or ""),
                    "familyMemberId": str(row.get("family_member_id") or ""),
                    "medicineName": str(row.get("medicine_name") or ""),
                    "strength": str(row.get("strength") or ""),
                    "foodRule": str(row.get("food_rule") or ""),
                    "slotLabel": str(row.get("slot_label") or ""),
                    "scheduledAt": str(row.get("scheduled_at") or ""),
                    "status": compute_dose_status(row, missed_grace_minutes=missed_grace_minutes),
                    "markedAt": str(row.get("marked_at") or ""),
                    "snoozedUntil": str(row.get("snoozed_until") or ""),
                }
                for row in rows
            ]
        except SupabaseError as err:
            if err.status_code not in (400, 404):
                raise
            ws, _ = self.load_workspace(user_id, access_token=access_token, use_secret=use_secret)
            raw = (ws or {}).get("doseEvents") if isinstance(ws, dict) else []
            return [
                {**ev, "status": compute_dose_status(ev, missed_grace_minutes=missed_grace_minutes)}
                for ev in (raw if isinstance(raw, list) else [])
                if isinstance(ev, dict) and ev.get("id")
            ]

    def mark_dose_event(
        self,
        user_id: str,
        event_id: str,
        status: str,
        *,
        marked_at: str | None = None,
        snoozed_until: str | None = None,
        access_token: str | None = None,
        use_secret: bool = False,
    ) -> dict[str, Any]:
        """Update an owner-scoped dose_event idempotently, keeping the earliest 'taken' timestamp."""
        clean_id = str(event_id or "").strip()[:120]
        if not clean_id:
            raise ValueError("eventId is required.")
        if status not in ("due", "taken", "snoozed", "missed"):
            raise ValueError("Unsupported dose status.")

        effective_marked_at = marked_at if status == "taken" else None
        kept_earliest = False
        if status == "taken":
            try:
                existing_rows = self._rest_select(
                    "dose_events",
                    {"user_id": f"eq.{user_id}", "id": f"eq.{clean_id}"},
                    access_token=access_token,
                    use_secret=use_secret,
                )
                if existing_rows:
                    existing = existing_rows[0]
                    if str(existing.get("status") or "").lower() == "taken" and existing.get("marked_at"):
                        old_dt = _parse_iso_dt(existing.get("marked_at"))
                        new_dt = _parse_iso_dt(marked_at)
                        if old_dt and (not new_dt or old_dt <= new_dt):
                            effective_marked_at = old_dt.isoformat()
                            kept_earliest = True
            except SupabaseError as err:
                if err.status_code not in (400, 404):
                    raise

        patch: dict[str, Any] = {
            "status": status,
            "marked_at": effective_marked_at,
            "snoozed_until": snoozed_until if status == "snoozed" else None,
        }
        try:
            updated = self._request(
                "PATCH",
                f"/rest/v1/dose_events?{urllib.parse.urlencode({'user_id': f'eq.{user_id}', 'id': f'eq.{clean_id}'})}",
                body=patch,
                headers={"Prefer": "return=representation"},
                access_token=access_token,
                use_secret=use_secret,
            )
            if isinstance(updated, list) and updated:
                row = updated[0]
                return {
                    "id": str(row["id"]),
                    "recordId": str(row.get("record_id") or ""),
                    "reminderId": str(row.get("reminder_id") or ""),
                    "familyMemberId": str(row.get("family_member_id") or ""),
                    "medicineName": str(row.get("medicine_name") or ""),
                    "strength": str(row.get("strength") or ""),
                    "foodRule": str(row.get("food_rule") or ""),
                    "slotLabel": str(row.get("slot_label") or ""),
                    "scheduledAt": str(row.get("scheduled_at") or ""),
                    "status": compute_dose_status(row),
                    "markedAt": str(row.get("marked_at") or ""),
                    "snoozedUntil": str(row.get("snoozed_until") or ""),
                    "keptEarliestTaken": kept_earliest,
                }
        except SupabaseError as err:
            if err.status_code not in (400, 404):
                raise
        return {
            "id": clean_id,
            "status": status,
            "markedAt": effective_marked_at or "",
            "snoozedUntil": snoozed_until or "",
            "keptEarliestTaken": kept_earliest,
        }

    def save_routine_doses(
        self,
        user_id: str,
        dose_events: list[dict[str, Any]],
        *,
        access_token: str | None = None,
        use_secret: bool = False,
    ) -> list[dict[str, Any]]:
        """Persist generated dose_events rows for an authenticated user."""
        rows = []
        for item in dose_events[:500]:
            if not isinstance(item, dict) or not item.get("id") or not item.get("scheduledAt"):
                continue
            slot = str(item.get("slotLabel") or "").lower()
            if slot not in ("", "morning", "afternoon", "evening", "night", "sos"):
                slot = ""
            rows.append({
                "user_id": user_id,
                "id": str(item["id"])[:120],
                "record_id": str(item.get("recordId") or "")[:120],
                "reminder_id": str(item.get("reminderId") or "")[:120],
                "family_member_id": str(item.get("familyMemberId") or "")[:120],
                "medicine_name": str(item.get("medicineName") or "")[:160],
                "strength": str(item.get("strength") or "")[:80],
                "food_rule": str(item.get("foodRule") or "")[:80],
                "slot_label": slot,
                "scheduled_at": str(item["scheduledAt"]),
                "status": "due",
                "marked_at": None,
                "snoozed_until": None,
            })
        if not rows:
            return []
        try:
            self._rest_upsert("dose_events", rows, "user_id,id", access_token=access_token, use_secret=use_secret)
        except SupabaseError as err:
            if err.status_code not in (400, 404):
                raise
        return dose_events

    @staticmethod
    def generate_family_invite_code() -> str:
        """Generate an 8-character single-use family invite code."""
        alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
        return "".join(secrets.choice(alphabet) for _ in range(8))

    @staticmethod
    def hash_family_invite_code(code: str) -> str:
        """Hash an invite code with SHA-256; never store plaintext codes."""
        normalized = re.sub(r"[^A-Za-z0-9]", "", str(code or "")).upper()
        return hashlib.sha256(normalized.encode("utf-8")).hexdigest()

    def get_or_create_family_group(
        self,
        user_id: str,
        display_name: str = "",
        group_name: str = "My Family",
        *,
        access_token: str | None = None,
        use_secret: bool = False,
    ) -> dict[str, Any]:
        """Find the user's active family group or create one owned by them."""
        active_memberships = self._rest_select(
            "family_memberships",
            {"user_id": f"eq.{user_id}", "revoked_at": "is.null"},
            order="created_at.asc",
            access_token=access_token,
            use_secret=use_secret,
        )
        if active_memberships:
            gid = str(active_memberships[0]["group_id"])
            groups = self._rest_select(
                "family_groups",
                {"id": f"eq.{gid}"},
                access_token=access_token,
                use_secret=use_secret,
            )
            if groups:
                return groups[0]
        owned = self._rest_select(
            "family_groups",
            {"owner_user_id": f"eq.{user_id}"},
            order="created_at.asc",
            access_token=access_token,
            use_secret=use_secret,
        )
        if owned:
            group = owned[0]
        else:
            created = self._rest_insert(
                "family_groups",
                {"owner_user_id": user_id, "name": (group_name or "My Family").strip()[:80]},
                access_token=access_token,
                use_secret=use_secret,
            )
            group = created[0] if created else {"id": str(uuid.uuid4()), "owner_user_id": user_id, "name": group_name}
        self._rest_upsert(
            "family_memberships",
            {
                "group_id": str(group["id"]),
                "user_id": user_id,
                "display_name": (display_name or "Owner").strip()[:80],
                "role": "owner",
                "care_role": "owner",
                "revoked_at": None,
            },
            "group_id,user_id",
            access_token=access_token,
            use_secret=use_secret,
        )
        return group

    def create_family_invite(
        self,
        owner_user_id: str,
        *,
        display_name: str = "",
        group_name: str = "My Family",
        access_token: str | None = None,
        use_secret: bool = False,
    ) -> dict[str, Any]:
        """Create an 8-character, single-use, 24h invite storing only its SHA-256 hash."""
        group = self.get_or_create_family_group(
            owner_user_id,
            display_name=display_name,
            group_name=group_name,
            access_token=access_token,
            use_secret=use_secret,
        )
        if str(group.get("owner_user_id")) != str(owner_user_id):
            raise SupabaseError("Only the family owner can create invite codes.", status_code=403)
        code = self.generate_family_invite_code()
        code_hash = self.hash_family_invite_code(code)
        expires_at = (datetime.now(timezone.utc) + timedelta(hours=24)).isoformat()
        rows = self._rest_insert(
            "family_invites",
            {
                "group_id": str(group["id"]),
                "created_by": owner_user_id,
                "code_hash": code_hash,
                "expires_at": expires_at,
            },
            access_token=access_token,
            use_secret=use_secret,
        )
        inv = rows[0] if rows else {}
        return {
            "inviteId": str(inv.get("id") or ""),
            "groupId": str(group["id"]),
            "inviteCode": code,
            "expiresAt": expires_at,
        }

    def redeem_family_invite(
        self,
        user_id: str,
        code: str,
        *,
        display_name: str = "",
        care_role: str = "adult",
    ) -> dict[str, Any]:
        """Redeem a single-use 24h invite code using its SHA-256 hash."""
        cleaned = re.sub(r"[^A-Za-z0-9]", "", str(code or "")).upper()
        if len(cleaned) != 8:
            raise ValueError("Enter the 8-character invite code.")
        code_hash = self.hash_family_invite_code(cleaned)
        matches = self._rest_select(
            "family_invites",
            {"code_hash": f"eq.{code_hash}"},
            use_secret=True,
        )
        if not matches:
            raise SupabaseError("This invite code is invalid.", status_code=404)
        invite = matches[0]
        if invite.get("revoked_at"):
            raise SupabaseError("This invite code has been revoked.", status_code=403)
        if invite.get("used_at"):
            raise SupabaseError("This invite code has already been used.", status_code=409)
        expires_dt = _parse_iso_dt(invite.get("expires_at"))
        now_dt = datetime.now(timezone.utc)
        if not expires_dt or expires_dt <= now_dt:
            raise SupabaseError("This invite code has expired.", status_code=410)
        safe_role = care_role if care_role in ("elderly", "child", "adult", "dependent") else "adult"
        gid = str(invite["group_id"])
        self._rest_patch(
            "family_invites",
            {"id": f"eq.{invite['id']}", "used_at": "is.null"},
            {"used_at": now_dt.isoformat(), "used_by": user_id},
            use_secret=True,
        )
        self._rest_upsert(
            "family_memberships",
            {
                "group_id": gid,
                "user_id": user_id,
                "display_name": (display_name or "Family member").strip()[:80],
                "role": "member",
                "care_role": safe_role,
                "revoked_at": None,
            },
            "group_id,user_id",
            use_secret=True,
        )
        return {"groupId": gid, "joinedAt": now_dt.isoformat()}

    def revoke_family_member(
        self,
        owner_user_id: str,
        member_user_id: str,
        *,
        access_token: str | None = None,
        use_secret: bool = False,
    ) -> dict[str, Any]:
        """Revoke a family member's access immediately."""
        if str(owner_user_id) == str(member_user_id):
            raise ValueError("The family owner cannot revoke themselves.")
        owned = self._rest_select(
            "family_groups",
            {"owner_user_id": f"eq.{owner_user_id}"},
            access_token=access_token,
            use_secret=use_secret,
        )
        if not owned:
            raise SupabaseError("Only the family owner can revoke members.", status_code=403)
        gid = str(owned[0]["id"])
        revoked_at = datetime.now(timezone.utc).isoformat()
        self._rest_patch(
            "family_memberships",
            {"group_id": f"eq.{gid}", "user_id": f"eq.{member_user_id}", "revoked_at": "is.null"},
            {"revoked_at": revoked_at},
            access_token=access_token,
            use_secret=use_secret,
        )
        return {"groupId": gid, "revokedUserId": member_user_id, "revokedAt": revoked_at}

    def list_family_circle_doses(
        self,
        user_id: str,
        *,
        access_token: str | None = None,
        use_secret: bool = False,
        missed_grace_minutes: int = 120,
    ) -> list[dict[str, Any]]:
        """Read dose status ONLY for active members in the same group (never records/notes/chats/photos)."""
        try:
            my_memberships = self._rest_select(
                "family_memberships",
                {"user_id": f"eq.{user_id}", "revoked_at": "is.null"},
                access_token=access_token,
                use_secret=use_secret,
            )
            if not my_memberships:
                return []
            gid = str(my_memberships[0]["group_id"])
            group_members = self._rest_select(
                "family_memberships",
                {"group_id": f"eq.{gid}", "revoked_at": "is.null"},
                access_token=access_token,
                use_secret=use_secret,
            )
            member_names = {
                str(m["user_id"]): (str(m.get("display_name") or "").strip() or "Family member")
                for m in group_members
                if not m.get("revoked_at")
            }
            if not member_names:
                return []
            uid_filter = ",".join(member_names.keys())
            dose_rows = self._rest_select(
                "dose_events",
                {"user_id": f"in.({uid_filter})"},
                order="scheduled_at.asc",
                access_token=access_token,
                use_secret=use_secret,
            )
            out = []
            for row in dose_rows:
                row_uid = str(row.get("user_id") or "")
                if row_uid not in member_names:
                    continue
                eff_status = compute_dose_status(row, missed_grace_minutes=missed_grace_minutes)
                # Strict projection: ONLY id, userId, displayName, medicineName, slotLabel, scheduledAt, status
                out.append({
                    "id": str(row.get("id") or ""),
                    "userId": row_uid,
                    "displayName": member_names[row_uid],
                    "medicineName": str(row.get("medicine_name") or "Medicine"),
                    "slotLabel": str(row.get("slot_label") or ""),
                    "scheduledAt": str(row.get("scheduled_at") or ""),
                    "status": eff_status,
                })
            return out
        except SupabaseError as err:
            if err.status_code in (400, 404):
                return []
            raise

    def get_family_circle_overview(
        self,
        user_id: str,
        *,
        access_token: str | None = None,
        use_secret: bool = False,
        missed_grace_minutes: int = 120,
    ) -> dict[str, Any]:
        """Return active family group, non-revoked members, shared doses, and missed-dose alerts."""
        try:
            my_memberships = self._rest_select(
                "family_memberships",
                {"user_id": f"eq.{user_id}", "revoked_at": "is.null"},
                access_token=access_token,
                use_secret=use_secret,
            )
            if not my_memberships:
                return {"group": None, "members": [], "sharedDoses": [], "alerts": []}
            gid = str(my_memberships[0]["group_id"])
            groups = self._rest_select(
                "family_groups",
                {"id": f"eq.{gid}"},
                access_token=access_token,
                use_secret=use_secret,
            )
            group = groups[0] if groups else None
            members_raw = self._rest_select(
                "family_memberships",
                {"group_id": f"eq.{gid}", "revoked_at": "is.null"},
                order="created_at.asc",
                access_token=access_token,
                use_secret=use_secret,
            )
            members = [
                {
                    "userId": str(m["user_id"]),
                    "displayName": str(m.get("display_name") or "Member"),
                    "role": str(m.get("role") or "member"),
                    "careRole": str(m.get("care_role") or "adult"),
                    "isSelf": str(m["user_id"]) == str(user_id),
                }
                for m in members_raw
            ]
            shared_doses = self.list_family_circle_doses(
                user_id,
                access_token=access_token,
                use_secret=use_secret,
                missed_grace_minutes=missed_grace_minutes,
            )
            alerts = [
                {
                    "id": d["id"],
                    "userId": d["userId"],
                    "displayName": d["displayName"],
                    "medicineName": d["medicineName"],
                    "scheduledAt": d["scheduledAt"],
                    "message": f"{d['displayName']} missed {d['medicineName']} scheduled earlier.",
                }
                for d in shared_doses
                if d.get("status") == "missed"
            ]
            return {
                "group": {
                    "id": str(group["id"]),
                    "name": str(group.get("name") or "My Family"),
                    "isOwner": str(group.get("owner_user_id") or "") == str(user_id),
                } if group else None,
                "members": members,
                "sharedDoses": shared_doses,
                "alerts": alerts,
            }
        except SupabaseError as err:
            if err.status_code in (400, 404):
                return {"group": None, "members": [], "sharedDoses": [], "alerts": []}
            raise

    # -----------------------------------------------------------------------
    # Supabase Storage
    # -----------------------------------------------------------------------
    def ensure_buckets(self) -> None:
        existing = self._request("GET", "/storage/v1/bucket", use_secret=True) or []
        existing_ids = {b.get("id") for b in existing if isinstance(b, dict)}
        specs = [
            {
                "id": "medical-records",
                "name": "medical-records",
                "public": False,
                "file_size_limit": 10 * 1024 * 1024,
                "allowed_mime_types": ["image/png", "image/jpeg", "image/webp", "application/pdf"],
            },
            {
                "id": "profile-avatars",
                "name": "profile-avatars",
                "public": False,
                "file_size_limit": 5 * 1024 * 1024,
                "allowed_mime_types": ["image/png", "image/jpeg", "image/webp"],
            },
        ]
        for spec in specs:
            if spec["id"] in existing_ids:
                self._request(
                    "PUT",
                    f"/storage/v1/bucket/{spec['id']}",
                    body={
                        "public": spec["public"],
                        "file_size_limit": spec["file_size_limit"],
                        "allowed_mime_types": spec["allowed_mime_types"],
                    },
                    use_secret=True,
                )
            else:
                self._request("POST", "/storage/v1/bucket", body=spec, use_secret=True)

    def upload_file(
        self,
        user_id: str,
        file_bytes: bytes,
        file_name: str,
        mime_type: str,
        *,
        bucket_id: str = "medical-records",
        record_id: str = "",
        family_member_id: str = "",
        purpose: str = "medical_record",
        access_token: str | None = None,
        use_secret: bool = False,
    ) -> dict[str, Any]:
        if not file_bytes or len(file_bytes) > 10 * 1024 * 1024:
            raise ValueError("Choose a non-empty file smaller than 10 MB.")
        if bucket_id not in ("medical-records", "profile-avatars"):
            raise ValueError("Unsupported storage bucket.")
        if purpose not in ("medical_record", "family_photo", "self_photo", "abha_card"):
            raise ValueError("Unsupported file purpose.")
        if any(bad in str(user_id) for bad in ("/", "\\", "..", "\x00")) or not str(user_id).strip():
            raise ValueError("Invalid user identifier.")
        file_id = str(uuid.uuid4())
        safe_name = sanitize_filename(file_name)
        folder = sanitize_filename(record_id) if record_id else purpose
        storage_path = f"{user_id}/{purpose}/{folder}/{file_id}_{safe_name}"
        encoded_path = urllib.parse.quote(storage_path, safe="/")
        self._request(
            "POST",
            f"/storage/v1/object/{bucket_id}/{encoded_path}",
            body=file_bytes,
            headers={"Content-Type": mime_type, "x-upsert": "true"},
            access_token=access_token,
            use_secret=use_secret,
            timeout=45,
        )
        meta_row = {
            "id": file_id,
            "user_id": user_id,
            "record_id": record_id or None,
            "family_member_id": family_member_id or None,
            "bucket_id": bucket_id,
            "storage_path": storage_path,
            "file_name": safe_name,
            "mime_type": mime_type,
            "size_bytes": len(file_bytes),
            "purpose": purpose,
        }
        inserted = self._rest_upsert(
            "uploaded_files",
            meta_row,
            "id",
            access_token=access_token,
            use_secret=use_secret,
        )
        saved = inserted[0] if inserted else meta_row
        if record_id:
            try:
                existing_rec = self._rest_select(
                    "medical_records",
                    {"user_id": f"eq.{user_id}", "id": f"eq.{record_id}"},
                    access_token=access_token,
                    use_secret=use_secret,
                )
                if existing_rec:
                    self._request(
                        "PATCH",
                        f"/rest/v1/medical_records?{urllib.parse.urlencode({'user_id': f'eq.{user_id}', 'id': f'eq.{record_id}'})}",
                        body={"file_id": file_id},
                        headers={"Prefer": "return=minimal"},
                        access_token=access_token,
                        use_secret=use_secret,
                    )
            except SupabaseError:
                pass
        return {
            **saved,
            "download_url": f"/api/files/download?fileId={urllib.parse.quote(file_id, safe='')}",
        }

    def list_files(
        self,
        user_id: str,
        *,
        record_id: str = "",
        access_token: str | None = None,
        use_secret: bool = False,
    ) -> list[dict[str, Any]]:
        filters = {"user_id": f"eq.{user_id}"}
        if record_id:
            filters["record_id"] = f"eq.{record_id}"
        rows = self._rest_select(
            "uploaded_files",
            filters,
            order="created_at.desc",
            access_token=access_token,
            use_secret=use_secret,
        )
        return [
            {
                **row,
                "download_url": f"/api/files/download?fileId={urllib.parse.quote(str(row['id']), safe='')}",
            }
            for row in rows
        ]

    def get_file_metadata(
        self,
        user_id: str,
        *,
        file_id: str = "",
        storage_path: str = "",
        access_token: str | None = None,
        use_secret: bool = False,
    ) -> dict[str, Any] | None:
        filters = {"user_id": f"eq.{user_id}"}
        if file_id:
            filters["id"] = f"eq.{file_id}"
        elif storage_path:
            filters["storage_path"] = f"eq.{storage_path}"
        else:
            return None
        rows = self._rest_select("uploaded_files", filters, access_token=access_token, use_secret=use_secret)
        return rows[0] if rows else None

    def _owned_file_target(
        self,
        user_id: str,
        *,
        file_id: str = "",
        storage_path: str = "",
        access_token: str | None = None,
        use_secret: bool = False,
    ) -> tuple[dict[str, Any], str, str, str]:
        meta = self.get_file_metadata(
            user_id,
            file_id=file_id,
            storage_path=storage_path,
            access_token=access_token,
            use_secret=use_secret,
        )
        if not meta:
            raise SupabaseError("File not found.", status_code=404)
        bucket = str(meta["bucket_id"])
        path = str(meta["storage_path"])
        if not path.startswith(f"{user_id}/"):
            raise SupabaseError("Access denied.", status_code=403)
        encoded_path = urllib.parse.quote(path, safe="/")
        return meta, bucket, path, encoded_path

    def download_file(
        self,
        user_id: str,
        *,
        file_id: str = "",
        storage_path: str = "",
        access_token: str | None = None,
        use_secret: bool = False,
    ) -> tuple[bytes, dict[str, Any]]:
        meta, bucket, _path, encoded_path = self._owned_file_target(
            user_id,
            file_id=file_id,
            storage_path=storage_path,
            access_token=access_token,
            use_secret=use_secret,
        )
        content, _ = self._request(
            "GET",
            f"/storage/v1/object/{bucket}/{encoded_path}",
            access_token=access_token,
            use_secret=use_secret,
            expect_json=False,
            timeout=45,
        )
        return content, meta

    def create_signed_url(
        self,
        user_id: str,
        *,
        file_id: str = "",
        storage_path: str = "",
        expires_in: int = 300,
        access_token: str | None = None,
        use_secret: bool = False,
    ) -> dict[str, Any]:
        meta, bucket, _path, encoded_path = self._owned_file_target(
            user_id,
            file_id=file_id,
            storage_path=storage_path,
            access_token=access_token,
            use_secret=use_secret,
        )
        res = self._request(
            "POST",
            f"/storage/v1/object/sign/{bucket}/{encoded_path}",
            body={"expiresIn": max(60, min(3600, int(expires_in)))},
            access_token=access_token,
            use_secret=use_secret,
        )
        signed_rel = str((res or {}).get("signedURL") or "")
        signed_url = f"{self.config.url}/storage/v1{signed_rel}" if signed_rel.startswith("/") else signed_rel
        return {"signedUrl": signed_url, "metadata": meta}

    def delete_file(
        self,
        user_id: str,
        *,
        file_id: str,
        access_token: str | None = None,
        use_secret: bool = False,
    ) -> bool:
        try:
            _meta, bucket, _path, encoded_path = self._owned_file_target(
                user_id,
                file_id=file_id,
                access_token=access_token,
                use_secret=use_secret,
            )
        except SupabaseError as err:
            if err.status_code == 404:
                return False
            raise
        self._request(
            "DELETE",
            f"/storage/v1/object/{bucket}/{encoded_path}",
            access_token=access_token,
            use_secret=use_secret,
        )
        self._rest_delete(
            "uploaded_files",
            {"user_id": f"eq.{user_id}", "id": f"eq.{file_id}"},
            access_token=access_token,
            use_secret=use_secret,
        )
        return True
