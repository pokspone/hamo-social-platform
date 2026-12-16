# PHANTOM VOICE — دليل النشر والتحديث

## ما الذي تحتويه هذه الحزمة؟
- الواجهة الثابتة في جذر المستودع: `index.html` و`css/` و`js/`.
- API في `backend/backend/`، ويجب أن يكون Root Directory لخدمة Railway هو `/backend/backend`.
- `vercel.json` يضبط رؤوس الأمان والتخزين المؤقت لملفات الواجهة. لا يوجد Build Command لأن الواجهة HTML/CSS/JS ثابتة.

## نشر الواجهة على Vercel
1. افتح Vercel ثم Add New → Project واربط مستودع GitHub `pokspone/hamo-social-platform`.
2. اختر Root Directory: `./` (جذر المستودع، وليس `backend`).
3. Framework Preset: Other.
4. Build Command: اتركه فارغًا.
5. Output Directory: `.` أو اترك الإعداد الافتراضي لجذر المشروع.
6. Deploy. بعد نجاح النشر افتح رابط `https://اسم-المشروع.vercel.app`.

لا تضف متغيرات سرية إلى Vercel؛ إعدادات المتصفح العامة موجودة في `js/config.js`. مفتاح Supabase Publishable فقط مسموح في المتصفح. لا تضع Service Role أو LiveKit API Secret في Vercel أو GitHub.

## تحديث Vercel بعد أي تعديل
إذا كان Vercel مربوطًا بنفس مستودع GitHub والفرع `main`:
- ارفع التعديلات إلى `main`، وسيبدأ Vercel Deployment تلقائيًا.
- من Vercel → Project → Deployments افتح أحدث نشر، وانتظر Ready.
- افتح الرابط واختبر الصفحة. إذا لم يظهر التحديث، استخدم Redeploy لأحدث commit أو امسح Cache المتصفح.

## نشر Backend على Railway
1. افتح خدمة API في Railway → Settings → Source.
2. Root Directory: `/backend/backend`.
3. Start Command: `npm start` (أو اتركه ليستخدم package.json).
4. Runtime: Node.js 22 أو أحدث.
5. أضف Railway Variables:
   - `SUPABASE_URL` = رابط مشروع Supabase.
   - `SUPABASE_SERVICE_ROLE_KEY` = مفتاح Supabase السري (لا تشاركه).
   - `SUPABASE_ANON_KEY` = مفتاح Supabase Publishable/Anon.
   - `FRONTEND_ORIGIN` = رابط Vercel النهائي بالضبط، مثل `https://اسم-المشروع.vercel.app`.
   - `NODE_ENV` = `production`.
   - `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` = بيانات LiveKit المطابقة؛ هذه مطلوبة لإصدار توكن الصوت فقط.
Railway يوفر `PORT` تلقائيًا. لا تضف أسرارًا إلى ملفات المشروع.

## إعداد Supabase
1. افتح SQL Editor في مشروع Supabase.
2. نفّذ الملف `backend/backend/supabase/schema.sql` كاملًا مرة واحدة.
3. تأكد من تفعيل Email provider في Authentication.
4. إذا كان تأكيد البريد مفعّلًا، يجب فتح رسالة البريد وتأكيد الحساب قبل تسجيل الدخول.
5. بعد النشر افحص `/health` على نطاق Railway. النجاح المتوقع HTTP 200 وJSON يحتوي `ok: true` و`database: online`. قيمة `livekit: not_configured` تعني أن الصوت غير مهيأ، ولا تمنع بدء API أو تسجيل الحساب.

## اختبار التسجيل
- جرّب بريدًا غير مسجل.
- اسم المستخدم: 3–24 حرفًا إنجليزيًا/أرقامًا/شرطة سفلية.
- الاسم الظاهر: حرفان على الأقل.
- كلمة المرور: 8–72 حرفًا.
- إذا طلب Supabase تأكيد البريد، أكّد البريد أولًا ثم سجّل الدخول.
- لا تستخدم حسابًا قديمًا بنفس البريد لاختبار التسجيل؛ استخدم بريد اختبار جديد.

## تحديث GitHub من Termux
من داخل مجلد المستودع:
```bash
git status
git add -A
git commit -m "Update PHANTOM VOICE"
git push origin main
```
إذا طلب GitHub كلمة مرور، استخدم Personal Access Token ككلمة المرور (لا ترسله في المحادثة). لا تضع Token داخل رابط Git أو ملف أوامر. إذا كان `git status` يقول working tree clean، فلا يوجد تعديل محلي جديد لرفعه.

## حدود الإصدار الحالي — لا تعتبرها مكتملة
الملفات الحالية توفر تسجيل/دخول حقيقيين عبر Supabase Auth، وفحص صحة API، ومسارات خلفية للغرف وإصدار LiveKit token. لكن واجهة الغرف والمقاعد والمايك والهدايا والمحفظة وVIP والوكالات والدعم ولوحة الإدارة تحتوي أجزاء محاكاة/محلية؛ إنشاء الغرف وعرضها في بعض عناصر الواجهة لا يزال محليًا، والمايك لا ينضم فعليًا إلى LiveKit من الواجهة. لا توجد بعد معاملات دفع/محفظة حقيقية أو إدارة أدوار كاملة أو نظام دعم خلفي. لذلك لا يمكن وصف كل وظائف التطبيق بأنها تعمل إنتاجيًا قبل إكمال الربط واختبارها.

## ملاحظات تشغيل مهمة
- `server.js` يستخدم `app.set('trust proxy', 1)` لمعالجة `X-Forwarded-For` خلف Proxy واحد مثل Railway، ويستورد `rateLimit` بالصيغة المسماة.
- لا تضبط `trust proxy` على `true` عشوائيًا. إذا تغيّرت طبقات الـ Proxy، راجع إعداد الثقة مع بنية الاستضافة.
- Vercel يستضيف الواجهة فقط؛ لا تشغّل Backend أو LiveKit عليه في هذا الإعداد.
