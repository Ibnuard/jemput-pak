import "./style.css";
import { geocode } from "./lib/geocode.js";
import { calculatePrice, PRICING } from "./lib/pricing.js";
import { submitBooking } from "./lib/booking.js";
import { openMapPicker } from "./lib/map-picker.js";
import { saveLastPhone } from "./lib/phone.js";

const rupiah = (n) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);

const mapIllustration = `
<svg viewBox="0 0 520 300" xmlns="http://www.w3.org/2000/svg" class="h-full w-full" aria-hidden="true">
  <defs>
    <linearGradient id="land" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f0fdf4"/>
      <stop offset="1" stop-color="#fefce8"/>
    </linearGradient>
  </defs>
  <rect width="520" height="300" fill="url(#land)" rx="20"/>

  <!-- Road connecting all points -->
  <path d="M100 120 C 150 130, 180 165, 240 155 C 300 145, 320 100, 370 105 C 420 110, 420 190, 430 210" stroke="#d6d3d1" stroke-width="6" fill="none" stroke-linecap="round"/>
  <path d="M100 120 C 150 130, 180 165, 240 155 C 300 145, 320 100, 370 105 C 420 110, 420 190, 430 210" stroke="#fafaf9" stroke-width="1.5" fill="none" stroke-dasharray="8 10" stroke-linecap="round"/>

  <!-- Karangpucung -->
  <circle cx="100" cy="120" r="28" fill="#10b981" opacity="0.08"/>
  <circle cx="100" cy="120" r="14" fill="#fff" stroke="#10b981" stroke-width="2.5" filter="drop-shadow(0 1px 2px rgba(0,0,0,0.08))"/>
  <circle cx="100" cy="120" r="5.5" fill="#10b981"/>
  <text x="100" y="158" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="600" fill="#065f46">Karangpucung</text>

  <!-- Sidareja -->
  <circle cx="240" cy="155" r="28" fill="#f59e0b" opacity="0.08"/>
  <circle cx="240" cy="155" r="14" fill="#fff" stroke="#f59e0b" stroke-width="2.5" filter="drop-shadow(0 1px 2px rgba(0,0,0,0.08))"/>
  <circle cx="240" cy="155" r="5.5" fill="#f59e0b"/>
  <text x="240" y="193" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="600" fill="#92400e">Sidareja</text>

  <!-- Majenang -->
  <circle cx="370" cy="105" r="28" fill="#10b981" opacity="0.08"/>
  <circle cx="370" cy="105" r="14" fill="#fff" stroke="#10b981" stroke-width="2.5" filter="drop-shadow(0 1px 2px rgba(0,0,0,0.08))"/>
  <circle cx="370" cy="105" r="5.5" fill="#10b981"/>
  <text x="370" y="143" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="600" fill="#065f46">Majenang</text>

  <!-- Cilacap -->
  <circle cx="430" cy="210" r="28" fill="#0ea5e9" opacity="0.08"/>
  <circle cx="430" cy="210" r="14" fill="#fff" stroke="#0ea5e9" stroke-width="2.5" filter="drop-shadow(0 1px 2px rgba(0,0,0,0.08))"/>
  <circle cx="430" cy="210" r="5.5" fill="#0ea5e9"/>
  <text x="430" y="248" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="600" fill="#075985">Cilacap</text>

  <!-- Subtle label -->
  <text x="260" y="278" text-anchor="middle" font-family="Inter, sans-serif" font-size="10" fill="#a8a29e" letter-spacing="0.5">Cilacap Barat &amp; sekitarnya</text>
</svg>
`;

