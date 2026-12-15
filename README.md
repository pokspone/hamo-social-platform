# PHANTOM VOICE — V0.2 foundation

This update turns the first frontend prototype into an authenticated client with a real Supabase-backed account/profile and room directory, plus a LiveKit room-token endpoint and browser audio connection.

## What is connected in this delivery

- Supabase Auth registration/login (passwords are handled by Supabase Auth; this app does not store plaintext passwords).
- Authenticated API session validation.
- Profile read/update.
- Room creation and room listing in Supabase.
- LiveKit token creation on the backend only, then browser connection and microphone control.
- Health endpoint at `/health`.

## Important: configure the services before testing

### 1. Supabase database

Open Supabase → SQL Editor and run the complete file:

`backend/backend/supabase-schema.sql`

This creates the `profiles` and `rooms` tables, RLS policies, and the profile-on-signup trigger.

In Supabase Authentication settings, configure your Site URL and allowed redirect URLs for your Vercel domain. If email confirmation is enabled, users must confirm their email before they can log in.

### 2. Railway backend

Set the Railway service root directory to `backend` (the folder containing `package.json`). Deploy with `npm install` and `npm start`.

Add these Railway environment variables:

- `SUPABASE_URL` — project URL.
- `SUPABASE_ANON_KEY` — Supabase publishable/anon key (not a service-role key).
- `LIVEKIT_URL` — LiveKit websocket URL (`wss://...`).
- `LIVEKIT_API_KEY` — LiveKit API key.
- `LIVEKIT_API_SECRET` — LiveKit API secret; backend only.
- `ALLOWED_ORIGINS` — exact Vercel production origin, e.g. `https://your-project.vercel.app`.
- `NODE_ENV=production`

Do not put `LIVEKIT_API_SECRET`, JWT secrets, or Supabase service-role keys in frontend files or GitHub.

After deployment, open `https://YOUR-RAILWAY-DOMAIN/health`. The JSON must report `server: online`, `database: configured`, and `livekit: configured`.

### 3. Vercel frontend

Import the GitHub repository into Vercel. Set the project root to the repository root (the folder containing `index.html`). Framework preset: Other. Build command: leave empty. Output directory: `.`.

In `js/config.js`, set `API_BASE_URL` to the exact Railway public domain. Keep the Supabase URL and publishable key public; they are designed for browser use with RLS enabled. Redeploy after committing the change.

### 4. Verify in this order

1. Open the Vercel site and create an account.
2. Confirm the email if Supabase requires it.
3. Log in; the app should load the account and room list from the API.
4. Create a room; confirm a row appears in Supabase → Table Editor → `rooms`.
5. Open that room. The backend must issue a LiveKit token and the browser must request microphone permission.
6. Test with a second real account/device to verify two-way audio.

## What is NOT represented as complete yet

The original project still contains prototype-only local UI for gifts, wallet/top-up, VIP purchasing, agencies, moderation dashboards, notifications, leaderboard and support. These must not be treated as real financial or moderation systems yet. No real payments, coin balances, gifting transactions, owner controls, or admin authorization workflows are implemented in this milestone. The room stage currently connects LiveKit audio but does not yet implement speaker-seat moderation, raise-hand queues, participant roster UI, or room chat.

Do not sell coins or accept payments until the wallet ledger, payment provider, idempotency, refunds, audit log, and server-side authorization have been implemented and tested.
