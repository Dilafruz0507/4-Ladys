# 4-Ladys — Onlayn Do'kon Loyihasi

SE201 Web Technologies fani bo'yicha semestr yakuniy loyihasi (2-mavzu: Onlayn do'kon).

## Jamoa a'zolari va rollar
- **Dilafruz Imomaliyeva (Dilafruz0507)** — Team Lead / Backend & Git boshqaruvi
- **Sevara Abdiazizova (abdiazizovasevara1)** — Frontend / UI
- **BolivevaS (BolivevaS)** — Database / Ma'lumotlar bazasi
- **Hulkar (Hulkar17)** — Frontend / API integratsiya

## Loyihani ishga tushirish
**Windows:** `ishga-tushirish.bat` faylini ikki marta bosing: paketlar o'rnatiladi, server ishga tushadi va sayt brauzerda ochiladi.

Qo'lda ishga tushirish:

1. Repozitoriyani klon qiling:
   `git clone https://github.com/Dilafruz0507/4-Ladys.git`
2. Loyiha papkasiga kiring va `.env.example` dan nusxa olib `.env` yarating:
   `cd 4-Ladys`
   `cp .env.example .env`
3. Backend paketlarini o'rnating va serverni ishga tushiring:
   `cd backend`
   `npm install`
   `npm start`
4. Brauzerda `http://localhost:3000` ni oching (frontend'ni ham shu server beradi). Port band bo'lsa, `.env` dagi `PORT` ni o'zgartiring.

Node.js 22.13 yoki undan yangi versiya kerak.

## Loyiha tuzilmasi
- `frontend/` — do'kon sahifalari, `frontend/admin/` — admin panel
- `backend/` — Express server, `backend/routes/` — API yo'llari
- `database/` — `schema.sql` (jadvallar), `seed.sql` (namunaviy mahsulotlar), `uploads/` (admin yuklagan rasmlar). SQLite bazasi `shop.db` birinchi ishga tushishda avtomatik yaratiladi; uni o'chirsangiz, baza noldan yaratiladi. Zaxira nusxa uchun `shop.db` va `uploads/` ni saqlang.

## API Endpointlar ro'yxati
- `POST /api/auth/register` — Ro'yxatdan o'tish
- `POST /api/auth/login` — Tizimga kirish
- `POST /api/auth/logout` — Chiqish (token kerak)
- `GET /api/auth/me`, `PUT /api/auth/me`, `PUT /api/auth/password` — Profil (token kerak)
- `POST /api/messages` — "Aloqa" sahifasidan xabar yuborish
- `GET /api/products`, `GET /api/products/:id` — Mahsulotlar
- `GET /api/products/:id/reviews` — Sharhlar, `POST` — sharh yozish: `{ rating, comment }` (token kerak, faqat mahsulotni olgan mijoz)
- `GET /api/orders` — O'z buyurtmalari (token kerak)
- `POST /api/orders` — Buyurtma berish (token kerak): `{ items: [{ productId, quantity, size }], phone, address }`. `size` faqat o'lchamli mahsulotlar uchun kerak
- `POST /api/orders/:id/cancel` — Yangi buyurtmani bekor qilish (token kerak)

Token `register` / `login` javobida keladi va `Authorization: Bearer <token>` sarlavhasida yuboriladi.

## Admin panel
- Manzil: `http://localhost:3000/admin`
- Login: `admin`, Parol: `admin123` (`.env.example` dagi boshlang'ich qiymatlar). Panelning "Sozlamalar" bo'limida yoki `.env` dagi `ADMIN_LOGIN` / `ADMIN_PASSWORD` orqali almashtiring
- Parol unutilsa: `node backend/reset-admin.js` (shundan keyin `.env` dagi login va parol ishlaydi)
- Imkoniyatlar: statistika, xabarlar, mahsulot rasmini yuklash, mahsulot qo'shish / tahrirlash / o'chirish, buyurtmalar holatini boshqarish, foydalanuvchilar ro'yxati va o'chirish
- API (login dan tashqari barchasi `Authorization: Bearer <token>` talab qiladi):
  - `POST /api/admin/login`, `POST /api/admin/logout`
  - `GET /api/admin/stats`, `GET /api/admin/users`, `DELETE /api/admin/users/:id`
  - `POST /api/admin/products`, `PUT /api/admin/products/:id`, `DELETE /api/admin/products/:id`
  - `GET /api/admin/orders`, `PUT /api/admin/orders/:id`
  - `PUT /api/admin/products/:id/image` — rasm yuklash, `GET /api/admin/messages`, `DELETE /api/admin/messages/:id`
  - `GET /api/admin/reviews`, `DELETE /api/admin/reviews/:id` — sharhlar
  - `GET /api/admin/account`, `PUT /api/admin/account` — login va parol

## AI jurnali
- Loyiha tuzilmasi, Git/GitHub jarayonlarini tartiblash, `README.md` hujjatini boyitish va kod/API bo'yicha yordam olishda AI vositalaridan foydalanildi. Yakuniy kodlar jamoa a'zolari tomonidan tekshirildi va sinovdan o'tkazildi.
