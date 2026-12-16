# Backend V1.2

نقاط API الجديدة (كلها تتطلب `Authorization: Bearer <Supabase access token>`):
- `GET /v1/rooms/:id/stage` المقاعد، وطلبات الصعود للمضيف فقط.
- `POST /v1/rooms/:id/seat-requests` طلب صعود.
- `POST /v1/rooms/:id/seat-requests/:requestId/accept` جسم JSON: `{ "seatNo": 1 }` — المضيف فقط.
- `DELETE /v1/rooms/:id/seats/me` مغادرة المقعد.
- `GET /v1/rooms/:id/gifts` كتالوج الهدايا.
- `POST /v1/rooms/:id/gifts` جسم JSON: `{ "receiverId": "UUID", "giftId": "rose", "quantity": 1 }`.
- `GET /v1/wallet` الرصيد وسجل المعاملات.

يجب تنفيذ `supabase/phase3-economy-seats.sql` قبل استخدام المسارات الجديدة. مفاتيح LiveKit السرية تبقى في Railway فقط.
