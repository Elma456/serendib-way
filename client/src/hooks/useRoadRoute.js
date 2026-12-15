import { useEffect, useState } from 'react';
import { cachedLeg, loadRoute, pointKey } from '../api/routing';
import { hasCoords } from '../utils/travel';

// wait for the traveller to finish rearranging before asking for a new route
const SETTLE_MS = 700;

const fromKey = (key) =>
  key.split(';').map((pair) => {
    const [lng, lat] = pair.split(',').map(Number);
    return { lat, lng };
  });

/**
 * Road routes through the places, in order.
 *   status      'idle' (fewer than 2 places) | 'loading' | 'ready' | 'error'
 *   error       message when status is 'error'
 *   legBetween  (placeA, placeB) => { path, km, minutes, startGap, endGap } | undefined
 *   retry       ask again after an error
 */
export default function useRoadRoute(places) {
  const points = places.filter(hasCoords).map((p) => p.coordinates);
  const key = points.map(pointKey).join(';');
  const missing = points.some((to, i) => i > 0 && !cachedLeg(points[i - 1], to));

  const [result, setResult] = useState({ key: '', error: '' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!key.includes(';')) return undefined; // nothing to join up
    const controller = new AbortController();
    const timer = setTimeout(() => {
      loadRoute(fromKey(key), controller.signal)
        .then(() => setResult({ key, error: '' })) // re-render with the new legs
        .catch((err) => {
          if (controller.signal.aborted) return;
          setResult({
            key,
            error:
              err.code === 'NoRoute'
                ? 'No road route found between some of these stops.'
                : 'Road routes are unavailable right now.',
          });
        });
    }, SETTLE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, attempt]);

  let status = 'loading';
  if (points.length < 2) status = 'idle';
  else if (!missing) status = 'ready';
  else if (result.key === key && result.error) status = 'error';

  return {
    status,
    error: status === 'error' ? result.error : '',
    legBetween: (a, b) =>
      hasCoords(a) && hasCoords(b) ? cachedLeg(a.coordinates, b.coordinates) : undefined,
    retry: () => {
      setResult({ key: '', error: '' });
      setAttempt((n) => n + 1);
    },
  };
}
