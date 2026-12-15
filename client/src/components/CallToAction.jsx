import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useReducedMotion, useScrollFrame } from '../hooks/useMotion';
import Reveal from './Reveal';
import './CallToAction.css';

const FLOATERS = ['🏝️', '🐘', '🥾', '🛕', '🌴'];

export default function CallToAction() {
  const boxRef = useRef(null);
  const calm = useReducedMotion();
  const { isAuthenticated } = useAuth();

  // the photo drifts as the banner passes through the window
  useScrollFrame(boxRef, (box) => {
    const r = box.getBoundingClientRect();
    const offset = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
    box.style.setProperty('--drift', `${Math.min(Math.max(offset, -1), 1) * -60}px`);
  }, !calm);

  return (
    <section className="section cta-wrap">
      <div className="container">
        <Reveal from="zoom">
          <div className="cta" ref={boxRef}>
            <div className="cta__bg" />
            {FLOATERS.map((emoji, i) => (
              <span key={emoji} className={`cta__float cta__float--${i}`} aria-hidden="true">
                {emoji}
              </span>
            ))}
            <div className="cta__content">
              <h2>Ready to plan your <em>Sri Lanka</em> journey?</h2>
              <p>
                {isAuthenticated
                  ? 'Turn your saved places into day-by-day trips with road routes.'
                  : 'Create a free account to save places and build your own trips.'}
              </p>
              <div className="cta__btns">
                {isAuthenticated ? (
                  <Link to="/trips" className="btn">Plan a trip</Link>
                ) : (
                  <Link to="/register" className="btn">Sign up free</Link>
                )}
                <Link to="/places" className="btn btn--ghost">Browse places</Link>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
