/**
 * Haversine formula — calculates distance between two coordinates in km
 */
exports.haversineDistance = (lat1, lng1, lat2, lng2) => {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Check if two coordinates are within a given radius (default 5 km)
 */
exports.isWithinRadius = (lat1, lng1, lat2, lng2, radiusKm = 5) => {
  return exports.haversineDistance(lat1, lng1, lat2, lng2) <= radiusKm;
};
