# PHANTOM VOICE V0.5 — إصلاح التسجيل وتسجيل الدخول

- أضيفت بوابة تسجيل/إنشاء حساب حقيقية قبل دخول التطبيق.
- تسجيل الحساب وتسجيل الدخول يمران عبر Railway API ثم Supabase Auth.
- عند تفعيل تأكيد البريد، تظهر رسالة تطلب تأكيد البريد قبل تسجيل الدخول.
- تم إلغاء upsert المكرر لملف المستخدم؛ Trigger قاعدة البيانات وحده ينشئ profile، لتجنب تعارض الإنشاء وعدم السماح بتغيير role/VIP.
- تم توحيد مخطط الغرف على is_active ليتطابق مع SQL المقدم.
- أزيلت سياسات تعديل الملف الشخصي وإدخال الغرف من العميل؛ عمليات الكتابة تتم عبر backend الموثوق.

## نشر Railway
في المستودع الذي يظهر فيه المسار `backend/backend/src/server.js`، اضبط Root Directory على `backend/backend` (وليس `backend`). يجب أن يكون `package.json` موجودًا مباشرة داخل مجلد Root Directory.

## متغيرات Railway
`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `FRONTEND_ORIGIN`, `NODE_ENV=production`.

`FRONTEND_ORIGIN` يجب أن يساوي رابط Vercel الفعلي تمامًا، مثل `https://hamo-social-platform.vercel.app` إذا كان هذا هو النطاق المنشور. لا تستخدم مفتاح service-role في Vercel أو ملفات JS.

## اختبار
1. افتح `/health` على Railway وتأكد من `ok:true`.
2. افتح Vercel في نافذة خاصة، أنشئ حسابًا ببريد حقيقي وكلمة مرور 8 أحرف على الأقل.
3. إذا طُلب تأكيد البريد، افتح رسالة Supabase ثم ارجع وسجّل الدخول.
4. بعد الدخول يجب أن يظهر اسم الحساب بدل بيانات العرض المحلية.
