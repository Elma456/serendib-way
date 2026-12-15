import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FiArrowLeft, FiHeart, FiPlus } from 'react-icons/fi';
import api, { imageUrl } from '../api/axios';
import MapView from '../components/MapView';
import PageHero from '../components/PageHero';
import Reviews from '../components/Reviews';
import useAddToTrip from '../hooks/useAddToTrip';
import useWishlistToggle from '../hooks/useWishlistToggle';
import { categoryMeta, hasCoords, plural } from '../utils/travel';
import './PlaceDetails.css';

// Start afresh for each place
export default function PlaceDetails() {
  const { id } = useParams();
  return <Place key={id} id={id} />;
}

function Place({ id }) {
  const [place, setPlace] = useState(null);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const toggleSave = useWishlistToggle();
  const [addToTrip, tripModal] = useAddToTrip();

  useEffect(() => {
    api
      .get(`/places/${id}`)
      .then(({ data }) => setPlace(data.place))
      .catch((err) => setError(err.response?.data?.message || 'Could not load this place.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="details state">Loading…</div>;
  if (error)
    return (
      <div className="details state state--error">
        {error} <Link to="/places">Back to destinations</Link>
      </div>
    );

  const images = place.images || [];
  const meta = categoryMeta(place.category);

  return (
    <main className="cd-page">
      <PageHero
        eyebrow={`${meta.icon} ${meta.label}`}
        title={place.name}
        subtitle={`${place.location}, ${place.region}${
          place.numReviews > 0 ? ` · ★ ${place.averageRating.toFixed(1)} (${plural(place.numReviews, 'review')})` : ''
        }`}
      >
        <button
          type="button"
          className={`cd-btn ${place.isSaved ? 'is-saved' : 'cd-btn--glass'}`}
          aria-pressed={!!place.isSaved}
          onClick={() => toggleSave(place, (_, v) => setPlace((p) => ({ ...p, isSaved: v })))}
        >
          <FiHeart className={place.isSaved ? 'details__filled' : ''} />
          {place.isSaved ? 'Saved' : 'Save to wishlist'}
        </button>
        <button type="button" className="cd-btn cd-btn--primary" onClick={() => addToTrip(place)}>
          <FiPlus /> Add to trip
        </button>
        <Link to="/places" className="cd-btn cd-btn--glass">
          <FiArrowLeft /> Destinations
        </Link>
      </PageHero>

      <div className="cd-wrap">
        <div className="gallery">
          {images.length ? (
            <>
              <img className="gallery__main" src={imageUrl(images[active])} alt={place.name} />
              {images.length > 1 && (
                <div className="gallery__thumbs">
                  {images.map((img, i) => (
                    <button
                      key={img}
                      type="button"
                      className={i === active ? 'is-active' : ''}
                      onClick={() => setActive(i)}
                    >
                      <img src={imageUrl(img)} alt={`${place.name} ${i + 1}`} />
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="gallery__empty">No photos yet</div>
          )}
        </div>

        <div className="details__grid">
          <div className="cd-panel details__panel">
            <h2>About</h2>
            <p className="details__desc">{place.description}</p>
          </div>

          <div>
            <h2>On the map</h2>
            {!hasCoords(place) ? (
              <p className="cd-panel details__panel cd-muted">
                The map position for this place has not been set yet.
              </p>
            ) : (
              <MapView
                className="details__map"
                scrollWheelZoom={false}
                markers={[
                  {
                    id: place._id,
                    lat: place.coordinates.lat,
                    lng: place.coordinates.lng,
                    title: place.name,
                    icon: meta.icon,
                    color: meta.color,
                    variant: place.isSaved ? 'saved' : 'place',
                  },
                ]}
              />
            )}
          </div>
        </div>

        <Reviews
          key={place._id}
          placeId={place._id}
          onSummary={(summary) => setPlace((p) => ({ ...p, ...summary }))}
        />
      </div>

      {tripModal}
    </main>
  );
}
