# PHANTOM VOICE Backend V1.2 — مواءمة API مع Android V3.8

## ما تم تنفيذه في هذه الدفعة
- إضافة `PATCH /v1/me` لتعديل الاسم الظاهر والنبذة للحساب المسجل فقط.
- إضافة `GET /v1/admin/overview` مع حماية سيرفرية `owner/admin`.
- أرقام لوحة الملخص تأتي من Supabase: عدد الحسابات، الغرف النشطة، ومجموع أرصدة المحافظ.
- لم تتم إضافة أرصدة تجريبية أو صلاحيات اعتمادًا على اسم المستخدم.

## ملاحظات مهمة
- لوحة الإدارة التفصيلية (إدارة المستخدمين/الوكالات/الهدايا) ليست ضمن هذا الإصلاح؛ هذا المسار يوفر الملخص فقط.
- يجب أن تكون migrations الخاصة بـ `wallet_accounts` مطبقة في Supabase. إذا لم تكن موجودة فسيرجع المسار خطأ قاعدة بيانات بدل عرض أرقام وهمية.
- دور `owner` أو `admin` يجب تعيينه من قاعدة البيانات بواسطة المالك، وليس من التطبيق.
- لم يتم اختبار اتصال حي بحساب Railway/Supabase في بيئة البناء هذه.

## فحص محلي
من مجلد `backend/backend`:
```bash
npm ci
node --check src/server.js
node --check src/routes/admin.js
node --check src/routes/auth.js
```

## Railway
Root Directory الصحيح لهذا الأرشيف هو `backend/backend` لأن `package.json` و`src/server.js` موجودان هناك.
Start Command: `npm start`.
لا ترفع `.env` أو مفاتيح الخدمة إلى GitHub.
