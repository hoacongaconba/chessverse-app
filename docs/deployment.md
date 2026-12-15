# Hướng dẫn Triển khai (Deployment Guide) — ChessVerse

## 1. Chạy Local trên máy Windows / macOS / Linux
```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```
Truy cập `http://localhost:3000`.

## 2. Deploy Production 1-Click lên Vercel + Neon PostgreSQL
1. Tạo Database PostgreSQL miễn phí tại **Neon** (`https://console.neon.tech`) và copy `DATABASE_URL` (`postgresql://...?sslmode=require`).
2. Import repo `hoacongaconba/chessverse-app` tại `https://vercel.com/new`.
3. Thêm 2 biến môi trường bắt buộc:
   - `DATABASE_URL`: chuỗi PostgreSQL từ Neon
   - `SESSION_SECRET`: chuỗi ngẫu nhiên dài tối thiểu 32 ký tự
4. *(Tùy chọn mở rộng)* Có thể thêm `LICHESS_API_TOKEN` (mở rộng live Explorer) hoặc `GEMINI_API_KEY` (nâng cấp AI Coach).
5. Bấm **Deploy** — `vercel.json` sẽ tự chạy `npm run vercel-build` để sinh Prisma Client PostgreSQL, đồng bộ 9 bảng lên Neon và build Next.js 15.

## 3. Đóng gói App Android / iOS bằng Capacitor 7
```bash
# Windows PowerShell
$env:CAPACITOR_SERVER_URL="https://<your-chessverse>.vercel.app"
npx cap add android
npm run cap:sync
npx cap open android
```
*(Thư mục `android/` và `ios/` được loại trừ trong `.gitignore` để giữ repo nhẹ và sạch.)*
