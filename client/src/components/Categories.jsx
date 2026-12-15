import { Link } from 'react-router-dom';
import { FaUmbrellaBeach, FaHiking, FaLandmark, FaPaw, FaCity } from 'react-icons/fa';
import { FiArrowRight } from 'react-icons/fi';
import Reveal from './Reveal';
import { categories } from '../data/destinations';
import { plural } from '../utils/travel';
import './Categories.css';

const icons = {
  beach: <FaUmbrellaBeach />,
  hiking: <FaHiking />,
  cultural: <FaLandmark />,
  wildlife: <FaPaw />,
  city: <FaCity />,
};

export default function Categories({ places }) {
  return (
    <section className="section cats">
      <div className="container">
        <Reveal from="left">
          <div className="tag">Browse by style</div>
          <h2 className="section-title">Find your kind of trip</h2>
          <p className="section-sub">Pick a category and see the best places that match it.</p>
        </Reveal>

        <div className="cats__grid">
          {categories.map((c, i) => {
            const count = places.filter((p) => p.category === c.key).length;
            return (
              <Reveal key={c.key} from="zoom" delay={i * 90} className={`cats__cell cats__cell--${c.key}`}>
                <Link to={`/places?category=${c.key}`} className="cat">
                  <img src={c.image} alt="" loading="lazy" />
                  <span className="cat__icon" aria-hidden="true">{icons[c.key]}</span>
                  <div className="cat__body">
                    <h3>{c.label}</h3>
                    <p>{c.text}</p>
                    <span className="cat__more">
                      {count ? plural(count, 'place') : 'Explore'} <FiArrowRight aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
