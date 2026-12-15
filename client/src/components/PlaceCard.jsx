import { Link } from 'react-router-dom';
import { FiArrowUpRight, FiMapPin } from 'react-icons/fi';
import { imageUrl } from '../api/axios';
import { categoryMeta } from '../utils/travel';
import './PlaceCard.css';

export default function PlaceCard({ place, onToggleSave }) {
  const img = imageUrl(place.images?.[0]);
  const meta = categoryMeta(place.category);

  return (
    <Link to={`/places/${place._id}`} className="pc">
      <div className="pc__media">
        {img ? (
          <img src={img} alt={place.name} loading="lazy" />
        ) : (
          <div className="pc__placeholder">No image</div>
        )}

        <span className="pc__category">
          {meta.icon} {meta.label}
        </span>

        <button
          type="button"
          className={`pc__heart ${place.isSaved ? 'is-saved' : ''}`}
          aria-label={place.isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
          aria-pressed={!!place.isSaved}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onToggleSave(place);
          }}
        >
          <svg viewBox="0 0 24 24" width="20" height="20">
            <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 5 6.1 5c2 0 3.2 1 3.9 2.1C10.7 6 11.9 5 13.9 5c3.4 0 5.2 3.4 3.7 6.8C15.5 16.4 12 21 12 21z" />
          </svg>
        </button>
      </div>

      <div className="pc__body">
        <h3>{place.name}</h3>
        <p className="pc__location">
          <FiMapPin /> {place.location}, {place.region}
        </p>
        {place.numReviews > 0 && (
          <p className="pc__rating">
            ★ {place.averageRating.toFixed(1)} <span>({place.numReviews})</span>
          </p>
        )}
        <span className="pc__go" aria-hidden="true">
          <FiArrowUpRight />
        </span>
      </div>
    </Link>
  );
}
