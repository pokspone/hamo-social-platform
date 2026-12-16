import { escapeHTML } from "../ui.js";

export function renderAuth(mode = "login", error = "") {
  const register = mode === "register";
  return `<main class="auth-screen phantom-auth">
    <div class="auth-aurora"></div><section class="auth-card phantom-auth-card">
      <div class="auth-emblem"><div class="auth-crown">♛</div><div class="auth-monogram">P</div></div>
      <div class="auth-brand"><div class="brand-name">PHANTOM <span>VOICE</span></div><div class="brand-caption">صوت يجمعنا · مجتمع يربطنا</div></div>
      <div class="auth-divider"><i></i><span> ${register ? "انضم إلى عالم PHANTOM" : "مرحباً بعودتك إلى عالم الصوت"} </span><i></i></div>
      <h1>${register ? "إنشاء حسابك" : "تسجيل الدخول"}</h1>
      <p class="auth-subtitle">${register ? "أنشئ هويتك وابدأ رحلتك الصوتية." : "ادخل إلى غرفك ومجتمعك المفضل."}</p>
      <form id="${register ? "auth-register-form" : "auth-login-form"}" class="auth-form" novalidate>
        ${register ? `<label>اسم المستخدم<input name="username" minlength="3" maxlength="24" pattern="[A-Za-z0-9_]+" autocomplete="username" required placeholder="HAMO_59"></label><label>الاسم الظاهر<input name="displayName" minlength="2" maxlength="40" required placeholder="اسمك داخل التطبيق"></label>` : ""}
        <label>البريد الإلكتروني<input type="email" name="email" maxlength="254" autocomplete="email" required placeholder="name@example.com" dir="ltr"></label>
        <label>كلمة المرور<input type="password" name="password" minlength="8" maxlength="72" autocomplete="${register ? "new-password" : "current-password"}" required placeholder="8 أحرف على الأقل" dir="ltr"></label>
        <button class="button auth-submit" type="submit">${register ? "إنشاء الحساب ←" : "دخول إلى PHANTOM ←"}</button>
      </form>
      <div class="auth-switch">${register ? "لديك حساب بالفعل؟" : "ليس لديك حساب؟"} <button type="button" data-auth-mode="${register ? "login" : "register"}">${register ? "تسجيل الدخول" : "إنشاء حساب جديد"}</button></div>
      <p class="auth-privacy">حسابك محمي · تتم إدارة المصادقة عبر Supabase</p>
      ${error ? `<div class="auth-error" role="alert">${escapeHTML(error)}</div>` : ""}
      <small class="phantom-signature">PHANTOM VOICE · OFFICIAL</small>
    </section></main>`;
}
