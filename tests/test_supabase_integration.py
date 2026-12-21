"""Focused tests for Supabase Auth, Postgres data access, Storage uploads, and SQLite migration."""
from __future__ import annotations

import base64
import io
import json
import os
import sqlite3
import tempfile
import unittest
import unittest.mock
import urllib.parse
from pathlib import Path

from cryptography.fernet import Fernet

import server
from scripts.migrate_sqlite_to_supabase import (
    count_workspace_entities,
    migrate_accounts,
    read_sqlite_accounts,
)
from supabase_client import SupabaseClient, SupabaseConfig, SupabaseError


class FakeSupabaseClient(SupabaseClient):
    """In-memory fake implementing SupabaseClient methods for deterministic HTTP handler & migration tests."""

    def __init__(self):
        super().__init__(
            SupabaseConfig(
                url="https://example.supabase.co",
                publishable_key="sb_publishable_test",
                secret_key="sb_secret_test",
                public_url="http://127.0.0.1:8000",
            )
        )
        self.users_by_email: dict[str, dict] = {}
        self.users_by_id: dict[str, dict] = {}
        self.tokens: dict[str, str] = {}
        self.refresh_tokens: dict[str, str] = {}
        self.workspaces: dict[str, dict] = {}
        self.files: dict[str, dict] = {}
        self.buckets_ensured = False

    def ensure_buckets(self) -> None:
        self.buckets_ensured = True

    def sign_up(self, email: str, password: str, username: str = "", redirect_to: str = "") -> dict:
        key = email.strip().casefold()
        if key in self.users_by_email:
            raise SupabaseError("User already registered", status_code=422)
        uid = f"00000000-0000-4000-8000-{len(self.users_by_id) + 1:012d}"
        user = {"id": uid, "email": key, "username": username or "TestUser", "password": password}
        self.users_by_email[key] = user
        self.users_by_id[uid] = user
        token = f"access_{uid}"
        refresh = f"refresh_{uid}"
        self.tokens[token] = uid
        self.refresh_tokens[refresh] = uid
        return {
            "user": {"id": uid, "email": key, "username": user["username"]},
            "session": {"access_token": token, "refresh_token": refresh},
            "requires_confirmation": False,
        }

    def sign_in_with_password(self, email: str, password: str) -> dict:
        user = self.users_by_email.get(email.strip().casefold())
        if not user or user.get("password") != password:
            raise SupabaseError("Invalid login credentials", status_code=400)
        uid = user["id"]
        token = f"access_{uid}"
        refresh = f"refresh_{uid}"
        self.tokens[token] = uid
        self.refresh_tokens[refresh] = uid
        return {
            "user": {"id": uid, "email": user["email"], "username": user["username"]},
            "session": {"access_token": token, "refresh_token": refresh},
        }

    def exchange_pkce_code(self, auth_code: str, code_verifier: str) -> dict:
        if auth_code != "good-google-code" or not code_verifier:
            raise SupabaseError("Invalid OAuth code", status_code=400)
        uid = "00000000-0000-4000-8000-000000000099"
        user = {"id": uid, "email": "google.user@example.com", "username": "Google User"}
        self.users_by_email[user["email"]] = user
        self.users_by_id[uid] = user
        token = f"access_{uid}"
        refresh = f"refresh_{uid}"
        self.tokens[token] = uid
        self.refresh_tokens[refresh] = uid
        return {"user": user, "session": {"access_token": token, "refresh_token": refresh}}

    def get_user(self, access_token: str) -> dict[str, str]:
        uid = self.tokens.get(access_token)
        if not uid or uid not in self.users_by_id:
            raise SupabaseError("Invalid JWT", status_code=401)
        u = self.users_by_id[uid]
        return {"id": u["id"], "email": u["email"], "username": u["username"]}

    def refresh_session(self, refresh_token: str) -> dict:
        uid = self.refresh_tokens.get(refresh_token)
        if not uid or uid not in self.users_by_id:
            raise SupabaseError("Invalid refresh token", status_code=401)
        u = self.users_by_id[uid]
        token = f"access_{uid}_refreshed"
        self.tokens[token] = uid
        return {
            "user": {"id": u["id"], "email": u["email"], "username": u["username"]},
            "session": {"access_token": token, "refresh_token": refresh_token},
        }

    def sign_out(self, access_token: str) -> None:
        uid = self.tokens.pop(access_token, None)
        if uid:
            for rt in [k for k, v in self.refresh_tokens.items() if v == uid]:
                self.refresh_tokens.pop(rt, None)

    def admin_get_user_by_email(self, email: str):
        u = self.users_by_email.get(email.strip().casefold())
        return {"id": u["id"], "email": u["email"], "user_metadata": {"username": u["username"]}} if u else None

    def admin_create_user(self, email: str, password=None, user_metadata=None, email_confirm=True):
        res = self.sign_up(email, password or "migrated-temp", username=(user_metadata or {}).get("username", ""))
        return {"id": res["user"]["id"], "email": res["user"]["email"]}

    def ensure_profile(self, user_id: str, email: str = "", username: str = "", **kwargs) -> dict:
        return {"id": user_id, "user_id": user_id, "email": email, "username": username}

    def load_workspace(self, user_id: str, **kwargs):
        data = self.workspaces.get(user_id)
        return (json.loads(json.dumps(data)), "2026-11-28T00:00:00+00:00") if data is not None else (None, None)

    def save_workspace(self, user_id: str, data: dict, **kwargs) -> str:
        self.workspaces[user_id] = json.loads(json.dumps(data))
        return "2026-11-28T00:00:00+00:00"

    def upload_file(self, user_id: str, file_bytes: bytes, file_name: str, mime_type: str, **kwargs) -> dict:
        fid = f"file-{len(self.files) + 1}"
        bucket = kwargs.get("bucket_id", "medical-records")
        purpose = kwargs.get("purpose", "medical_record")
        storage_path = f"{user_id}/{purpose}/{fid}_{file_name}"
        meta = {
            "id": fid,
            "user_id": user_id,
            "record_id": kwargs.get("record_id") or None,
            "family_member_id": kwargs.get("family_member_id") or None,
            "bucket_id": bucket,
            "storage_path": storage_path,
            "file_name": file_name,
            "mime_type": mime_type,
            "size_bytes": len(file_bytes),
            "purpose": purpose,
            "download_url": f"/api/files/download?fileId={fid}",
            "_bytes": file_bytes,
        }
        self.files[fid] = meta
        return {k: v for k, v in meta.items() if k != "_bytes"}

    def list_files(self, user_id: str, record_id: str = "", **kwargs) -> list[dict]:
        return [
            {k: v for k, v in f.items() if k != "_bytes"}
            for f in self.files.values()
            if f["user_id"] == user_id and (not record_id or f.get("record_id") == record_id)
        ]

    def download_file(self, user_id: str, file_id: str = "", storage_path: str = "", **kwargs):
        meta = self.files.get(file_id)
        if not meta or meta["user_id"] != user_id:
            raise SupabaseError("File not found.", status_code=404)
        return meta["_bytes"], {k: v for k, v in meta.items() if k != "_bytes"}

    def delete_file(self, user_id: str, file_id: str, **kwargs) -> bool:
        meta = self.files.get(file_id)
        if not meta or meta["user_id"] != user_id:
            return False
        del self.files[file_id]
        return True


