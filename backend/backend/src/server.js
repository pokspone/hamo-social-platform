'use strict';

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { createClient } = require('@supabase/supabase-js');
const { AccessToken } = require('livekit-server-sdk');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const LIVEKIT_URL = process.env.LIVEKIT_URL;
const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY;
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET;
const supabaseReady = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',').map(x => x.trim()).filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) return callback(null, true);
    if (allowedOrigins.some(x => x.startsWith('https://*.') && origin.endsWith(x.slice(10)))) return callback(null, true);
    return callback(new Error('Origin not allowed by CORS'));
  },
  credentials: false
}));
app.use(express.json({ limit: '1mb' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 180, standardHeaders: true, legacyHeaders: false }));

const publicSupabase = supabaseReady ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false }
}) : null;

function fail(res, status, message, code) {
  return res.status(status).json({ success: false, message, ...(code ? { code } : {}) });
}
function cleanText(value, max = 80) {
  return typeof value === 'string' ? value.trim().replace(/[<>]/g, '').slice(0, max) : '';
}
function userClient(token) {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
}
async function authenticate(req, res, next) {
  if (!supabaseReady) return fail(res, 503, 'إعدادات قاعدة البيانات غير مكتملة', 'DATABASE_NOT_CONFIGURED');
  const header = req.get('authorization') || '';
  if (!header.startsWith('Bearer ')) return fail(res, 401, 'سجّل الدخول أولاً', 'AUTH_REQUIRED');
  const token = header.slice(7);
  try {
    const { data, error } = await publicSupabase.auth.getUser(token);
    if (error || !data.user) return fail(res, 401, 'انتهت الجلسة؛ سجّل الدخول مرة أخرى', 'INVALID_SESSION');
    req.user = data.user;
    req.accessToken = token;
    req.db = userClient(token);
    next();
  } catch {
    return fail(res, 401, 'تعذر التحقق من الجلسة', 'AUTH_FAILED');
  }
}

app.get('/', (_req, res) => res.json({ success: true, application: 'PHANTOM VOICE', version: process.env.APP_VERSION || '0.2.0', status: 'running' }));
app.get('/health', (_req, res) => res.json({
  success: true, server: 'online', database: supabaseReady ? 'configured' : 'missing',
  livekit: LIVEKIT_URL && LIVEKIT_API_KEY && LIVEKIT_API_SECRET ? 'configured' : 'missing',
  timestamp: new Date().toISOString()
}));
app.get('/api/health', (_req, res) => res.redirect(307, '/health'));

app.post('/v1/auth/register', async (req, res) => {
  if (!supabaseReady) return fail(res, 503, 'الخادم غير مجهز بقاعدة البيانات');
  const username = cleanText(req.body?.username, 24);
  const email = cleanText(req.body?.email, 120).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) return fail(res, 400, 'اسم المستخدم يجب أن يكون 3 إلى 24 حرفًا أو رقمًا أو _');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(res, 400, 'أدخل بريدًا إلكترونيًا صحيحًا');
  if (password.length < 8) return fail(res, 400, 'كلمة المرور يجب ألا تقل عن 8 أحرف');
  try {
    const { data, error } = await publicSupabase.auth.signUp({
      email, password, options: { data: { username, display_name: username } }
    });
    if (error) return fail(res, 400, error.message, 'REGISTER_FAILED');
    if (!data.session) return res.status(202).json({ success: true, confirmationRequired: true, message: 'تم إنشاء الحساب. راجع بريدك لتأكيده ثم سجّل الدخول.' });
    return res.status(201).json({ success: true, access_token: data.session.access_token, refresh_token: data.session.refresh_token, user: data.user });
  } catch (e) { return fail(res, 500, 'تعذر إنشاء الحساب'); }
});

app.post('/v1/auth/login', async (req, res) => {
  if (!supabaseReady) return fail(res, 503, 'الخادم غير مجهز بقاعدة البيانات');
  const email = cleanText(req.body?.email, 120).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!email || !password) return fail(res, 400, 'أدخل البريد وكلمة المرور');
  try {
    const { data, error } = await publicSupabase.auth.signInWithPassword({ email, password });
    if (error || !data.session) return fail(res, 401, 'البريد أو كلمة المرور غير صحيحة', 'LOGIN_FAILED');
    return res.json({ success: true, access_token: data.session.access_token, refresh_token: data.session.refresh_token, user: data.user });
  } catch { return fail(res, 500, 'تعذر تسجيل الدخول'); }
});

