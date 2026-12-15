/** A rough box around Sri Lanka (the client uses the same limits). */
export const inSriLanka = (lat, lng) =>
  Number.isFinite(lat) && Number.isFinite(lng) &&
  lat >= 5.8 && lat <= 10 && lng >= 79.4 && lng <= 82.1;
