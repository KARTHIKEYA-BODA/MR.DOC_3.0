# Mr.Doc accounts and deployment

Mr.Doc supports guest mode (browser `localStorage`) and signed-in accounts backed by Supabase Auth, Postgres, and Supabase Storage (`supabase_client.py`). Authentication sessions use HttpOnly cookies with CSRF protection, and workspace writes include `expectedUpdatedAt` conflict checking.

## Local setup

Configure environment variables in `.env` (see `.env.example` and `README.md`), apply the Supabase schema (`scripts/apply_supabase_schema.py`), and start Mr.Doc with `python server.py`.

Signed-in saves sync your workspace and uploaded medical files to Supabase while retaining a local device copy in `localStorage`.

## Before public internet use

The built-in `http.server` runner is intended for local development. Public deployment must use HTTPS, a production reverse proxy, strict `AUTH_COOKIE_SECURE=true`, and properly configured Supabase Row Level Security and email credentials.
