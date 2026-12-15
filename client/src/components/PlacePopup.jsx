import { imageUrl } from '../api/axios';

// Card shown inside a map popup. Buttons are passed in as children.
export default function PlacePopup({ place, note, children }) {
  const image = imageUrl(place.images?.[0]);

  return (
    <div className={`mv-card ${image ? '' : 'mv-card--plain'}`}>
      {image && <img src={image} alt="" />}
      <div className="mv-card__body">
        <h4>{place.name}</h4>
        <p>
          {[place.location, place.region].filter(Boolean).join(', ')}
        </p>
        {note && <p>{note}</p>}
        {children && <div className="mv-card__actions">{children}</div>}
      </div>
    </div>
  );
}
