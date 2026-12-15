import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import './About.css';

/* Shown instantly / if the API is unreachable, so the page is never empty */
const FALLBACK = {
  eyebrow: 'About Serendib Way',
  title: 'Discover, save & plan your Sri Lanka journey',
  intro:
    'Serendib Way is a travel companion built for exploring the Pearl of the Indian Ocean — from misty hill country trails and golden beaches to ancient cities and wild safaris, all in one place.',
  mission: {
    heading: 'Our mission: make travel planning simple & inspiring',
    paragraphs: [],
  },
  features: [],
  stats: null,
};

const ICONS = {
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.3-4.3" />
    </>
  ),
  heart: (
    <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 5 6.1 5c2 0 3.2 1 3.9 2.1C10.7 6 11.9 5 13.9 5c3.4 0 5.2 3.4 3.7 6.8C15.5 16.4 12 21 12 21z" />
  ),
  'map-pin': (
    <>
      <path d="M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M3 10h18" />
    </>
  ),
};

const Icon = ({ name }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {ICONS[name] || ICONS.search}
  </svg>
);

/* "Our mission: make travel planning simple & inspiring" -> highlight last 3 words */
const splitHeading = (text = '') => {
  const i = text.indexOf(':');
  if (i === -1) return [text, ''];
  const rest = text.slice(i + 1).trim();
  const words = rest.split(' ');
  const hl = words.slice(-3).join(' ');
  return [`${text.slice(0, i + 1)} ${words.slice(0, -3).join(' ')}`, hl];
};

export default function About() {
  const { user } = useAuth() || {};
  const isLoggedIn = Boolean(user);

  const [data, setData] = useState(FALLBACK);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    api
      .get('/about')
      .then(({ data: res }) => {
        if (!cancelled) setData({ ...FALLBACK, ...res });
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Could not load the latest details.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const { eyebrow, title, intro, mission, features, stats } = data;
  const [missionLead, missionHighlight] = splitHeading(mission?.heading);

  const statItems = stats
    ? [
        { value: stats.destinations, label: 'Destinations' },
        { value: stats.provinces, label: 'Provinces' },
        { value: stats.categories, label: 'Categories' },
      ]
    : [];

  return (
    <main className="about">
      {/* ---------- Hero ---------- */}
      <section className="ab-hero container">
        <div className="ab-hero__text">
          <span className="ab-eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <p className="ab-lead">{intro}</p>
          <div className="ab-btns">
            <Link to="/places" className="btn">Explore destinations</Link>
            <Link to="/map" className="btn btn--ghost ab-ghost">View the map</Link>
          </div>
        </div>

        <div className="ab-collage" aria-hidden="true">
          <div className="ab-photo ab-photo--1" style={{ '--img': "url('/images/hero/places/ella.jpg')" }} />
          <div className="ab-photo ab-photo--2" style={{ '--img': "url('/images/hero/places/sigiriya.jpg')" }} />
          <div className="ab-photo ab-photo--3" style={{ '--img': "url('/images/hero/places/mirissa-beach.jpg')" }} />
          <div className="ab-badge">
            <b>Sri Lanka</b>
            <span>Island of endless variety</span>
          </div>
        </div>
      </section>

      {/* ---------- Mission ---------- */}
      {mission?.paragraphs?.length > 0 && (
        <section className="ab-mission">
          <div className="container ab-mission__inner">
            <h2>
              {missionLead} {missionHighlight && <em>{missionHighlight}</em>}
            </h2>
            <div>
              {mission.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------- Features ---------- */}
      <section className="ab-how container">
        <span className="ab-eyebrow ab-eyebrow--center">What you can do</span>
        <h2>Everything you need to plan your trip</h2>
        <p className="ab-sub">Four simple steps from inspiration to itinerary.</p>

        {loading && !features.length ? (
          <p className="ab-status">Loading…</p>
        ) : error && !features.length ? (
          <p className="ab-status ab-status--error">{error}</p>
        ) : (
          <div className="ab-cards">
            {features.map((f) => (
              <article key={f.step} className="ab-card">
                <div className="ab-card__icon">
                  <Icon name={f.icon} />
                </div>
                <span className="ab-card__num">{String(f.step).padStart(2, '0')}</span>
                <h3>{f.title}</h3>
                <p>{f.description}</p>
                {f.requiresLogin && !isLoggedIn && (
                  <Link to="/login" className="ab-card__hint">Sign in to use</Link>
                )}
              </article>
            ))}
          </div>
        )}

        {statItems.length > 0 && (
          <div className="ab-stats">
            {statItems.map((s) => (
              <div key={s.label} className="ab-stat">
                <b>{s.value}</b>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ---------- Call to action (changes for guests vs users) ---------- */}
      <section className="ab-cta-wrap container">
        <div className="ab-cta">
          <div>
            <h2>Ready to find your next Sri Lankan adventure?</h2>
            <p>
              {isLoggedIn
                ? 'Start exploring and save the places you love.'
                : 'Create a free account to save destinations and plan your trips.'}
            </p>
          </div>
          {isLoggedIn ? (
            <Link to="/places" className="btn">Start exploring</Link>
          ) : (
            <div className="ab-cta__btns">
              <Link to="/register" className="btn">Sign up free</Link>
              <Link to="/places" className="btn btn--ghost">Browse as guest</Link>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}