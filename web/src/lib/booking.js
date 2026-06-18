const APPS_SCRIPT_URL = import.meta.env.VITE_APPS_SCRIPT_URL;
const PAKASIR_SLUG = import.meta.env.VITE_PAKASIR_SLUG;
const REDIRECT_URL = import.meta.env.VITE_REDIRECT_URL || window.location.origin;

export async function submitBooking(payload) {
  if (!APPS_SCRIPT_URL) {
    throw new Error("VITE_APPS_SCRIPT_URL belum di-set di .env");
  }

  const res = await fetch(APPS_SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload),
    redirect: "follow",
  });

  if (!res.ok) throw new Error("Gagal mengirim booking");

  const data = await res.json();
  if (!data.success) throw new Error(data.error || "Server menolak booking");

  // Redirect ke Pakasir payment page (QRIS only)
  if (PAKASIR_SLUG && data.orderRef) {
    const trackingUrl = `${REDIRECT_URL}/tracking.html?order=${data.orderRef}`;
    const pakasirUrl =
      `https://app.pakasir.com/pay/${PAKASIR_SLUG}/${payload.dp}` +
      `?order_id=${data.orderRef}` +
      `&qris_only=1` +
      `&redirect=${encodeURIComponent(trackingUrl)}`;

    window.location.href = pakasirUrl;
  }

  return data;
}
