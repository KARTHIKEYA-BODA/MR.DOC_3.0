import json
import sys
import threading
import unittest
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import server  # noqa: E402
import supabase_client as sb  # noqa: E402


class _FakeIdempotentDoseSupabase(sb.SupabaseClient):
    """Uses the real mark_dose_event earliest-timestamp merge logic over in-memory REST calls."""

    def __init__(self):
        super().__init__(sb.SupabaseConfig(url="https://example.supabase.co", publishable_key="pub", secret_key="sec", public_url="http://localhost:8000"))
        self.rows = {
            "dose-1": {
                "user_id": "u-sync",
                "id": "dose-1",
                "record_id": "REC-1",
                "reminder_id": "rem-1",
                "family_member_id": "",
                "medicine_name": "Metformin",
                "strength": "500 mg",
                "food_rule": "After food",
                "slot_label": "morning",
                "scheduled_at": "2026-12-21T08:00:00+00:00",
                "status": "due",
                "marked_at": None,
                "snoozed_until": None,
            }
        }

    def _rest_select(self, table, filters, **kwargs):
        if table != "dose_events":
            return []
        eid = str(filters.get("id", "")).replace("eq.", "")
        uid = str(filters.get("user_id", "")).replace("eq.", "")
        row = self.rows.get(eid)
        return [dict(row)] if row and row["user_id"] == uid else []

    def _request(self, method, path_url, body=None, **kwargs):
        if method == "PATCH" and path_url.startswith("/rest/v1/dose_events?"):
            row = self.rows["dose-1"]
            row.update(body or {})
            return [dict(row)]
        return []


class RoutinePhase4Tests(unittest.TestCase):
    def test_idempotent_taken_sync_keeps_earliest_timestamp(self):
        fake = _FakeIdempotentDoseSupabase()

        # First offline queue flush arrives with 08:15
        first = fake.mark_dose_event("u-sync", "dose-1", "taken", marked_at="2026-12-21T08:15:00+00:00")
        self.assertEqual(first["status"], "taken")
        self.assertFalse(first["keptEarliestTaken"])
        self.assertEqual(first["markedAt"], "2026-12-21T08:15:00+00:00")

        # Duplicate / later device flush at 08:40 must keep the EARLIEST (08:15)
        second = fake.mark_dose_event("u-sync", "dose-1", "taken", marked_at="2026-12-21T08:40:00+00:00")
        self.assertEqual(second["status"], "taken")
        self.assertTrue(second["keptEarliestTaken"])
        self.assertEqual(second["markedAt"], "2026-12-21T08:15:00+00:00")

        # Earlier offline mark at 08:05 arriving later after reconnect wins because it is earlier
        earlier = fake.mark_dose_event("u-sync", "dose-1", "taken", marked_at="2026-12-21T08:05:00+00:00")
        self.assertFalse(earlier["keptEarliestTaken"])
        self.assertEqual(earlier["markedAt"], "2026-12-21T08:05:00+00:00")

    def test_dose_endpoint_accepts_offline_marked_at_idempotently(self):
        fake = _FakeIdempotentDoseSupabase()
        httpd = server.ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
        port = httpd.server_address[1]
        thread = threading.Thread(target=httpd.serve_forever, daemon=True)
        thread.start()
        try:
            def post_dose(payload):
                req = urllib.request.Request(
                    f"http://127.0.0.1:{port}/api/routine/dose",
                    data=json.dumps(payload).encode("utf-8"),
                    method="POST",
                    headers={"Content-Type": "application/json"},
                )
                with urllib.request.urlopen(req, timeout=5) as resp:
                    return resp.status, json.loads(resp.read().decode("utf-8"))

            sess = {"user": {"id": "u-sync"}, "access_token": "tok-sync"}
            with patch.object(server, "SUPABASE_CLIENT", fake), \
                 patch.object(server.Handler, "current_session", return_value=sess), \
                 patch.object(server.Handler, "require_csrf", return_value=True):
                c1, b1 = post_dose({"eventId": "dose-1", "action": "taken", "markedAt": "2026-12-21T08:10:00+00:00"})
                c2, b2 = post_dose({"eventId": "dose-1", "action": "taken", "markedAt": "2026-12-21T08:25:00+00:00"})
                self.assertEqual(c1, 200)
                self.assertEqual(c2, 200)
                self.assertEqual(b1["doseEvent"]["markedAt"], "2026-12-21T08:10:00+00:00")
                self.assertEqual(b2["doseEvent"]["markedAt"], "2026-12-21T08:10:00+00:00")
                self.assertTrue(b2["doseEvent"]["keptEarliestTaken"])
        finally:
            httpd.shutdown()
            httpd.server_close()


if __name__ == "__main__":
    unittest.main()
