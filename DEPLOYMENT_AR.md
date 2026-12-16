# PHANTOM VOICE V1.2 — نشر الغرف الحية والمقاعد والهدايا

## مهم: بنية المستودع
هذه الحزمة مرتبة بنفس بنية مستودع GitHub الحالي:
- الواجهة في جذر المستودع: `index.html`, `css/`, `js/`.
- Backend في: `backend/backend/`.

## 1) إعداد Railway — نفّذ هذه الخطوات بالترتيب
1. افتح خدمة `hamo-social-platform` ثم Settings → Source.
2. اجعل **Root Directory** بالضبط: `/backend/backend`.
3. اجعل Start Command: `npm start` (أو اتركه فارغًا ليستخدم `scripts.start` من package.json).
4. في Variables أضف المتغيرات التالية بأسمائها حرفيًا:

| Variable | القيمة |
|---|---|
| `SUPABASE_URL` | `https://jweovbglwiztbtllzorj.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | مفتاح Supabase السري Secret/service_role من إعدادات API — لا ترسله لأحد ولا تضعه في الواجهة |
| `SUPABASE_ANON_KEY` | مفتاح Supabase العام Publishable الذي يبدأ غالبًا بـ `sb_publishable_` أو anon legacy |
| `FRONTEND_ORIGIN` | رابط Vercel النهائي للواجهة، مثل `https://YOUR-APP.vercel.app` |
| `NODE_ENV` | `production` |

5. للصوت المباشر أضف كذلك:
   - `LIVEKIT_URL` = رابط `wss://...` من LiveKit
   - `LIVEKIT_API_KEY` = LiveKit API Key
   - `LIVEKIT_API_SECRET` = LiveKit API Secret المطابق

   عدم إعداد LiveKit لن يمنع تشغيل السيرفر أو تسجيل الحساب؛ فقط إصدار توكن الصوت سيعيد `LIVEKIT_NOT_CONFIGURED` إلى أن تضيف المتغيرات الثلاثة.

**توافق أسماء المفاتيح:** الكود يقبل أيضًا `SUPABASE_PUBLISHABLE_KEY` أو `SUPABASE_KEY` كمفتاح Auth عام بديل، ويقبل `SUPABASE_SECRET_KEY` بدل `SUPABASE_SERVICE_ROLE_KEY`. الأفضل استخدام الأسماء الأساسية في الجدول.

## 2) Supabase SQL
1. افتح مشروع Supabase نفسه.
2. افتح SQL Editor.
3. شغّل الملف الأساسي `backend/backend/supabase/schema.sql` إذا لم تكن قد شغّلته سابقًا. ثم شغّل `backend/backend/supabase/phase3-economy-seats.sql` لتفعيل المقاعد وطلبات الصعود والهدايا والمحفظة. خذ نسخة احتياطية قبل ترحيل V1.2.
4. في Authentication → URL Configuration، أضف رابط Vercel إلى Site URL / Redirect URLs عند الحاجة.
5. راجع Authentication → Providers وتأكد أن Email provider مفعّل. إذا كان تأكيد البريد مفعّلًا، يجب على المستخدم تأكيد البريد قبل أول دخول.

## 3) ارفع التحديث إلى GitHub من الهاتف
ارفع محتويات هذه الحزمة إلى جذر المستودع `pokspone/hamo-social-platform` مع استبدال الملفات القديمة، مع الحفاظ على المسارات كما هي. لا ترفع `node_modules` أو `.env` أو أي مفاتيح سرية.

بعد الرفع، Railway سيبدأ Deploy تلقائيًا. افتح Deployments وانتظر `SUCCESS`.

## 4) اختبار Backend
افتح:
`https://hamo-social-platform-production.up.railway.app/health`

المتوقع JSON فيه `"ok": true` و`"database": "configured"`. إذا ظهر `livekit: "not_configured"` فهذا لا يمنع تسجيل الحساب؛ أضف متغيرات LiveKit لاحقًا للصوت.

ثم اختبر من الواجهة على Vercel:
1. أنشئ حسابًا ببريد صحيح وكلمة مرور 8 أحرف على الأقل واسم مستخدم 3–24 حرفًا إنجليزيًا/أرقامًا/شرطة سفلية.
2. إذا ظهرت رسالة تأكيد البريد، افتح البريد واضغط التأكيد.
3. ارجع للواجهة وسجّل الدخول بنفس البريد وكلمة المرور.

## 5) Vercel Frontend
- Framework Preset: Other
- Root Directory: `./`
- Build Command: اتركه فارغًا
- Output Directory: `.`
- لا تجعل Root Directory هو مجلد backend.

## حدود يجب معرفتها بوضوح
V1.2 تضيف APIs للمقاعد وطلبات الصعود والهدايا وسجل المحفظة، مع صلاحيات نشر LiveKit للمضيف والمتحدث المقبول فقط. لا يوجد دفع أو شحن حقيقي. الرصيد يبدأ بصفر ويحتاج تمويل اختبار إداري آمن. يجب إجراء اختبارات حسابين وصوت مباشر بعد النشر؛ لا تعتبر نجاح رفع الملفات وحده دليلًا على نجاح خدمات LiveKit أو قاعدة البيانات.
