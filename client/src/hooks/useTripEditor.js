import { useEffect, useRef, useState } from 'react';
import { errorText, getTrip, updateTrip } from '../api/travel';
import { useToast } from '../context/ToastContext';
import { toStopPayload } from '../utils/travel';

/**
 * Loads one trip and saves changes to it.
 * The screen updates at once; saves are sent one at a time so a slow earlier
 * request can never overwrite a newer one.
 */
export default function useTripEditor(id) {
  const [trip, setTrip] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const latest = useRef(null);
  const queue = useRef(Promise.resolve());
  const version = useRef(0);
  const toast = useToast();

  const apply = (next) => {
    latest.current = next;
    setTrip(next);
  };

  useEffect(() => {
    let active = true;
    getTrip(id)
      .then((t) => active && apply(t))
      .catch((err) => active && setError(errorText(err, 'Could not load this trip.')));
    return () => {
      active = false;
    };
  }, [id]);

  const enqueue = (request) => {
    const mine = ++version.current;
    const isLatest = () => mine === version.current;
    setSaving(true);
    const job = queue.current.then(request).then((saved) => {
      if (isLatest()) apply(saved);
    });
    queue.current = job
      .catch(() => {})
      .finally(() => {
        if (isLatest()) setSaving(false);
      });
    return { job, isLatest };
  };

  /** change: (stops) => newStops. Return the same array to do nothing. */
  const editStops = (change) => {
    const current = latest.current;
    const stops = change(current.stops);
    if (stops === current.stops) return;
    apply({ ...current, stops });

    const { job, isLatest } = enqueue(() => updateTrip(id, { stops: toStopPayload(stops) }));
    job.catch(async (err) => {
      toast(errorText(err, 'Could not save your change.'), { type: 'error' });
      // show what the server really has
      const fresh = await getTrip(id).catch(() => null);
      if (fresh && isLatest()) apply(fresh);
    });
  };

  /** Name, dates, number of days, notes. Rejects if the server refuses. */
  const editDetails = (data) => enqueue(() => updateTrip(id, data)).job;

  return { trip, error, saving, editStops, editDetails };
}
