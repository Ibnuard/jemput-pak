# JemputPak

Web booking jasa antar jemput. Static FE + Google Apps Script + Sheets, no paid API.

## Stack

- **FE**: Vite + Tailwind v4 (vanilla JS)
- **Backend**: Google Apps Script + Google Sheets
- **Geocoding**: Nominatim (OpenStreetMap) — gratis
- **Routing/jarak**: OSRM public server — gratis
- **Hosting**: Cloudflare Pages / Vercel / Netlify (free tier)

## Struktur

```
JemputPak/
├── web/              # Vite + Tailwind FE
│   ├── src/
│   │   ├── lib/
│   │   │   ├── geocode.js     # Nominatim
│   │   │   ├── distance.js    # OSRM
│   │   │   ├── pricing.js     # tarif (placeholder)
│   │   │   └── booking.js     # POST ke Apps Script
│   │   ├── main.js
│   │   └── style.css
│   ├── index.html
│   └── .env.example
└── apps-script/
    └── Code.gs       # backend, deploy ke Apps Script
```

## Setup

### 1. Backend (Apps Script + Sheets)

1. Buka [sheets.new](https://sheets.new) untuk Sheet baru
2. Rename tab pertama jadi `Bookings`, isi row 1 dengan header:
   ```
   timestamp | name | wa | schedule | pickup | dropoff | pickupCoord | dropoffCoord | distanceKm | total | dp | status
   ```
3. `Extensions` → `Apps Script`, paste isi `apps-script/Code.gs`, save
4. `Deploy` → `New deployment` → type: `Web app`
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Copy URL deployment-nya

### 2. Frontend

```bash
cd web
pnpm install
cp .env.example .env
# edit .env, paste URL Apps Script ke VITE_APPS_SCRIPT_URL
pnpm dev
```

Build production:
```bash
pnpm build
```

Output ada di `web/dist/` — tinggal upload ke Cloudflare Pages / Vercel / Netlify.

## Konfigurasi tarif

Edit `web/src/lib/pricing.js`:

```js
export const PRICING = {
  baseFare: 5000,       // tarif buka pintu
  perKm: 4000,          // per km
  minimumCharge: 15000, // minimum
  dpPercent: 0.10,      // DP 10%
};
```

## Catatan

- Nominatim & OSRM public instance punya rate limit wajar untuk volume rendah (1-2 booking/hari aman). Kalau nanti rame, pertimbangkan self-host atau MapTiler/LocationIQ free tier.
- DP dibayar via transfer/QRIS, user kirim bukti via WA. Bapak verifikasi manual sebelum acc booking di Sheet (kolom `status`: pending → confirmed/rejected).
- Notifikasi FCM ke Android app menyusul, sudah ada placeholder di `Code.gs`.
