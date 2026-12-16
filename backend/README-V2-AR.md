# نشر PHANTOM VOICE API V2

1. في Railway اختر مجلد `backend` بوصفه Root Directory.
2. Build: `npm ci`
3. Start: `npm start`
4. استخدم Node 22 أو أحدث.
5. انسخ أسماء المتغيرات من `.env.example` وأدخل القيم الحقيقية داخل Railway Variables فقط.
6. بعد التشغيل افتح `/health` على دومين Railway. يجب أن يعيد `ok: true` و`database: online`.

تأكد من تثبيت ملفات SQL المطلوبة من `supabase/` بالترتيب المذكور في دليل النشر الرئيسي. لا تضع مفاتيح Service Role أو LiveKit Secret في الواجهة.
