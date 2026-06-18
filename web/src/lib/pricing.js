import { getDistance } from "./distance.js";

const BASE_LOCATION = { lat: -7.44336, lon: 108.87623 };

export const PRICING = {
  perKm: 3500,
};

export async function calculatePrice(pickupCoord, dropoffCoord) {
  const [deadhead, trip] = await Promise.all([
    getDistance(BASE_LOCATION, pickupCoord),
    getDistance(pickupCoord, dropoffCoord),
  ]);

  const deadheadKm = deadhead.distanceKm;
  const tripKm = trip.distanceKm;
  const totalKm = deadheadKm + tripKm;

  const totalRaw = totalKm * PRICING.perKm;
  const total = Math.round(totalRaw / 500) * 500;

  const dpRaw = deadheadKm * PRICING.perKm;
  const dp = Math.round(dpRaw / 500) * 500;

  const sisaRaw = tripKm * PRICING.perKm;
  const sisa = Math.round(sisaRaw / 500) * 500;

  return {
    total,
    dp,
    sisa,
    tripKm: Math.round(tripKm * 10) / 10,
    deadheadKm: Math.round(deadheadKm * 10) / 10,
    totalKm: Math.round(totalKm * 10) / 10,
  };
}
