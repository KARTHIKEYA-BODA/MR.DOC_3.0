"""Repeatable migration script: Local SQLite (and optional localStorage JSON) -> Supabase.

Usage:
  python scripts/migrate_sqlite_to_supabase.py
  python scripts/migrate_sqlite_to_supabase.py --sqlite-path path/to/mrdoc.sqlite3 --key-file path/to/mrdoc-data.key
  python scripts/migrate_sqlite_to_supabase.py --localstorage-json path/to/carely.json --email user@example.com
  python scripts/migrate_sqlite_to_supabase.py --dry-run
"""
from __future__ import annotations

import argparse
import base64
import json
import os
import re
import sqlite3
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from server import load_env  # noqa: E402
from supabase_client import SupabaseClient, SupabaseConfig  # noqa: E402

DATA_URL_RE = re.compile(r"^data:(image/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$", re.IGNORECASE)


def default_sqlite_paths() -> tuple[Path, Path]:
    if os.environ.get("LOCALAPPDATA"):
        base_dir = Path(os.environ["LOCALAPPDATA"]) / "MrDoc"
    else:
        base_dir = Path(os.environ.get("XDG_DATA_HOME", str(Path.home() / ".local" / "share"))) / "mrdoc"
    db_path = Path(os.environ.get("MRDOC_AUTH_DB") or (base_dir / "mrdoc.sqlite3"))
    key_path = Path(os.environ.get("MRDOC_DATA_KEY_FILE") or db_path.with_name("mrdoc-data.key"))
    return db_path, key_path


def load_cipher(key_path: Path):
    from cryptography.fernet import Fernet

    env_key = os.environ.get("MRDOC_DATA_ENCRYPTION_KEY", "").strip()
    if env_key:
        return Fernet(env_key.encode("ascii"))
    if key_path.exists():
        return Fernet(key_path.read_bytes().strip())
    return None


def decode_workspace_json(raw_value: str, cipher) -> dict[str, Any]:
    if not raw_value:
        return {}
    stripped = raw_value.strip()
    if stripped.startswith("{"):
        return json.loads(stripped)
    if cipher is None:
        raise RuntimeError(
            "Encrypted SQLite user_data found, but no Fernet key was provided. "
            "Set MRDOC_DATA_ENCRYPTION_KEY or pass --key-file."
        )
    decrypted = cipher.decrypt(stripped.encode("ascii")).decode("utf-8")
    parsed = json.loads(decrypted)
    return parsed if isinstance(parsed, dict) else {}


def read_sqlite_accounts(db_path: Path, key_path: Path) -> list[dict[str, Any]]:
    if not db_path.exists():
        return []
    cipher = load_cipher(key_path)
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    try:
        tables = {
            row["name"]
            for row in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
        }
        if "users" not in tables:
            return []
        users = conn.execute(
            "SELECT id, email, username, created_at, updated_at FROM users ORDER BY created_at ASC"
        ).fetchall()
        has_user_data = "user_data" in tables
        accounts: list[dict[str, Any]] = []
        for user in users:
            workspace: dict[str, Any] = {}
            if has_user_data:
                ud = conn.execute(
                    "SELECT data_json, updated_at FROM user_data WHERE user_id=?",
                    (user["id"],),
                ).fetchone()
                if ud and ud["data_json"]:
                    workspace = decode_workspace_json(ud["data_json"], cipher)
            accounts.append({
                "legacy_id": str(user["id"]),
                "email": str(user["email"]).strip().casefold(),
                "username": str(user["username"]).strip(),
                "workspace": workspace,
            })
        return accounts
    finally:
        conn.close()


def _migrate_data_url_avatar(
    sb: SupabaseClient,
    user_id: str,
    photo_value: str,
    purpose: str,
    family_member_id: str = "",
) -> str:
    match = DATA_URL_RE.match(str(photo_value or "").strip())
    if not match:
        return photo_value
    mime_type, b64 = match.group(1).lower(), match.group(2)
    raw = base64.b64decode(b64)
    ext = mime_type.split("/")[-1]
    meta = sb.upload_file(
        user_id,
        raw,
        f"{purpose}.{ext}",
        mime_type,
        bucket_id="profile-avatars",
        family_member_id=family_member_id,
        purpose=purpose,
        use_secret=True,
    )
    return str(meta["download_url"])


def count_workspace_entities(workspace: dict[str, Any]) -> dict[str, int]:
    family_members = [m for m in (workspace.get("familyMembers") or []) if isinstance(m, dict) and m.get("id")]
    seen_rel = set()
    dedup_family = []
    for m in family_members:
        rel = str(m.get("relation") or "")
        if rel and rel not in seen_rel:
            seen_rel.add(rel)
            dedup_family.append(m)
    rec_ids = set()
    for r in workspace.get("records") or []:
        if isinstance(r, dict) and r.get("id"):
            rec_ids.add(str(r["id"]))
    for m in dedup_family:
        for r in m.get("records") or []:
            if isinstance(r, dict) and r.get("id"):
                rec_ids.add(str(r["id"]))
    chats = {str(c["id"]) for c in (workspace.get("chats") or []) if isinstance(c, dict) and c.get("id")}
    appts = {str(a["id"]) for a in (workspace.get("appointments") or []) if isinstance(a, dict) and a.get("id")}
    reminders = {
        str(r["id"])
        for r in (workspace.get("reminders") or [])
        if isinstance(r, dict) and r.get("id") and r.get("recordId") and r.get("time")
    }
    items = {str(h["id"]) for h in (workspace.get("healthItems") or []) if isinstance(h, dict) and h.get("id")}
    return {
        "family_members": len(dedup_family),
        "medical_records": len(rec_ids),
        "chats": len(chats),
        "appointments": len(appts),
        "reminders": len(reminders),
        "health_items": len(items),
    }


