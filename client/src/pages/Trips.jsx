import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiCalendar, FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi';
import { imageUrl } from '../api/axios';
import { createTrip, deleteTrip, errorText, getTrips, getWishlist, updateTrip } from '../api/travel';
import Modal from '../components/Modal';
import PageHero from '../components/PageHero';
import RouteSketch from '../components/RouteSketch';
import TripFormModal from '../components/TripFormModal';
import { useToast } from '../context/ToastContext';
import useAddToTrip from '../hooks/useAddToTrip';
import { categoryMeta, dateRange, formatKm, plural, routeKm, tripStatus } from '../utils/travel';
import './Trips.css';

const STATUS_ORDER = { now: 0, upcoming: 1, draft: 2, done: 3 };

const sortTrips = (trips) =>
  [...trips].sort((a, b) => {
    const diff = STATUS_ORDER[tripStatus(a).key] - STATUS_ORDER[tripStatus(b).key];
    return diff || (a.startDate || '').localeCompare(b.startDate || '');
  });

function TripCard({ trip, onEdit, onDelete }) {
  const status = tripStatus(trip);
  const cover = imageUrl(trip.stops.find((s) => s.place.images?.[0])?.place.images[0]);
  const km = routeKm(trip.stops);
  const names = trip.stops.map((s) => s.place.name);

  return (
    <article className="tl-card">
      <Link to={`/trips/${trip._id}`} className="tl-card__cover" tabIndex={-1} aria-hidden="true">
        {cover && <img src={cover} alt="" loading="lazy" />}
        <div className="tl-card__sketch">
          <RouteSketch stops={trip.stops} />
        </div>
        <span className={`tl-status tl-status--${status.key}`}>{status.label}</span>
      </Link>

      <div className="tl-card__body">
        <h3>
          <Link to={`/trips/${trip._id}`}>{trip.title}</Link>
        </h3>
        <p className="tl-card__date">
          <FiCalendar /> {dateRange(trip)}
        </p>
        <p className="tl-card__route">
          {names.length === 0
            ? 'No stops yet. Open the planner to add places.'
            : `${names.slice(0, 3).join(' → ')}${names.length > 3 ? ` → +${names.length - 3} more` : ''}`}
        </p>
        <ul className="tl-card__facts">
          <li>{plural(trip.days, 'day')}</li>
          <li>{plural(trip.stops.length, 'stop')}</li>
          {km > 0 && <li title="Straight-line distance. The planner shows road distance.">{formatKm(km)} direct</li>}
        </ul>

        <div className="tl-card__actions">
          <Link to={`/trips/${trip._id}`} className="cd-btn cd-btn--dark cd-btn--sm">
            Open planner
          </Link>
          <button type="button" className="cd-icon-btn" onClick={onEdit} aria-label={`Edit ${trip.title}`} title="Edit trip">
            <FiEdit2 />
          </button>
          <button type="button" className="cd-icon-btn cd-icon-btn--danger" onClick={onDelete} aria-label={`Delete ${trip.title}`} title="Delete trip">
            <FiTrash2 />
          </button>
        </div>
      </div>
    </article>
  );
}

