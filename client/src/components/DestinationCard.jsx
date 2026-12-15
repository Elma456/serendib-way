import { Link } from 'react-router-dom';
import { FiArrowUpRight, FiMapPin } from 'react-icons/fi';
import { useReducedMotion } from '../hooks/useMotion';
import { categoryMeta } from '../utils/travel';
import './DestinationCard.css';

const TILT_PROPS = ['--rx', '--ry', '--gx', '--gy'];

export default function DestinationCard({ place, to }) {
  const calm = useReducedMotion();
  const meta = categoryMeta(place.category.toLowerCase());

  // the card leans towards the mouse, with a spot of light under it
  const tilt = (e) => {
    if (calm || e.pointerType !== 'mouse') return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--rx', `${(0.5 - y) * 10}deg`);
    el.style.setProperty('--ry', `${(x - 0.5) * 12}deg`);
    el.style.setProperty('--gx', `${x * 100}%`);
    el.style.setProperty('--gy', `${y * 100}%`);
  };

  const rest = (e) => TILT_PROPS.forEach((p) => e.currentTarget.style.removeProperty(p));

  return (
    <Link to={to} className="dcard" onPointerMove={tilt} onPointerLeave={rest}>
      <img src={place.image} alt={place.name} loading="lazy" />
      <span className="dcard__shine" aria-hidden="true" />
      <span className="dcard__tag">
        <span aria-hidden="true">{meta.icon}</span> {place.category}
      </span>
      <span className="dcard__arrow" aria-hidden="true"><FiArrowUpRight /></span>
      <div className="dcard__info">
        <h3>{place.name}</h3>
        <p><FiMapPin aria-hidden="true" /> {place.region}</p>
        <span className="dcard__cta">View destination</span>
      </div>
    </Link>
  );
}