def migrate_accounts(
    sb: SupabaseClient,
    accounts: list[dict[str, Any]],
    *,
    dry_run: bool = False,
) -> dict[str, Any]:
    summary: dict[str, Any] = {
        "source_users": len(accounts),
        "migrated_users": 0,
        "verified_users": 0,
        "users": [],
    }
    if not accounts:
        return summary

    if not dry_run:
        sb.ensure_buckets()

    for acct in accounts:
        email = acct["email"]
        username = acct["username"]
        workspace = json.loads(json.dumps(acct.get("workspace") or {}))
        expected = count_workspace_entities(workspace)

        if dry_run:
            summary["users"].append({"email": email, "expected": expected, "dry_run": True})
            continue

        auth_user = sb.admin_get_user_by_email(email)
        if not auth_user:
            auth_user = sb.admin_create_user(
                email=email,
                user_metadata={"username": username, "full_name": username, "migrated_from_sqlite": True},
                email_confirm=True,
            )
        user_id = str(auth_user["id"])
        sb.ensure_profile(user_id, email=email, username=username, use_secret=True)

        # Migrate embedded base64 photos into Supabase Storage
        if workspace.get("familySelfPhoto"):
            workspace["familySelfPhoto"] = _migrate_data_url_avatar(
                sb, user_id, workspace["familySelfPhoto"], "self_photo"
            )
        for member in workspace.get("familyMembers") or []:
            if isinstance(member, dict) and member.get("photo"):
                member["photo"] = _migrate_data_url_avatar(
                    sb, user_id, member["photo"], "family_photo", str(member.get("id") or "")
                )

        sb.save_workspace(
            user_id,
            workspace,
            use_secret=True,
            email=email,
            username=username,
        )
        summary["migrated_users"] += 1

        # Verify row counts & key records match in Supabase Postgres
        loaded, _ = sb.load_workspace(user_id, use_secret=True)
        actual = count_workspace_entities(loaded or {})
        if actual != expected:
            raise RuntimeError(
                f"Verification mismatch for {email} ({user_id}): expected {expected}, got {actual}"
            )
        expected_ids = {str(r["id"]) for r in (workspace.get("records") or []) if isinstance(r, dict) and r.get("id")}
        actual_ids = {str(r["id"]) for r in ((loaded or {}).get("records") or []) if isinstance(r, dict) and r.get("id")}
        if expected_ids != actual_ids:
            raise RuntimeError(f"Record ID mismatch for {email}: expected {expected_ids}, got {actual_ids}")

        summary["verified_users"] += 1
        summary["users"].append({
            "email": email,
            "supabase_user_id": user_id,
            "expected": expected,
            "actual": actual,
            "verified": True,
        })
    return summary


def main() -> int:
    load_env()
    default_db, default_key = default_sqlite_paths()
    parser = argparse.ArgumentParser(description="Migrate Mr.Doc SQLite/localStorage data into Supabase.")
    parser.add_argument("--sqlite-path", type=Path, default=default_db, help="Path to local mrdoc.sqlite3")
    parser.add_argument("--key-file", type=Path, default=default_key, help="Path to mrdoc-data.key")
    parser.add_argument("--localstorage-json", type=Path, help="Optional JSON export of browser localStorage['carely']")
    parser.add_argument("--email", default="", help="Target email when importing --localstorage-json")
    parser.add_argument("--username", default="Mr.Doc User", help="Target username when importing --localstorage-json")
    parser.add_argument("--dry-run", action="store_true", help="Inspect source records without writing to Supabase")
    args = parser.parse_args()

    accounts = read_sqlite_accounts(args.sqlite_path, args.key_file)
    if args.localstorage_json:
        if not args.email:
            raise SystemExit("--email is required when importing --localstorage-json.")
        payload = json.loads(args.localstorage_json.read_text(encoding="utf-8"))
        accounts.append({
            "legacy_id": "localstorage",
            "email": args.email.strip().casefold(),
            "username": args.username.strip(),
            "workspace": payload if isinstance(payload, dict) else {},
        })

    if not accounts:
        print(f"No local SQLite accounts found at {args.sqlite_path}. Nothing to migrate.")
        return 0

    sb = SupabaseClient(SupabaseConfig.from_env())
    result = migrate_accounts(sb, accounts, dry_run=args.dry_run)
    print(json.dumps(result, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
