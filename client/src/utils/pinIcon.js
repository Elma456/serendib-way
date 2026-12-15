import L from 'leaflet';

const icons = new Map();

// Only our own constants (emoji, numbers, colours) go into the icon HTML, never user text
export const pinIcon = ({ variant = 'place', icon, color, active }) => {
  const key = `${variant}|${icon}|${color}|${active}`;
  if (!icons.has(key)) {
    icons.set(
      key,
      L.divIcon({
        className: 'mv-pin-wrap',
        html: `<span class="mv-pin mv-pin--${variant}${active ? ' is-active' : ''}" style="--pin:${color}"><span class="mv-pin__face">${icon}</span></span>`,
        iconSize: [38, 46],
        iconAnchor: [19, 44],
        popupAnchor: [0, -40],
        tooltipAnchor: [16, -26],
      })
    );
  }
  return icons.get(key);
};
