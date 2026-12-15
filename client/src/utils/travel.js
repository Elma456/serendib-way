// Pure helpers for places, trips and maps (no React in here)

export const CATEGORY_META = {
  beach: { label: 'Beach', icon: '🏖️', color: '#1b8fb5' },
  hiking: { label: 'Hiking', icon: '🥾', color: '#3f8f4a' },
  cultural: { label: 'Cultural', icon: '🏛️', color: '#c0662b' },
  wildlife: { label: 'Wildlife', icon: '🐘', color: '#7a7f24' },
  city: { label: 'City', icon: '🏙️', color: '#5b5f97' },
  adventure: { label: 'Adventure', icon: '🧗', color: '#a8394b' },
  other: { label: 'Other', icon: '📍', color: '#4d625a' },
};

export const categoryMeta = (key) => CATEGORY_META[key] || CATEGORY_META.other;

const DAY_COLORS = [
  '#c77f12', '#1f7a63', '#2f6fb0', '#b4483c',
  '#7b55a6', '#4f8a2f', '#b8487d', '#146c7a',
];

export const dayColor = (day) => DAY_COLORS[(day - 1) % DAY_COLORS.length];

/**
 * Address for a hand-picked home page card: the matching destination from the
 * database, or a search for its name if there is no match (yet).
 */
export const placePath = (card, places) => {
  const name = card.name.toLowerCase();
  const match =
    places.find((p) => p.name.toLowerCase() === name) ||
    places.find((p) => p.images?.includes(card.image)) ||
    places.find((p) => p.name.toLowerCase().startsWith(`${name} `));
  return match ? `/places/${match._id}` : `/places?search=${encodeURIComponent(card.name)}`;
};

/**
 * The destinations to feature: best rated first, then most reviewed, then by
 * name. `skip` lists names that are already shown elsewhere.
 */
export const featuredPlaces = (places, count, skip = []) => {
  const skipped = new Set(skip.map((name) => name.toLowerCase()));
  return places
    .filter((p) => !skipped.has(p.name.toLowerCase()))
    .sort(
      (a, b) =>
        (b.averageRating || 0) - (a.averageRating || 0) ||
        (b.numReviews || 0) - (a.numReviews || 0) ||
        a.name.localeCompare(b.name)
    )
    .slice(0, count);
};

export const SRI_LANKA = [7.85, 80.75]; // map centre

/** A rough box around the island, enough to catch mistyped coordinates. */
export const inSriLanka = (lat, lng) => lat >= 5.8 && lat <= 10 && lng >= 79.4 && lng <= 82.1;

/** True only for positions in Sri Lanka, so a mistyped entry never reaches a map. */
export const hasCoords = (place) => inSriLanka(place?.coordinates?.lat, place?.coordinates?.lng);

// ---------- distance (straight line, not road distance) ----------
export const distanceKm = (a, b) => {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};

export const formatKm = (km) => (km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`);

export const formatDuration = (minutes) => {
  const total = Math.max(Math.round(minutes), 1);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (!h) return `${m} min`;
  return m ? `${h}h ${String(m).padStart(2, '0')}m` : `${h}h`;
};

export const routeKm = (stops) => {
  const points = stops.map((s) => s.place).filter(hasCoords);
  return points
    .slice(1)
    .reduce((sum, p, i) => sum + distanceKm(points[i].coordinates, p.coordinates), 0);
};

// ---------- itinerary ----------
// Stops are kept as one list sorted by day; list order = visiting order.
// A place appears only once per trip, so the place id identifies a stop.
export const stopId = (stop) => stop.place._id;

/** Move a stop to a day, before `beforeId` or (if omitted) to the end of that day. */
export const placeStop = (stops, id, day, beforeId) => {
  const moving = stops.find((s) => stopId(s) === id);
  if (!moving || beforeId === id) return stops;
  const rest = stops.filter((s) => s !== moving);

  let index = beforeId ? rest.findIndex((s) => stopId(s) === beforeId) : -1;
  if (index === -1) {
    index = rest.findIndex((s) => s.day > day);
    if (index === -1) index = rest.length;
  }
  rest.splice(index, 0, { ...moving, day });
  return rest;
};

/** One step up (-1) or down (+1). At the edge of a day the stop moves to the next day over. */
export const shiftStop = (stops, id, dir, totalDays) => {
  const i = stops.findIndex((s) => stopId(s) === id);
  if (i === -1) return stops;
  const stop = stops[i];
  const neighbour = stops[i + dir];

  if (neighbour && neighbour.day === stop.day) {
    const copy = [...stops];
    copy[i] = neighbour;
    copy[i + dir] = stop;
    return copy;
  }

  const day = stop.day + dir;
  if (day < 1 || day > totalDays) return stops;
  // going down lands at the start of the next day, going up at the end of the previous one
  const first = dir > 0 ? stops.find((s) => s.day === day) : null;
  return placeStop(stops, id, day, first ? stopId(first) : undefined);
};

/** Drag and drop onto another stop: take its position, whichever direction we came from. */
export const dropOnStop = (stops, id, targetId) => {
  const from = stops.findIndex((s) => stopId(s) === id);
  const to = stops.findIndex((s) => stopId(s) === targetId);
  if (from === -1 || to === -1 || from === to) return stops;
  const target = stops[to];

  // dragging downwards within a day should land after the target
  if (from < to && stops[from].day === target.day) {
    const next = stops[to + 1];
    const beforeId = next && next.day === target.day ? stopId(next) : undefined;
    return placeStop(stops, id, target.day, beforeId);
  }
  return placeStop(stops, id, target.day, targetId);
};

export const addToDay = (stops, place, day) => {
  if (stops.some((s) => stopId(s) === place._id)) return stops;
  const copy = [...stops];
  let index = copy.findIndex((s) => s.day > day);
  if (index === -1) index = copy.length;
  copy.splice(index, 0, { place, day, note: '' });
  return copy;
};

export const toStopPayload = (stops) =>
  stops.map((s) => ({ _id: s._id, place: s.place._id, day: s.day, note: s.note || '' }));

/** Share the chosen places evenly across the days of a new trip, keeping their order. */
export const spreadAcrossDays = (placeIds, days) =>
  placeIds.map((place, i) => ({
    place,
    day: Math.floor((i * Math.min(days, placeIds.length)) / placeIds.length) + 1,
  }));

// ---------- dates ("YYYY-MM-DD" strings, local time) ----------
const parseDate = (s) => {
  if (!s) return null;
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const addDays = (date, n) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);

const fmt = (date, options) => date.toLocaleDateString('en-GB', options);

export const dayDate = (trip, day) => {
  const start = parseDate(trip.startDate);
  return start ? fmt(addDays(start, day - 1), { weekday: 'short', day: 'numeric', month: 'short' }) : '';
};

export const dateRange = (trip) => {
  const start = parseDate(trip.startDate);
  if (!start) return 'Dates not set';
  const full = { day: 'numeric', month: 'short', year: 'numeric' };
  if (trip.days <= 1) return fmt(start, full);
  return `${fmt(start, { day: 'numeric', month: 'short' })} – ${fmt(addDays(start, trip.days - 1), full)}`;
};

export const tripStatus = (trip, now = new Date()) => {
  const start = parseDate(trip.startDate);
  if (!start) return { key: 'draft', label: 'Draft' };
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const until = Math.round((start - today) / 86400000);
  if (until > 1) return { key: 'upcoming', label: `In ${until} days` };
  if (until === 1) return { key: 'upcoming', label: 'Tomorrow' };
  if (-until < trip.days) return { key: 'now', label: 'Happening now' };
  return { key: 'done', label: 'Completed' };
};

export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
