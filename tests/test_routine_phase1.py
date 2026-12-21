import json
import os
import subprocess
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import server  # noqa: E402
import supabase_client as sb  # noqa: E402


class _FakeRoutineSupabase:
    def __init__(self):
        self.config = type("Cfg", (), {"configured": True})()
        self.events = []

    def list_dose_events(self, user_id, access_token="", missed_grace_minutes=120):
        out = []
        for ev in self.events:
            if ev.get("userId") != user_id:
                continue
            copy = dict(ev)
            copy["status"] = sb.compute_dose_status(copy, missed_grace_minutes=missed_grace_minutes)
            out.append(copy)
        return out

    def save_routine_doses(self, user_id, events, access_token=""):
        saved = []
        for ev in events:
            row = dict(ev)
            row["userId"] = user_id
            self.events.append(row)
            saved.append(dict(row))
        return saved

    def mark_dose_event(self, user_id, event_id, status, marked_at=None, snoozed_until=None, access_token=""):
        for ev in self.events:
            if ev.get("userId") == user_id and ev.get("id") == event_id:
                ev["status"] = status
                ev["markedAt"] = marked_at or ""
                ev["snoozedUntil"] = snoozed_until or ""
                return dict(ev)
        return None


class RoutinePhase1Tests(unittest.TestCase):
    def test_compute_dose_status_and_adherence_on_read(self):
        now = datetime(2026, 12, 21, 12, 0, tzinfo=timezone.utc)
        events = [
            {"id": "1", "scheduledAt": (now - timedelta(minutes=150)).isoformat(), "status": "due"},
            {"id": "2", "scheduledAt": (now - timedelta(minutes=60)).isoformat(), "status": "due"},
            {"id": "3", "scheduledAt": (now - timedelta(hours=3)).isoformat(), "status": "taken"},
            {
                "id": "4",
                "scheduledAt": (now - timedelta(hours=4)).isoformat(),
                "status": "snoozed",
                "snoozedUntil": (now - timedelta(minutes=30)).isoformat(),
            },
        ]
        self.assertEqual(sb.compute_dose_status(events[0], now_utc=now, missed_grace_minutes=120), "missed")
        self.assertEqual(sb.compute_dose_status(events[1], now_utc=now, missed_grace_minutes=120), "due")
        self.assertEqual(sb.compute_dose_status(events[2], now_utc=now, missed_grace_minutes=120), "taken")
        self.assertEqual(sb.compute_dose_status(events[3], now_utc=now, missed_grace_minutes=120), "snoozed")

        series = sb.build_adherence_series(events, days=7, now_utc=now, missed_grace_minutes=120)
        self.assertEqual(len(series), 7)
        today = series[-1]
        self.assertEqual(today["taken"], 1)
        self.assertEqual(today["missed"], 1)
        self.assertEqual(today["due"], 1)
        self.assertEqual(today["snoozed"], 1)

    def test_routine_routes_require_auth_and_csrf_and_reject_unconfirmed_medicines(self):
        fake_sb = _FakeRoutineSupabase()
        httpd = server.ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
        port = httpd.server_address[1]
        import threading
        import urllib.error
        import urllib.request

        thread = threading.Thread(target=httpd.serve_forever, daemon=True)
        thread.start()
        try:
            def call(method, path_url, payload=None, headers=None):
                body = json.dumps(payload).encode("utf-8") if payload is not None else None
                req = urllib.request.Request(
                    f"http://127.0.0.1:{port}{path_url}",
                    data=body,
                    method=method,
                    headers={"Content-Type": "application/json", **(headers or {})},
                )
                try:
                    with urllib.request.urlopen(req, timeout=5) as resp:
                        return resp.status, json.loads(resp.read().decode("utf-8"))
                except urllib.error.HTTPError as err:
                    return err.code, json.loads(err.read().decode("utf-8"))

            with patch.object(server, "SUPABASE_CLIENT", fake_sb):
                # 1) Unauthenticated GET / POST must return 401
                code_get, _ = call("GET", "/api/routine/doses")
                self.assertEqual(code_get, 401)
                code_create, _ = call("POST", "/api/routine/create", {"recordId": "R1"})
                self.assertEqual(code_create, 401)
                code_dose, _ = call("POST", "/api/routine/dose", {"eventId": "E1", "action": "taken"})
                self.assertEqual(code_dose, 401)

                # 2) Authenticated without CSRF -> 403
                sess = {"user": {"id": "user-1"}, "access_token": "tok-1"}
                with patch.object(server.Handler, "current_session", return_value=sess):
                    with patch.object(server.Handler, "require_csrf", return_value=False):
                        code_csrf, _ = call("POST", "/api/routine/create", {"recordId": "R1"})
                        self.assertEqual(code_csrf, 403)

                    # 3) Authenticated + CSRF, but medicine is unconfirmed or needsReview -> 400
                    with patch.object(server.Handler, "require_csrf", return_value=True):
                        code_unconf, body_unconf = call(
                            "POST",
                            "/api/routine/create",
                            {
                                "recordId": "REC-1",
                                "medicines": [
                                    {"name": "Metformin", "slots": ["morning"], "confirmed": False, "userVerified": True}
                                ],
                            },
                        )
                        self.assertEqual(code_unconf, 400)
                        self.assertIn("confirmed", body_unconf["error"].lower())

                        # 4) Valid confirmed medicine creates doses + preserves verbatim notes
                        doc_note = "Take right after breakfast; drink extra water"
                        pharm_note = "Do not split the tablet"
                        code_ok, created = call(
                            "POST",
                            "/api/routine/create",
                            {
                                "recordId": "REC-1",
                                "doctorSaid": doc_note,
                                "pharmacistSaid": pharm_note,
                                "tzOffsetMinutes": 330,
                                "medicines": [
                                    {
                                        "medicineIndex": 0,
                                        "name": "Metformin",
                                        "strength": "500 mg",
                                        "foodRule": "After food",
                                        "slots": ["morning", "night"],
                                        "durationDays": 3,
                                        "confirmed": True,
                                        "userVerified": True,
                                        "needsReview": False,
                                    }
                                ],
                            },
                        )
                        self.assertEqual(code_ok, 201)
                        self.assertEqual(created["doctorSaid"], doc_note)
                        self.assertEqual(created["pharmacistSaid"], pharm_note)
                        self.assertEqual(len(created["reminders"]), 2)
                        self.assertEqual(len(created["doseEvents"]), 6)

                        # 5) Mark dose taken and read GET /api/routine/doses
                        first_id = created["doseEvents"][0]["id"]
                        code_mark, marked = call("POST", "/api/routine/dose", {"eventId": first_id, "action": "taken"})
                        self.assertEqual(code_mark, 200)
                        self.assertEqual(marked["doseEvent"]["status"], "taken")

                        code_list, listed = call("GET", "/api/routine/doses")
                        self.assertEqual(code_list, 200)
                        self.assertEqual(len(listed["doseEvents"]), 6)
                        self.assertEqual(len(listed["adherence"]), 7)
        finally:
            httpd.shutdown()
            httpd.server_close()

    def test_migration_defines_dose_events_with_rls_and_verbatim_notes_columns(self):
        sql = (ROOT / "supabase" / "migrations" / "20261221000200_medicine_routine_and_dose_events.sql").read_text(encoding="utf-8")
        sql_low = sql.lower()
        self.assertIn("add column if not exists doctor_said text", sql_low)
        self.assertIn("add column if not exists pharmacist_said text", sql_low)
        self.assertIn("create table if not exists public.dose_events", sql_low)
        self.assertIn("enable row level security", sql_low)
        self.assertIn("dose_events_select_own", sql_low)
        self.assertNotIn("parcha", sql_low)
        self.assertNotIn("percha", sql_low)


if __name__ == "__main__":
    unittest.main()
