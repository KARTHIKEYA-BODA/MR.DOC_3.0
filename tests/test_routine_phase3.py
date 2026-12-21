import json
import sys
import threading
import unittest
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import assistant_service as asst  # noqa: E402
import server  # noqa: E402
import supabase_client as sb  # noqa: E402


class _RlsSimulatedSupabase:
    """In-memory PostgREST simulator enforcing the exact Phase 3 PostgreSQL RLS predicates."""

    def __init__(self):
        self.config = type("Cfg", (), {"configured": True})()
        self.groups = []
        self.memberships = []
        self.invites = []
        self.dose_events = []
        self.medical_records = []
        self.chat_messages = []

    def _shares_active_group(self, viewer_uid: str, target_uid: str) -> bool:
        viewer_groups = {m["group_id"] for m in self.memberships if m["user_id"] == viewer_uid and m.get("revoked_at") is None}
        target_groups = {m["group_id"] for m in self.memberships if m["user_id"] == target_uid and m.get("revoked_at") is None}
        return bool(viewer_groups & target_groups)

    def rls_select(self, viewer_uid: str, table: str) -> list[dict]:
        """Simulate Supabase `for select to authenticated` RLS enforcement."""
        if table in ("medical_records", "chat_messages", "uploaded_files"):
            rows = self.medical_records if table == "medical_records" else self.chat_messages
            return [dict(r) for r in rows if r["user_id"] == viewer_uid]
        if table == "dose_events":
            return [
                dict(r)
                for r in self.dose_events
                if r["user_id"] == viewer_uid or self._shares_active_group(viewer_uid, r["user_id"])
            ]
        if table == "family_dose_feed":
            active_names = {
                m["user_id"]: (m.get("display_name") or "Family member")
                for m in self.memberships
                if m.get("revoked_at") is None and self._shares_active_group(viewer_uid, m["user_id"])
            }
            return [
                {
                    "id": r["id"],
                    "user_id": r["user_id"],
                    "display_name": active_names[r["user_id"]],
                    "medicine_name": r["medicine_name"],
                    "slot_label": r["slot_label"],
                    "scheduled_at": r["scheduled_at"],
                    "status": r["status"],
                }
                for r in self.dose_events
                if r["user_id"] in active_names
            ]
        return []

    def create_family_invite(self, owner_user_id: str, *, display_name: str = "", group_name: str = "My Family", access_token=None):
        group = next((g for g in self.groups if g["owner_user_id"] == owner_user_id), None)
        if not group:
            group = {"id": f"grp-{len(self.groups) + 1}", "owner_user_id": owner_user_id, "name": group_name}
            self.groups.append(group)
            self.memberships.append({
                "group_id": group["id"],
                "user_id": owner_user_id,
                "display_name": display_name or "Owner",
                "role": "owner",
                "care_role": "owner",
                "revoked_at": None,
            })
        code = sb.SupabaseClient.generate_family_invite_code()
        code_hash = sb.SupabaseClient.hash_family_invite_code(code)
        expires = (datetime.now(timezone.utc) + timedelta(hours=24)).isoformat()
        self.invites.append({
            "id": f"inv-{len(self.invites) + 1}",
            "group_id": group["id"],
            "created_by": owner_user_id,
            "code_hash": code_hash,
            "expires_at": expires,
            "used_at": None,
            "used_by": None,
            "revoked_at": None,
        })
        return {"inviteId": self.invites[-1]["id"], "groupId": group["id"], "inviteCode": code, "expiresAt": expires}

    def redeem_family_invite(self, user_id: str, code: str, *, display_name: str = "", care_role: str = "adult"):
        code_hash = sb.SupabaseClient.hash_family_invite_code(code)
        inv = next((i for i in self.invites if i["code_hash"] == code_hash), None)
        if not inv:
            raise sb.SupabaseError("Invalid invite.", status_code=404)
        if inv.get("used_at"):
            raise sb.SupabaseError("Invite already used.", status_code=409)
        if datetime.fromisoformat(inv["expires_at"]) <= datetime.now(timezone.utc):
            raise sb.SupabaseError("Invite expired.", status_code=410)
        inv["used_at"] = datetime.now(timezone.utc).isoformat()
        inv["used_by"] = user_id
        self.memberships = [m for m in self.memberships if not (m["group_id"] == inv["group_id"] and m["user_id"] == user_id)]
        self.memberships.append({
            "group_id": inv["group_id"],
            "user_id": user_id,
            "display_name": display_name or "Member",
            "role": "member",
            "care_role": care_role,
            "revoked_at": None,
        })
        return {"groupId": inv["group_id"], "joinedAt": inv["used_at"]}

    def revoke_family_member(self, owner_user_id: str, member_user_id: str, *, access_token=None):
        group = next((g for g in self.groups if g["owner_user_id"] == owner_user_id), None)
        if not group:
            raise sb.SupabaseError("Forbidden", status_code=403)
        now_iso = datetime.now(timezone.utc).isoformat()
        for m in self.memberships:
            if m["group_id"] == group["id"] and m["user_id"] == member_user_id and m.get("revoked_at") is None:
                m["revoked_at"] = now_iso
        return {"groupId": group["id"], "revokedUserId": member_user_id, "revokedAt": now_iso}

    def get_family_circle_overview(self, user_id: str, *, access_token=None, missed_grace_minutes=120):
        my_m = next((m for m in self.memberships if m["user_id"] == user_id and m.get("revoked_at") is None), None)
        if not my_m:
            return {"group": None, "members": [], "sharedDoses": [], "alerts": []}
        gid = my_m["group_id"]
        group = next((g for g in self.groups if g["id"] == gid), None)
        members = [
            {"userId": m["user_id"], "displayName": m["display_name"], "role": m["role"], "careRole": m["care_role"], "isSelf": m["user_id"] == user_id}
            for m in self.memberships if m["group_id"] == gid and m.get("revoked_at") is None
        ]
        feed = self.rls_select(user_id, "family_dose_feed")
        shared_doses = [
            {
                "id": r["id"],
                "userId": r["user_id"],
                "displayName": r["display_name"],
                "medicineName": r["medicine_name"],
                "slotLabel": r["slot_label"],
                "scheduledAt": r["scheduled_at"],
                "status": sb.compute_dose_status({"scheduledAt": r["scheduled_at"], "status": r["status"]}, missed_grace_minutes=missed_grace_minutes),
            }
            for r in feed
        ]
        alerts = [d for d in shared_doses if d["status"] == "missed"]
        return {
            "group": {"id": gid, "name": group["name"], "isOwner": group["owner_user_id"] == user_id},
            "members": members,
            "sharedDoses": shared_doses,
            "alerts": alerts,
        }


