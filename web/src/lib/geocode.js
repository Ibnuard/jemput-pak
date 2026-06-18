const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";

export async function geocode(address) {
  const params = new URLSearchParams({
    q: address,
    format: "json",
    limit: "1",
    countrycodes: "id",
  });

  const res = await fetch(`${NOMINATIM_URL}?${params}`, {
    headers: { "User-Agent": "JemputPak/1.0" },
  });

  if (!res.ok) throw new Error("Geocoding gagal");

  const data = await res.json();
  if (!data.length) throw new Error("Alamat tidak ditemukan");

  return {
    lat: parseFloat(data[0].lat),
    lon: parseFloat(data[0].lon),
    display: data[0].display_name,
  };
}
