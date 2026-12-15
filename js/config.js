// Public browser configuration. Never place server secrets in this file.
export const CONFIG = Object.freeze({
  API_BASE_URL: "https://hamo-social-platform-production.up.railway.app",
  SUPABASE_URL: "https://jweovbglwiztbtllzorj.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_M6rSOC5i-f4f6XcRqjSFrg_snGljTYI",
  LIVEKIT_URL: "wss://hamo-social-platform-m43i48ty.livekit.cloud",
  // API key/secret are server-only; do not expose them in frontend code.
  REQUEST_TIMEOUT_MS: 8000
});