class RoutinePhase3Tests(unittest.TestCase):
    def test_migration_rls_rules_restrict_to_dose_events_only(self):
        sql = (ROOT / "supabase" / "migrations" / "20261221000300_family_circle_and_dose_sharing.sql").read_text(encoding="utf-8").lower()
        self.assertIn("create table if not exists public.family_groups", sql)
        self.assertIn("create table if not exists public.family_memberships", sql)
        self.assertIn("create table if not exists public.family_invites", sql)
        self.assertIn("code_hash text not null unique", sql)
        self.assertIn("create or replace function public.shares_active_family_group", sql)
        self.assertIn("revoked_at is null", sql)
        self.assertIn("dose_events_select_family_circle", sql)
        self.assertIn("create or replace view public.family_dose_feed", sql)
        # Never expose medical_records, chat_messages, or uploaded_files in cross-user policies
        self.assertNotIn("on public.medical_records", sql)
        self.assertNotIn("on public.chat_messages", sql)
        self.assertNotIn("on public.uploaded_files", sql)

    def test_invite_lifecycle_rls_non_member_and_revoked_member_get_zero_rows(self):
        sim = _RlsSimulatedSupabase()
        now_iso = (datetime.now(timezone.utc) + timedelta(hours=2)).isoformat()
        past_iso = (datetime.now(timezone.utc) - timedelta(hours=3)).isoformat()
        sim.dose_events = [
            {"id": "d1", "user_id": "owner-1", "medicine_name": "Metformin", "slot_label": "morning", "scheduled_at": now_iso, "status": "due"},
            {"id": "d2", "user_id": "owner-1", "medicine_name": "Pan 40", "slot_label": "morning", "scheduled_at": past_iso, "status": "due"},
        ]
        sim.medical_records = [
            {"id": "rec-1", "user_id": "owner-1", "title": "Private Blood Test", "doctor_said": "Secret doctor note"},
        ]
        sim.chat_messages = [
            {"id": "msg-1", "user_id": "owner-1", "text": "Private chat message"},
        ]

        # Owner creates single-use 8-char invite (only SHA-256 hash persisted)
        inv = sim.create_family_invite("owner-1", display_name="Dad")
        code = inv["inviteCode"]
        self.assertEqual(len(code), 8)
        self.assertNotEqual(sim.invites[0]["code_hash"], code)

        # Non-member MUST get 0 rows across all tables + feed
        self.assertEqual(sim.rls_select("stranger-99", "dose_events"), [])
        self.assertEqual(sim.rls_select("stranger-99", "family_dose_feed"), [])
        self.assertEqual(sim.rls_select("stranger-99", "medical_records"), [])
        self.assertEqual(sim.rls_select("stranger-99", "chat_messages"), [])

        # Family member joins using the 8-char code; second attempt with same code fails (single-use)
        sim.redeem_family_invite("member-2", code, display_name="Son")
        with self.assertRaises(sb.SupabaseError) as ctx:
            sim.redeem_family_invite("other-3", code, display_name="Other")
        self.assertEqual(ctx.exception.status_code, 409)

        # Joined member sees ONLY dose_events / family_dose_feed (no records, chats, or notes!)
        feed_rows = sim.rls_select("member-2", "family_dose_feed")
        self.assertEqual(len(feed_rows), 2)
        self.assertEqual(set(feed_rows[0].keys()), {"id", "user_id", "display_name", "medicine_name", "slot_label", "scheduled_at", "status"})
        self.assertEqual(sim.rls_select("member-2", "medical_records"), [])
        self.assertEqual(sim.rls_select("member-2", "chat_messages"), [])

        # Revoke member-2 -> immediately gets ZERO rows on next read
        sim.revoke_family_member("owner-1", "member-2")
        self.assertEqual(sim.rls_select("member-2", "dose_events"), [])
        self.assertEqual(sim.rls_select("member-2", "family_dose_feed"), [])

    def test_family_http_routes_auth_csrf_and_ask_routine_context(self):
        sim = _RlsSimulatedSupabase()
        httpd = server.ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
        port = httpd.server_address[1]
        thread = threading.Thread(target=httpd.serve_forever, daemon=True)
        thread.start()
        try:
            def call(method, path_url, payload=None):
                req = urllib.request.Request(
                    f"http://127.0.0.1:{port}{path_url}",
                    data=(json.dumps(payload).encode("utf-8") if payload is not None else None),
                    method=method,
                    headers={"Content-Type": "application/json"},
                )
                try:
                    with urllib.request.urlopen(req, timeout=5) as resp:
                        return resp.status, json.loads(resp.read().decode("utf-8"))
                except urllib.error.HTTPError as err:
                    return err.code, json.loads(err.read().decode("utf-8"))

            with patch.object(server, "SUPABASE_CLIENT", sim):
                self.assertEqual(call("GET", "/api/family/circle")[0], 401)
                self.assertEqual(call("POST", "/api/family/invite", {})[0], 401)
                self.assertEqual(call("POST", "/api/family/join", {"code": "ABCDEFGH"})[0], 401)
                self.assertEqual(call("POST", "/api/family/revoke", {"memberUserId": "member-2"})[0], 401)

                owner_sess = {"user": {"id": "owner-http", "username": "Dad"}, "access_token": "tok-o"}
                with patch.object(server.Handler, "current_session", return_value=owner_sess):
                    with patch.object(server.Handler, "require_csrf", return_value=False):
                        self.assertEqual(call("POST", "/api/family/invite", {})[0], 403)
                    with patch.object(server.Handler, "require_csrf", return_value=True):
                        c_inv, b_inv = call("POST", "/api/family/invite", {"displayName": "Dad"})
                        self.assertEqual(c_inv, 201)
                        invite_code = b_inv["inviteCode"]

                member_sess = {"user": {"id": "member-http", "username": "Daughter"}, "access_token": "tok-m"}
                with patch.object(server.Handler, "current_session", return_value=member_sess), \
                     patch.object(server.Handler, "require_csrf", return_value=True):
                    c_join, _ = call("POST", "/api/family/join", {"code": invite_code, "displayName": "Daughter"})
                    self.assertEqual(c_join, 200)
                    c_circle, b_circle = call("GET", "/api/family/circle")
                    self.assertEqual(c_circle, 200)
                    self.assertEqual(len(b_circle["members"]), 2)

                with patch.object(server.Handler, "current_session", return_value=owner_sess), \
                     patch.object(server.Handler, "require_csrf", return_value=True):
                    c_rev, _ = call("POST", "/api/family/revoke", {"memberUserId": "member-http"})
                    self.assertEqual(c_rev, 200)
        finally:
            httpd.shutdown()
            httpd.server_close()

        # Verify Ask prompt carries saved verbatim notes, doseEvents, and familyCircleDoses without inventing missing data
        prompt = asst.build_prompt(
            "When is Dad's next medicine and what did the doctor say about it?",
            {
                "lang": "en",
                "profile": {"name": "Ananya"},
                "records": [
                    {
                        "id": "REC-1",
                        "title": "Clinic Rx",
                        "medicinesConfirmed": True,
                        "medicines": [{"name": "Metformin", "strength": "500 mg", "userVerified": True}],
                        "doctorSaid": "Take right after dinner with water",
                        "pharmacistSaid": "Keep strip dry",
                    }
                ],
                "doseEvents": [{"id": "d-own", "medicineName": "Metformin", "scheduledAt": "2026-12-21T20:00:00+05:30", "status": "due"}],
                "familyCircleDoses": [{"displayName": "Dad", "medicineName": "Amlodipine", "slotLabel": "night", "scheduledAt": "2026-12-21T21:30:00+05:30", "status": "due"}],
                "familyMembers": [],
                "appointments": [],
                "reminders": [],
            },
            {"page": "chat"},
            {},
            [],
        )
        self.assertIn("SAVED ROUTINE & DOSE QUESTIONS RULE", prompt)
        self.assertIn("Take right after dinner with water", prompt)
        self.assertIn("Amlodipine", prompt)
        self.assertIn("Dad", prompt)


if __name__ == "__main__":
    unittest.main()
