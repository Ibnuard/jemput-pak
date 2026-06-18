import "./style.css";
import {
  normalizePhone,
  saveLastPhone,
  getLastPhone,
} from "./lib/phone.js";

const APPS_SCRIPT_URL = import.meta.env.VITE_APPS_SCRIPT_URL;
const WA_NUMBER = import.meta.env.VITE_WA_BAPAK || "6281234567890";

const STATUS_MAP = {
  pending: { label: "Menunggu Pembayaran DP", color: "amber", step: 0 },
  paid: { label: "Menunggu Konfirmasi Bapak", color: "emerald", step: 1 },
  confirmed: { label: "Pesanan Dikonfirmasi", color: "emerald", step: 2 },
  on_the_way: { label: "Menuju Lokasi Penjemputan", color: "blue", step: 3 },
  completed: { label: "Selesai", color: "emerald", step: 4 },
  cancelled: { label: "Dibatalkan oleh Bapak (Refund)", color: "red", step: -1 },
};

const STEPS = [
  { label: "DP Dibayar", icon: `<path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>` },
  { label: "Menunggu Konfirmasi", icon: `<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>` },
  { label: "Dikonfirmasi", icon: `<path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="10"/>` },
  { label: "Dalam Perjalanan", icon: `<path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2"/><circle cx="6.5" cy="16.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>` },
  { label: "Selesai", icon: `<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4 12 14.01l-3-3"/>` },
];

const rupiah = (n) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

function getParams() {
  const params = new URLSearchParams(window.location.search);
  return { order: params.get("order") || "", wa: params.get("wa") || "" };
}

function shell(content) {
  return `
    <div class="min-h-screen bg-stone-50 text-stone-900 antialiased">
      <nav class="sticky top-0 z-30 border-b border-stone-200/80 bg-stone-50/85 backdrop-blur">
        <div class="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
          <a href="/" class="flex items-center gap-2">
            <span class="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-sm shadow-emerald-700/20">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-5 w-5">
                <path d="M5 17h14M6 17l1.5-5h9L18 17M7.5 12l1-3h7l1 3M9 17v2M15 17v2"/>
                <circle cx="8" cy="17" r="1.5"/><circle cx="16" cy="17" r="1.5"/>
              </svg>
            </span>
            <span class="text-base font-semibold tracking-tight">JemputPak</span>
          </a>
          <a href="/" class="text-sm text-stone-600 hover:text-stone-900">Pesan baru</a>
        </div>
      </nav>
      <main class="mx-auto max-w-lg px-4 py-8">
        <div id="content">${content}</div>
      </main>
    </div>
  `;
}

function lookupForm(prefillPhone) {
  return `
    <div class="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <h1 class="text-lg font-semibold text-stone-900">Cek pesanan kamu</h1>
      <p class="mt-1 text-sm text-stone-500">Masukkan nomor WhatsApp untuk lihat semua pesanan.</p>

      <div class="mt-4">
        <label class="mb-1 block text-xs font-medium text-stone-700" for="wa-input">No. WhatsApp</label>
        <div class="flex gap-2">
          <input id="wa-input" type="tel" inputmode="numeric" value="${prefillPhone}"
            class="flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15"
            placeholder="08xxxxxxxxxx" />
          <button id="wa-btn" class="shrink-0 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-800">
            Cek
          </button>
        </div>
      </div>

      <div class="mt-4 border-t border-stone-200 pt-4">
        <label class="mb-1 block text-xs font-medium text-stone-700" for="order-input">Atau pakai No. Pesanan</label>
        <div class="flex gap-2">
          <input id="order-input" type="text" placeholder="JP-1234567890"
            class="flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15" />
          <button id="order-btn" class="shrink-0 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 hover:border-stone-400">
            Cek
          </button>
        </div>
      </div>
    </div>
  `;
}

function setupLookup() {
  const waBtn = document.getElementById("wa-btn");
  const waInput = document.getElementById("wa-input");
  const orderBtn = document.getElementById("order-btn");
  const orderInput = document.getElementById("order-input");

  waBtn.addEventListener("click", () => {
    const val = normalizePhone(waInput.value);
    if (!val) return;
    saveLastPhone(val);
    window.history.pushState({}, "", `?wa=${val}`);
    fetchHistory(val);
  });
  waInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") waBtn.click();
  });

  orderBtn.addEventListener("click", () => {
    const val = orderInput.value.trim();
    if (!val) return;
    window.history.pushState({}, "", `?order=${val}`);
    fetchStatus(val);
  });
  orderInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") orderBtn.click();
  });
}

