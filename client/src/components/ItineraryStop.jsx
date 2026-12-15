import { Link } from 'react-router-dom';
import { FiArrowDown, FiArrowUp, FiTrash2 } from 'react-icons/fi';
import { imageUrl } from '../api/axios';
import { categoryMeta, dayColor } from '../utils/travel';

export default function ItineraryStop({
  stop,
  number,
  days,
  active,
  isFirst,
  isLast,
  cardRef,
  onSelect,
  onShift,
  onDay,
  onNote,
  onRemove,
  onDragStart,
  onDragEnd,
  onDrop,
}) {
  const { place } = stop;
  const meta = categoryMeta(place.category);

  return (
    <li
      ref={cardRef}
      className={`tp-stop ${active ? 'is-active' : ''}`}
      style={{ '--day': dayColor(stop.day) }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
    >
      {/* only this handle starts a drag, so text in the note stays selectable */}
      <div
        className="tp-stop__grip"
        draggable
        onDragStart={(e) => {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', place._id);
          e.dataTransfer.setDragImage(e.currentTarget.parentElement, 20, 20);
          onDragStart();
        }}
        onDragEnd={onDragEnd}
        title="Drag to reorder"
      >
        <span className="tp-stop__num">{number}</span>
        <span className="tp-stop__dots" aria-hidden="true">⠿</span>
      </div>

      <button type="button" className="tp-stop__img" onClick={onSelect} aria-label={`Show ${place.name} on the map`}>
        {place.images?.[0] ? <img src={imageUrl(place.images[0])} alt="" loading="lazy" draggable={false} /> : meta.icon}
      </button>

      <div className="tp-stop__info">
        <h4>
          <Link to={`/places/${place._id}`}>{place.name}</Link>
        </h4>
        <p>
          {meta.icon} {place.location}
          {place.isActive === false && <em> · no longer listed</em>}
        </p>
      </div>

      <input
        className="tp-stop__note"
        defaultValue={stop.note}
        maxLength={300}
        placeholder="Add a note: time, tickets, where to stay…"
        aria-label={`Note for ${place.name}`}
        onBlur={(e) => onNote(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />

      <div className="tp-stop__tools">
        <button type="button" className="cd-icon-btn" onClick={() => onShift(-1)} disabled={isFirst} aria-label={`Move ${place.name} earlier`} title="Move earlier">
          <FiArrowUp />
        </button>
        <button type="button" className="cd-icon-btn" onClick={() => onShift(1)} disabled={isLast} aria-label={`Move ${place.name} later`} title="Move later">
          <FiArrowDown />
        </button>
        <select value={stop.day} onChange={(e) => onDay(Number(e.target.value))} aria-label={`Day for ${place.name}`}>
          {Array.from({ length: days }, (_, i) => (
            <option key={i} value={i + 1}>
              Day {i + 1}
            </option>
          ))}
        </select>
        <button type="button" className="cd-icon-btn cd-icon-btn--danger" onClick={onRemove} aria-label={`Remove ${place.name} from trip`} title="Remove from trip">
          <FiTrash2 />
        </button>
      </div>
    </li>
  );
}