class _FakeSocket:
    def __init__(self, raw_request: bytes):
        self._rfile = io.BytesIO(raw_request)
        self._wfile = io.BytesIO()

    def makefile(self, mode, *args, **kwargs):
        return self._rfile if "r" in mode else self._wfile

    def settimeout(self, timeout):
        pass


class _TestableHandler(server.Handler):
    def send_error(self, code, message=None, explain=None):
        self.reply(code, {"error": message or str(code)})


class SupabaseHttpIntegrationTests(unittest.TestCase):
    def setUp(self):
        self.fake = FakeSupabaseClient()
        self.orig_client = server.SUPABASE_CLIENT
        server.SUPABASE_CLIENT = self.fake
        self.base = "http://127.0.0.1:8000"

    def tearDown(self):
        server.SUPABASE_CLIENT = self.orig_client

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
        elif method == "OPTIONS":
            handler.do_OPTIONS()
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

    def test_auth_config_never_exposes_secret_key(self):
        status, raw, _, _ = self._req("GET", "/api/auth/config")
        self.assertEqual(status, 200)
        text = raw.decode("utf-8")
        self.assertNotIn("sb_secret", text)
        self.assertEqual(json.loads(text)["googleEnabled"], True)

    def test_protected_routes_require_authentication(self):
        for method, path, payload in [
            ("GET", "/api/account/data", None),
            ("POST", "/api/account/data", {"data": {}}),
            ("POST", "/api/files/upload", {"data": "AA==", "mimeType": "image/png"}),
            ("GET", "/api/files/list", None),
            ("GET", "/api/files/download?fileId=abc", None),
        ]:
            status, _, _, _ = self._req(method, path, payload)
            self.assertEqual(status, 401, f"Expected 401 for {method} {path}")

    def test_register_login_workspace_sync_and_storage_roundtrip(self):
        status, raw, _, set_cookies = self._req(
            "POST",
            "/api/auth/register",
            {
                "username": "Shiva Kumar",
                "email": "shiva@example.com",
                "password": "StrongPassword123",
                "initialData": {"lang": "hi", "profile": {"name": "Shiva Kumar"}, "records": [], "firstVisitWelcome": True},
            },
        )
        self.assertEqual(status, 201)
        reg = json.loads(raw)
        self.assertTrue(reg["authenticated"])
        cookie_header = "; ".join(c.split(";", 1)[0] for c in set_cookies)
        csrf = reg["csrfToken"]
        status, raw, _, _ = self._req("GET", "/api/account/data", headers={"Cookie": cookie_header})
        self.assertEqual(status, 200)
        self.assertIs(json.loads(raw)["data"]["firstVisitWelcome"], False)

        # CSRF check blocks cookie-auth POST without X-CSRF-Token
        bad_status, _, _, _ = self._req(
            "POST",
            "/api/account/data",
            {"data": {"lang": "te"}},
            headers={"Cookie": cookie_header},
        )
        self.assertEqual(bad_status, 403)

        # Save workspace with valid session cookie + CSRF
        workspace_payload = {
            "lang": "te",
            "profile": {"name": "Shiva Kumar", "age": "32"},
            "records": [{"id": "REC-OCR-ABC123", "recordType": "Lab Report", "summary": "Normal CBC"}],
            "chats": [{"id": "chat-1", "title": "CBC question", "msgs": [{"role": "user", "text": "Explain CBC"}]}],
            "appointments": [{"id": "appt-1", "date": "2026-12-01", "time": "10:00", "clinician": "Cardiology"}],
            "reminders": [{"id": "rem-1", "type": "medicine", "recordId": "REC-OCR-ABC123", "medicineIndex": 0, "time": "08:00"}],
            "healthItems": [{"id": "item-1", "recordId": "REC-OCR-ABC123", "healed": False}],
        }
        save_status, _, _, _ = self._req(
            "POST",
            "/api/account/data",
            {"data": workspace_payload},
            headers={"Cookie": cookie_header, "X-CSRF-Token": csrf},
        )
        self.assertEqual(save_status, 200)

        # Load workspace back
        get_status, get_raw, _, _ = self._req("GET", "/api/account/data", headers={"Cookie": cookie_header})
        self.assertEqual(get_status, 200)
        loaded = json.loads(get_raw)["data"]
        self.assertEqual(loaded["lang"], "te")
        self.assertEqual(loaded["records"][0]["id"], "REC-OCR-ABC123")

        # Upload and download a PNG file through Supabase Storage endpoints
        import io
        from PIL import Image
        _png_buf = io.BytesIO()
        Image.new("RGB", (2, 2), (20, 40, 60)).save(_png_buf, format="PNG")
        png_bytes = _png_buf.getvalue()
        up_status, up_raw, _, _ = self._req(
            "POST",
            "/api/files/upload",
            {
                "fileName": "lab-report.png",
                "mimeType": "image/png",
                "data": base64.b64encode(png_bytes).decode("ascii"),
                "bucketId": "medical-records",
                "recordId": "REC-OCR-ABC123",
            },
            headers={"Cookie": cookie_header, "X-CSRF-Token": csrf},
        )
        self.assertEqual(up_status, 201)
        file_meta = json.loads(up_raw)["file"]
        self.assertEqual(file_meta["bucket_id"], "medical-records")

        dl_status, dl_bytes, dl_hdrs, _ = self._req(
            "GET",
            file_meta["download_url"],
            headers={"Cookie": cookie_header},
        )
        self.assertEqual(dl_status, 200)
        self.assertTrue(dl_bytes.startswith(b"\x89PNG\r\n\x1a\n"))
        self.assertEqual(dl_hdrs.get("Content-Type"), "image/png")

        # Logout invalidates session and clears auth cookies
        out_status, _, _, out_cookies = self._req(
            "POST",
            "/api/auth/logout",
            {},
            headers={"Cookie": cookie_header, "X-CSRF-Token": csrf},
        )
        self.assertEqual(out_status, 200)
        self.assertTrue(any("mrdoc_access_token=;" in c for c in out_cookies))
        self.assertTrue(any("mrdoc_refresh_token=;" in c for c in out_cookies))
        sess_status, sess_raw, _, _ = self._req("GET", "/api/auth/session", headers={"Cookie": cookie_header})
        self.assertEqual(sess_status, 200)
        self.assertFalse(json.loads(sess_raw)["authenticated"])

    def test_google_oauth_pkce_flow(self):
        status, _, hdrs, set_cookies = self._req("GET", "/api/auth/oauth?provider=google")
        self.assertEqual(status, 302)
        location = hdrs.get("Location", "")
        self.assertIn("/auth/v1/authorize", location)
        self.assertIn("provider=google", location)
        verifier_cookie = set_cookies[0].split(";", 1)[0]
        self.assertTrue(verifier_cookie.startswith("mrdoc_pkce_verifier="))

        cb_status, cb_raw, _, cb_cookies = self._req(
            "POST",
            "/api/auth/oauth/callback",
            {"code": "good-google-code"},
            headers={"Cookie": verifier_cookie},
        )
        self.assertEqual(cb_status, 200)
        cb_json = json.loads(cb_raw)
        self.assertTrue(cb_json["authenticated"])
        self.assertEqual(cb_json["user"]["email"], "google.user@example.com")
        self.assertTrue(any("mrdoc_access_token=" in c for c in cb_cookies))

    def test_cors_and_bearer_auth_for_capacitor_apk(self):
        orig_cors = os.environ.get("CORS_ALLOWED_ORIGINS")
        os.environ["CORS_ALLOWED_ORIGINS"] = "https://localhost,capacitor://localhost"
        try:
            opt_status, _, opt_hdrs, _ = self._req(
                "OPTIONS",
                "/api/auth/login",
                headers={"Origin": "https://localhost"},
            )
            self.assertEqual(opt_status, 204)
            self.assertEqual(opt_hdrs.get("Access-Control-Allow-Origin"), "https://localhost")
            self.assertEqual(opt_hdrs.get("Access-Control-Allow-Credentials"), "true")

            reg_status, reg_raw, reg_hdrs, _ = self._req(
                "POST",
                "/api/auth/register",
                {
                    "email": "apk@example.com",
                    "password": "password123",
                    "username": "ApkUser",
                    "clientMode": "bearer",
                },
                headers={"Origin": "https://localhost", "X-MrDoc-Client": "capacitor"},
            )
            self.assertEqual(reg_status, 201)
            self.assertEqual(reg_hdrs.get("Access-Control-Allow-Origin"), "https://localhost")
            reg = json.loads(reg_raw)
            self.assertTrue(reg["accessToken"])
            self.assertTrue(reg["refreshToken"])

            bad_status, _, _, _ = self._req(
                "POST",
                "/api/auth/login",
                {"email": "apk@example.com", "password": "password123"},
                headers={"Origin": "https://evil.example"},
            )
            self.assertEqual(bad_status, 403)

            ref_status, ref_raw, _, _ = self._req(
                "POST",
                "/api/auth/refresh",
                {"refresh_token": reg["refreshToken"], "clientMode": "bearer"},
                headers={"Origin": "https://localhost", "X-MrDoc-Client": "capacitor"},
            )
            self.assertEqual(ref_status, 200)
            ref = json.loads(ref_raw)
            self.assertTrue(ref["authenticated"])
            self.assertTrue(ref["accessToken"])
        finally:
            if orig_cors is None:
                os.environ.pop("CORS_ALLOWED_ORIGINS", None)
            else:
                os.environ["CORS_ALLOWED_ORIGINS"] = orig_cors

    def test_oauth_app_redirect_allowlist(self):
        with unittest.mock.patch.dict("os.environ", {"MRDOC_PUBLIC_URL": ""}, clear=False):
            ok_status, _, ok_hdrs, ok_cookies = self._req(
                "GET",
                "/api/auth/oauth?provider=google&app_redirect=com.myapp.app%3A%2F%2Fauth%2Fcallback",
            )
            self.assertEqual(ok_status, 302)
            self.assertIn("redirect_to=http%3A%2F%2F127.0.0.1%3A8000%2Fauth%2Fcallback", ok_hdrs.get("Location", ""))
            self.assertNotIn("app_redirect", ok_hdrs.get("Location", ""))
            app_cookie = next((c.split(";", 1)[0] for c in ok_cookies if c.startswith("mrdoc_app_redirect=")), "")
            self.assertIn("com.myapp.app", urllib.parse.unquote(app_cookie))

            cb_status, cb_raw, _, _ = self._req(
                "GET",
                "/auth/callback?code=good-google-code",
                headers={"Cookie": app_cookie},
            )
            self.assertEqual(cb_status, 200)
            cb_html = cb_raw.decode("utf-8")
            self.assertIn('data-app-redirect="com.myapp.app://auth/callback"', cb_html)
            self.assertNotIn("<style", cb_html.lower())
            self.assertIn('/entry/oauth-callback.js', cb_html)

            bad_status, _, bad_hdrs, bad_cookies = self._req(
                "GET",
                "/api/auth/oauth?provider=google&app_redirect=https%3A%2F%2Fevil.example%2Fsteal",
            )
            self.assertEqual(bad_status, 302)
            self.assertNotIn("evil.example", bad_hdrs.get("Location", ""))
            self.assertFalse(any("evil.example" in c for c in bad_cookies))

    def test_bearer_refresh_works_without_active_access_token(self):
        with unittest.mock.patch.dict("os.environ", {"CORS_ALLOWED_ORIGINS": "https://localhost"}, clear=False):
            _, reg_raw, _, _ = self._req(
                "POST",
                "/api/auth/register",
                {
                    "email": "refresh.apk@example.com",
                    "password": "StrongPassword123!",
                    "username": "RefreshApk",
                    "clientMode": "bearer",
                },
                headers={"Origin": "https://localhost", "X-MrDoc-Client": "capacitor"},
            )
            reg = json.loads(reg_raw)
            ref_status, ref_raw, ref_hdrs, _ = self._req(
                "POST",
                "/api/auth/refresh",
                {"refresh_token": reg["refreshToken"], "clientMode": "bearer"},
                headers={"Origin": "https://localhost", "X-MrDoc-Client": "capacitor"},
            )
            self.assertEqual(ref_status, 200)
            self.assertEqual(ref_hdrs.get("Access-Control-Allow-Origin"), "https://localhost")
            ref = json.loads(ref_raw)
            self.assertTrue(ref["authenticated"])
            self.assertTrue(ref["accessToken"])

    def test_oauth_origin_isolation_for_local_web_and_mobile(self):
        with unittest.mock.patch.dict("os.environ", {"MRDOC_PUBLIC_URL": "http://localhost:8000", "AUTH_COOKIE_SECURE": "true"}, clear=False):
            st_local, _, hdr_local, _ = self._req(
                "GET",
                "/api/auth/oauth?provider=google",
                headers={"Host": "localhost:8000"},
            )
            self.assertEqual(st_local, 302)
            self.assertIn(
                "redirect_to=http%3A%2F%2Flocalhost%3A8000%2Fauth%2Fcallback",
                hdr_local.get("Location", ""),
            )
            st_cfg, cfg_raw, _, _ = self._req("GET", "/api/auth/config", headers={"Host": "localhost:8000"})
            self.assertEqual(st_cfg, 200)
            self.assertEqual(json.loads(cfg_raw)["publicUrl"], "http://localhost:8000")

        with unittest.mock.patch.dict("os.environ", {"MRDOC_PUBLIC_URL": "https://mrdoc-unified.onrender.com"}, clear=False):
            st_web, _, hdr_web, _ = self._req(
                "GET",
                "/api/auth/oauth?provider=google",
                headers={"Host": "mrdoc-unified.onrender.com"},
            )
            self.assertEqual(st_web, 302)
            self.assertIn(
                "redirect_to=https%3A%2F%2Fmrdoc-unified.onrender.com%2Fauth%2Fcallback",
                hdr_web.get("Location", ""),
            )

            st_apk, _, hdr_apk, _ = self._req(
                "GET",
                "/api/auth/oauth?provider=google&app_redirect=com.myapp.app%3A%2F%2Fauth%2Fcallback",
                headers={"Host": "mrdoc-unified.onrender.com"},
            )
            self.assertEqual(st_apk, 302)
            self.assertIn(
                "redirect_to=https%3A%2F%2Fmrdoc-unified.onrender.com%2Fauth%2Fcallback",
                hdr_apk.get("Location", ""),
            )

        # Root route forwards OAuth/recovery callback params to /auth/callback instead of dropping them
        st_root, _, hdr_root, _ = self._req("GET", "/?code=good-google-code")
        self.assertEqual(st_root, 302)
        self.assertEqual(hdr_root.get("Location"), "/auth/callback?code=good-google-code")


