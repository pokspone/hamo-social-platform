import { escapeHTML } from "../ui.js";

export function renderAuth(mode = "login", error = "") {
  const register = mode === "register";
  return `<main class="auth-screen"><section class="auth-card">
    <div class="auth-brand"><div class="brand-mark">P</div><div class="brand-name">PHANTOM VOICE</div><div class="brand-caption">REAL COMMUNITY · REAL ACCOUNTS</div></div>
    <div class="eyebrow">SECURE ACCOUNT ACCESS</div>
    <h1>${register ? "إنشاء حساب جديد" : "مرحبًا بعودتك"}</h1>
    <p class="auth-subtitle">${register ? "أنشئ حسابك للانضمام إلى مجتمع PHANTOM VOICE." : "سجّل الدخول للوصول إلى مجتمع PHANTOM VOICE."}</p>
    <form id="${register ? "auth-register-form" : "auth-login-form"}" class="auth-form" novalidate>
      ${register ? `<label>اسم المستخدم<input name="username" minlength="3" maxlength="24" pattern="[A-Za-z0-9_]+" autocomplete="username" required placeholder="HAMO_59"></label><label>الاسم الظاهر<input name="displayName" minlength="2" maxlength="40" required placeholder="اسمك داخل التطبيق"></label>` : ""}
      <label>البريد الإلكتروني<input type="email" name="email" maxlength="254" autocomplete="email" required placeholder="name@example.com" dir="ltr"></label>
      <label>كلمة المرور<input type="password" name="password" minlength="8" maxlength="72" autocomplete="${register ? "new-password" : "current-password"}" required placeholder="8 أحرف على الأقل" dir="ltr"></label>
      <button class="button auth-submit" type="submit">${register ? "إنشاء الحساب" : "تسجيل الدخول"}</button>
    </form>
    <div class="auth-switch">${register ? "لديك حساب بالفعل؟" : "ليس لديك حساب؟"} <button type="button" data-auth-mode="${register ? "login" : "register"}">${register ? "تسجيل الدخول" : "إنشاء حساب"}</button></div>
    <p class="auth-privacy">الحسابات وكلمات المرور تُدار بأمان عبر Supabase Auth. لا تشارك كلمة مرورك مع أي شخص.</p>
    ${error ? `<div class="auth-error" role="alert">${escapeHTML(error)}</div>` : ""}
  </section></main>`;
}
