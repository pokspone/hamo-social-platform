import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

if (!env.supabaseUrl || !env.serviceRole || !env.anonKey) {
  throw new Error('Supabase is not configured. Check SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and SUPABASE_ANON_KEY in Railway Variables.');
}

const authOptions = {
  persistSession: false,
  autoRefreshToken: false,
  detectSessionInUrl: false
};

// Server-only privileged client. Never copy this key into frontend files.
export const db = createClient(env.supabaseUrl, env.serviceRole, { auth: authOptions });
// Public/anon client used only for Supabase Auth sign-up/sign-in.
export const authClient = createClient(env.supabaseUrl, env.anonKey, { auth: authOptions });
