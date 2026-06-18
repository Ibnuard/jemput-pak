const OSRM_URL = "https://router.project-osrm.org/route/v1/driving";

export async function getDistance(from, to) {
  const coords = `${from.lon},${from.lat};${to.lon},${to.lat}`;
  const res = await fetch(`${OSRM_URL}/${coords}?overview=false`);

  if (!res.ok) throw new Error("Routing gagal");

  const data = await res.json();
  if (data.code !== "Ok" || !data.routes.length) {
    throw new Error("Rute tidak ditemukan");
  }

  const route = data.routes[0];
  return {
    distanceKm: route.distance / 1000,
    durationMin: Math.round(route.duration / 60),
  };
}
