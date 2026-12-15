import { Link } from 'react-router-dom';
import { destinations } from '../data/destinations';
import { categoryMeta, placePath } from '../utils/travel';
import './Marquee.css';

// Endless ribbon of destination names
export default function Marquee({ places }) {
  const source = places.length
    ? places.map((p) => ({ name: p.name, category: p.category, to: `/places/${p._id}` }))
    : destinations.map((d) => ({
        name: d.name,
        category: d.category.toLowerCase(),
        to: placePath(d, places),
      }));

  // repeat short lists so one row is always wider than the screen
  const row = Array.from({ length: Math.max(12, source.length) }, (_, i) => source[i % source.length]);

  return (
    <nav className="marquee" aria-label="Destinations">
      <div className="marquee__track" style={{ '--time': `${row.length * 4}s` }}>
        {/* two identical rows make the loop seamless */}
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1 || undefined}>
            {row.map((item, i) => {
              const repeat = copy === 1 || i >= source.length;
              return (
                <li key={i}>
                  <Link to={item.to} tabIndex={repeat ? -1 : undefined}>
                    <span aria-hidden="true">{categoryMeta(item.category).icon}</span>
                    {item.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        ))}
      </div>
    </nav>
  );
}
