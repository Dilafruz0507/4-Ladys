# 4-Ladys — Onlayn Do'kon Loyihasi

SE201 Web Technologies fani bo'yicha semestr yakuniy loyihasi (2-mavzu: Onlayn do'kon).

## Jamoa a'zolari va rollar
- **Dilafruz Imomaliyeva (Dilafruz0507)** — Team Lead / Backend & Git boshqaruvi
- **Sevara Abdiazizova (abdiazizovasevara1)** — Frontend / UI
- **BolivevaS (BolivevaS)** — Backend / Ma'lumotlar bazasi
- **Hulkar (Hulkar17)** — Frontend / API integratsiya

## Loyihani ishga tushirish
1. Repozitoriyani klon qiling:
   `git clone https://github.com/Dilafruz0507/4-Ladys.git`
2. Loyiha papkasiga kiring va `.env.example` dan nusxa olib `.env` yarating:
   `cd 4-Ladys`
   `cp .env.example .env`
3. Backend paketlarini o'rnating va serverni ishga tushiring:
   `cd backend`
   `npm install`
   `npm start`
4. Frontend (`frontend/` papkasidagi HTML/CSS/JS fayllar) ni brauzerda yoki Live Server / statik server orqali oching.

## API Endpointlar ro'yxati
- `POST /api/auth/register` — Ro'yxatdan o'tish
- `POST /api/auth/login` — Tizimga kirish
- `GET /api/products` — Mahsulotlar ro'yxati (boshlang'ich API qo'shilgan)
- `GET /api/orders` / `POST /api/orders` — Buyurtmalar bilan ishlash (ishlab chiqilmoqda)

## AI jurnali
- Loyiha tuzilmasi, Git/GitHub jarayonlarini tartiblash, `README.md` hujjatini boyitish va kod/API bo'yicha yordam olishda AI vositalaridan foydalanildi. Yakuniy kodlar jamoa a'zolari tomonidan tekshirildi va sinovdan o'tkazildi.
