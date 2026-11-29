"""Focused tests for assistant_service, Supabase rolling-upgrade persistence, and /api/assistant."""
from __future__ import annotations

import json
import unittest
from datetime import datetime, timezone
from unittest.mock import patch

import assistant_service
import server
from supabase_client import SupabaseError
from tests.test_supabase_integration import FakeSupabaseClient, _FakeSocket, _TestableHandler


class AssistantServiceTests(unittest.TestCase):
    def setUp(self):
        self.workspace = {
            "lang": "en",
            "profile": {"name": "Ananya", "age": "34"},
            "familyMembers": [
                {
                    "id": "mom-1",
                    "relation": "mother",
                    "name": "Lakshmi",
                    "age": "62",
                    "records": [
                        {
                            "id": "rec-mom-1",
                            "title": "Mother Thyroid Panel",
                            "recordType": "Lab Report",
                            "patientName": "Lakshmi",
                            "date": "2026-11-20",
                            "facility": "City Diagnostics",
                            "summary": "TSH slightly elevated.",
                            "reviewRequired": False,
                            "medicinesConfirmed": True,
                            "medicines": [
                                {"name": "Thyronorm", "strength": "50 mcg", "userVerified": True, "needsReview": False},
                                {"name": "Illegible", "strength": "10 mg", "userVerified": False, "needsReview": True},
                            ],
                            "labTests": [
                                {"test": "TSH", "value": "6.2", "unit": "mIU/L", "referenceRange": "0.4-4.0", "status": "HIGH", "needsReview": False},
                                {"test": "Unclear", "value": "?", "needsReview": True},
                            ],
                            "selfCareTips": ["Take morning tablet on empty stomach"],
                        },
                        {
                            "id": "rec-mom-unreviewed",
                            "title": "Unreviewed Scan",
                            "recordType": "Diagnostic Report",
                            "date": "2026-11-28",
                            "summary": "SHOULD NOT LEAK",
                            "reviewRequired": True,
                        },
                    ],
                }
            ],
            "records": [],
            "appointments": [],
            "reminders": [],
        }
        self.context = {"page": "chat", "timezone": "Asia/Kolkata", "timezoneOffset": -330}

    def test_safe_record_excludes_unconfirmed_medicines_and_unreviewed_summary(self):
        mom_rec = self.workspace["familyMembers"][0]["records"][0]
        safe = assistant_service.safe_record(mom_rec)
        self.assertEqual([m["name"] for m in safe["medicines"]], ["Thyronorm"])
        self.assertEqual([t["test"] for t in safe["labTests"]], ["TSH"])

        unreviewed = self.workspace["familyMembers"][0]["records"][1]
        safe_unrev = assistant_service.safe_record(unreviewed)
        self.assertNotIn("summary", safe_unrev)
        self.assertTrue(safe_unrev["reviewRequired"])

    def test_compound_request_runs_all_actions_and_preserves_grounded_explanation(self):
        plan = {
            "reply": "",
            "replyLanguage": "te-IN",
            "question": "What time should the reminder fire?",
            "choices": [],
            "actions": [
                {"type": "show_record", "values": {"memberId": "mom-1", "target": "latest"}},
                {"type": "explain_record", "values": {"memberId": "mom-1", "target": "latest"}},
                {"type": "reminder", "values": {"kind": "medicine", "recordId": "rec-mom-1", "medicineIndex": 0}},
            ],
        }
        with patch.object(assistant_service, "local_now", return_value=datetime(2026, 11, 29, 10, 0, tzinfo=timezone.utc)):
            result = assistant_service.process_plan(
                plan,
                self.workspace,
                self.context,
                {},
                "Show my mother's latest report, explain it in Telugu, and remind me about her medicine.",
                lambda prompt: "మీ అమ్మగారి రిపోర్టులో TSH 6.2 గా ఉంది.",
            )
        self.assertEqual([a["type"] for a in result["actions"]], ["show_record", "explain_record", "prepare_draft"])
        self.assertEqual(result["actions"][2]["status"], "needs_details")
        self.assertIn("మీ అమ్మగారి రిపోర్టులో", result["explanation"])
        self.assertEqual(result["state"]["drafts"][0]["missing"], ["time"])
        self.assertEqual(result["errors"], [])

    def test_partial_followup_without_draft_id_merges_into_incomplete_draft(self):
        prev_state = {
            "replyLanguage": "en-IN",
            "drafts": [{"id": "d-appt", "type": "appointment", "values": {"date": "2026-12-05", "facility": "Apollo"}}],
        }
        plan = {
            "reply": "",
            "replyLanguage": "en-IN",
            "question": "",
            "actions": [{"type": "appointment", "values": {"time": "16:30"}}],
        }
        with patch.object(assistant_service, "local_now", return_value=datetime(2026, 11, 29, 10, 0, tzinfo=timezone.utc)):
            result = assistant_service.process_plan(plan, self.workspace, self.context, prev_state, "4:30 pm", lambda p: p)
        self.assertEqual(len(result["state"]["drafts"]), 1)
        draft = result["state"]["drafts"][0]
        self.assertEqual(draft["id"], "d-appt")
        self.assertEqual(draft["values"]["date"], "2026-12-05")
        self.assertEqual(draft["values"]["facility"], "Apollo")
        self.assertEqual(draft["values"]["time"], "16:30")
        self.assertEqual(draft["missing"], [])
        self.assertEqual(result["actions"][0]["status"], "needs_review")

    def test_validation_rejects_past_appointment_bad_age_and_unconfirmed_medicine(self):
        plan = {
            "reply": "",
            "replyLanguage": "en",
            "actions": [
                {"type": "appointment", "values": {"date": "2026-11-20", "time": "09:00"}},
                {"type": "profile", "values": {"changes": {"age": "199"}}},
                {"type": "reminder", "values": {"kind": "medicine", "recordId": "rec-mom-1", "medicineIndex": 1, "time": "08:00"}},
                {"type": "reminder", "values": {"kind": "care", "recordId": "rec-mom-1", "time": "08:00"}},
            ],
        }
        with patch.object(assistant_service, "local_now", return_value=datetime(2026, 11, 29, 10, 0, tzinfo=timezone.utc)):
            result = assistant_service.process_plan(plan, self.workspace, self.context, {}, "test", lambda p: p)
        drafts = result["state"]["drafts"]
        self.assertTrue(drafts[0]["issues"])
        self.assertTrue(drafts[1]["issues"])
        self.assertTrue(drafts[2]["issues"])
        self.assertEqual(drafts[3]["missing"], ["message"])

    def test_cancel_draft_clears_only_drafts(self):
        prev_state = {"drafts": [{"id": "d1", "type": "appointment", "values": {"date": "2026-12-05"}}]}
        plan = {"reply": "Discarded.", "replyLanguage": "en", "actions": [{"type": "cancel_draft", "draftId": "d1", "values": {}}]}
        result = assistant_service.process_plan(plan, self.workspace, self.context, prev_state, "cancel", lambda p: p)
        self.assertEqual(result["state"]["drafts"], [])
        self.assertEqual(result["actions"][0]["status"], "draft_cancelled")

    def test_guide_action_validates_guide_id_and_profile_field(self):
        plan = {
            "reply": "Follow the highlighted button.",
            "replyLanguage": "en-IN",
            "actions": [
                {"type": "guide", "values": {"guideId": "openHealthQr"}},
                {"type": "guide", "values": {"guideId": "editProfileField", "field": "name"}},
                {"type": "guide", "values": {"guideId": "unknownGuide"}},
            ],
        }
        result = assistant_service.process_plan(plan, self.workspace, self.context, {}, "find my QR", lambda p: p)
        self.assertEqual(
            [(a["type"], a["values"].get("guideId")) for a in result["actions"]],
            [("guide", "openHealthQr"), ("guide", "editProfileField")],
        )
        self.assertEqual(len(result["errors"]), 1)


