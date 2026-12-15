import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiMapPin, FiPause, FiPlay, FiSearch } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { categories, heroSlides } from '../data/destinations';
import { useReducedMotion, useScrollFrame } from '../hooks/useMotion';
import { homeCards } from '../utils/homeCards';
import { categoryMeta, placePath } from '../utils/travel';
import './Hero.css';

// floating postcards show places that are not already in the slideshow
const IN_SLIDESHOW = heroSlides.map((s) => s.place.name);

export default function Hero({ places }) {
  const heroRef = useRef(null);
  const [slide, setSlide] = useState(0);
  const [loaded, setLoaded] = useState(2); // photos are fetched one slide ahead
  const [paused, setPaused] = useState(false);
  const [query, setQuery] = useState('');
  const calm = useReducedMotion();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const current = heroSlides[slide];

  const show = (i) => {
    setSlide(i);
    setLoaded((n) => Math.max(n, i + 2));
  };

  // scroll parallax: the photo moves slower than the page, the text fades away
  useScrollFrame(heroRef, (hero) => {
    const y = Math.min(window.scrollY, 900);
    hero.style.setProperty('--scroll', `${y}px`);
    hero.style.setProperty('--fade', Math.max(1 - y / 620, 0));
  }, !calm);

  // mouse parallax: layers drift by different amounts
  const handleMove = (e) => {
    if (calm || e.pointerType !== 'mouse') return;
    const r = heroRef.current.getBoundingClientRect();
    heroRef.current.style.setProperty('--mx', (e.clientX - r.left) / r.width - 0.5);
    heroRef.current.style.setProperty('--my', (e.clientY - r.top) / r.height - 0.5);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/places?search=${encodeURIComponent(q)}` : '/places');
  };

  return (
    <section className="hero" ref={heroRef} onPointerMove={handleMove}>
      <div className="hero__slides" aria-hidden="true">
        {heroSlides.map((s, i) => (
          <div
            key={s.photo}
            className={`hero__slide hero__slide--${i} ${i === slide ? 'is-active' : ''}`}
            style={i < loaded ? { backgroundImage: `url('${s.photo}')` } : undefined}
          />
        ))}
      </div>

      <div className="container hero__body">
        <div className="hero__text">
          <div className="hero__eyebrow">The Pearl of the Indian Ocean</div>

          <h1
            className="hero__title"
            aria-label={`Discover Sri Lanka's ${heroSlides.map((s) => s.word).join(', ')}`}
          >
            <span className="hero__line" aria-hidden="true">
              <span>Discover</span>
            </span>
            <span className="hero__line" aria-hidden="true">
              <span>Sri&nbsp;Lanka&apos;s</span>
            </span>
            <span className="hero__line" aria-hidden="true">
              <em key={current.word} className="hero__word">
                {[...current.word].map((letter, i) => (
                  <span key={i} style={{ '--i': i }}>
                    {letter === ' ' ? ' ' : letter}
                  </span>
                ))}
              </em>
            </span>
          </h1>

          <p className="hero__lead hero__in">
            Explore ancient cities, wild landscapes and quiet coastlines. Save
            your favourite places and plan your whole trip on one map.
          </p>

          <form className="hero__search hero__in" onSubmit={handleSearch}>
            <FiSearch className="hero__search-icon" />
            <input
              type="text"
              placeholder="Search places, e.g. Sigiriya, Galle Fort..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search places"
            />
            <button type="submit" className="btn">Search</button>
          </form>

          <div className="hero__chips hero__in">
            {categories.map((c) => (
              <Link key={c.key} to={`/places?category=${c.key}`}>
                <span aria-hidden="true">{categoryMeta(c.key).icon}</span> {c.label}
              </Link>
            ))}
          </div>

          <div className="hero__btns hero__in">
            <Link to={isAuthenticated ? '/trips' : '/register'} className="btn">
              Plan your trip
            </Link>
            <Link to="/map" className="btn btn--ghost">Explore the map</Link>
          </div>
        </div>

        <div className="hero__cards">
          <svg className="hero__trail" viewBox="0 0 400 460" preserveAspectRatio="none" aria-hidden="true">
            <path d="M120 60 C 330 90, 360 190, 250 235 S 70 340, 250 410" />
          </svg>
          {homeCards(places, 3, IN_SLIDESHOW).map((card, i) => (
            <div key={i} className={`postcard postcard--${i}`}>
              <Link to={card.to} className="postcard__link">
                <img src={card.image} alt="" />
                <span>
                  <b>{card.name}</b>
                  <small><FiMapPin aria-hidden="true" /> {card.region}</small>
                </span>
              </Link>
            </div>
          ))}
        </div>
      </div>

      <div className="container hero__foot">
        <Link to={placePath(current.place, places)} className="hero__caption" key={current.caption}>
          <FiMapPin aria-hidden="true" /> {current.caption}
        </Link>

        <div className={`hero__tabs ${paused ? 'is-paused' : ''}`}>
          {heroSlides.map((s, i) => (
            <button
              key={s.label}
              type="button"
              className={`hero__tab ${i === slide ? 'is-active' : ''}`}
              aria-current={i === slide}
              aria-label={`Show photo: ${s.caption}`}
              onClick={() => show(i)}
            >
              <span className="hero__bar">
                {/* the bar filling up is the slide timer */}
                <i onAnimationEnd={() => show((i + 1) % heroSlides.length)} />
              </span>
              <span className="hero__tabname">{s.label}</span>
            </button>
          ))}
          {!calm && (
            <button
              type="button"
              className="hero__pause"
              aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
              onClick={() => setPaused((p) => !p)}
            >
              {paused ? <FiPlay /> : <FiPause />}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
