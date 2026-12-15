import { hasCoords } from '../utils/travel';

// A tiny drawing of a trip's route, laid out from the real coordinates (no map tiles needed)
export default function RouteSketch({ stops }) {
  const points = stops.map((s) => s.place).filter(hasCoords).map((p) => p.coordinates);
  if (points.length < 2) return null;

  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const minLat = Math.min(...lats);
  const minLng = Math.min(...lngs);
  const w = Math.max(...lngs) - minLng;
  const h = Math.max(...lats) - minLat;

  // same scale on both axes so the shape stays true, centred in a 100 x 60 box
  const scale = Math.min(84 / (w || 0.001), 44 / (h || 0.001));
  const xy = points.map((p) => [
    50 + (p.lng - minLng - w / 2) * scale,
    30 - (p.lat - minLat - h / 2) * scale,
  ]);

  return (
    <svg className="cd-sketch" viewBox="0 0 100 60" aria-hidden="true">
      <polyline points={xy.map((p) => p.join(',')).join(' ')} />
      {xy.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i === 0 || i === xy.length - 1 ? 3 : 2} />
      ))}
    </svg>
  );
}