class AssistantHttpIntegrationTests(unittest.TestCase):
    def setUp(self):
        self.fake = FakeSupabaseClient()
        self.orig_client = server.SUPABASE_CLIENT
        server.SUPABASE_CLIENT = self.fake
        self.base = "http://127.0.0.1:8000"

    def tearDown(self):
        server.SUPABASE_CLIENT = self.orig_client

    def _req(self, path: str, body: dict, headers: dict | None = None):
        raw_body = json.dumps(body).encode("utf-8")
        hdrs = {
            "Host": "127.0.0.1:8000",
            "Origin": self.base,
            "Content-Type": "application/json",
            "Content-Length": str(len(raw_body)),
        }
        if headers:
            hdrs.update(headers)
        head = f"POST {path} HTTP/1.1\r\n" + "".join(f"{k}: {v}\r\n" for k, v in hdrs.items()) + "\r\n"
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
        handler.do_POST()
        raw_resp = sock._wfile.getvalue()
        header_bytes, _, resp_body = raw_resp.partition(b"\r\n\r\n")
        status_code = int(header_bytes.decode("latin1").split("\r\n")[0].split(" ", 2)[1])
        return status_code, json.loads(resp_body.decode("utf-8"))

    def test_guest_assistant_and_report_phase(self):
        plan = {
            "reply": "",
            "replyLanguage": "en-IN",
            "question": "",
            "actions": [{"type": "navigate", "values": {"page": "appointments"}}],
        }
        with patch.object(server, "call_planner", return_value=plan):
            status, payload = self._req(
                "/api/assistant",
                {
                    "guest": True,
                    "conversationId": "c1",
                    "message": "open appointments",
                    "workspace": {"lang": "en", "chats": [{"id": "c1", "msgs": []}]},
                    "context": {"page": "chat", "timezone": "Asia/Kolkata", "timezoneOffset": -330},
                },
            )
        self.assertEqual(status, 200)
        self.assertTrue(payload["success"])
        self.assertEqual(payload["actions"][0]["type"], "navigate")

        with patch.object(server, "call_chat_provider", return_value="Appointments page is open."):
            status2, report = self._req(
                "/api/assistant",
                {
                    "guest": True,
                    "phase": "report",
                    "message": "open appointments",
                    "replyLanguage": "en-IN",
                    "outcomes": [{"action": "navigate", "status": "opened", "message": "Opened appointments."}],
                },
            )
        self.assertEqual(status2, 200)
        self.assertEqual(report["reply"], "Appointments page is open.")

    def test_authenticated_account_mismatch_returns_409(self):
        user = self.fake.sign_up("a@example.com", "secret12", "UserA")["user"]
        token = f"access_{user['id']}"
        status, payload = self._req(
            "/api/assistant",
            {"guest": False, "accountId": "different-user-id", "message": "hi"},
            headers={"Authorization": f"Bearer {token}"},
        )
        self.assertEqual(status, 409)
        self.assertIn("changed", payload["error"].lower())

    def test_rolling_upgrade_drops_missing_optional_columns_only(self):
        calls = []

        def fake_upsert(table, rows, conflict, **kwargs):
            calls.append(rows)
            if len(calls) == 1:
                raise SupabaseError("Could not find the 'reminder_minutes' column of 'appointments'", status_code=400, code="PGRST204")
            return rows

        with patch.object(self.fake, "_rest_upsert", side_effect=fake_upsert):
            res = self.fake._upsert_workspace_rows(
                "appointments",
                [{"user_id": "u1", "id": "a1", "reminder_minutes": 60, "reminder_fired_at": ""}],
                ("reminder_minutes", "reminder_fired_at"),
            )
        self.assertEqual(len(calls), 2)
        self.assertNotIn("reminder_minutes", res[0])


if __name__ == "__main__":
    unittest.main()
