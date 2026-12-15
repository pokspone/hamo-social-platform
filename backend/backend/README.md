# PHANTOM VOICE Backend API

Node 20+ / Express API. Supabase Auth handles email/password credentials; the backend validates access tokens and reads profiles. LiveKit tokens are signed only on the server.

## Deploy to Railway
1. Set Railway service Root Directory to `backend`.
2. Add every variable from `.env.example` in Railway Variables. `SUPABASE_SERVICE_ROLE_KEY`, `LIVEKIT_API_SECRET`, and any private JWT material must never be placed in frontend files or GitHub.
3. Run `npm install` (Railway does this) and start command `npm start`.
4. Run `supabase/schema.sql` in Supabase SQL Editor before registering users.
5. Set `FRONTEND_ORIGIN` to the exact deployed frontend origin (no trailing slash; comma-separated origins are supported).
6. Confirm `https://YOUR-RAILWAY-DOMAIN/health` returns `{ "ok": true }`.

## Routes
- `GET /health`
- `POST /v1/auth/register` `{email,password,username,displayName}`
- `POST /v1/auth/login` `{email,password}`
- `GET /v1/auth/me` with `Authorization: Bearer <access_token>`
- `GET /v1/rooms` authenticated
- `POST /v1/rooms` authenticated `{name,description,category,icon,isPrivate}`
- `POST /v1/rooms/:id/livekit-token` authenticated; server validates room and signs a 2-hour token.

## Important
This is the first deployable backend integration layer, not a finished commercial platform. It does not yet implement wallet/gift transactions, payments, moderation workflows, admin management, agency payouts, seat ownership, or private-room invitations. Do not treat client-side demo wallet/VIP controls as real money or permissions. Add database migrations and automated tests before production use.