async function fetchStatus(orderId) {
  document.getElementById("content").innerHTML = loadingBlock("Memuat pesanan...");
  try {
    const res = await fetch(`${APPS_SCRIPT_URL}?action=status&order_id=${encodeURIComponent(orderId)}`);
    const data = await res.json();
    if (!data.success) {
      document.getElementById("content").innerHTML = errorBlock("Pesanan tidak ditemukan.");
      return;
    }
    saveLastPhone(data.booking.wa);
    document.getElementById("content").innerHTML = trackingDetail(data.booking);
  } catch {
    document.getElementById("content").innerHTML = errorBlock("Gagal memuat status.");
  }
}

async function fetchHistory(wa) {
  document.getElementById("content").innerHTML = loadingBlock("Memuat riwayat...");
  try {
    const res = await fetch(`${APPS_SCRIPT_URL}?action=history&wa=${encodeURIComponent(wa)}`);
    const data = await res.json();
    if (!data.success || !data.bookings.length) {
      document.getElementById("content").innerHTML = `
        <div class="rounded-2xl border border-stone-200 bg-white p-6 text-center">
          <p class="text-sm text-stone-600">Belum ada pesanan dari nomor ini.</p>
          <a href="/" class="mt-3 inline-block text-sm font-semibold text-emerald-700 underline">Pesan sekarang</a>
        </div>
      `;
      return;
    }
    document.getElementById("content").innerHTML = historyList(data.bookings, wa);
    document.querySelectorAll("[data-view-order]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ref = btn.dataset.viewOrder;
        window.history.pushState({}, "", `?order=${ref}`);
        fetchStatus(ref);
      });
    });
  } catch {
    document.getElementById("content").innerHTML = errorBlock("Gagal memuat riwayat.");
  }
}

function historyList(bookings, wa) {
  return `
    <div class="space-y-3">
      <div class="flex items-center justify-between px-1">
        <div>
          <div class="text-xs text-stone-500">Riwayat pesanan</div>
          <div class="text-sm font-semibold text-stone-900">${wa}</div>
        </div>
        <button id="back-lookup" class="text-xs text-stone-500 hover:text-stone-900 underline">Ganti nomor</button>
      </div>
      ${bookings.map((b) => historyCard(b)).join("")}
    </div>
  `;
}

function historyCard(b) {
  const status = STATUS_MAP[b.status] || STATUS_MAP.pending;
  return `
    <button data-view-order="${b.orderRef}"
      class="block w-full text-left rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:border-emerald-300 hover:shadow-md">
      <div class="flex items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="text-xs text-stone-500">${b.orderRef}</div>
          <div class="mt-0.5 truncate text-sm font-semibold text-stone-900">${b.pickup}</div>
          <div class="truncate text-xs text-stone-500">→ ${b.dropoff}</div>
          <div class="mt-1 text-xs text-stone-500">${b.schedule}</div>
        </div>
        <div class="shrink-0 text-right">
          <span class="rounded-full bg-${status.color}-100 px-2.5 py-1 text-[11px] font-semibold text-${status.color}-800">${status.label}</span>
          <div class="mt-2 text-sm font-bold text-stone-900">${rupiah(b.total)}</div>
        </div>
      </div>
    </button>
  `;
}

