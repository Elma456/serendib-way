import { useRef } from 'react';
import { useScrollFrame } from '../hooks/useMotion';

// thin bar along the top of the window showing how far down the page you are
export default function ScrollProgress() {
  const ref = useRef(null);

  useScrollFrame(ref, (bar) => {
    const room = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.scale = `${room > 0 ? Math.min(window.scrollY / room, 1) : 0} 1`;
  });

  return <div className="scrollbar" ref={ref} aria-hidden="true" />;
}
