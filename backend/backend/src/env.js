import 'dotenv/config';

const first = (...values) => values.find((value) => typeof value === 'string' && value.trim())?.trim();

// Supabase has both legacy anon/service_role JWT keys and newer publishable/secret keys.
// Accept the common environment-variable names, but never expose server secrets to the browser.
const supabaseUrl = first(process.env.SUPABASE_URL);
const serviceRole = first(process.env.SUPABASE_SERVICE_ROLE_KEY, process.env.SUPABASE_SECRET_KEY);
const anonKey = first(
  process.env.SUPABASE_ANON_KEY,
  process.env.SUPABASE_PUBLISHABLE_KEY,
  process.env.SUPABASE_KEY
);

export const env = Object.freeze({
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || 'production',
  frontendOrigin: (process.env.FRONTEND_ORIGIN || '*').trim(),
  supabaseUrl,
  serviceRole,
  anonKey,
  livekitUrl: first(process.env.LIVEKIT_URL),
  livekitKey: first(process.env.LIVEKIT_API_KEY),
  livekitSecret: first(process.env.LIVEKIT_API_SECRET)
});

export function validateEnv() {
  const missing = [];
  if (!env.supabaseUrl) missing.push('SUPABASE_URL');
  if (!env.serviceRole) missing.push('SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY)');
  if (!env.anonKey) missing.push('SUPABASE_ANON_KEY (or SUPABASE_PUBLISHABLE_KEY)');
  if (missing.length) {
    throw new Error(`Backend configuration incomplete. Add these Railway Variables: ${missing.join(', ')}`);
  }
  try {
    const url = new URL(env.supabaseUrl);
    if (url.protocol !== 'https:' || !url.hostname) throw new Error('SUPABASE_URL must use https://');
  } catch {
    throw new Error('SUPABASE_URL is invalid. Use the full https://<project-ref>.supabase.co URL.');
  }
  // LiveKit accepts ws:// for local development and wss:// in production.
  // Validate here so an invalid Railway variable cannot reach the browser SDK.
  if (env.livekitUrl) {
    try {
      const livekit = new URL(env.livekitUrl);
      if (!['wss:', 'ws:'].includes(livekit.protocol) || !livekit.hostname) throw new Error('Invalid LiveKit URL');
    } catch {
      throw new Error('LIVEKIT_URL is invalid. Use the complete wss://<your-project>.livekit.cloud address.');
    }
  }
  if (!Number.isInteger(env.port) || env.port < 1 || env.port > 65535) {
    throw new Error('PORT must be a valid TCP port.');
  }
}

export const livekitConfigured = Boolean(env.livekitUrl && env.livekitKey && env.livekitSecret);
