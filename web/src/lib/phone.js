export function normalizePhone(input) {
  let digits = String(input || "").replace(/\D/g, "");
  if (digits.startsWith("62")) digits = "0" + digits.slice(2);
  else if (digits.startsWith("8")) digits = "0" + digits;
  return digits;
}

const PHONE_KEY = "jemputpak_wa";

export function saveLastPhone(wa) {
  try {
    localStorage.setItem(PHONE_KEY, normalizePhone(wa));
  } catch {
    /* ignore */
  }
}

export function getLastPhone() {
  try {
    return localStorage.getItem(PHONE_KEY) || "";
  } catch {
    return "";
  }
}
