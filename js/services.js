import { CONFIG } from "./config.js";

export const connectionStatus = {
  backend: { state: "checking", detail: "جاري فحص عنوان Railway" },
  supabase: { state: "checking", detail: "جاري فحص Supabase Auth" },
  livekit: { state: "configured", detail: "عنوان WebSocket مضبوط؛ اختبار الصوت يتطلب Token من Backend" }
};

async function timedFetch(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CONFIG.REQUEST_TIMEOUT_MS);
  try { return await fetch(url, { ...options, signal: controller.signal, mode: "cors" }); }
  finally { clearTimeout(timer); }
}

export async function checkConnections() {
  const tasks = [
    (async () => {
      try {
        const r = await timedFetch(`${CONFIG.API_BASE_URL}/health`);
        connectionStatus.backend = r.ok
          ? { state: "online", detail: `استجاب /health — HTTP ${r.status}` }
          : { state: "warning", detail: `الخادم يرد لكن /health أعاد HTTP ${r.status}` };
      } catch (e) {
        connectionStatus.backend = { state: "offline", detail: `تعذر الوصول إلى /health: ${e.name === "AbortError" ? "انتهت المهلة" : "فشل الاتصال أو CORS أو المسار غير موجود"}` };
      }
    })(),
    (async () => {
      try {
        const r = await timedFetch(`${CONFIG.SUPABASE_URL}/auth/v1/health`, { headers: { apikey: CONFIG.SUPABASE_PUBLISHABLE_KEY } });
        connectionStatus.supabase = r.ok
          ? { state: "online", detail: `Supabase Auth يستجيب — HTTP ${r.status}` }
          : { state: "warning", detail: `Supabase وصل لكن Auth أعاد HTTP ${r.status}` };
      } catch (e) {
        connectionStatus.supabase = { state: "offline", detail: `تعذر فحص Supabase: ${e.name === "AbortError" ? "انتهت المهلة" : "فشل الاتصال أو CORS"}` };
      }
    })()
  ];
  await Promise.all(tasks);
  window.dispatchEvent(new CustomEvent("phantom:connections-updated"));
  return connectionStatus;
}

