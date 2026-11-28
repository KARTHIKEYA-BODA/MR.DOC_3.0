"""Ensure Supabase Storage buckets exist and check Postgres schema readiness."""
from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from server import load_env  # noqa: E402
from supabase_client import SupabaseClient, SupabaseConfig  # noqa: E402

REQUIRED_TABLES = [
    "profiles",
    "user_data",
    "family_members",
    "uploaded_files",
    "medical_records",
    "chats",
    "health_items",
    "reminders",
    "appointments",
]


def check_rest_tables(sb: SupabaseClient) -> tuple[list[str], list[str]]:
    spec = sb._request("GET", "/rest/v1/", use_secret=True) or {}
    paths = set((spec.get("paths") or {}).keys())
    present = [t for t in REQUIRED_TABLES if f"/{t}" in paths]
    missing = [t for t in REQUIRED_TABLES if f"/{t}" not in paths]
    return present, missing


def apply_via_management_api(project_ref: str, access_token: str, sql: str) -> None:
    url = f"https://api.supabase.com/v1/projects/{project_ref}/database/query"
    req = urllib.request.Request(
        url,
        data=json.dumps({"query": sql}).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=45) as resp:
        resp.read()


def main() -> int:
    load_env()
    sb = SupabaseClient(SupabaseConfig.from_env())
    if not sb.config.admin_configured:
        raise SystemExit("SUPABASE_URL and SUPABASE_SECRET_KEY must be set in .env.")

    print("1. Ensuring Supabase Storage buckets (medical-records, profile-avatars)...")
    sb.ensure_buckets()
    buckets = sb._request("GET", "/storage/v1/bucket", use_secret=True) or []
    print("   Active buckets:", [b.get("id") for b in buckets if isinstance(b, dict)])

    print("2. Checking Supabase Postgres tables...")
    present, missing = check_rest_tables(sb)
    if not missing:
        print("   All required tables are present:", present)
        return 0

    access_token = os.environ.get("SUPABASE_ACCESS_TOKEN", "").strip()
    if access_token:
        project_ref = sb.config.url.split("//", 1)[-1].split(".", 1)[0]
        mig_dir = ROOT / "supabase" / "migrations"
        for sql_file in sorted(mig_dir.glob("*.sql")):
            print(f"   Applying {sql_file.name} via Supabase Management API...")
            apply_via_management_api(project_ref, access_token, sql_file.read_text(encoding="utf-8"))
        present, missing = check_rest_tables(sb)
        if not missing:
            print("   Schema applied cleanly! Tables:", present)
            return 0

    print("   Missing tables in Supabase Postgres:", missing)
    print("   To apply the schema, paste the contents of:")
    for sql_file in sorted((ROOT / "supabase" / "migrations").glob("*.sql")):
        print(f"     - {sql_file}")
    print("   into your Supabase Dashboard -> SQL Editor and click Run, or set SUPABASE_ACCESS_TOKEN and re-run this script.")
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
