import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../hooks/useMotion';
import Reveal from './Reveal';
import './HomeStats.css';

// counts from zero the first time it scrolls into view
function CountUp({ value }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(0);
  const calm = useReducedMotion();

  useEffect(() => {
    if (calm) return undefined;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const tick = (now) => {
        const t = Math.min(Math.max((now - start) / 1400, 0), 1);
        setShown(Math.round(value * (1 - (1 - t) ** 3)));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value, calm]);

  return <span ref={ref}>{calm ? value : shown}</span>;
}

// Real numbers from the destinations in the database (hidden until they load)
export default function HomeStats({ places }) {
  if (places.length === 0) return null;

  const distinct = (key) => new Set(places.map((p) => p[key]).filter(Boolean)).size;
  const stats = [
    { icon: '📍', value: places.length, label: places.length === 1 ? 'destination to explore' : 'destinations to explore' },
    { icon: '🗺️', value: distinct('region'), label: distinct('region') === 1 ? 'province covered' : 'provinces covered' },
    { icon: '🎒', value: distinct('category'), label: distinct('category') === 1 ? 'style of travel' : 'styles of travel' },
  ];

  return (
    <section className="stats" aria-label="Serendib Way in numbers">
      <div className="container stats__grid">
        {stats.map((s, i) => (
          <Reveal key={i} delay={i * 120}>
            <div className="stats__item">
              <span className="stats__icon" aria-hidden="true">{s.icon}</span>
              <p>
                <b><CountUp value={s.value} /></b>
                <span>{s.label}</span>
              </p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
