import { useEffect, useRef, useState } from 'react';
import { FiCompass, FiHeart, FiMap } from 'react-icons/fi';
import { useReducedMotion, useScrollFrame } from '../hooks/useMotion';
import Reveal from './Reveal';
import './HowItWorks.css';

const steps = [
  { icon: <FiCompass />, title: 'Discover places', text: 'Search and filter beaches, hikes, temples and wildlife parks across Sri Lanka.' },
  { icon: <FiHeart />, title: 'Save to your wishlist', text: 'Create a free account and keep the places you love pinned on your own map.' },
  { icon: <FiMap />, title: 'Plan your trip', text: "Arrange your stops into days and follow each day's road route on the map." },
];

// the winding road, drawn in a 1000 x 200 box; it only ever moves left to right
const ROAD = 'M20 150 C150 150 160 50 300 60 S440 170 560 140 S700 30 820 60 S940 110 980 80';
const STOPS_X = [166.7, 500, 833.3]; // centres of the three columns below

/** The point on the road at a given x (binary search along its length). */
const pointAtX = (path, x) => {
  let low = 0;
  let high = path.getTotalLength();
  for (let i = 0; i < 24; i++) {
    const mid = (low + high) / 2;
    if (path.getPointAtLength(mid).x < x) low = mid;
    else high = mid;
  }
  return path.getPointAtLength(low);
};

export default function HowItWorks() {
  const stageRef = useRef(null);
  const pathRef = useRef(null);
  const [pins, setPins] = useState([]);
  const [reached, setReached] = useState(0);
  const calm = useReducedMotion();

  useEffect(() => {
    setPins(STOPS_X.map((x) => pointAtX(pathRef.current, x)));
  }, []);

  // scrolling drives the tuk-tuk along the road
  useScrollFrame(stageRef, (stage) => {
    const path = pathRef.current;
    const top = stage.getBoundingClientRect().top;
    const progress = Math.min(Math.max((window.innerHeight * 0.85 - top) / (window.innerHeight * 0.6), 0), 1);
    const point = path.getPointAtLength(progress * path.getTotalLength());
    stage.style.setProperty('--x', `${point.x / 10}%`);
    stage.style.setProperty('--y', `${point.y / 2}%`);
    stage.style.setProperty('--p', progress);
    setReached(STOPS_X.filter((x) => point.x >= x - 4).length);
  }, !calm);

  const lit = calm ? steps.length : reached;

  return (
    <section className="section how">
      <div className="container">
        <Reveal>
          <div className="how__head">
            <div className="tag">How it works</div>
            <h2 className="section-title">Plan in three simple steps</h2>
            <p className="section-sub">Scroll on and follow the road.</p>
          </div>
        </Reveal>

        <div className="how__stage" ref={stageRef}>
          <div className="how__road" aria-hidden="true">
            <svg viewBox="0 0 1000 200" preserveAspectRatio="none">
              <path ref={pathRef} className="how__track" d={ROAD} />
              <path className="how__done" d={ROAD} />
            </svg>
            {pins.map((p, i) => (
              <span
                key={i}
                className={`how__pin ${i < lit ? 'is-lit' : ''}`}
                style={{ left: `${p.x / 10}%`, top: `${p.y / 2}%` }}
              >
                {i + 1}
              </span>
            ))}
            {!calm && <span className="how__tuk"><span>🛺</span></span>}
          </div>

          <ol className="how__grid">
            {steps.map((s, i) => (
              <li key={s.title} className={`step ${i < lit ? 'is-lit' : ''}`}>
                <span className="step__num" aria-hidden="true">0{i + 1}</span>
                <span className="step__icon" aria-hidden="true">{s.icon}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
