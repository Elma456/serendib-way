import { useState } from 'react';
import { Link } from 'react-router-dom';
import useWishlistToggle from '../hooks/useWishlistToggle';
import { CATEGORY_META, categoryMeta, hasCoords } from '../utils/travel';
import MapView from './MapView';
import PlacePopup from './PlacePopup';
import Reveal from './Reveal';
import './HomeMap.css';

// Home page preview of every destination on the map
export default function HomeMap({ places, setPlaces }) {
  const toggleSave = useWishlistToggle();
  const [filter, setFilter] = useState('all');

  const setSaved = (id, isSaved) =>
    setPlaces((prev) => prev.map((p) => (p._id === id ? { ...p, isSaved } : p)));

  const pinned = places.filter(hasCoords);
  // only offer categories that have at least one pin
  const filters = Object.keys(CATEGORY_META).filter((key) => pinned.some((p) => p.category === key));

  const markers = pinned
    .filter((p) => filter === 'all' || p.category === filter)
    .map((p) => ({
      id: p._id,
      lat: p.coordinates.lat,
      lng: p.coordinates.lng,
      title: p.name,
      icon: categoryMeta(p.category).icon,
      color: categoryMeta(p.category).color,
      variant: p.isSaved ? 'saved' : 'place',
    }));

  return (
    <section className="section hmap">
      <div className="container hmap__grid">
        <Reveal from="left">
          <div className="tag">On the map</div>
          <h2 className="section-title">See your journey before you go</h2>
          <p className="section-sub">
            Tap a pin to discover a place, save it to your wishlist, then arrange your days into a route.
          </p>
          <ol className="hmap__steps">
            <li><span>📍</span> Pin the places you love</li>
            <li><span>🗓️</span> Build as many trips as you like</li>
            <li><span>🧭</span> Follow each day&apos;s route on the map</li>
          </ol>
          <div className="hmap__actions">
            <Link to="/map" className="cd-btn cd-btn--primary">Open the full map</Link>
            <Link to="/trips" className="cd-btn">Plan a trip</Link>
          </div>
        </Reveal>

        <Reveal from="right">
          {filters.length > 1 && (
            <div className="cd-chips hmap__filters" role="group" aria-label="Show on the map">
              {['all', ...filters].map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`cd-chip ${filter === key ? 'is-on' : ''}`}
                  aria-pressed={filter === key}
                  onClick={() => setFilter(key)}
                >
                  {key === 'all' ? 'Everything' : `${CATEGORY_META[key].icon} ${CATEGORY_META[key].label}`}
                </button>
              ))}
            </div>
          )}
          <MapView
            className="hmap__map"
            markers={markers}
            scrollWheelZoom={false}
            renderPopup={(m) => {
              const place = places.find((p) => p._id === m.id);
              return (
                <PlacePopup place={place}>
                  <button
                    type="button"
                    className={`cd-btn cd-btn--sm ${place.isSaved ? 'is-saved' : ''}`}
                    onClick={() => toggleSave(place, setSaved)}
                  >
                    {place.isSaved ? '♥ Saved' : '♡ Save'}
                  </button>
                  <Link to={`/places/${place._id}`} className="cd-btn cd-btn--sm">Details</Link>
                </PlacePopup>
              );
            }}
          />
        </Reveal>
      </div>
    </section>
  );
}
