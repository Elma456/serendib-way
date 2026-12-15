import { useEffect, useMemo, useRef } from 'react';
import { MapContainer, Marker, Polyline, Popup, TileLayer, Tooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import './MapView.css';
import { pinIcon } from '../utils/pinIcon';
import { SRI_LANKA } from '../utils/travel';

// Re-frame the map only when the set of places changes, not on every re-render
function FitBounds({ points, fitKey, bottomSpace }) {
  const map = useMap();
  const latest = useRef(points);

  useEffect(() => {
    latest.current = points;
  });

  useEffect(() => {
    const list = latest.current;
    if (list.length === 0) map.setView(SRI_LANKA, 7, { animate: false });
    else if (list.length === 1) map.setView(list[0], 11, { animate: false });
    // extra room at the top because a pin is drawn above its point
    else {
      map.fitBounds(list, {
        paddingTopLeft: [40, 64],
        paddingBottomRight: [40, 24 + bottomSpace],
        maxZoom: 12,
        animate: false,
      });
    }
  }, [map, fitKey, bottomSpace]);

  return null;
}

function FocusMarker({ focus, markerRefs }) {
  const map = useMap();

  useEffect(() => {
    const marker = focus && markerRefs.current.get(focus.id);
    if (!marker) return undefined;
    map.flyTo(marker.getLatLng(), Math.max(map.getZoom(), 11), { duration: 0.8 });
    const timer = setTimeout(() => marker.openPopup(), 850);
    return () => {
      clearTimeout(timer);
      map.stop();
    };
  }, [map, focus, markerRefs]);

  return null;
}

// Leaflet needs to be told when its box changes size
function AutoResize() {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

/**
 * markers  [{ id, lat, lng, title, icon, color, variant, active }]
 * routes   [{ id, positions: [[lat, lng]], color, dashed }]
 * focus    { id }  -> fly to that marker and open its popup (pass a new object to repeat)
 * fitKey   change it to re-frame the map (defaults to the list of marker ids)
 * fitIds   frame only these markers (defaults to all)
 * bottomSpace  pixels to keep clear at the bottom (for a legend laid over the map)
 */
export default function MapView({
  markers = [],
  routes = [],
  focus,
  fitKey,
  fitIds,
  bottomSpace = 0,
  renderPopup,
  onMarkerClick,
  scrollWheelZoom = true,
  className = '',
  children,
}) {
  const markerRefs = useRef(new Map());

  const framed = useMemo(
    () => (fitIds ? markers.filter((m) => fitIds.includes(m.id)) : markers),
    [markers, fitIds]
  );
  const points = framed.map((m) => [m.lat, m.lng]);
  const key = fitKey ?? framed.map((m) => m.id).sort().join(',');

  return (
    <div className={`mv ${className}`}>
      <MapContainer center={SRI_LANKA} zoom={7} scrollWheelZoom={scrollWheelZoom}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <AutoResize />
        <FitBounds points={points} fitKey={key} bottomSpace={bottomSpace} />

        {/* a white edge keeps routes readable on top of the map's own roads */}
        {routes.map((r) => (
          <Polyline
            key={`edge-${r.id}`}
            positions={r.positions}
            interactive={false}
            pathOptions={{ color: '#fff', weight: r.dashed ? 5 : 8, opacity: 0.85 }}
          />
        ))}
        {routes.map((r) => (
          <Polyline
            key={`${r.id}-${r.dashed ? 'dotted' : 'solid'}`}
            positions={r.positions}
            pathOptions={{
              color: r.color,
              weight: r.dashed ? 3 : 4.5,
              opacity: r.dashed ? 0.9 : 1,
              dashArray: r.dashed ? '2 8' : '10 8',
              lineCap: 'round',
              className: r.dashed ? '' : 'mv-route',
            }}
          />
        ))}

        {markers.map((m) => (
          <Marker
            key={m.id}
            position={[m.lat, m.lng]}
            icon={pinIcon(m)}
            alt={m.title}
            zIndexOffset={m.active ? 1000 : m.variant === 'ghost' ? -500 : 0}
            ref={(instance) => {
              if (instance) markerRefs.current.set(m.id, instance);
              else markerRefs.current.delete(m.id);
            }}
            eventHandlers={{ click: () => onMarkerClick?.(m.id) }}
          >
            <Tooltip direction="right">{m.title}</Tooltip>
            {renderPopup && (
              <Popup minWidth={220} maxWidth={260}>
                {renderPopup(m)}
              </Popup>
            )}
          </Marker>
        ))}

        <FocusMarker focus={focus} markerRefs={markerRefs} />
      </MapContainer>
      {children}
    </div>
  );
}