document.querySelector("#app").innerHTML = `
  <div class="min-h-screen bg-stone-50 text-stone-900 antialiased">
    <nav class="sticky top-0 z-30 border-b border-stone-200/80 bg-stone-50/85 backdrop-blur">
      <div class="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <a href="#top" class="flex items-center gap-2">
          <span class="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-sm shadow-emerald-700/20">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-5 w-5">
              <path d="M5 17h14M6 17l1.5-5h9L18 17M7.5 12l1-3h7l1 3M9 17v2M15 17v2"/>
              <circle cx="8" cy="17" r="1.5"/><circle cx="16" cy="17" r="1.5"/>
            </svg>
          </span>
          <span class="text-base font-semibold tracking-tight">JemputPak</span>
        </a>
        <div class="hidden items-center gap-7 text-sm text-stone-600 sm:flex">
          <a href="#area" class="hover:text-stone-900">Area layanan</a>
          <a href="#cara-kerja" class="hover:text-stone-900">Cara pesan</a>
          <a href="#tarif" class="hover:text-stone-900">Tarif</a>
          <a href="#faq" class="hover:text-stone-900">FAQ</a>
        </div>
        <div class="flex items-center gap-2">
          <a href="/tracking.html" class="rounded-full border border-stone-300 bg-white px-4 py-1.5 text-xs font-semibold text-stone-700 hover:border-stone-400 sm:text-sm">
            Sudah pesan?
          </a>
          <a href="#booking" class="rounded-full bg-stone-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 sm:text-sm">
            Pesan
          </a>
        </div>
      </div>
    </nav>

    <section id="top" class="relative overflow-hidden">
      <div class="pointer-events-none absolute inset-0 -z-10">
        <div class="absolute -top-32 -left-24 h-96 w-96 rounded-full bg-emerald-200/50 blur-3xl"></div>
        <div class="absolute -top-20 right-0 h-80 w-80 rounded-full bg-amber-100/70 blur-3xl"></div>
        <svg class="absolute inset-x-0 bottom-0 w-full opacity-40" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,80 C 240,40 480,120 720,80 C 960,40 1200,120 1440,80 L1440,120 L0,120 Z" fill="#a7f3d0"/>
        </svg>
      </div>

      <div class="mx-auto grid max-w-6xl gap-10 px-4 pt-10 pb-16 sm:px-6 lg:grid-cols-[1.05fr_minmax(0,1fr)] lg:gap-16 lg:pt-16 lg:pb-20">
        <div class="flex flex-col justify-center">
          <span class="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-white/70 px-3 py-1 text-xs font-medium text-emerald-800 backdrop-blur">
            <span class="relative flex h-2 w-2">
              <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70"></span>
              <span class="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
            </span>
            Hari ini Pak supir siap jalan
          </span>

          <h1 class="mt-5 text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl lg:text-6xl">
            Butuh diantar?
            <span class="bg-gradient-to-r from-emerald-700 to-emerald-500 bg-clip-text text-transparent">Tinggal pesan, beres.</span>
          </h1>

          <p class="mt-5 max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg">
            Antar jemput langsung sama Pak supir kami. Mobil pribadi, harga pasti, gak pakai ribet.
            Cocok buat ke pasar, ke stasiun, jenguk keluarga, atau jalan jauh sekalian.
          </p>

          <div class="mt-7 flex flex-wrap items-center gap-3">
            <a href="#booking" class="group inline-flex items-center gap-2 rounded-full bg-stone-900 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-stone-900/15 hover:bg-stone-800">
              Pesan dulu, yuk
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4 transition group-hover:translate-x-0.5">
                <path d="M5 12h14M13 5l7 7-7 7"/>
              </svg>
            </a>
            <a href="#cara-kerja" class="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-800 hover:border-stone-400">
              Caranya gimana?
            </a>
          </div>

          <dl class="mt-10 grid max-w-md grid-cols-3 gap-6">
            <div>
              <dt class="text-xs uppercase tracking-wider text-stone-500">Area</dt>
              <dd class="mt-1 text-lg font-semibold text-stone-900">Cilacap Barat</dd>
            </div>
            <div>
              <dt class="text-xs uppercase tracking-wider text-stone-500">Konfirmasi</dt>
              <dd class="mt-1 text-lg font-semibold text-stone-900">&lt; 30 menit</dd>
            </div>
            <div>
              <dt class="text-xs uppercase tracking-wider text-stone-500">DP awal</dt>
              <dd class="mt-1 text-lg font-semibold text-stone-900">Ongkos jemput</dd>
            </div>
          </dl>
        </div>

        <div id="booking" class="lg:pt-2 scroll-mt-24">
          <div class="relative">
            <div class="absolute -inset-1 -z-10 rounded-3xl bg-gradient-to-br from-emerald-300/40 via-white to-amber-200/40 blur-md"></div>
            <div class="rounded-3xl border border-stone-200 bg-white/95 p-5 shadow-xl shadow-stone-900/5 backdrop-blur sm:p-7">
              <div class="flex items-center justify-between">
                <h2 class="text-lg font-semibold text-stone-900 sm:text-xl">Mau ke mana hari ini?</h2>
              </div>
              <p class="mt-1 text-sm text-stone-500">Isi dulu, lihat harganya, baru bayar DP.</p>

              <form id="booking-form" class="mt-5 space-y-3.5">
                <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label class="mb-1 block text-xs font-medium text-stone-700" for="name">Nama kamu</label>
                    <input id="name" name="name" type="text" required autocomplete="name"
                      class="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 placeholder-stone-400 transition focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15"
                      placeholder="Biar Pak supir tahu" />
                  </div>
                  <div>
                    <label class="mb-1 block text-xs font-medium text-stone-700" for="wa">Nomor WhatsApp</label>
                    <input id="wa" name="wa" type="tel" required inputmode="numeric" pattern="08[0-9]{8,12}" autocomplete="tel-national"
                      class="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 placeholder-stone-400 transition focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15"
                      placeholder="08xxxxxxxxxx" />
                  </div>
                </div>

                <div>
                  <label class="mb-1 block text-xs font-medium text-stone-700" for="schedule">Mau diantar / dijemput kapan?</label>
                  <input id="schedule" name="schedule" type="datetime-local" required
                    class="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 transition focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15" />
                </div>

                <div class="relative rounded-2xl border border-stone-200 bg-stone-50/60 p-3.5">
                  <div class="absolute left-[27px] top-12 bottom-12 w-px bg-stone-300"></div>

                  <div class="flex items-start gap-3">
                    <span class="mt-2 grid h-5 w-5 shrink-0 place-items-center">
                      <span class="h-2.5 w-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-500/15"></span>
                    </span>
                    <div class="flex-1">
                      <label class="mb-1.5 block text-xs font-medium text-stone-700">Dijemput dari mana?</label>
                      <button type="button" data-map="pickup"
                        class="flex w-full items-center justify-between gap-2 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 px-3.5 py-3 text-left text-sm font-semibold text-emerald-700 transition hover:border-emerald-400 hover:bg-emerald-50">
                        <span class="inline-flex items-center gap-2">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 1 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                          <span data-label="pickup">Pilih lokasi lewat peta</span>
                        </span>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4 shrink-0"><path d="M9 18l6-6-6-6"/></svg>
                      </button>
                      <p data-coord="pickup" class="mt-1 hidden text-[11px] text-emerald-700"></p>
                      <div data-detail-wrap="pickup" class="mt-2 hidden">
                        <input id="pickup_detail" name="pickup_detail" type="text"
                          class="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder-stone-400 transition focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15"
                          placeholder="Detail tambahan (mis. depan warung biru, RT 03)" />
                      </div>
                      <input id="pickup" name="pickup" type="hidden" />
                    </div>
                  </div>

                  <div class="mt-3 flex items-start gap-3">
                    <span class="mt-2 grid h-5 w-5 shrink-0 place-items-center">
                      <span class="h-2.5 w-2.5 rounded-sm bg-amber-500 ring-4 ring-amber-500/15"></span>
                    </span>
                    <div class="flex-1">
                      <label class="mb-1.5 block text-xs font-medium text-stone-700">Mau diantar ke mana?</label>
                      <button type="button" data-map="dropoff"
                        class="flex w-full items-center justify-between gap-2 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50/50 px-3.5 py-3 text-left text-sm font-semibold text-amber-700 transition hover:border-amber-400 hover:bg-amber-50">
                        <span class="inline-flex items-center gap-2">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 1 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                          <span data-label="dropoff">Pilih lokasi lewat peta</span>
                        </span>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4 shrink-0"><path d="M9 18l6-6-6-6"/></svg>
                      </button>
                      <p data-coord="dropoff" class="mt-1 hidden text-[11px] text-amber-700"></p>
                      <div data-detail-wrap="dropoff" class="mt-2 hidden">
                        <input id="dropoff_detail" name="dropoff_detail" type="text"
                          class="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder-stone-400 transition focus:border-amber-500 focus:outline-none focus:ring-4 focus:ring-amber-500/15"
                          placeholder="Detail tambahan (mis. masuk gerbang utama)" />
                      </div>
                      <input id="dropoff" name="dropoff" type="hidden" />
                    </div>
                  </div>
                </div>

                <button type="button" id="estimate-btn"
                  class="group relative w-full overflow-hidden rounded-xl bg-stone-900 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-stone-900/15 transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60">
                  <span class="relative z-10 inline-flex items-center justify-center gap-2">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4">
                      <path d="M3 6h18M6 12h12M9 18h6"/>
                    </svg>
                    Cek harganya
                  </span>
                </button>
              </form>

              <div id="estimate" class="mt-4 hidden overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white">
                <div class="p-4">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-semibold uppercase tracking-wider text-emerald-700">Estimasi</span>
                    <span id="est-distance" class="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-stone-700 ring-1 ring-stone-200"></span>
                  </div>

                  <div class="mt-3 space-y-1.5 rounded-xl bg-white px-3 py-2.5 ring-1 ring-stone-200">
                    <div class="flex items-center justify-between text-xs text-stone-500">
                      <span>Jemput dari pangkalan</span>
                      <span id="est-deadhead" class="font-medium text-stone-700"></span>
                    </div>
                    <div class="flex items-center justify-between text-xs text-stone-500">
                      <span>Perjalanan kamu</span>
                      <span id="est-trip" class="font-medium text-stone-700"></span>
                    </div>
                    <div class="flex items-center justify-between text-xs text-stone-500">
                      <span>Tarif</span>
                      <span class="font-medium text-stone-700">${rupiah(PRICING.perKm)}/km</span>
                    </div>
                  </div>

                  <div class="mt-3 flex items-baseline justify-between">
                    <span class="text-sm text-stone-600">Total</span>
                    <span id="est-total" class="text-2xl font-bold text-stone-900"></span>
                  </div>

                  <div class="mt-3 space-y-2">
                    <div class="rounded-xl bg-emerald-50 px-3 py-2.5 ring-1 ring-emerald-200">
                      <div class="flex items-center justify-between">
                        <div>
                          <div class="text-xs font-semibold text-emerald-800">Bayar sekarang (DP)</div>
                          <div class="text-[11px] text-emerald-600">Ongkos jemput dari pangkalan</div>
                        </div>
                        <div id="est-dp" class="text-lg font-bold text-emerald-700"></div>
                      </div>
                    </div>
                    <div class="rounded-xl bg-stone-100 px-3 py-2.5 ring-1 ring-stone-200">
                      <div class="flex items-center justify-between">
                        <div>
                          <div class="text-xs font-semibold text-stone-700">Bayar nanti (cash)</div>
                          <div class="text-[11px] text-stone-500">Setelah sampai tujuan</div>
                        </div>
                        <div id="est-sisa" class="text-lg font-bold text-stone-700"></div>
                      </div>
                    </div>
                  </div>

                  <button type="button" id="submit-btn"
                    class="mt-3 w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60">
                    Pesan sekarang
                  </button>
                  <p class="mt-2 text-[11px] leading-relaxed text-stone-500">
                    Harga termasuk jarak Bapak menjemput dari pangkalan. Bisa beda dikit kalau di lapangan ada perubahan rute.
                  </p>
                  <div class="mt-2 flex items-start gap-1.5 rounded-lg bg-emerald-50/70 px-2.5 py-2 ring-1 ring-emerald-100">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700"><circle cx="12" cy="12" r="10"/><path d="M9 12l2 2 4-4"/></svg>
                    <p class="text-[11px] leading-relaxed text-stone-600">
                      DP balik penuh kalau pesanan dibatalin (maks. 1 jam sebelum jadwal) atau Pak supir gak konfirmasi.
                    </p>
                  </div>
                </div>
              </div>

              <div id="message" class="mt-3 hidden rounded-xl p-3 text-sm"></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="area" class="border-t border-stone-200 bg-white">
      <div class="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:gap-14 lg:py-20">
        <div class="flex flex-col justify-center">
          <span class="text-xs font-semibold uppercase tracking-widest text-emerald-700">Area layanan</span>
          <h2 class="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Fokus di Cilacap bagian barat</h2>
          <p class="mt-3 text-stone-600">
            Bapak hafal jalanannya, jadi sampainya cepat dan minim nyasar. Mau antar antar-kecamatan juga bisa.
          </p>

          <ul class="mt-6 grid grid-cols-2 gap-3 sm:max-w-md">
            ${[
              { n: "Karangpucung", c: "emerald" },
              { n: "Sidareja", c: "amber" },
              { n: "Majenang", c: "emerald" },
              { n: "Cilacap", c: "sky" },
            ]
              .map(
                (a) => `
              <li class="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50/50 px-3 py-2.5">
                <span class="grid h-7 w-7 place-items-center rounded-full bg-${a.c}-100 text-${a.c}-700">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5">
                    <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 1 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                  </svg>
                </span>
                <span class="text-sm font-medium text-stone-800">${a.n}</span>
              </li>`
              )
              .join("")}
          </ul>

          <p class="mt-5 text-sm text-stone-500">
            Di luar daerah ini? Tetap coba pesan saja &mdash; nanti Pak supir kabari bisa atau enggak via WhatsApp.
          </p>
        </div>

        <div class="relative">
          <div class="absolute -inset-2 -z-10 rounded-3xl bg-gradient-to-br from-emerald-200/40 to-amber-200/40 blur-xl"></div>
          <div class="overflow-hidden rounded-3xl border border-stone-200 bg-white p-3 shadow-sm">
            ${mapIllustration}
          </div>
        </div>
      </div>
    </section>

    <section id="cara-kerja" class="bg-stone-50">
      <div class="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div class="max-w-2xl">
          <span class="text-xs font-semibold uppercase tracking-widest text-emerald-700">Cara pesan</span>
          <h2 class="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Empat langkah, langsung jalan</h2>
          <p class="mt-3 text-stone-600">Gak perlu install aplikasi, gak perlu daftar. Langsung pesan aja.</p>
        </div>

        <ol class="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          ${[
            { n: "01", t: "Isi datanya", d: "Nama, nomor WA, sama tujuannya. Itu doang." },
            { n: "02", t: "Lihat harganya", d: "Estimasi langsung muncul, gak ada biaya kaget." },
            { n: "03", t: "Bayar DP dulu", d: "Bayar ongkos jemput sebagai tanda jadi. Bisa transfer atau QRIS." },
            { n: "04", t: "Bapak jemput", d: "Sisanya cash di tempat, pas sudah sampai tujuan." },
          ]
            .map(
              (s, i) => `
            <li class="group relative rounded-2xl border border-stone-200 bg-white p-5 transition hover:border-emerald-300 hover:shadow-sm">
              <div class="flex items-center justify-between">
                <div class="text-xs font-semibold tracking-wider text-emerald-700">${s.n}</div>
                ${
                  i < 3
                    ? `<svg class="hidden h-5 w-5 text-stone-300 lg:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 5l7 7-7 7"/></svg>`
                    : ""
                }
              </div>
              <div class="mt-3 text-base font-semibold text-stone-900">${s.t}</div>
              <p class="mt-1.5 text-sm leading-relaxed text-stone-600">${s.d}</p>
            </li>`
            )
            .join("")}
        </ol>
      </div>
    </section>

    <section class="border-t border-stone-200 bg-white">
      <div class="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.2fr] lg:gap-16 lg:py-20">
        <div>
          <span class="text-xs font-semibold uppercase tracking-widest text-emerald-700">Kenapa di sini?</span>
          <h2 class="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Bukan ojek online &mdash; layanan personal.</h2>
          <p class="mt-3 text-stone-600">
            Yang nyetir Pak supir sendiri. Mobilnya rapi, supirnya hafal jalan, dan bisa janjian khusus kalau jadwalnya unik.
          </p>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          ${[
            {
              t: "Harga jelas dari awal",
              d: "Hitung pakai kilometer, ditampilin sebelum pesan. Gak ada biaya nyelip-nyelip.",
              i: `<path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>`,
            },
            {
              t: "Konfirmasi cepat via WA",
              d: "Pesanan masuk, Pak supir langsung balas dalam menitan.",
              i: `<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>`,
            },
            {
              t: "Mobil pribadi, dirawat",
              d: "Bukan rental atau armada anonim, jadi nyaman dan terjaga.",
              i: `<path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2"/><circle cx="6.5" cy="16.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>`,
            },
            {
              t: "Bisa hari ini, bisa jadwalin",
              d: "Mau berangkat sekarang atau besok subuh? Sama-sama bisa.",
              i: `<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>`,
            },
          ]
            .map(
              (f) => `
            <div class="rounded-2xl border border-stone-200 bg-stone-50/40 p-5 transition hover:border-emerald-300 hover:bg-white">
              <span class="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-5 w-5">${f.i}</svg>
              </span>
              <div class="mt-3 text-base font-semibold text-stone-900">${f.t}</div>
              <p class="mt-1.5 text-sm leading-relaxed text-stone-600">${f.d}</p>
            </div>`
            )
            .join("")}
        </div>
      </div>
    </section>

    <section id="tarif" class="bg-stone-50">
      <div class="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div class="max-w-2xl">
          <span class="text-xs font-semibold uppercase tracking-widest text-emerald-700">Tarif</span>
          <h2 class="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Sederhana, dihitung per kilometer</h2>
          <p class="mt-3 text-stone-600">Jauh-deketnya, kamu udah tahu sebelum mesen.</p>
        </div>

        <div class="mt-10 grid gap-4 sm:grid-cols-3">
          ${[
            { l: "Per kilometer", v: rupiah(PRICING.perKm), s: "Mengikuti rute jalan", c: "amber" },
            { l: "Jemput dari pangkalan", v: "Dihitung otomatis", s: "Jadi DP / tanda jadi", c: "emerald" },
            { l: "Tanpa minimum", v: "Bayar sesuai jarak", s: "Adil, jauh-dekat", c: "sky" },
          ]
            .map(
              (t) => `
            <div class="group relative overflow-hidden rounded-2xl border border-stone-200 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-md">
              <div class="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-${t.c}-100/70 blur-xl"></div>
              <div class="relative">
                <div class="text-sm text-stone-500">${t.l}</div>
                <div class="mt-1 text-2xl font-bold tracking-tight text-stone-900">${t.v}</div>
                <div class="mt-0.5 text-xs text-stone-500">${t.s}</div>
              </div>
            </div>`
            )
            .join("")}
        </div>
        <p class="mt-5 text-sm text-stone-500">DP = ongkos jemput dari pangkalan. Sisanya cash di tempat.</p>
      </div>
    </section>

    <section id="faq" class="border-t border-stone-200 bg-white">
      <div class="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:py-20">
        <div class="text-center">
          <span class="text-xs font-semibold uppercase tracking-widest text-emerald-700">FAQ</span>
          <h2 class="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Pertanyaan yang sering ditanya</h2>
        </div>

        <div class="mt-10 space-y-3">
          ${[
            {
              q: "Kenapa harus bayar DP dulu sih?",
              a: "Biar pesanan-nya pasti aja, soalnya pakai mobil. DP-nya cuma ongkos jemput dari pangkalan ke lokasi kamu. Sisanya tetap cash setelah sampai.",
            },
            {
              q: "Kalau dibatalin, DP balik gak?",
              a: "Balik penuh, selama batalin minimal 1 jam sebelum jadwal. Kalau Pak supir yang gak bisa konfirmasi, otomatis balik juga. Tenang aja.",
            },
            {
              q: "Area layanannya sampai mana?",
              a: "Saat ini fokus di Karangpucung, Sidareja, Majenang, dan Cilacap. Di luar itu juga bisa dicoba &mdash; nanti dikabari kalau bisa atau tidak via WhatsApp.",
            },
            {
              q: "Bisa pesan buat hari ini juga?",
              a: "Bisa banget. Tinggal pilih jam berapa di formnya, Pak supir bakal balas cepat lewat WhatsApp.",
            },
            {
              q: "Kalau jadwal tiba-tiba berubah?",
              a: "Tinggal kabarin lewat WhatsApp. Kalau pemberitahuannya beberapa jam sebelum jadwal, biasanya bisa di-reschedule tanpa biaya tambahan.",
            },
            {
              q: "Mobilnya muat berapa orang?",
              a: "Cukup buat 4&ndash;5 orang plus barang. Kalau bawa banyak barang, kabarin aja biar Pak supir siapin tempatnya.",
            },
          ]
            .map(
              (f) => `
            <details class="group rounded-2xl border border-stone-200 bg-stone-50/40 p-4 open:bg-white open:shadow-sm">
              <summary class="flex cursor-pointer list-none items-center justify-between gap-4 text-left">
                <span class="text-sm font-semibold text-stone-900 sm:text-base">${f.q}</span>
                <span class="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-stone-100 text-stone-600 transition group-open:rotate-45 group-open:bg-emerald-50 group-open:text-emerald-700">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><path d="M12 5v14M5 12h14"/></svg>
                </span>
              </summary>
              <p class="mt-3 text-sm leading-relaxed text-stone-600">${f.a}</p>
            </details>`
            )
            .join("")}
        </div>

        <div class="mt-10 flex justify-center">
          <a href="#booking" class="inline-flex items-center gap-2 rounded-full bg-stone-900 px-5 py-3 text-sm font-semibold text-white hover:bg-stone-800">
            Pesan dulu, yuk
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><path d="M5 12h14M13 5l7 7-7 7"/></svg>
          </a>
        </div>
      </div>
    </section>

    <footer class="border-t border-stone-200 bg-stone-50">
      <div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-stone-500 sm:flex-row sm:px-6">
        <div>&copy; ${new Date().getFullYear()} JemputPak. Antar jemput dari hati.</div>
        <div>Buat Bapak, dengan sayang.</div>
      </div>
    </footer>
  </div>
`;

