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
  const token = localStorage.getItem("phantom_access_token");
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await timedFetch(`${CONFIG.API_BASE_URL}${path}`, { ...options, headers });
  const raw = await response.text();
  let data; try { data = raw ? JSON.parse(raw) : {}; } catch { data = { message: raw }; }
  if (!response.ok) throw new Error(data.message || data.error || `HTTP ${response.status}`);
  return data;
}

// The following methods use the API contract documented for PHANTOM VOICE V0.2.
// They remain dormant until matching routes are deployed on Railway.
export const api = {
  register: (payload) => apiRequest("/v1/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  register: (payload) => apiRequest("/v1/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  login: (payload) => apiRequest("/v1/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  me: () => apiRequest("/v1/me"),
  updateMe: (payload) => apiRequest("/v1/me", { method: "PATCH", body: JSON.stringify(payload) }),
  rooms: () => apiRequest("/v1/rooms"),
  createRoom: (payload) => apiRequest("/v1/rooms", { method: "POST", body: JSON.stringify(payload) }),
  livekitToken: (roomId) => apiRequest(`/v1/rooms/${encodeURIComponent(roomId)}/livekit-token`, { method: "POST" })
};
