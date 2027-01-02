export const RWANDA_BOUNDS = {
  minLatitude: -3.1,
  maxLatitude: -0.9,
  minLongitude: 28.8,
  maxLongitude: 30.9,
} as const;

export function isValidRwandaCoordinates(
  latitude: unknown,
  longitude: unknown,
): boolean {
  const lat = Number(latitude);
  const lng = Number(longitude);
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= RWANDA_BOUNDS.minLatitude &&
    lat <= RWANDA_BOUNDS.maxLatitude &&
    lng >= RWANDA_BOUNDS.minLongitude &&
    lng <= RWANDA_BOUNDS.maxLongitude &&
    !(lat === 0 && lng === 0)
  );
}
