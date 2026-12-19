# MestarMachine

Simit üretim hattı tanıtım sitesi ve yönetim paneli. Plan: `Proje Plani.md`.

## Gerekenler
Node.js 24+ ve Docker Desktop (açık olmalı).

## Kurulum ve çalıştırma
```
npm run setup   # bir kez: .env üretir, paketleri kurar
npm run dev     # veritabanı, API (4000) ve site (3000)
```
- Site: http://localhost:3000
- Panel: http://localhost:3000/yonetim
- İlk giriş: `.env` içindeki `ADMIN_USERNAME` / `ADMIN_PASSWORD`. Panel hemen yeni parola ister.

## Test
`npm test` ayrı bir `mestar_test` veritabanı kurar; asıl verilere dokunmaz.

## Klasörler
`backend/` NestJS + Prisma, `frontend/` Next.js, `deploy/` veritabanı kurulum betiği.

## Yayın
`deploy/KURULUM.md` dosyasına bakın (Docker, Caddy ile HTTPS, yedekleme).