export async function apiRequest(path, options = {}) {
  const send = async () => {
    const token = localStorage.getItem("phantom_access_token");
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    if (token) headers.Authorization = `Bearer ${token}`;
    return timedFetch(`${CONFIG.API_BASE_URL}${path}`, { ...options, headers });
  };
  let response = await send();
  if (response.status === 401 && path !== "/v1/auth/refresh") {
    const refreshToken = localStorage.getItem("phantom_refresh_token");
    if (refreshToken) {
      try {
        const refreshed = await timedFetch(`${CONFIG.API_BASE_URL}/v1/auth/refresh`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: refreshToken })
        });
        if (refreshed.ok) {
          const payload = await refreshed.json();
          localStorage.setItem("phantom_access_token", payload.session.access_token);
          if (payload.session.refresh_token) localStorage.setItem("phantom_refresh_token", payload.session.refresh_token);
          response = await send();
        } else {
          localStorage.removeItem("phantom_access_token");
          localStorage.removeItem("phantom_refresh_token");
        }
      } catch {
        localStorage.removeItem("phantom_access_token");
        localStorage.removeItem("phantom_refresh_token");
      }
    }
  }
  const raw = await response.text();
  let data; try { data = raw ? JSON.parse(raw) : {}; } catch { data = { message: raw }; }
  if (!response.ok) {
    const messages = {
      INVALID_CREDENTIALS: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
      USERNAME_TAKEN: 'اسم المستخدم مستخدم بالفعل.',
      EMAIL_ALREADY_REGISTERED: 'هذا البريد مسجل بالفعل. جرّب تسجيل الدخول.',
      PASSWORD_REJECTED: 'كلمة المرور مرفوضة. استخدم 8 أحرف على الأقل.',
      PROFILE_LOOKUP_FAILED: 'تعذر التحقق من اسم المستخدم. حاول مرة أخرى.',
      AUTH_REQUIRED: 'سجّل الدخول أولاً.', INVALID_SESSION: 'انتهت جلستك. سجّل الدخول مجددًا.',
      SESSION_REFRESH_FAILED: 'انتهت الجلسة. سجّل الدخول مرة أخرى.',
      ROOM_NOT_FOUND: 'الغرفة غير موجودة أو تم إغلاقها.', ROOM_INVITE_REQUIRED: 'هذه الغرفة خاصة وتحتاج إلى دعوة.',
      HOST_ONLY: 'هذا الإجراء متاح لمضيف الغرفة فقط.', HOST_ALREADY_ON_STAGE: 'أنت المضيف بالفعل على المنصة.',
      STAGE_FULL: 'اكتملت المقاعد الصوتية.', REQUEST_ALREADY_PENDING: 'لديك طلب صعود قيد الانتظار.',
      REQUEST_NOT_PENDING: 'طلب الصعود لم يعد متاحًا.', SEAT_OCCUPIED: 'هذا المقعد تم شغله بالفعل.',
      INSUFFICIENT_BALANCE: 'رصيدك غير كافٍ لإرسال هذه الهدية.', GIFT_NOT_AVAILABLE: 'هذه الهدية غير متاحة حاليًا.',
      RECEIVER_NOT_IN_ROOM: 'المستلم ليس داخل الغرفة.', PRIVATE_ROOMS_NOT_ENABLED: 'الغرف الخاصة لم تُفعّل بعد.',
      DATABASE_SCHEMA_MISMATCH: 'بنية قاعدة البيانات لا تطابق إصدار السيرفر. نفّذ ترحيل V1.3.',
      DATABASE_FUNCTION_NOT_FOUND: 'دوال قاعدة البيانات غير مثبتة. نفّذ ملف phase4-production-repair.sql.',
      INVALID_IDENTIFIER: 'معرّف غير صالح. حدّث الصفحة وحاول مجددًا.'
    };
    throw new Error(messages[data.error] || data.message || data.error || `HTTP ${response.status}`);
  }
  return data;
}

// Auth, profile, and room API methods target the V0.6 backend routes.
export const api = {
  register: (payload) => apiRequest("/v1/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  login: (payload) => apiRequest("/v1/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  me: () => apiRequest("/v1/me"),
  logout: () => { localStorage.removeItem("phantom_access_token"); localStorage.removeItem("phantom_refresh_token"); },
  rooms: () => apiRequest("/v1/rooms"),
  createRoom: (payload) => apiRequest("/v1/rooms", { method: "POST", body: JSON.stringify(payload) }),
  closeRoom: (roomId) => apiRequest(`/v1/rooms/${encodeURIComponent(roomId)}`, { method: 'DELETE' }),
  livekitToken: (roomId) => apiRequest(`/v1/rooms/${encodeURIComponent(roomId)}/livekit-token`, { method: "POST" })
};

// V1.2 authenticated live-room and economy operations.
Object.assign(api, {
  roomStage: (roomId) => apiRequest(`/v1/rooms/${encodeURIComponent(roomId)}/stage`),
  requestSeat: (roomId) => apiRequest(`/v1/rooms/${encodeURIComponent(roomId)}/seat-requests`, { method: 'POST' }),
  acceptSeat: (roomId, requestId, seatNo) => apiRequest(`/v1/rooms/${encodeURIComponent(roomId)}/seat-requests/${encodeURIComponent(requestId)}/accept`, { method: 'POST', body: JSON.stringify({ seatNo }) }),
  leaveSeat: (roomId) => apiRequest(`/v1/rooms/${encodeURIComponent(roomId)}/seats/me`, { method: 'DELETE' }),
  roomGifts: (roomId) => apiRequest(`/v1/rooms/${encodeURIComponent(roomId)}/gifts`),
  sendRoomGift: (roomId, receiverId, giftId, quantity = 1) => apiRequest(`/v1/rooms/${encodeURIComponent(roomId)}/gifts`, { method: 'POST', body: JSON.stringify({ receiverId, giftId, quantity }) }),
  wallet: () => apiRequest('/v1/wallet')
});
