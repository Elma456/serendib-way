import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FiHeart, FiPlus } from 'react-icons/fi';
import { imageUrl } from '../api/axios';
import { errorText, getAllPlaces } from '../api/travel';
import MapView from '../components/MapView';
import PageHero from '../components/PageHero';
import PlacePopup from '../components/PlacePopup';
import useAddToTrip from '../hooks/useAddToTrip';
import useWishlistToggle from '../hooks/useWishlistToggle';
import { categoryMeta, hasCoords, plural } from '../utils/travel';
import './MapExplore.css';

export default function MapExplore() {
  const [params] = useSearchParams();
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [savedOnly, setSavedOnly] = useState(params.get('saved') === '1');
  const [activeId, setActiveId] = useState(null);
  const [focus, setFocus] = useState(null);
  const itemRefs = useRef({});
  const mapRef = useRef(null);
  const toggleSave = useWishlistToggle();
  const [addToTrip, tripModal] = useAddToTrip();

  useEffect(() => {
    getAllPlaces()
      .then(setPlaces)
      .catch((err) => setError(errorText(err, 'Could not load destinations.')))
      .finally(() => setLoading(false));
  }, []);

  const setSaved = (id, isSaved) =>
    setPlaces((prev) => prev.map((p) => (p._id === id ? { ...p, isSaved } : p)));

  const query = search.trim().toLowerCase();
  const visible = places.filter(
    (p) =>
      (category === 'all' || p.category === category) &&
      (!savedOnly || p.isSaved) &&
      (!query || [p.name, p.location, p.region].some((v) => v?.toLowerCase().includes(query)))
  );
  const categories = [...new Set(places.map((p) => p.category))].sort();
  const savedCount = places.filter((p) => p.isSaved).length;
  const byId = Object.fromEntries(places.map((p) => [p._id, p]));

  const markers = visible.filter(hasCoords).map((p) => ({
    id: p._id,
    lat: p.coordinates.lat,
    lng: p.coordinates.lng,
    title: p.name,
    icon: categoryMeta(p.category).icon,
    color: categoryMeta(p.category).color,
    variant: p.isSaved ? 'saved' : 'place',
    active: p._id === activeId,
  }));

  const showOnMap = (id) => {
    setActiveId(id);
    setFocus({ id });
    mapRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  const handlePinClick = (id) => {
    setActiveId(id);
    if (window.matchMedia('(min-width: 881px)').matches) {
      itemRefs.current[id]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  };

  const heart = (place) => (
    <button
      type="button"
      className={`cd-btn cd-btn--sm ${place.isSaved ? 'is-saved' : ''}`}
      aria-pressed={!!place.isSaved}
      onClick={() => toggleSave(place, setSaved)}
    >
      <FiHeart className={place.isSaved ? 'mx-filled' : ''} />
      {place.isSaved ? 'Saved' : 'Save'}
    </button>
  );

  return (
    <main className="cd-page">
      <PageHero
        eyebrow="Interactive travel map"
        title="Explore Sri Lanka"
        subtitle="Find places by pin. Save the ones you love and add them straight to a trip."
        stats={
          loading
            ? undefined
            : [
                { label: 'Destinations', value: places.length },
                { label: 'On wishlist', value: savedCount },
              ]
        }
      />

      <section className="cd-wrap">
        <div className="mx-toolbar cd-panel">
          <input
            type="search"
            className="cd-input"
            placeholder="Search name, town or region…"
            aria-label="Search the map"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="cd-chips">
            <button type="button" className={`cd-chip ${category === 'all' ? 'is-on' : ''}`} onClick={() => setCategory('all')}>
              All
            </button>
            {categories.map((c) => (
              <button
                type="button"
                key={c}
                className={`cd-chip ${category === c ? 'is-on' : ''}`}
                onClick={() => setCategory(c)}
              >
                {categoryMeta(c).icon} {categoryMeta(c).label}
              </button>
            ))}
            <button
              type="button"
              className={`cd-chip mx-saved ${savedOnly ? 'is-on' : ''}`}
              aria-pressed={savedOnly}
              onClick={() => setSavedOnly((v) => !v)}
            >
              ♥ Wishlist only
            </button>
          </div>
        </div>

        {error && <p className="cd-alert" style={{ marginBottom: 16 }}>{error}</p>}

        {loading ? (
          <div className="cd-skeleton" style={{ height: 480 }} />
        ) : (
          <div className="cd-split">
            <div>
              <p className="cd-muted mx-count">{plural(visible.length, 'place')} shown</p>
              <div className="cd-places mx-list">
                {visible.length === 0 && !error && (
                  <div className="cd-empty">
                    <div className="cd-empty__icon">🧭</div>
                    <p>
                      {savedOnly && savedCount === 0
                        ? 'Nothing saved yet. Turn off "Wishlist only" and tap Save on a place.'
                        : 'No places match these filters.'}
                    </p>
                  </div>
                )}
                {visible.map((p) => (
                  <article
                    key={p._id}
                    ref={(el) => {
                      itemRefs.current[p._id] = el;
                    }}
                    className={`cd-place ${p._id === activeId ? 'is-active' : ''}`}
                  >
                    <button type="button" className="cd-place__img" onClick={() => showOnMap(p._id)} aria-label={`Show ${p.name} on the map`}>
                      {p.images?.[0] ? <img src={imageUrl(p.images[0])} alt="" loading="lazy" /> : categoryMeta(p.category).icon}
                    </button>
                    <div className="cd-place__body">
                      <h3>
                        <Link to={`/places/${p._id}`}>{p.name}</Link>
                      </h3>
                      <p className="cd-place__meta">
                        {[p.location, p.region].filter(Boolean).join(', ')}
                      </p>
                      <div className="cd-place__actions">
                        {heart(p)}
                        <button type="button" className="cd-btn cd-btn--sm" onClick={() => addToTrip(p)}>
                          <FiPlus /> Trip
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div className="cd-split__map" ref={mapRef}>
              <MapView
                markers={markers}
                focus={focus}
                onMarkerClick={handlePinClick}
                renderPopup={(m) => {
                  const place = byId[m.id];
                  return (
                    <PlacePopup place={place}>
                      {heart(place)}
                      <button type="button" className="cd-btn cd-btn--sm cd-btn--primary" onClick={() => addToTrip(place)}>
                        Add to trip
                      </button>
                      <Link to={`/places/${place._id}`} className="cd-btn cd-btn--sm">
                        Details
                      </Link>
                    </PlacePopup>
                  );
                }}
              />
            </div>
          </div>
        )}
      </section>

      {tripModal}
    </main>
  );
}
