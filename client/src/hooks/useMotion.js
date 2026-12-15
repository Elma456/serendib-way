import { useEffect, useRef, useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

const subscribe = (onChange) => {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};

/** True when the visitor's system asks for less animation. */
export const useReducedMotion = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches);

/**
 * Calls onFrame(element) once now, then at most once per frame while the page
 * scrolls or resizes. Nothing is called once the ref's element has left the page,
 * which can happen a moment before the listeners are removed.
 */
export function useScrollFrame(ref, onFrame, enabled = true) {
  const latest = useRef(onFrame);

  useEffect(() => {
    latest.current = onFrame;
  });

  useEffect(() => {
    if (!enabled) return undefined;
    let frame = 0;
    const run = () => {
      frame = 0;
      if (ref.current) latest.current(ref.current);
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(run);
    };
    queue();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
    };
  }, [ref, enabled]);
}
