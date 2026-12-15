import { useState } from 'react';
import { AttributionControl, MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import './MapView.css';
import './LocationPicker.css';
import { pinIcon } from '../utils/pinIcon';
import { SRI_LANKA, categoryMeta, inSriLanka } from '../utils/travel';

// how far the map can be dragged away from the island
const PAN_LIMIT = [[4.8, 78], [10.9, 83.5]];

function PickEvents({ onPick }) {
  const map = useMapEvents({
    click: (e) => {
      // wheel zoom starts after a click, so scrolling the form past the map still works
      map.scrollWheelZoom.enable();
      onPick(e.latlng);
    },
    mouseout: () => map.scrollWheelZoom.disable(),
    // keyboard users: move with the arrow keys, then press Enter
    keydown: ({ originalEvent }) => {
      if (originalEvent.key !== 'Enter' || originalEvent.target !== map.getContainer()) return;
      originalEvent.preventDefault();
      onPick(map.getCenter());
    },
  });
  return null;
}

/**
 * Click the map (or drag the pin) to choose a point in Sri Lanka.
 * value: { lat, lng }, empty strings while nothing is chosen. onChange gets numbers.
 */
export default function LocationPicker({ value, category, onChange }) {
  const [refused, setRefused] = useState(false);

  const chosen = value.lat !== '' && value.lng !== '';
  const lat = Number(value.lat);
  const lng = Number(value.lng);
  const pinned = chosen && inSriLanka(lat, lng);

  // only used when the map is first shown
  const [start] = useState(() =>
    pinned ? { center: [lat, lng], zoom: 13 } : { center: SRI_LANKA, zoom: 7 }
  );

  const pick = (point) => {
    const ok = inSriLanka(point.lat, point.lng);
    setRefused(!ok);
    if (ok) onChange({ lat: Number(point.lat.toFixed(6)), lng: Number(point.lng.toFixed(6)) });
  };

  const { icon, color } = categoryMeta(category);

  let status = 'Click the map to drop a pin. Zoom in with + for an exact spot.';
  let bad = false;
  if (refused) {
    status = 'That spot is outside Sri Lanka. Choose a point on the island.';
    bad = true;
  } else if (pinned) {
    status = `Selected: ${lat}, ${lng}. Click elsewhere or drag the pin to adjust.`;
  } else if (chosen) {
    status = `The saved location (${lat}, ${lng}) is outside Sri Lanka. Click the map to set the right spot.`;
    bad = true;
  }

  return (
    <div className="lp">
      <div className="mv lp__map">
        <MapContainer
          {...start}
          minZoom={7}
          maxBounds={PAN_LIMIT}
          maxBoundsViscosity={1}
          scrollWheelZoom={false}
          attributionControl={false}
        >
          <TileLayer
            // opens in a new tab so a half-filled form is not lost
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
          />
          <AttributionControl prefix={false} />
          <PickEvents onPick={pick} />
          {pinned && (
            <Marker
              position={[lat, lng]}
              icon={pinIcon({ icon, color })}
              alt="Selected location"
              draggable
              autoPan
              eventHandlers={{ dragend: (e) => pick(e.target.getLatLng()) }}
            />
          )}
        </MapContainer>
      </div>
      <p className={`lp__status ${bad ? 'is-bad' : ''}`} role="status">
        {status}
      </p>
    </div>
  );
}