app.get('/v1/me', authenticate, async (req, res) => {
  const { data, error } = await req.db.from('profiles').select('id, username, display_name, avatar_url, bio, role, vip_level, created_at').eq('id', req.user.id).maybeSingle();
  if (error) return fail(res, 500, 'تعذر تحميل الملف الشخصي');
  return res.json({ success: true, user: req.user, profile: data });
});

app.patch('/v1/me', authenticate, async (req, res) => {
  const display_name = cleanText(req.body?.display_name, 40);
  const bio = cleanText(req.body?.bio, 160);
  if (!display_name) return fail(res, 400, 'اكتب اسم العرض');
  const { data, error } = await req.db.from('profiles').upsert({
    id: req.user.id, username: cleanText(req.user.user_metadata?.username, 24),
    display_name, bio, updated_at: new Date().toISOString()
  }).select('id, username, display_name, avatar_url, bio, role, vip_level').single();
  if (error) return fail(res, 500, 'تعذر حفظ الملف الشخصي');
  return res.json({ success: true, profile: data });
});

app.get('/v1/rooms', authenticate, async (req, res) => {
  const { data, error } = await req.db.from('rooms').select('id,name,description,category,icon,is_private,created_at,host_id').eq('is_active', true).order('created_at', { ascending: false }).limit(50);
  if (error) return fail(res, 500, 'تعذر تحميل الغرف');
  return res.json({ success: true, rooms: data || [] });
});

app.post('/v1/rooms', authenticate, async (req, res) => {
  const name = cleanText(req.body?.name, 36);
  const description = cleanText(req.body?.description, 160);
  const category = cleanText(req.body?.category, 24) || 'دردشة';
  const icon = cleanText(req.body?.icon, 8) || '🎙️';
  if (name.length < 3) return fail(res, 400, 'اسم الغرفة يجب أن يكون 3 أحرف على الأقل');
  const { data, error } = await req.db.from('rooms').insert({
    name, description, category, icon, is_private: Boolean(req.body?.is_private), host_id: req.user.id
  }).select('id,name,description,category,icon,is_private,created_at,host_id').single();
  if (error) return fail(res, 400, 'تعذر إنشاء الغرفة. تحقق من تطبيق مخطط قاعدة البيانات وسياسات RLS.');
  return res.status(201).json({ success: true, room: data });
});

app.post('/v1/rooms/:roomId/livekit-token', authenticate, async (req, res) => {
  if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) return fail(res, 503, 'خدمة الصوت لم تُضبط على الخادم بعد', 'LIVEKIT_NOT_CONFIGURED');
  const roomId = cleanText(req.params.roomId, 100);
  if (!roomId) return fail(res, 400, 'معرّف الغرفة غير صحيح');
  try {
    const { data: room, error } = await req.db.from('rooms').select('id,name,is_active').eq('id', roomId).eq('is_active', true).maybeSingle();
    if (error || !room) return fail(res, 404, 'الغرفة غير موجودة أو مغلقة');
    const identity = req.user.id;
    const token = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
      identity, name: cleanText(req.user.user_metadata?.username, 24) || 'member',
      ttl: '1h'
    });
    token.addGrant({ roomJoin: true, room: roomId, canPublish: true, canSubscribe: true, canPublishData: true });
    return res.json({ success: true, server_url: LIVEKIT_URL, token: await token.toJwt(), room });
  } catch { return fail(res, 500, 'تعذر إنشاء تصريح الاتصال الصوتي'); }
});

app.use((req, res) => fail(res, 404, 'المسار غير موجود'));
app.use((err, _req, res, _next) => {
  if (err.message === 'Origin not allowed by CORS') return fail(res, 403, 'هذا النطاق غير مسموح');
  console.error('Unhandled server error:', err.message);
  return fail(res, 500, 'حدث خطأ داخلي');
});

app.listen(PORT, '0.0.0.0', () => console.log(`PHANTOM VOICE API listening on ${PORT}`));
