# PHANTOM VOICE — Phase 1: Live Rooms

## What changed
- Room listing now loads from the authenticated Railway API instead of the hard-coded demo room list.
- Room creation now calls `POST /v1/rooms` and persists through Supabase.
- Joining a room requests a short-lived LiveKit token from the backend and connects using the LiveKit browser SDK (`livekit-client` via ESM CDN).
- Remote audio tracks are attached for playback; participant changes and speaking state update the seat display.
- Microphone enable/disable uses the actual local LiveKit participant.
- Leaving a room disconnects the LiveKit session.
- Added refresh action and clear connection errors.

## Required deployment configuration
Railway backend variables:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only)
- `SUPABASE_ANON_KEY` or `SUPABASE_PUBLISHABLE_KEY`
- `LIVEKIT_URL` (wss URL)
- `LIVEKIT_API_KEY`
- `LIVEKIT_API_SECRET`
- `FRONTEND_ORIGIN` set to the exact Vercel origin, e.g. `https://your-project.vercel.app`

The Supabase schema in `backend/backend/supabase-schema.sql` must already be applied. The signed-in user must have a `profiles` row.

## Deploy
1. Replace the files in the GitHub repository with this archive's contents (do not upload `node_modules`).
2. Commit and push to `main`.
3. Railway service root directory remains `/backend/backend`; start command `npm start`.
4. Vercel project root remains repository root; no build command; output directory `.`.
5. Confirm Railway `/health` reports database online and LiveKit configured.

## Verified locally
- `node --check` passed for the modified frontend modules and backend entry/routes.
- This is static syntax validation only. A real audio call was NOT testable here because it requires the live Railway, Supabase and LiveKit credentials/network, plus browser microphone permission.

## Not yet production-complete — do not represent these as live
- Raise-hand queue, host-controlled seat assignment, speaker mute/kick, room moderation and private-room invitations.
- Real gifts, wallet ledger, payment processing, VIP entitlements and agency commissions.
- Real admin/owner console and server-enforced admin RBAC/audit logs. The current admin screens remain demo/local UI and must not be used for production moderation or financial operations.
- Direct messages, support ticket backend, push notifications, reporting workflow and user blocking.

No real-money payments or wallet balances are enabled by this phase. Do not add payment secrets to frontend or GitHub.