const $ = (id) => document.getElementById(id);
const form = $("booking-form");
let currentEstimate = null;
const coords = { pickup: null, dropoff: null };

function showMessage(text, type = "info") {
  const el = $("message");
  el.textContent = text;
  el.className =
    "mt-3 rounded-xl p-3 text-sm " +
    (type === "error"
      ? "bg-red-50 text-red-700 ring-1 ring-red-100"
      : type === "success"
      ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-100"
      : "bg-stone-100 text-stone-700");
  el.classList.remove("hidden");
}

document.querySelectorAll("[data-map]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const target = btn.dataset.map;
    const result = await openMapPicker({
      center: coords[target],
      useUserLocation: target === "pickup" && !coords[target],
    });
    if (!result) return;

    coords[target] = result;
    $(target).value = result.display;

    const label = document.querySelector(`[data-label="${target}"]`);
    const shortName = result.display.split(",").slice(0, 2).join(",");
    label.textContent = shortName;

    const coordEl = document.querySelector(`[data-coord="${target}"]`);
    coordEl.textContent = `${result.lat.toFixed(5)}, ${result.lon.toFixed(5)}`;
    coordEl.classList.remove("hidden");

    const detailWrap = document.querySelector(`[data-detail-wrap="${target}"]`);
    detailWrap.classList.remove("hidden");
  });
});