function trackingDetail(booking) {
  const status = STATUS_MAP[booking.status] || STATUS_MAP.pending;
  const isCancelled = booking.status === "cancelled";
  const waLink = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    `Halo Pak, saya ${booking.name} (pesanan ${booking.orderRef}). `
  )}`;

  return `
    <div class="space-y-4">
      <div class="flex items-center gap-2 px-1">
        <button id="back-history" class="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-stone-900">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          Riwayat pesanan
        </button>
      </div>

      <div class="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between">
          <div>
            <div class="text-xs text-stone-500">No. Pesanan</div>
            <div class="text-sm font-semibold text-stone-900">${booking.orderRef}</div>
          </div>
          <span class="rounded-full bg-${status.color}-100 px-3 py-1 text-xs font-semibold text-${status.color}-800">${status.label}</span>
        </div>

        <div class="mt-4 space-y-2 rounded-xl bg-stone-50 px-3 py-3 text-sm">
          <div class="flex justify-between"><span class="text-stone-500">Nama</span><span class="font-medium">${booking.name}</span></div>
          <div class="flex justify-between"><span class="text-stone-500">Jadwal</span><span class="font-medium">${booking.schedule}</span></div>
          <div class="flex justify-between"><span class="text-stone-500">Jemput</span><span class="font-medium text-right max-w-[60%] truncate">${booking.pickup}</span></div>
          <div class="flex justify-between"><span class="text-stone-500">Tujuan</span><span class="font-medium text-right max-w-[60%] truncate">${booking.dropoff}</span></div>
          <div class="flex justify-between border-t border-stone-200 pt-2"><span class="text-stone-500">Total</span><span class="font-bold">${rupiah(booking.total)}</span></div>
          <div class="flex justify-between"><span class="text-stone-500">DP</span><span class="font-medium text-emerald-700">${rupiah(booking.dp)}</span></div>
          <div class="flex justify-between"><span class="text-stone-500">Sisa (cash)</span><span class="font-medium">${rupiah(booking.sisa)}</span></div>
        </div>
      </div>

      ${isCancelled ? cancelledBlock() : stepsBlock(status.step)}

      <a href="${waLink}" target="_blank" rel="noopener"
        class="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-sm font-semibold text-white shadow-md shadow-emerald-600/10 hover:bg-[#20BD5A]">
        <svg viewBox="0 0 24 24" fill="currentColor" class="h-5 w-5">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
          <path d="M12 0C5.373 0 0 5.373 0 12c0 2.11.547 4.093 1.504 5.82L0 24l6.335-1.463A11.95 11.95 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.82c-1.902 0-3.72-.498-5.33-1.44l-.38-.227-3.957.915.997-3.822-.249-.395A9.784 9.784 0 0 1 2.18 12c0-5.422 4.398-9.82 9.82-9.82 5.422 0 9.82 4.398 9.82 9.82 0 5.422-4.398 9.82-9.82 9.82z"/>
        </svg>
        Chat ke Pak Supir via WhatsApp
      </a>
    </div>
  `;
}

function cancelledBlock() {
  return `
    <div class="rounded-2xl border border-red-200 bg-red-50 p-4">
      <div class="flex items-start gap-2">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="mt-0.5 h-4 w-4 shrink-0 text-red-600"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>
        <div>
          <div class="text-sm font-semibold text-red-800">Pesanan dibatalkan</div>
          <p class="mt-1 text-xs text-red-700">DP akan dikembalikan penuh ke rekening/e-wallet kamu dalam 1x24 jam.</p>
        </div>
      </div>
    </div>
  `;
}

function stepsBlock(activeStep) {
  return `
    <div class="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div class="text-xs font-semibold uppercase tracking-wider text-stone-500">Progress</div>
      <div class="mt-4 space-y-0">
        ${STEPS.map((step, i) => {
          const done = i <= activeStep;
          const current = i === activeStep;
          return `
            <div class="flex items-start gap-3">
              <div class="flex flex-col items-center">
                <span class="grid h-8 w-8 place-items-center rounded-full ${
                  done ? (current ? "bg-emerald-600 text-white ring-4 ring-emerald-100" : "bg-emerald-100 text-emerald-700") : "bg-stone-100 text-stone-400"
                }">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4">${step.icon}</svg>
                </span>
                ${i < STEPS.length - 1 ? `<div class="h-6 w-px ${done ? "bg-emerald-300" : "bg-stone-200"}"></div>` : ""}
              </div>
              <div class="pt-1.5">
                <span class="text-sm ${done ? "font-semibold text-stone-900" : "text-stone-400"}">${step.label}</span>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;
}

function loadingBlock(msg) {
  return `<div class="rounded-2xl border border-stone-200 bg-white p-6 text-center"><p class="text-sm text-stone-500">${msg}</p></div>`;
}

function errorBlock(msg) {
  return `
    <div class="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
      <p class="text-sm text-red-700">${msg}</p>
      <a href="/tracking.html" class="mt-3 inline-block text-sm font-semibold text-red-700 underline">Coba lagi</a>
    </div>
  `;
}

function delegateNav() {
  document.addEventListener("click", (e) => {
    if (e.target.closest("#back-lookup")) {
      window.history.pushState({}, "", "/tracking.html");
      const phone = getLastPhone();
      document.getElementById("content").innerHTML = lookupForm(phone);
      setupLookup();
    }
    if (e.target.closest("#back-history")) {
      const phone = getLastPhone();
      if (phone) {
        window.history.pushState({}, "", `?wa=${phone}`);
        fetchHistory(phone);
      } else {
        window.history.pushState({}, "", "/tracking.html");
        document.getElementById("content").innerHTML = lookupForm("");
        setupLookup();
      }
    }
  });
}

const { order, wa } = getParams();
const lastPhone = getLastPhone();

document.querySelector("#app").innerHTML = shell(loadingBlock("Memuat..."));
delegateNav();

if (order) {
  fetchStatus(order);
} else if (wa) {
  saveLastPhone(wa);
  fetchHistory(normalizePhone(wa));
} else if (lastPhone) {
  fetchHistory(lastPhone);
} else {
  document.getElementById("content").innerHTML = lookupForm("");
  setupLookup();
}