export default function Trips() {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();

  const [trips, setTrips] = useState([]);
  const [saved, setSaved] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // the wishlist page sends the places to pre-select in router state
  const [creating, setCreating] = useState(() => location.state?.plan || null);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const replaceTrip = (trip) =>
    setTrips((list) =>
      list.some((t) => t._id === trip._id)
        ? list.map((t) => (t._id === trip._id ? trip : t))
        : [trip, ...list]
    );

  const [addToTrip, tripModal] = useAddToTrip(replaceTrip);

  useEffect(() => {
    Promise.all([getTrips(), getWishlist()])
      .then(([t, w]) => {
        setTrips(t);
        setSaved(w);
      })
      .catch((err) => setError(errorText(err, 'Could not load your trips.')))
      .finally(() => setLoading(false));
  }, []);

  // don't reopen the dialog on refresh or back navigation
  useEffect(() => {
    if (location.state?.plan) navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate]);

  const handleCreate = async (data) => {
    const trip = await createTrip(data);
    toast(`${trip.title} created. Time to plan your days.`);
    navigate(`/trips/${trip._id}`);
  };

  const handleEdit = async (data) => {
    replaceTrip(await updateTrip(editing._id, data));
    setEditing(null);
    toast('Trip updated');
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await deleteTrip(deleting._id);
      setTrips((list) => list.filter((t) => t._id !== deleting._id));
      toast(`${deleting.title} deleted`);
    } catch (err) {
      toast(errorText(err, 'Could not delete the trip.'), { type: 'error' });
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  };

  const upcoming = trips.filter((t) => ['now', 'upcoming'].includes(tripStatus(t).key)).length;

  return (
    <main className="cd-page">
      <PageHero
        eyebrow="Trip planner"
        title="My Trips"
        subtitle="Plan as many journeys as you like, arrange them day by day and see every route on the map."
        stats={
          loading
            ? undefined
            : [
                { label: 'Trips', value: trips.length },
                { label: 'Upcoming', value: upcoming },
                { label: 'Saved places', value: saved.length },
              ]
        }
      >
        <button type="button" className="cd-btn cd-btn--primary" onClick={() => setCreating([])} disabled={loading}>
          <FiPlus /> Plan a new trip
        </button>
        <Link to="/wishlist" className="cd-btn cd-btn--glass">
          View wishlist map
        </Link>
      </PageHero>

      <section className="cd-wrap">
        {error && <p className="cd-alert" style={{ marginBottom: 16 }}>{error}</p>}

        {loading ? (
          <div className="tl-grid">
            {[0, 1, 2].map((i) => (
              <div key={i} className="cd-skeleton" style={{ height: 340 }} />
            ))}
          </div>
        ) : (
          !error && (
            <div className="tl-grid">
              {sortTrips(trips).map((t) => (
                <TripCard key={t._id} trip={t} onEdit={() => setEditing(t)} onDelete={() => setDeleting(t)} />
              ))}
              <button type="button" className="tl-new" onClick={() => setCreating([])}>
                <span>
                  <FiPlus />
                </span>
                <b>{trips.length === 0 ? 'Plan your first trip' : 'Plan another trip'}</b>
                <small>Name it, choose your days and drop in places</small>
              </button>
            </div>
          )
        )}

        {saved.length > 0 && (
          <div className="tl-saved">
            <h2>From your wishlist</h2>
            <p className="cd-muted">Drop a saved place into any of your trips.</p>
            <div className="tl-saved__row">
              {saved.map((p) => (
                <div key={p._id} className="tl-mini">
                  <Link to={`/places/${p._id}`} className="tl-mini__img">
                    {p.images?.[0] ? <img src={imageUrl(p.images[0])} alt="" loading="lazy" /> : categoryMeta(p.category).icon}
                  </Link>
                  <b>{p.name}</b>
                  <small>{p.location}</small>
                  <button type="button" className="cd-btn cd-btn--sm" onClick={() => addToTrip(p)}>
                    <FiPlus /> Add to trip
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {creating && !loading && (
        <TripFormModal places={saved} selectedIds={creating} onSave={handleCreate} onClose={() => setCreating(null)} />
      )}
      {editing && <TripFormModal trip={editing} onSave={handleEdit} onClose={() => setEditing(null)} />}
      {deleting && (
        <Modal title="Delete this trip?" onClose={() => setDeleting(null)}>
          <p className="cd-muted">
            "{deleting.title}" and its itinerary will be removed. Your wishlist is not affected.
          </p>
          <div className="cd-form__actions">
            <button type="button" className="cd-btn" onClick={() => setDeleting(null)} disabled={busy}>
              Keep it
            </button>
            <button type="button" className="cd-btn cd-btn--danger" onClick={handleDelete} disabled={busy}>
              {busy ? 'Deleting…' : 'Delete trip'}
            </button>
          </div>
        </Modal>
      )}
      {tripModal}
    </main>
  );
}
