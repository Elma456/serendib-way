import { useEffect, useState } from 'react';
import { FiCheck, FiPlus } from 'react-icons/fi';
import Modal from './Modal';
import { addStop, createTrip, errorText, getTrips } from '../api/travel';
import { useToast } from '../context/ToastContext';
import { dateRange, dayDate, plural } from '../utils/travel';

function TripRow({ trip, place, busy, onAdd }) {
  const [day, setDay] = useState(1);
  const existing = trip.stops.find((s) => s.place._id === place._id);

  return (
    <li className="cd-pick">
      <div>
        <strong>{trip.title}</strong>
        <span>
          {dateRange(trip)} · {plural(trip.stops.length, 'stop')}
        </span>
      </div>

      {existing ? (
        <span className="cd-pick__done">
          <FiCheck /> Day {existing.day}
        </span>
      ) : (
        <div className="cd-pick__actions">
          <select value={day} onChange={(e) => setDay(Number(e.target.value))} aria-label={`Day in ${trip.title}`}>
            {Array.from({ length: trip.days }, (_, i) => (
              <option key={i} value={i + 1}>
                Day {i + 1}
                {trip.startDate ? ` · ${dayDate(trip, i + 1)}` : ''}
              </option>
            ))}
          </select>
          <button type="button" className="cd-btn cd-btn--primary cd-btn--sm" disabled={busy} onClick={() => onAdd(trip, day)}>
            Add
          </button>
        </div>
      )}
    </li>
  );
}

export default function AddToTripModal({ place, onAdded, onClose }) {
  const toast = useToast();
  const [trips, setTrips] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState('');
  const [days, setDays] = useState(3);

  useEffect(() => {
    getTrips()
      .then(setTrips)
      .catch((err) => {
        setTrips([]);
        setError(errorText(err, 'Could not load your trips.'));
      });
  }, []);

  const run = async (action, message) => {
    setBusy(true);
    setError('');
    try {
      const trip = await action();
      toast(message(trip), { link: { to: `/trips/${trip._id}`, label: 'Open planner' } });
      onAdded?.(trip);
      onClose();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  const add = (trip, day) =>
    run(
      () => addStop(trip._id, place._id, day),
      (t) => `${place.name} added to ${t.title}, day ${day}`
    );

  const create = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Give your new trip a name');
      return;
    }
    run(
      () => createTrip({ title, days: Number(days), stops: [{ place: place._id, day: 1 }] }),
      (t) => `${t.title} created with ${place.name}`
    );
  };

  return (
    <Modal title={`Add ${place.name} to a trip`} onClose={onClose}>
      {error && <p className="cd-alert">{error}</p>}

      {trips === null ? (
        <p className="cd-muted">Loading your trips…</p>
      ) : (
        trips.length > 0 && (
          <ul className="cd-picks">
            {trips.map((t) => (
              <TripRow key={t._id} trip={t} place={place} busy={busy} onAdd={add} />
            ))}
          </ul>
        )
      )}

      <form className="cd-form cd-newtrip" onSubmit={create}>
        <h3>
          <FiPlus /> Start a new trip with this place
        </h3>
        <div className="cd-form__row cd-form__row--wide">
          <label>
            Trip name
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="e.g. Southern coast week" />
          </label>
          <label>
            Days
            <input type="number" min="1" max="30" value={days} onChange={(e) => setDays(e.target.value)} />
          </label>
        </div>
        <button type="submit" className="cd-btn cd-btn--dark" disabled={busy}>
          Create trip
        </button>
      </form>
    </Modal>
  );
}
