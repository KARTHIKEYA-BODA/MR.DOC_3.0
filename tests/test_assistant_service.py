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
    def test_report_upload_demo_answers_in_chat_without_launching_guide(self):
        with patch.object(server, "call_planner") as planner:
            status, result = self._req("/api/assistant", {
                "guest": True,
                "message": "tell me a demo how you will handle the upload workflow of my reports",
            })
        planner.assert_not_called()
        self.assertEqual(status, 200)
        self.assertEqual(result["actions"], [])
        self.assertIn("blood test report", result["reply"])
        self.assertIn("compare with the original", result["reply"])

    def test_upload_demo_fast_path_leaves_action_requests_to_the_planner(self):
        for message in (
            "Where is the upload button for my reports?",
            "Show me a demo of uploading a report and then open Medical Records",
            "Show me a demo of uploading a report on screen",
        ):
            with self.subTest(message=message):
                self.assertIsNone(assistant_service.report_upload_demo_plan(message))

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

    def test_active_sample_context_and_active_medicine_recency(self):
        captured = {}

        def fake_planner(prompt, **kwargs):
            captured["prompt"] = prompt
            return {"reply": "Looking at **Sample prescription**: injury on **right foot sole**.", "replyLanguage": "en", "actions": []}

        workspace = {
            "lang": "en",
            "chats": [{"id": "c1", "msgs": []}],
            "records": [
                {
                    "id": "rec-old",
                    "title": "Old Antibiotic",
                    "date": "2024-01-10",
                    "medicinesConfirmed": True,
                    "medicines": [{"name": "OldMed", "strength": "500 mg", "duration": "5 days", "userVerified": True}],
                },
                {
                    "id": "rec-new",
                    "title": "Current Care",
                    "date": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
                    "medicinesConfirmed": True,
                    "medicines": [{"name": "NewMed", "strength": "10 mg", "timing": "Morning", "duration": "7 days", "userVerified": True}],
                },
            ],
        }
        with patch.object(server, "call_planner", side_effect=fake_planner):
            status, payload = self._req(
                "/api/assistant",
                {
                    "guest": True,
                    "conversationId": "c1",
                    "message": "Where did the injury happen and what medicines today?",
                    "workspace": workspace,
                    "context": {
                        "page": "prescription-demo",
                        "timezone": "Asia/Kolkata",
                        "timezoneOffset": -330,
                        "activeSamplePrescription": {
                            "title": "Sample prescription for Ram",
                            "summary": "Shallow cut on the right foot sole.",
                            "sections": [["The visit", "Stepped on sharp blade."]],
                        },
                    },
                },
            )
        self.assertEqual(status, 200)
        self.assertTrue(payload["success"])
        self.assertIn("activeSamplePrescription", captured["prompt"])
        self.assertIn("Shallow cut on the right foot sole.", captured["prompt"])
        # Active record comes before older completed record and includes timing
        self.assertLess(captured["prompt"].index("rec-new"), captured["prompt"].index("rec-old"))
        self.assertIn('"recency": "active_or_recent"', captured["prompt"])
        self.assertIn('"recency": "older_completed"', captured["prompt"])
        self.assertIn('"timing": "Morning"', captured["prompt"])

    def test_call_planner_uses_fallback_chat_when_tool_calls_fail(self):
        plan = assistant_service.call_planner(
            "What is my name?",
            fallback_chat=lambda _prompt: "Your name is **Karthikeya Boda**.",
        )
        self.assertEqual(plan["actions"], [])
        self.assertIn("Karthikeya Boda", plan["reply"])

    # ------------------------------------------------------------------
    # Multi-key Gemini failover tests
    # ------------------------------------------------------------------

    def test_parse_gemini_keys_single(self):
        """Single GEMINI_API_KEY is parsed into a one-element list."""
        with patch.dict("os.environ", {"GEMINI_API_KEY": "key-A", "GEMINI_API_KEY_2": "", "GEMINI_API_KEY_3": "", "GEMINI_API_KEY_FALLBACK": "", "GEMINI_API_KEYS": ""}, clear=False):
            keys = server._parse_gemini_keys()
        self.assertEqual(keys, ["key-A"])

    def test_parse_gemini_keys_comma_separated(self):
        """Comma-separated value in GEMINI_API_KEY is split into multiple keys."""
        with patch.dict("os.environ", {"GEMINI_API_KEY": "key-A,key-B", "GEMINI_API_KEY_2": "", "GEMINI_API_KEY_3": "", "GEMINI_API_KEY_FALLBACK": "", "GEMINI_API_KEYS": ""}, clear=False):
            keys = server._parse_gemini_keys()
        self.assertEqual(keys, ["key-A", "key-B"])

    def test_parse_gemini_keys_deduplication(self):
        """Duplicate keys across env vars are removed."""
        with patch.dict("os.environ", {"GEMINI_API_KEY": "key-A", "GEMINI_API_KEY_2": "key-B", "GEMINI_API_KEY_3": "key-A", "GEMINI_API_KEY_FALLBACK": "key-B", "GEMINI_API_KEYS": "key-C"}, clear=False):
            keys = server._parse_gemini_keys()
        self.assertEqual(keys, ["key-A", "key-B", "key-C"])

    def test_parse_gemini_keys_empty(self):
        """No env vars → empty list."""
        with patch.dict("os.environ", {"GEMINI_API_KEY": "", "GEMINI_API_KEY_2": "", "GEMINI_API_KEY_3": "", "GEMINI_API_KEY_FALLBACK": "", "GEMINI_API_KEYS": ""}, clear=False):
            keys = server._parse_gemini_keys()
        self.assertEqual(keys, [])

    def test_call_gemini_fails_over_to_second_key(self):
        """call_gemini tries Key#2 when Key#1 raises HTTP 429."""
        import urllib.error

        call_count = {"n": 0}

        def fake_urlopen(req, timeout=None):
            call_count["n"] += 1
            # First call (Key#1) → 429
            if call_count["n"] == 1:
                raise urllib.error.HTTPError(req.full_url, 429, "Too Many Requests", {}, None)
            # Second call (Key#2) → success
            import io
            body = json.dumps({
                "candidates": [{
                    "content": {"parts": [{"text": "Hello from Key#2"}]}
                }]
            }).encode()
            resp = unittest.mock.MagicMock()
            resp.__enter__ = lambda s: s
            resp.__exit__ = MagicMock(return_value=False)
            resp.read = lambda: body
            return resp

        from unittest.mock import MagicMock
        with patch.object(server, "GEMINI_KEYS", ["key-X", "key-Y"]):
            with patch.object(server, "GEMINI_KEY", "key-X"):
                with patch("urllib.request.urlopen", side_effect=fake_urlopen):
                    result = server.call_gemini("test prompt")
        self.assertEqual(result, "Hello from Key#2")
        self.assertEqual(call_count["n"], 2)

    def test_call_planner_fails_over_to_second_gemini_key(self):
        """call_planner rotates to Key#2 when Key#1 returns HTTP 429 on the same model."""
        import urllib.error

        call_count = {"n": 0}
        good_plan = {"actions": [], "reply": "OK from Key#2", "replyLanguage": "en"}

        def fake_urlopen(req, timeout=None):
            call_count["n"] += 1
            if call_count["n"] == 1:
                raise urllib.error.HTTPError(req.full_url, 429, "Too Many Requests", {}, None)
            import io
            body = json.dumps({
                "candidates": [{
                    "content": {"parts": [{
                        "functionCall": {
                            "name": "plan_assistant_turn",
                            "args": good_plan
                        }
                    }]}
                }]
            }).encode()
            resp = unittest.mock.MagicMock()
            resp.__enter__ = lambda s: s
            resp.__exit__ = unittest.mock.MagicMock(return_value=False)
            resp.read = lambda n=None: body
            return resp

        with patch("urllib.request.urlopen", side_effect=fake_urlopen):
            result = assistant_service.call_planner(
                "test",
                gemini_key="key-1",
                gemini_keys=("key-2",),
                gemini_models=("gemini-flash-lite-latest",),
            )
        self.assertEqual(result["reply"], "OK from Key#2")
        self.assertEqual(call_count["n"], 2)

    def test_process_plan_sanitizes_ui_cards_and_drops_unknown_types(self):
        workspace = {"lang": "en", "profile": {"name": "Ananya"}, "records": [], "familyMembers": [], "appointments": [], "reminders": []}
        plan = {
            "reply": "Here are your active medicines.",
            "replyLanguage": "en-IN",
            "actions": [],
            "uiCards": [
                {"type": "unknown_widget", "title": "Bad"},
                {"type": "medicines", "title": "Today's medicines", "recordId": "prescription-demo", "items": [
                    {"name": "Amoxiclav", "strength": "625 mg", "schedule": "1-0-1", "timing": "After food", "duration": "5 days", "needsReview": False},
                ]},
                {"type": "quick_actions", "actions": [
                    {"label": "Open report", "kind": "open_record", "target": "prescription-demo"},
                    {"label": "Bad script", "kind": "eval_js", "value": "alert(1)"},
                ]},
            ],
        }
        result = assistant_service.process_plan(plan, workspace, {}, {}, "what medicines today?", lambda p: p)
        self.assertEqual([c["type"] for c in result["uiCards"]], ["medicines", "quick_actions"])
        self.assertEqual(result["uiCards"][0]["items"][0]["name"], "Amoxiclav")
        self.assertEqual(len(result["uiCards"][1]["actions"]), 1)
        self.assertEqual(result["uiCards"][1]["actions"][0]["kind"], "open_record")

    def test_process_plan_auto_attaches_appointment_ui_card(self):
        workspace = {"lang": "en", "profile": {"name": "Ananya"}, "records": [], "familyMembers": [], "appointments": [], "reminders": []}
        plan = {
            "reply": "I've prepared your appointment draft.",
            "replyLanguage": "en-IN",
            "actions": [{
                "type": "appointment",
                "values": {"date": "2026-12-01", "time": "16:00", "facility": "Apollo", "clinician": "General physician"},
            }],
        }
        result = assistant_service.process_plan(plan, workspace, {}, {}, "Book Apollo tomorrow at 4 pm", lambda p: p)
        appt_cards = [c for c in result["uiCards"] if c["type"] == "appointment"]
        self.assertEqual(len(appt_cards), 1)
        self.assertEqual(appt_cards[0]["facility"], "Apollo")
        self.assertEqual(appt_cards[0]["time"], "16:00")
        self.assertTrue(appt_cards[0]["draftId"])

    def test_all_backend_guide_ids_registered_in_frontend(self):
        from pathlib import Path
        registry_text = (Path(__file__).resolve().parent.parent / "guides-registry.js").read_text(encoding="utf-8")
        for guide_id in assistant_service.GUIDE_IDS:
            # editProfileField is dynamically resolved in app.js via prepareProfileFieldGuide()
            if guide_id == "editProfileField":
                continue
            self.assertIn(f"{guide_id}:", registry_text, f"Missing {guide_id} in guides-registry.js")

    def test_guide_preserves_custom_step_prompts_and_mic_handoff(self):
        workspace = {"lang": "en", "profile": {"name": "Ananya"}, "records": [], "familyMembers": [], "appointments": [], "reminders": []}
        plan = {
            "reply": "As you wish, I'll show you where to upload your medical records.",
            "replyLanguage": "en-IN",
            "actions": [{
                "type": "guide",
                "values": {
                    "guideId": "uploadRecord",
                    "stepPrompts": [
                        "First open Medical Records here.",
                        "Click this button and select what you want to upload.",
                    ],
                    "micHandoff": "Tell me what else you want to check using your voice.",
                },
            }],
        }
        result = assistant_service.process_plan(plan, workspace, {}, {}, "where do I upload my health records?", lambda p: p)
        self.assertEqual(result["errors"], [])
        self.assertEqual(result["actions"][0]["values"]["guideId"], "uploadRecord")
        self.assertEqual(len(result["actions"][0]["values"]["stepPrompts"]), 2)
        self.assertIn("voice", result["actions"][0]["values"]["micHandoff"])

    def test_settings_normalization_dark_mode_and_voice_prefs(self):
        workspace = {"lang": "en", "profile": {"name": "Ananya"}, "records": [], "familyMembers": [], "appointments": [], "reminders": []}
        plan = {
            "reply": "Switched to dark mode and calm voice.",
            "replyLanguage": "en-IN",
            "actions": [
                {"type": "settings", "values": {"setting": "darkMode", "enabled": True}},
                {"type": "settings", "values": {"setting": "language", "value": "Hindi"}},
                {"type": "settings", "values": {"setting": "voiceStyle", "value": "calm"}},
            ],
        }
        result = assistant_service.process_plan(plan, workspace, {}, {}, "turn on dark mode and hindi and calm voice", lambda p: p)
        self.assertEqual(result["errors"], [])
        self.assertEqual(result["actions"][0]["values"], {"setting": "theme", "enabled": True, "value": "dark"})
        self.assertEqual(result["actions"][1]["values"], {"setting": "language", "value": "hi"})
        self.assertEqual(result["actions"][2]["values"], {"setting": "voiceStyle", "value": "calm"})

    def test_send_appointment_email_mailto_fallback_and_smtp(self):
        with patch.dict("os.environ", {"SMTP_USER": "", "SMTP_PASS": "", "SMTP_HOST": ""}, clear=False):
            fallback = server.send_appointment_email({
                "appointmentId": "appt-123",
                "clinicEmail": "desk@apollohospitals.com",
                "date": "2026-12-01",
                "time": "16:00",
                "facility": "Apollo Hospital",
                "patientName": "Karthikeya",
            })
        self.assertEqual(fallback["mode"], "mailto_fallback")
        self.assertIn("mailto:desk%40apollohospitals.com", fallback["mailtoUrl"])
        self.assertIn("MRDOC-APPT-123", fallback["subject"])

        with patch.dict("os.environ", {"SMTP_USER": "me@gmail.com", "SMTP_PASS": "app-pass", "SMTP_HOST": "smtp.gmail.com", "SMTP_PORT": "587"}, clear=False):
            with patch("smtplib.SMTP") as mock_smtp:
                smtp_res = server.send_appointment_email({
                    "appointmentId": "appt-456",
                    "clinicEmail": "desk@apollohospitals.com",
                    "date": "2026-12-01",
                    "time": "16:00",
                    "facility": "Apollo Hospital",
                    "patientName": "Karthikeya",
                })
        self.assertEqual(smtp_res["mode"], "smtp")
        mock_smtp.return_value.__enter__.return_value.send_message.assert_called_once()

    def test_parse_appointment_reply_email_extracts_booked_time_and_date(self):
        ref = datetime(2026, 11, 30, 10, 0, tzinfo=timezone.utc)
        parsed = server.parse_appointment_reply_email(
            "Re: Appointment Request [MRDOC-APPT-123]",
            "Hello, your appointment is booked tomorrow at 5pm with Dr. Rao.",
            ref_date=ref,
        )
        self.assertIsNotNone(parsed)
        self.assertEqual(parsed["status"], "confirmed")
        self.assertEqual(parsed["date"], "2026-12-01")
        self.assertEqual(parsed["time"], "17:00")

    def test_voice_lang_propagates_while_ui_stays_english(self):
        workspace = {"lang": "en", "voiceLang": "te", "profile": {"name": "Ananya"}, "records": [], "familyMembers": [], "appointments": [], "reminders": []}
        context = {"page": "chat", "voiceLang": "te", "timezone": "Asia/Kolkata", "timezoneOffset": -330}
        prompt = assistant_service.build_prompt("hello", workspace, context, {}, [])
        self.assertIn('"uiLanguage": "en"', prompt)
        self.assertIn('"voiceLanguage": "te"', prompt)
        res = assistant_service.process_plan({"reply": "నమస్కారం!", "replyLanguage": "", "actions": []}, workspace, context, {}, "hello", lambda p: p)
        self.assertEqual(res["replyLanguage"], "te")

    def test_normalize_record_preserves_weight_metrics_and_followup(self):
        rec = server.normalize_record({
            "recordType": "Prescription",
            "title": "District Hospital OP Prescription",
            "patientName": "Ramulu Boda",
            "patientWeight": "58 kg",
            "vitalsOrMetrics": "eGFR: 28",
            "followUp": "Review after 2 weeks",
            "summary": "Prescription summary.",
        })
        self.assertEqual(rec["patientWeight"], "58 kg")
        self.assertEqual(rec["vitalsOrMetrics"], "eGFR: 28")
        self.assertEqual(rec["followUp"], "Review after 2 weeks")

    def test_appointment_email_endpoints_allowed_and_lightweight_ui_prompt_skips_phi(self):
        status, payload = self._req("/api/appointments/check-email-replies", {"appointments": []})
        self.assertEqual(status, 200)
        self.assertTrue(payload["success"])
        workspace = {
            "lang": "en",
            "profile": {"name": "Hidden Patient"},
            "records": [{"id": "rec-secret", "title": "Lab", "summary": "Secret medical text", "medicines": []}],
        }
        prompt = assistant_service.build_prompt("How do I open dark mode?", workspace, {"page": "chat"}, {}, [])
        self.assertNotIn("Hidden Patient", prompt)
        self.assertNotIn("rec-secret", prompt)

    def test_save_workspace_rejects_stale_expected_updated_at(self):
        from supabase_client import SupabaseClient, SupabaseConfig, SupabaseError

        client = SupabaseClient(SupabaseConfig(url="https://example.supabase.co", publishable_key="k", secret_key="s", public_url="http://localhost:8000"))
        with patch.object(client, "_rest_select", return_value=[{"updated_at": "2026-12-02T12:00:00+00:00"}]):
            with self.assertRaises(SupabaseError) as ctx:
                client.save_workspace("u1", {}, access_token="tok", expected_updated_at="2026-12-02T10:00:00+00:00")
            self.assertEqual(ctx.exception.status_code, 409)

    def test_assistant_stream_endpoint_emits_sse_chunks_for_clinical_questions(self):
        def fake_stream(prompt, on_chunk, **kwargs):
            on_chunk("Rest and ")
            on_chunk("stay hydrated.")
            return "Rest and stay hydrated."

        raw_body = json.dumps({"guest": True, "conversationId": "c1", "message": "I have a mild headache", "workspace": {"lang": "en"}}).encode("utf-8")
        head = (
            f"POST /api/assistant/stream HTTP/1.1\r\n"
            f"Host: 127.0.0.1:8000\r\n"
            f"Origin: {self.base}\r\n"
            f"Content-Type: application/json\r\n"
            f"Content-Length: {len(raw_body)}\r\n\r\n"
        ).encode("utf-8")
        sock = _FakeSocket(head + raw_body)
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
        with patch.object(server, "stream_gemini_sse", side_effect=fake_stream):
            handler.do_POST()
        raw_resp = sock._wfile.getvalue().decode("utf-8", errors="replace")
        header_text, _, sse_text = raw_resp.partition("\r\n\r\n")
        self.assertIn("200 OK", header_text)
        self.assertIn("text/event-stream", header_text)
        self.assertIn("event: chunk", sse_text)
        self.assertIn("Rest and ", sse_text)
        self.assertIn("event: done", sse_text)
        self.assertIn("Rest and stay hydrated.", sse_text)

    def test_dynamic_ui_control_guide_validation_and_dead_chip_filtering(self):
        workspace = {"lang": "en", "profile": {}, "records": [], "familyMembers": [], "appointments": [], "reminders": []}
        context = {
            "uiControls": [
                {"id": "settings-replay-intro", "label": "Replay intro · Welcome intro", "container": "settings", "page": "", "destructive": False},
                {"id": "settings-clear-data", "label": "Clear all data · Clear saved data", "container": "settings", "page": "", "destructive": True},
            ]
        }
        plan = {
            "reply": "I can show you Replay intro in Settings.",
            "replyLanguage": "en-IN",
            "actions": [
                {"type": "guide", "values": {"targetId": "settings-replay-intro"}},
                {"type": "guide", "values": {"targetId": "nonexistent-fake-button"}},
            ],
            "uiCards": [{
                "type": "quick_actions",
                "actions": [
                    {"label": "Replay intro", "kind": "guide", "target": "settings-replay-intro"},
                    {"label": "Fake target", "kind": "guide", "target": "nonexistent-fake-button"},
                    {"label": "Open Settings", "kind": "navigate", "target": "settings"},
                    {"label": "Dead page", "kind": "navigate", "target": "ambulance_dispatch"},
                ],
            }],
        }
        result = assistant_service.process_plan(plan, workspace, context, {}, "where do I replay the intro?", lambda p: p)
        self.assertEqual(len(result["actions"]), 1)
        self.assertEqual(result["actions"][0]["values"]["targetId"], "settings-replay-intro")
        self.assertEqual(result["actions"][0]["values"]["container"], "settings")
        self.assertEqual(result["actions"][0]["values"]["destructive"], False)
        self.assertEqual(len(result["errors"]), 1)
        qa_targets = [qa["target"] for qa in result["uiCards"][0]["actions"]]
        self.assertEqual(qa_targets, ["settings-replay-intro", "settings"])

    def test_watch_vitals_included_in_stream_and_planner_prompts(self):
        self.assertIn("watch", assistant_service.PAGES)
        workspace = {
            "lang": "en",
            "profile": {"name": "Sathwik"},
            "records": [],
            "familyMembers": [],
            "appointments": [],
            "reminders": [],
            "watchConnected": True,
            "watchData": {
                "syncedAt": "2026-12-12T06:00:00Z",
                "sources": ["Samsung Health"],
                "heartRate": {"bpm": 74, "minBpm": 56, "maxBpm": 96},
                "steps": {"count": 6420, "date": "2026-12-12"},
                "spo2": {"percent": 98},
                "sleep": {"minutes": 444, "stages": {"deep": 90, "rem": 105, "light": 249}},
            },
        }
        stream_prompt = assistant_service.build_stream_prompt(
            "How is my heart rate and sleep today?",
            workspace,
            {"voiceLang": "en"},
            [],
        )
        self.assertIn("watchVitals", stream_prompt)
        self.assertIn("Samsung Health", stream_prompt)
        self.assertIn("6420", stream_prompt)

        full_prompt = assistant_service.build_prompt(
            "Summarize my watch steps and SpO2",
            workspace,
            {"page": "watch", "voiceLang": "en"},
            {},
            [],
        )
        self.assertIn("watchVitals", full_prompt)
        self.assertIn('"percent": 98', full_prompt)


if __name__ == "__main__":
    unittest.main()
