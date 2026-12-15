/**
 * Road routes (car) from the OSRM public demo server.
 *
 * Its usage rules: at most 1 request per second, non-commercial use only, credit
 * OSRM and OpenStreetMap, and no uptime guarantee.
 * https://github.com/Project-OSRM/osrm-backend/wiki/Demo-server
 *
 * For anything bigger, run your own OSRM server and set VITE_OSRM_URL.
 */
const OSRM_URL = (import.meta.env?.VITE_OSRM_URL || 'https://router.project-osrm.org').replace(/\/$/, '');
const MIN_GAP_MS = 1100;
const TIMEOUT_MS = 15000;

// one entry per "from;to" pair, so reordering a trip only asks for what is new
const cache = new Map();
let lastSent = 0;

export const pointKey = (c) => `${c.lng},${c.lat}`; // OSRM wants longitude first
const legKey = (from, to) => `${pointKey(from)};${pointKey(to)}`;

/** The road leg between two { lat, lng } points, if it has been loaded. */
export const cachedLeg = (from, to) => cache.get(legKey(from, to));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// wait until a request is allowed; the slot is only used up if we really send
const waitForSlot = async (signal) => {
  while (Date.now() < lastSent + MIN_GAP_MS) {
    await sleep(lastSent + MIN_GAP_MS - Date.now());
    signal?.throwIfAborted();
  }
  signal?.throwIfAborted();
  lastSent = Date.now();
};

// join the step geometries into one [[lat, lng]] line, dropping repeated points
const toPath = (steps) => {
  const path = [];
  steps.forEach((step) =>
    step.geometry.coordinates.forEach(([lng, lat]) => {
      const last = path[path.length - 1];
      if (!last || last[0] !== lat || last[1] !== lng) path.push([lat, lng]);
    })
  );
  return path;
};

/**
 * Make sure every leg between consecutive points is cached, with at most one request.
 * Throws an Error (with .code from OSRM, e.g. "NoRoute") if the server can't help.
 */
export async function loadRoute(points, signal) {
  const missing = points
    .slice(1)
    .map((to, i) => (cachedLeg(points[i], to) ? -1 : i))
    .filter((i) => i >= 0);
  if (missing.length === 0) return;

  // only the stretch from the first missing leg to the last one
  const span = points.slice(missing[0], missing[missing.length - 1] + 2);

  await waitForSlot(signal);

  const controller = new AbortController();
  const cancel = () => controller.abort();
  const timer = setTimeout(cancel, TIMEOUT_MS);
  signal?.addEventListener('abort', cancel, { once: true });

  try {
    // continue_straight=false: travellers may turn around at a stop
    const response = await fetch(
      `${OSRM_URL}/route/v1/driving/${span.map(pointKey).join(';')}` +
        '?overview=false&steps=true&geometries=geojson&continue_straight=false',
      { signal: controller.signal }
    );
    const data = await response.json().catch(() => null);

    if (!response.ok || data?.code !== 'Ok') {
      const error = new Error(data?.message || `Routing failed (${response.status})`);
      error.code = data?.code;
      throw error;
    }

    data.routes[0].legs.forEach((leg, i) => {
      cache.set(legKey(span[i], span[i + 1]), {
        path: toPath(leg.steps),
        km: leg.distance / 1000,
        minutes: leg.duration / 60,
        // metres between each stop and the nearest road the route could use
        startGap: data.waypoints?.[i]?.distance || 0,
        endGap: data.waypoints?.[i + 1]?.distance || 0,
      });
    });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}
