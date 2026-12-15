# دليل تشغيل PHANTOM VOICE — النسخة المتكاملة V0.4

## قبل أي رفع
**لا ترسل API Secret هنا ولا تضعه في ملفات الواجهة.** لأن API Key الذي سبق مشاركته في المحادثة أصبح مكشوفًا، الأفضل إنشاء API Key جديد من لوحة LiveKit ثم وضع الزوج الجديد (Key + Secret) في Railway فقط.

## 1) إعداد Supabase
1. افتح مشروع Supabase.
2. افتح SQL Editor.
3. انسخ محتوى `backend/supabase/schema.sql` كاملًا وشغّله.
4. من Project Settings / API انسخ المفتاح السري Service Role إلى Railway فقط. انسخ كذلك المفتاح العام Publishable/Anon لإعداد `SUPABASE_ANON_KEY` في Railway.

## 2) إعداد Railway Backend
1. افتح خدمة Railway المرتبطة بمستودع GitHub.
2. اجعل Root Directory = `/backend` إذا كان المستودع يحتوي مجلد backend في الجذر.
3. أضف المتغيرات التالية في Variables:
   - `SUPABASE_URL` = رابط مشروع Supabase
   - `SUPABASE_SERVICE_ROLE_KEY` = Service Role Secret (سري)
   - `SUPABASE_ANON_KEY` = Publishable/Anon key
   - `LIVEKIT_URL` = عنوان wss الخاص بمشروع LiveKit
   - `LIVEKIT_API_KEY` = API Key الجديد
   - `LIVEKIT_API_SECRET` = API Secret المطابق (سري)
   - `FRONTEND_ORIGIN` = رابط Vercel بعد نشر الواجهة
   - `NODE_ENV` = `production`
   - `PORT` = `3000` (Railway غالبًا يمرر PORT تلقائيًا)
4. Start Command: `npm start`.
5. بعد نجاح النشر افتح `https://hamo-social-platform-production.up.railway.app/health` وتأكد أن الرد يحتوي `ok: true`.

## 3) رفع الواجهة على Vercel
ارفع محتويات مجلد `PHANTOM-VOICE` (وليس ملف ZIP نفسه) كمشروع Static إلى Vercel. لا تضع مجلد backend ضمن نشر الواجهة إذا كان Railway ينشره من Root Directory منفصل.

## 4) اختبار الحساب والغرف
الـ API الحالي يدعم إنشاء حساب بالبريد وكلمة المرور، تسجيل الدخول، قراءة الحساب الحالي، إنشاء/عرض الغرف، وإصدار LiveKit Token من الخادم. يجب أولًا نجاح `/health` وتشغيل SQL Schema وإعداد متغيرات Railway.

## ملاحظات صريحة عن حالة النسخة
- واجهة التطبيق الأصلية ما زالت تحتوي أجزاء عرض تجريبية في المحفظة والهدايا وVIP والدعم ولوحة الإدارة.
- الصوت المباشر يحتاج توصيل واجهة LiveKit Client SDK وأحداث المقاعد/المايك؛ إصدار Token من Backend وحده لا يشغّل الصوت تلقائيًا.
- لا يوجد نظام دفع أو شحن حقيقي أو تحويل أرباح.
- لا تمنح حسابك دور Owner يدويًا من المتصفح. ترقية الدور يجب أن تتم من قاعدة البيانات بواسطة مالك المشروع بعد التحقق من هوية الحساب.