class SqliteToSupabaseMigrationTests(unittest.TestCase):
    def test_encrypted_sqlite_migration_is_repeatable_and_verified(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_dir = Path(tmp)
            db_path = tmp_dir / "mrdoc.sqlite3"
            key_path = tmp_dir / "mrdoc-data.key"
            key = Fernet.generate_key()
            key_path.write_bytes(key)
            cipher = Fernet(key)

            workspace = {
                "lang": "hi",
                "profile": {"name": "Anil Kumar", "age": "41"},
                "records": [
                    {"id": "REC-OCR-1001", "recordType": "Prescription", "summary": "Fever Rx", "date": "2026-10-01"}
                ],
                "chats": [{"id": "chat-9", "title": "Fever", "msgs": [{"role": "user", "text": "Hi"}]}],
                "appointments": [{"id": "appt-9", "date": "2026-12-10", "time": "09:30", "clinician": "General"}],
                "reminders": [{"id": "rem-9", "type": "care", "recordId": "REC-OCR-1001", "message": "Drink water", "time": "09:00"}],
                "healthItems": [{"id": "hi-9", "recordId": "REC-OCR-1001", "healed": False}],
                "familyMembers": [
                    {
                        "id": "fam-1",
                        "relation": "mother",
                        "name": "Lakshmi",
                        "age": "65",
                        "photo": "data:image/png;base64," + base64.b64encode(b"\x89PNG\r\n\x1a\n1234").decode("ascii"),
                        "records": [{"id": "REC-OCR-FAM1", "recordType": "Lab Report", "summary": "Mother CBC"}],
                    }
                ],
            }
            encrypted_json = cipher.encrypt(json.dumps(workspace).encode("utf-8")).decode("ascii")

            conn = sqlite3.connect(str(db_path))
            conn.executescript("""
                CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT, username TEXT, password_hash TEXT, password_salt TEXT, created_at TEXT, updated_at TEXT);
                CREATE TABLE user_data (user_id TEXT PRIMARY KEY, data_json TEXT, updated_at TEXT);
            """)
            conn.execute(
                "INSERT INTO users VALUES(?,?,?,?,?,?,?)",
                ("u-1", "Anil@Example.com", "Anil Kumar", "h", "s", "2026-10-01T00:00:00Z", "2026-10-01T00:00:00Z"),
            )
            conn.execute(
                "INSERT INTO user_data VALUES(?,?,?)",
                ("u-1", encrypted_json, "2026-10-01T00:00:00Z"),
            )
            conn.commit()
            conn.close()

            accounts = read_sqlite_accounts(db_path, key_path)
            self.assertEqual(len(accounts), 1)
            self.assertEqual(accounts[0]["email"], "anil@example.com")

            fake_sb = FakeSupabaseClient()
            first = migrate_accounts(fake_sb, accounts)
            second = migrate_accounts(fake_sb, accounts)
            self.assertEqual(first["verified_users"], 1)
            self.assertEqual(second["verified_users"], 1)
            self.assertEqual(len(fake_sb.users_by_email), 1)
            uid = first["users"][0]["supabase_user_id"]
            loaded, _ = fake_sb.load_workspace(uid)
            self.assertEqual(count_workspace_entities(loaded), count_workspace_entities(workspace))
            self.assertTrue(loaded["familyMembers"][0]["photo"].startswith("/api/files/download?fileId="))


if __name__ == "__main__":
    unittest.main()
