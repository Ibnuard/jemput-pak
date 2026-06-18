const DEFAULT_CENTER = [-7.405, 108.85];
const DEFAULT_ZOOM = 13;

let leafletPromise = null;
let modal = null;
let map = null;
let marker = null;
let resolvePromise = null;
let L = null;

async function loadLeaflet() {
  if (!leafletPromise) {
    leafletPromise = Promise.all([
      import("leaflet"),
      import("leaflet/dist/leaflet.css"),
    ]).then(([mod]) => {
      L = mod.default || mod;
      return L;
    });
  }
  return leafletPromise;
}

function getUserLocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve([pos.coords.latitude, pos.coords.longitude]),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 }
    );
  });
}

function createModal() {
  if (modal) return;

  modal = document.createElement("div");
  modal.id = "map-modal";
  modal.className =
    "fixed inset-0 z-50 hidden items-center justify-center bg-black/50 backdrop-blur-sm p-4";
  modal.innerHTML = `
    <div class="relative w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
      <div class="flex items-center justify-between border-b border-stone-200 px-4 py-3">
        <div>
          <div class="text-sm font-semibold text-stone-900">Pilih lokasi di peta</div>
          <div class="text-xs text-stone-500">Tap / klik untuk menandai titik</div>
        </div>
        <div class="flex items-center gap-2">
          <button id="map-locate" title="Lokasi saya" class="grid h-8 w-8 place-items-center rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>
          </button>
          <button id="map-close" class="grid h-8 w-8 place-items-center rounded-full bg-stone-100 text-stone-600 hover:bg-stone-200">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>
      </div>
      <div id="map-container" class="h-[50vh] min-h-[300px] w-full"></div>
      <div class="flex items-center justify-between border-t border-stone-200 px-4 py-3">
        <div id="map-address" class="mr-3 truncate text-xs text-stone-600">Belum ada titik dipilih</div>
        <button id="map-confirm" disabled class="shrink-0 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 hover:bg-emerald-700">
          Pilih titik ini
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  document.getElementById("map-close").addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
  document.getElementById("map-confirm").addEventListener("click", confirmSelection);
  document.getElementById("map-locate").addEventListener("click", goToUserLocation);
}

function initMap() {
  if (map) return;
  map = L.map("map-container").setView(DEFAULT_CENTER, DEFAULT_ZOOM);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap",
  }).addTo(map);

  map.on("click", async (e) => {
    const { lat, lng } = e.latlng;
    setMarker(lat, lng);
    await reverseGeocode(lat, lng);
  });
}

function setMarker(lat, lng) {
  if (marker) {
    marker.setLatLng([lat, lng]);
  } else {
    marker = L.marker([lat, lng]).addTo(map);
  }
  document.getElementById("map-confirm").disabled = false;
}

async function goToUserLocation() {
  const btn = document.getElementById("map-locate");
  btn.disabled = true;
  btn.classList.add("animate-pulse");
  const loc = await getUserLocation();
  btn.disabled = false;
  btn.classList.remove("animate-pulse");
  if (!loc) {
    document.getElementById("map-address").textContent =
      "Gak bisa akses lokasi. Cek izin browser ya.";
    return;
  }
  map.setView(loc, 16);
  setMarker(loc[0], loc[1]);
  await reverseGeocode(loc[0], loc[1]);
}

async function reverseGeocode(lat, lng) {
  const el = document.getElementById("map-address");
  el.textContent = "Mencari alamat...";
  try {
    const params = new URLSearchParams({
      lat: lat.toString(),
      lon: lng.toString(),
      format: "json",
      zoom: "18",
      addressdetails: "1",
    });
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?${params}`,
      { headers: { "User-Agent": "JemputPak/1.0" } }
    );
    const data = await res.json();
    el.textContent = data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  } catch {
    el.textContent = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }
}

function confirmSelection() {
  if (!marker || !resolvePromise) return;
  const { lat, lng } = marker.getLatLng();
  const address = document.getElementById("map-address").textContent;
  resolvePromise({ lat, lon: lng, display: address });
  closeModal();
}

function closeModal() {
  modal.classList.add("hidden");
  modal.classList.remove("flex");
  if (resolvePromise) {
    resolvePromise(null);
    resolvePromise = null;
  }
}

export async function openMapPicker(options = {}) {
  const { center, useUserLocation = false } = options;

  await loadLeaflet();
  createModal();
  modal.classList.remove("hidden");
  modal.classList.add("flex");

  setTimeout(async () => {
    initMap();
    map.invalidateSize();

    if (center) {
      map.setView([center.lat, center.lon], 15);
      setMarker(center.lat, center.lon);
      reverseGeocode(center.lat, center.lon);
      return;
    }

    if (marker) {
      map.removeLayer(marker);
      marker = null;
    }
    document.getElementById("map-address").textContent =
      "Belum ada titik dipilih";
    document.getElementById("map-confirm").disabled = true;
    map.setView(DEFAULT_CENTER, DEFAULT_ZOOM);

    if (useUserLocation) {
      const loc = await getUserLocation();
      if (loc) {
        map.setView(loc, 16);
        setMarker(loc[0], loc[1]);
        reverseGeocode(loc[0], loc[1]);
      }
    }
  }, 50);

  return new Promise((resolve) => {
    resolvePromise = resolve;
  });
}
