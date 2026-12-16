import { Router } from 'express';
import { z } from 'zod';
import { authClient, db } from '../supabase.js';
import { requireAuth } from '../middleware/auth.js';

const r = Router();
const credentials = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(72)
});

r.post('/register', async (req, res, next) => {
  try {
    const input = credentials.extend({
      username: z.string().trim().min(3).max(24).regex(/^[a-zA-Z0-9_]+$/),
      displayName: z.string().trim().min(2).max(40)
    }).parse(req.body);
    const username = input.username.toLowerCase();
    const { data: existing, error: lookupError } = await db
      .from('profiles').select('id').eq('username', username).maybeSingle();
    if (lookupError) return res.status(503).json({ error: 'PROFILE_LOOKUP_FAILED' });
    if (existing) return res.status(409).json({ error: 'USERNAME_TAKEN' });

    // The database trigger creates the profile. Do not upsert it here: that can
    // race the trigger and overwrite server-owned role/VIP fields.
    const { data, error } = await authClient.auth.signUp({
      email: input.email,
      password: input.password,
      options: { data: { username, display_name: input.displayName } }
    });
    if (error) {
      const msg = String(error.message || '').toLowerCase();
      if (msg.includes('already registered') || msg.includes('already been registered'))
        return res.status(409).json({ error: 'EMAIL_ALREADY_REGISTERED' });
      if (msg.includes('password')) return res.status(400).json({ error: 'PASSWORD_REJECTED' });
      return res.status(400).json({ error: 'SIGNUP_REJECTED', message: error.message });
    }
    if (!data.user) return res.status(400).json({ error: 'SIGNUP_FAILED' });
    return res.status(201).json({
      user: { id: data.user.id, email: data.user.email },
      session: data.session,
      confirmationRequired: !data.session
    });
  } catch (e) { next(e); }
});

r.post('/login', async (req, res, next) => {
  try {
    // Login is intentionally less restrictive than registration: existing users
    // should not be blocked by registration-only password length rules.
    const loginSchema = z.object({
      email: z.string().trim().email().max(254),
      password: z.string().min(1).max(256)
    });
    const parsed = loginSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        error: 'LOGIN_INPUT_INVALID',
        details: parsed.error.issues.map(issue => ({
          field: issue.path.join('.'),
          code: issue.code,
          message: issue.message
        }))
      });
    }
    const input = { email: parsed.data.email.toLowerCase(), password: parsed.data.password };
    const { data, error } = await authClient.auth.signInWithPassword(input);
    if (error || !data.session) return res.status(401).json({ error: 'INVALID_CREDENTIALS' });
    return res.json({
      user: { id: data.user.id, email: data.user.email },
      session: data.session
    });
  } catch (e) { next(e); }
});

r.post('/refresh', async (req, res) => {
  const refreshToken = z.string().min(20).parse(req.body?.refresh_token);
  const { data, error } = await authClient.auth.refreshSession({ refresh_token: refreshToken });
  if (error || !data.session) return res.status(401).json({ error: 'SESSION_REFRESH_FAILED' });
  return res.json({ session: data.session, user: { id: data.user.id, email: data.user.email } });
});

r.get('/me', requireAuth, async (req, res) =>
  res.json({ user: { id: req.user.id, email: req.user.email }, profile: req.profile })
);

export default r;
