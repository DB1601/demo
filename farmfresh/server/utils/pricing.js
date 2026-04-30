const PricingSettings = require('../models/PricingSettings');
const { haversineDistance } = require('./geo');

/**
 * Calculate delivery fee based on distance and pricing settings
 */
exports.calculateDeliveryFee = async (fromCoords, toCoords, orderAmount = 0) => {
  // Get pricing settings (use defaults if none exist)
  let settings = await PricingSettings.findOne().sort({ updatedAt: -1 });
  if (!settings) {
    settings = {
      baseFee: 20,
      perKmRate: 8,
      surgeMultiplier: 1.0,
      freeDeliveryThreshold: 500,
      peakHours: { enabled: false, start: 8, end: 10, multiplier: 1.2 },
      eveningPeak: { enabled: false, start: 17, end: 20, multiplier: 1.15 },
    };
  }

  // Calculate distance
  const [fromLng, fromLat] = fromCoords; // MongoDB stores [lng, lat]
  const [toLng, toLat] = toCoords;
  const distanceKm = haversineDistance(fromLat, fromLng, toLat, toLng);

  // Free delivery if above threshold
  if (orderAmount >= settings.freeDeliveryThreshold) {
    return {
      fee: 0,
      breakdown: { baseFee: 0, distanceFee: 0, surgeFee: 0, distanceKm: parseFloat(distanceKm.toFixed(2)) },
      isFree: true,
    };
  }

  // Base fee
  let fee = settings.baseFee;
  let distanceFee = 0;

  // Additional distance beyond 2 km
  if (distanceKm > 2) {
    distanceFee = (distanceKm - 2) * settings.perKmRate;
    fee += distanceFee;
  }

  // Peak hour surge
  const hour = new Date().getHours();
  let surgeFee = 0;
  let surgeMultiplier = settings.surgeMultiplier || 1.0;

  if (settings.peakHours?.enabled && hour >= settings.peakHours.start && hour < settings.peakHours.end) {
    surgeMultiplier = Math.max(surgeMultiplier, settings.peakHours.multiplier);
  }
  if (settings.eveningPeak?.enabled && hour >= settings.eveningPeak.start && hour < settings.eveningPeak.end) {
    surgeMultiplier = Math.max(surgeMultiplier, settings.eveningPeak.multiplier);
  }

  if (surgeMultiplier > 1) {
    const baseBeforeSurge = fee;
    fee = fee * surgeMultiplier;
    surgeFee = fee - baseBeforeSurge;
  }

  fee = Math.round(fee);

  return {
    fee,
    breakdown: {
      baseFee: settings.baseFee,
      distanceFee: parseFloat(distanceFee.toFixed(2)),
      surgeFee: parseFloat(surgeFee.toFixed(2)),
      distanceKm: parseFloat(distanceKm.toFixed(2)),
      surgeMultiplier,
    },
    isFree: false,
  };
};
