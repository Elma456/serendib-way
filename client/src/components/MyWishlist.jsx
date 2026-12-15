import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FiCompass, FiMap, FiMapPin, FiPlus, FiTrash2 } from 'react-icons/fi';
import api, { imageUrl } from '../api/axios';
import { errorText, getWishlist } from '../api/travel';
import { useToast } from '../context/ToastContext';
import useAddToTrip from '../hooks/useAddToTrip';
import { categoryMeta, hasCoords, plural } from '../utils/travel';
import MapView from './MapView';
import PageHero from './PageHero';
import PlacePopup from './PlacePopup';

// Saved places as a list beside a map with one pin per place
export default function MyWishlist() {
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [removingId, setRemovingId] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [focus, setFocus] = useState(null);
  const cardRefs = useRef({});
  const mapRef = useRef(null);
  const [params] = useSearchParams();
  const focusParam = params.get('focus');
  const navigate = useNavigate();
  const toast = useToast();
  const [addToTrip, tripModal] = useAddToTrip();

  useEffect(() => {
    getWishlist()
      .then(setPlaces)
      .catch((err) => setError(errorText(err, 'Failed to load your wishlist')))
      .finally(() => setLoading(false));
  }, []);

  // arriving from "View on map": fly to that place
  const [shownParam, setShownParam] = useState(null);
  if (!loading && focusParam !== shownParam) {
    setShownParam(focusParam);
    if (focusParam) {
      setActiveId(focusParam);
      setFocus({ id: focusParam });
    }
  }

  const showOnMap = (id) => {
    setActiveId(id);
    setFocus({ id });
    mapRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  const handlePinClick = (id) => {
    setActiveId(id);
    // on narrow screens the list sits below the map, so don't scroll away from it
    if (window.matchMedia('(min-width: 881px)').matches) {
      cardRefs.current[id]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  };

  const handleRemove = async (place) => {
    try {
      setRemovingId(place._id);
      setError('');
      await api.delete(`/wishlist/${place._id}`);
      setPlaces((prev) => prev.filter((p) => p._id !== place._id));
      toast(`${place.name} removed from your wishlist`);
    } catch (err) {
      setError(errorText(err, 'Failed to remove place'));
    } finally {
      setRemovingId(null);
    }
  };

  const markers = places.filter(hasCoords).map((p) => ({
    id: p._id,
    lat: p.coordinates.lat,
    lng: p.coordinates.lng,
    title: p.name,
    icon: categoryMeta(p.category).icon,
    color: categoryMeta(p.category).color,
    variant: 'saved',
    active: p._id === activeId,
  }));

  const byId = Object.fromEntries(places.map((p) => [p._id, p]));
  const regions = new Set(places.map((p) => p.region).filter(Boolean)).size;

  return (
    <>
      <PageHero
        eyebrow="Saved for your journey"
        title="My Wishlist"
        subtitle="Every place you save is pinned on your map. Pick your favourites and turn them into a trip."
        stats={
          loading
            ? undefined
            : [
                { label: 'Places saved', value: places.length },
                { label: 'Regions', value: regions },
              ]
        }
      >
        {places.length > 0 && (
          <button
            type="button"
            className="cd-btn cd-btn--primary"
            onClick={() => navigate('/trips', { state: { plan: places.map((p) => p._id) } })}
          >
            <FiMap /> Plan a trip with these
          </button>
        )}
        <Link to="/map" className="cd-btn cd-btn--glass">
          <FiCompass /> Find more on the map
        </Link>
      </PageHero>

      <section className="cd-wrap">
        {error && <p className="cd-alert" style={{ marginBottom: 16 }}>{error}</p>}

        {loading ? (
          <div className="cd-skeleton" style={{ height: 420 }} />
        ) : places.length === 0 ? (
          !error && (
            <div className="cd-empty">
              <div className="cd-empty__icon">🗺️</div>
              <h3>Your map is waiting for its first pin</h3>
              <p>Tap the heart on any destination and it will appear here on the map.</p>
              <Link to="/places" className="cd-btn cd-btn--primary">
                Explore destinations
              </Link>
            </div>
          )
        ) : (
          <div className="cd-split">
            <div className="cd-places">
              {places.map((place) => {
                const meta = categoryMeta(place.category);
                const image = imageUrl(place.images?.[0]);
                return (
                  <article
                    key={place._id}
                    ref={(el) => {
                      cardRefs.current[place._id] = el;
                    }}
                    className={`cd-place ${place._id === activeId ? 'is-active' : ''}`}
                  >
                    <button
                      type="button"
                      className="cd-place__img"
                      onClick={() => showOnMap(place._id)}
                      aria-label={`Show ${place.name} on the map`}
                    >
                      {image ? <img src={image} alt="" loading="lazy" /> : meta.icon}
                    </button>

                    <div className="cd-place__body">
                      <h3>
                        <Link to={`/places/${place._id}`}>{place.name}</Link>
                      </h3>
                      <p className="cd-place__meta">
                        {meta.icon} {meta.label} · {[place.location, place.region].filter(Boolean).join(', ')}
                      </p>
                      <div className="cd-place__actions">
                        {hasCoords(place) && (
                          <button type="button" className="cd-btn cd-btn--sm" onClick={() => showOnMap(place._id)}>
                            <FiMapPin /> Show
                          </button>
                        )}
                        <button type="button" className="cd-btn cd-btn--sm cd-btn--primary" onClick={() => addToTrip(place)}>
                          <FiPlus /> Add to trip
                        </button>
                        <button
                          type="button"
                          className="cd-icon-btn cd-icon-btn--danger"
                          onClick={() => handleRemove(place)}
                          disabled={removingId === place._id}
                          aria-label={`Remove ${place.name} from wishlist`}
                          title="Remove from wishlist"
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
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

        {!loading && places.length > 0 && (
          <p className="cd-hint" style={{ marginTop: 14 }}>
            {plural(markers.length, 'pin')} on your map.
          </p>
        )}
      </section>

      {tripModal}
    </>
  );
}
