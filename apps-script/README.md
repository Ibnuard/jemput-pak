# JemputPak Apps Script Backend

Tiga file:
- `Code.gs` — router utama (terima booking dari web, route webhook Pakasir)
- `Pakasir.gs` — handler webhook pembayaran + create transaction API
- `Fcm.gs` — kirim notifikasi push ke HP bapak via FCM HTTP v1

## Setup Sheet

Buat sheet bernama `Bookings` dengan header row 1 (19 kolom):

| A | B | C | D | E | F | G | H | I | J | K | L | M | N | O | P | Q | R | S |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| timestamp | name | wa | schedule | pickup | pickupDetail | dropoff | dropoffDetail | pickupCoord | dropoffCoord | deadheadKm | tripKm | totalKm | total | dp | sisa | status | orderRef | paidAt |

## Setup Apps Script

1. Sheet → `Extensions` → `Apps Script`
2. Bikin 3 file di editor: `Code.gs`, `Pakasir.gs`, `Fcm.gs` — paste isi masing-masing
3. `Project Settings` (gear icon) → `Script Properties` → tambahkan:

| Property | Value |
|----------|-------|
| `PAKASIR_SLUG` | Slug proyek Pakasir |
| `PAKASIR_API_KEY` | API key proyek Pakasir |
| `FCM_PROJECT_ID` | Project ID Firebase |
| `FCM_CLIENT_EMAIL` | Service account `client_email` |
| `FCM_PRIVATE_KEY` | Service account `private_key` (paste apa adanya) |
| `FCM_DEVICE_TOKEN` | FCM token HP bapak |

4. Deploy → `New deployment` → `Web app`:
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Copy URL deployment → paste ke `web/.env`:
   ```
   VITE_APPS_SCRIPT_URL=https://script.google.com/.../exec
   ```

## Setup Pakasir

1. Daftar di pakasir.com, buat Proyek
2. Catat **Slug** dan **API Key**
3. Set **Webhook URL** = URL deployment Apps Script
4. Paste slug dan API key ke Script Properties
5. Bisa test dulu pakai mode Sandbox + Payment Simulation API

## Setup Firebase / FCM

1. console.firebase.google.com → buat project
2. `Project Settings` → `Service accounts` → `Generate new private key` → download JSON
3. Pakai `project_id`, `client_email`, `private_key` dari JSON itu untuk Script Properties
4. Bikin app Android → saat pertama kali launch, kirim FCM token ke Apps Script (atau paste manual ke `FCM_DEVICE_TOKEN`)

## FE Environment Variables

Di `web/.env`:
```
VITE_APPS_SCRIPT_URL=https://script.google.com/macros/s/.../exec
VITE_PAKASIR_SLUG=your-slug
VITE_REDIRECT_URL=https://jemputpak.yourdomain.com
```

## Flow

```
1. User isi form → klik "Pesan sekarang"
2. FE POST ke Apps Script → handleBooking() → Sheet (status: pending, orderRef: JP-xxx)
3. FE redirect ke Pakasir:
   https://app.pakasir.com/pay/{slug}/{dp}?order_id={orderRef}&qris_only=1&redirect=...
4. User scan QRIS → bayar
5. Pakasir webhook → Apps Script handlePakasirWebhook()
   → verifikasi via Transaction Detail API
   → Sheet (status: paid, paidAt)
   → sendFcmNotification() → HP bapak bunyi
6. Bapak acc/reject dari app Android (nanti)
```

## Update deployment

Tiap edit `.gs`: `Deploy` → `Manage deployments` → edit → `Version: New version` → Deploy.
URL tetap sama, gak perlu ganti `.env`.