$("estimate-btn").addEventListener("click", async () => {
  if (!coords.pickup || !coords.dropoff) {
    showMessage("Pilih titik jemput dan tujuan lewat peta dulu, ya.", "error");
    return;
  }

  const btn = $("estimate-btn");
  btn.disabled = true;
  btn.querySelector("span").innerHTML = `
    <svg class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M21 12a9 9 0 1 1-6.219-8.56" stroke-linecap="round"/>
    </svg>
    Sebentar, lagi ngitung...
  `;
  $("estimate").classList.add("hidden");

  try {
    const from = coords.pickup;
    const to = coords.dropoff;
    const price = await calculatePrice(from, to);

    currentEstimate = { from, to, price };

    $("est-distance").textContent = `${price.totalKm} km total`;
    $("est-deadhead").textContent = `${price.deadheadKm} km`;
    $("est-trip").textContent = `${price.tripKm} km`;
    $("est-total").textContent = rupiah(price.total);
    $("est-dp").textContent = rupiah(price.dp);
    $("est-sisa").textContent = rupiah(price.sisa);
    $("estimate").classList.remove("hidden");
    $("message").classList.add("hidden");
  } catch (err) {
    showMessage(`Wah, gagal ngitung: ${err.message}`, "error");
  } finally {
    btn.disabled = false;
    btn.querySelector("span").innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4">
        <path d="M3 6h18M6 12h12M9 18h6"/>
      </svg>
      Cek harganya
    `;
  }
});

$("submit-btn").addEventListener("click", async () => {
  if (!form.reportValidity()) return;
  if (!currentEstimate) {
    showMessage("Cek harganya dulu sebelum pesan, ya.", "error");
    return;
  }

  const btn = $("submit-btn");
  btn.disabled = true;
  const originalText = btn.textContent;
  btn.textContent = "Lagi mengirim...";

  const payload = {
    name: $("name").value.trim(),
    wa: $("wa").value.trim(),
    schedule: $("schedule").value,
    pickup: $("pickup").value.trim(),
    pickupDetail: ($("pickup_detail") && $("pickup_detail").value.trim()) || "",
    dropoff: $("dropoff").value.trim(),
    dropoffDetail: ($("dropoff_detail") && $("dropoff_detail").value.trim()) || "",
    pickupCoord: `${currentEstimate.from.lat},${currentEstimate.from.lon}`,
    dropoffCoord: `${currentEstimate.to.lat},${currentEstimate.to.lon}`,
    deadheadKm: currentEstimate.price.deadheadKm,
    tripKm: currentEstimate.price.tripKm,
    totalKm: currentEstimate.price.totalKm,
    total: currentEstimate.price.total,
    dp: currentEstimate.price.dp,
    sisa: currentEstimate.price.sisa,
  };

  saveLastPhone(payload.wa);

  try {
    await submitBooking(payload);
    showMessage(
      "Pesanan masuk! Pak supir bakal kabari via WhatsApp buat pembayaran DP. Kalau berubah pikiran, batalin maks. 1 jam sebelum jadwal — DP balik penuh.",
      "success"
    );
    form.reset();
    $("estimate").classList.add("hidden");
    currentEstimate = null;
  } catch (err) {
    showMessage(`Gagal kirim: ${err.message}`, "error");
  } finally {
    btn.disabled = false;
    btn.textContent = originalText;
  }
});

document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener("click", (e) => {
    const id = a.getAttribute("href").slice(1);
    const el = document.getElementById(id);
    if (el) {
      e.preventDefault();
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
});
