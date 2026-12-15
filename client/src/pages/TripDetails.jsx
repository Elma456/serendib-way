import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiArrowLeft, FiCheck, FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi';
import { imageUrl } from '../api/axios';
import { deleteTrip, errorText, getAllPlaces } from '../api/travel';
import ItineraryStop from '../components/ItineraryStop';
import MapView from '../components/MapView';
import Modal from '../components/Modal';
import PageHero from '../components/PageHero';
import PlacePopup from '../components/PlacePopup';
import TripFormModal from '../components/TripFormModal';
import { useToast } from '../context/ToastContext';
import useRoadRoute from '../hooks/useRoadRoute';
import useTripEditor from '../hooks/useTripEditor';
import {
  addToDay,
  categoryMeta,
  dateRange,
  dayColor,
  dayDate,
  distanceKm,
  dropOnStop,
  formatDuration,
  formatKm,
  hasCoords,
  placeStop,
  plural,
  shiftStop,
  stopId,
  tripStatus,
} from '../utils/travel';
import './TripDetails.css';

const toLatLng = (place) => [place.coordinates.lat, place.coordinates.lng];

// show a dotted link when the road stops more than this many metres short of a pin
const GAP_METRES = 150;

// Distance (and driving time, if every leg is by road) for a group of legs
const totals = (list) => ({
  count: list.length,
  km: list.reduce((sum, leg) => sum + leg.km, 0),
  minutes:
    list.length && list.every((leg) => leg.byRoad)
      ? list.reduce((sum, leg) => sum + leg.minutes, 0)
      : null,
});

function Planner({ id }) {
  const { trip, error, saving, editStops, editDetails } = useTripEditor(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [places, setPlaces] = useState([]);
  const [placesError, setPlacesError] = useState('');
  const [tab, setTab] = useState('plan');
  const [dayFilter, setDayFilter] = useState(0); // 0 = whole trip
  const [targetDay, setTargetDay] = useState(1);
  const [source, setSource] = useState('saved');
  const [search, setSearch] = useState('');
  const [showSaved, setShowSaved] = useState(true);
  const [activeId, setActiveId] = useState(null);
  const [focus, setFocus] = useState(null);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const dragging = useRef(null);
  const cardRefs = useRef({});
  const mapRef = useRef(null);
  const road = useRoadRoute(trip ? trip.stops.map((s) => s.place) : []);

  useEffect(() => {
    getAllPlaces()
      .then(setPlaces)
      .catch((err) => setPlacesError(errorText(err, 'Could not load destinations.')));
  }, []);

  if (error) {
    return (
      <main className="cd-page">
        <div className="cd-wrap" style={{ paddingTop: 48 }}>
          <div className="cd-empty">
            <div className="cd-empty__icon">🧭</div>
            <h3>{error}</h3>
            <Link to="/trips" className="cd-btn cd-btn--primary">
              Back to my trips
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!trip) {
    return (
      <main className="cd-page">
        <div className="cd-wrap" style={{ paddingTop: 48 }}>
          <div className="cd-skeleton" style={{ height: 520 }} />
        </div>
      </main>
    );
  }

  const { stops } = trip;
  const days = Array.from({ length: trip.days }, (_, i) => i + 1);
  // the trip may have been shortened since these were picked
  const activeDay = dayFilter <= trip.days ? dayFilter : 0;
  const addDay = activeDay || Math.min(targetDay, trip.days);
  const inTrip = new Map(stops.map((s) => [stopId(s), s]));
  const numberOf = new Map(stops.map((s, i) => [stopId(s), i + 1]));
  const savedPlaces = places.filter((p) => p.isSaved);

  // the leg that arrives at each stop: by road once loaded, straight line until then
  const legs = new Map();
  stops.forEach((s, i) => {
    const prev = stops[i - 1];
    if (!prev || !hasCoords(prev.place) || !hasCoords(s.place)) return;
    const route = road.legBetween(prev.place, s.place);
    legs.set(
      stopId(s),
      route
        ? { byRoad: true, km: route.km, minutes: route.minutes }
        : { byRoad: false, km: distanceKm(prev.place.coordinates, s.place.coordinates) }
    );
  });
  const total = totals([...legs.values()]);

  const query = search.trim().toLowerCase();
  const candidates = (source === 'saved' ? savedPlaces : places).filter(
    (p) => !query || [p.name, p.location, p.region].some((v) => v?.toLowerCase().includes(query))
  );

  // ---------- map data ----------
  const shownStops = stops.filter((s) => (!activeDay || s.day === activeDay) && hasCoords(s.place));

  const stopMarkers = shownStops.map((s) => ({
    id: stopId(s),
    lat: s.place.coordinates.lat,
    lng: s.place.coordinates.lng,
    title: `${numberOf.get(stopId(s))}. ${s.place.name}`,
    icon: numberOf.get(stopId(s)),
    color: dayColor(s.day),
    variant: 'stop',
    active: stopId(s) === activeId,
  }));

  // faint pins for places that could still be added
  const suggestions = tab === 'add' ? candidates : showSaved ? savedPlaces : [];
  const ghostMarkers = suggestions
    .filter((p) => !inTrip.has(p._id) && hasCoords(p))
    .map((p) => ({
      id: p._id,
      lat: p.coordinates.lat,
      lng: p.coordinates.lng,
      title: p.name,
      icon: categoryMeta(p.category).icon,
      color: '#7d8a84',
      variant: 'ghost',
      active: p._id === activeId,
    }));

  // solid lines within a day, dotted lines for the hop to the next day
  const routes = [];
  shownStops.forEach((s, i) => {
    const prev = shownStops[i - 1];
    if (!prev) return;
    const route = road.legBetween(prev.place, s.place);
    const id = `${stopId(prev)}-${stopId(s)}`;
    const color = dayColor(s.day);

    routes.push({
      id,
      color,
      dashed: prev.day !== s.day,
      positions: route ? route.path : [toLatLng(prev.place), toLatLng(s.place)],
    });

    // join pins that sit away from the road to the end of the route
    if (route?.startGap > GAP_METRES) {
      routes.push({ id: `${id}-start`, color, dashed: true, positions: [toLatLng(prev.place), route.path[0]] });
    }
    if (route?.endGap > GAP_METRES) {
      routes.push({ id: `${id}-end`, color, dashed: true, positions: [route.path.at(-1), toLatLng(s.place)] });
    }
  });

  const fitIds = shownStops.map(stopId);
  const fitKey = `${activeDay}:${[...fitIds].sort().join(',')}`;

  // ---------- actions ----------
  const showOnMap = (placeId) => {
    setActiveId(placeId);
    setFocus({ id: placeId });
    mapRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  const handlePinClick = (placeId) => {
    setActiveId(placeId);
    if (window.matchMedia('(min-width: 881px)').matches) {
      cardRefs.current[placeId]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  };

  const add = (place, day) => {
    editStops((list) => addToDay(list, place, day));
    toast(`${place.name} added to day ${day}`);
  };

  const remove = (stop) => {
    editStops((list) => list.filter((s) => stopId(s) !== stopId(stop)));
    toast(`${stop.place.name} removed from this trip`);
  };

  const openAdd = (day) => {
    setTargetDay(day);
    if (activeDay) setDayFilter(day);
    setTab('add');
  };

  const drop = (event, move) => {
    event.preventDefault();
    event.stopPropagation();
    const moved = dragging.current;
    dragging.current = null;
    if (moved) editStops((list) => move(list, moved));
  };

  const handleSaveDetails = async (data) => {
    await editDetails(data);
    setEditing(false);
    toast('Trip updated');
  };

  const handleDelete = async () => {
    try {
      await deleteTrip(id);
      toast(`${trip.title} deleted`);
      navigate('/trips');
    } catch (err) {
      toast(errorText(err, 'Could not delete the trip.'), { type: 'error' });
      setDeleting(false);
    }
  };

  const status = tripStatus(trip);

  return (
    <main className="cd-page">
      <PageHero
        eyebrow={`Trip planner · ${status.label}`}
        title={trip.title}
        subtitle={[dateRange(trip), trip.notes].filter(Boolean).join(' — ')}
        stats={[
          { label: trip.days === 1 ? 'Day' : 'Days', value: trip.days },
          { label: stops.length === 1 ? 'Stop' : 'Stops', value: stops.length },
          ...(total.minutes === null
            ? [{ label: 'Straight-line', value: total.count ? formatKm(total.km) : '–' }]
            : [
                { label: 'By road', value: formatKm(total.km) },
                { label: 'Driving', value: formatDuration(total.minutes) },
              ]),
        ]}
      >
        <Link to="/trips" className="cd-btn cd-btn--glass">
          <FiArrowLeft /> All trips
        </Link>
        <button type="button" className="cd-btn cd-btn--primary" onClick={() => setEditing(true)}>
          <FiEdit2 /> Edit details
        </button>
        <button type="button" className="cd-btn cd-btn--glass" onClick={() => setDeleting(true)}>
          <FiTrash2 /> Delete
        </button>
      </PageHero>

      <section className="cd-wrap">
        <div className="tp-bar">
          <div className="cd-chips" role="group" aria-label="Show on map">
            <button type="button" className={`cd-chip ${!activeDay ? 'is-on' : ''}`} onClick={() => setDayFilter(0)}>
              Whole trip
            </button>
            {days.map((d) => (
              <button
                type="button"
                key={d}
                className={`cd-chip ${activeDay === d ? 'is-on' : ''}`}
                style={{ '--dot': dayColor(d) }}
                onClick={() => {
                  setDayFilter(d);
                  setTargetDay(d);
                }}
              >
                <i /> Day {d}
              </button>
            ))}
          </div>
          <p className="tp-save" role="status">
            {saving ? 'Saving…' : (
              <>
                <FiCheck /> All changes saved
              </>
            )}
          </p>
        </div>

        <div className="cd-split tp-split">
          <div className="tp-side">
            <div className="tp-tabs" role="tablist">
              <button type="button" role="tab" aria-selected={tab === 'plan'} onClick={() => setTab('plan')}>
                Itinerary
              </button>
              <button type="button" role="tab" aria-selected={tab === 'add'} onClick={() => setTab('add')}>
                <FiPlus /> Add places
              </button>
            </div>

            {tab === 'plan' ? (
              days
                .filter((d) => !activeDay || d === activeDay)
                .map((day) => {
                  const list = stops.filter((s) => s.day === day);
                  const dayTotal = totals(list.map((s) => legs.get(stopId(s))).filter(Boolean));
                  const dayDistance = !dayTotal.count
                    ? ''
                    : dayTotal.minutes === null
                      ? `≈ ${formatKm(dayTotal.km)}`
                      : `${formatKm(dayTotal.km)} · ${formatDuration(dayTotal.minutes)} driving`;
                  return (
                    <section
                      key={day}
                      className="tp-day cd-panel"
                      style={{ '--day': dayColor(day) }}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => drop(e, (all, moved) => placeStop(all, moved, day))}
                    >
                      <header>
                        <span className="tp-day__flag">Day {day}</span>
                        <div>
                          <h3>{dayDate(trip, day) || plural(list.length, 'stop')}</h3>
                          <p>
                            {trip.startDate && plural(list.length, 'stop')}
                            {trip.startDate && dayDistance && ' · '}
                            {dayDistance}
                          </p>
                        </div>
                        <button type="button" className="cd-btn cd-btn--sm" onClick={() => openAdd(day)}>
                          <FiPlus /> Add
                        </button>
                      </header>

                      {list.length === 0 ? (
                        <p className="tp-day__empty">Free day. Add a place, or drag a stop here.</p>
                      ) : (
                        <ol>
                          {list.flatMap((stop) => {
                            const placeId = stopId(stop);
                            const index = numberOf.get(placeId) - 1;
                            const leg = legs.get(placeId);
                            return [
                              leg && (
                                <li key={`leg-${placeId}`} className="tp-leg">
                                  {leg.byRoad
                                    ? `🚗 ${formatKm(leg.km)} · ${formatDuration(leg.minutes)}`
                                    : `≈ ${formatKm(leg.km)} straight line`}
                                  {stops[index - 1].day !== day && ` from day ${stops[index - 1].day}`}
                                </li>
                              ),
                              <ItineraryStop
                                key={placeId}
                                stop={stop}
                                number={index + 1}
                                days={trip.days}
                                active={placeId === activeId}
                                isFirst={index === 0 && stop.day === 1}
                                isLast={index === stops.length - 1 && stop.day === trip.days}
                                cardRef={(el) => {
                                  cardRefs.current[placeId] = el;
                                }}
                                onSelect={() => showOnMap(placeId)}
                                onShift={(dir) => editStops((all) => shiftStop(all, placeId, dir, trip.days))}
                                onDay={(d) => editStops((all) => placeStop(all, placeId, d))}
                                onNote={(note) =>
                                  editStops((all) => {
                                    const current = all.find((s) => stopId(s) === placeId);
                                    if (!current || (current.note || '') === note.trim()) return all;
                                    return all.map((s) => (s === current ? { ...s, note: note.trim() } : s));
                                  })
                                }
                                onRemove={() => remove(stop)}
                                onDragStart={() => {
                                  dragging.current = placeId;
                                }}
                                onDragEnd={() => {
                                  dragging.current = null;
                                }}
                                onDrop={(e) => drop(e, (all, moved) => dropOnStop(all, moved, placeId))}
                              />,
                            ];
                          })}
                        </ol>
                      )}
                    </section>
                  );
                })
            ) : (
              <div className="tp-add cd-panel">
                <label className="tp-add__day">
                  Add to
                  <select
                    className="cd-input"
                    value={addDay}
                    onChange={(e) => {
                      const d = Number(e.target.value);
                      setTargetDay(d);
                      if (activeDay) setDayFilter(d);
                    }}
                  >
                    {days.map((d) => (
                      <option key={d} value={d}>
                        Day {d}
                        {trip.startDate ? ` · ${dayDate(trip, d)}` : ''}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="cd-chips">
                  <button type="button" className={`cd-chip ${source === 'saved' ? 'is-on' : ''}`} onClick={() => setSource('saved')}>
                    ♥ Wishlist ({savedPlaces.length})
                  </button>
                  <button type="button" className={`cd-chip ${source === 'all' ? 'is-on' : ''}`} onClick={() => setSource('all')}>
                    All places ({places.length})
                  </button>
                </div>
                <input
                  type="search"
                  className="cd-input"
                  placeholder="Search name, town or region…"
                  aria-label="Search places to add"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                {placesError && <p className="cd-alert">{placesError}</p>}
                {!placesError && candidates.length === 0 && (
                  <p className="cd-muted">
                    {source === 'saved' && savedPlaces.length === 0
                      ? 'Your wishlist is empty. Switch to "All places" to add stops.'
                      : 'No places match your search.'}
                  </p>
                )}

                <ul>
                  {candidates.map((p) => {
                    const used = inTrip.get(p._id);
                    return (
                      <li key={p._id}>
                        <button type="button" className="tp-add__place" onClick={() => showOnMap(p._id)}>
                          <span className="tp-add__img">
                            {p.images?.[0] ? <img src={imageUrl(p.images[0])} alt="" loading="lazy" /> : categoryMeta(p.category).icon}
                          </span>
                          <span>
                            <b>{p.name}</b>
                            <small>
                              {categoryMeta(p.category).icon} {p.location}
                            </small>
                          </span>
                        </button>
                        {used ? (
                          <span className="tp-add__done">
                            <FiCheck /> Day {used.day}
                          </span>
                        ) : (
                          <button type="button" className="cd-btn cd-btn--sm cd-btn--primary" onClick={() => add(p, addDay)}>
                            <FiPlus /> Add
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          <div className="cd-split__map" ref={mapRef}>
            <MapView
              markers={[...ghostMarkers, ...stopMarkers]}
              routes={routes}
              focus={focus}
              fitIds={fitIds}
              fitKey={fitKey}
              bottomSpace={100}
              onMarkerClick={handlePinClick}
              renderPopup={(m) => {
                const stop = inTrip.get(m.id);
                if (stop) {
                  return (
                    <PlacePopup place={stop.place} note={`Day ${stop.day} · stop ${numberOf.get(m.id)}`}>
                      <Link to={`/places/${m.id}`} className="cd-btn cd-btn--sm">
                        Details
                      </Link>
                    </PlacePopup>
                  );
                }
                const place = places.find((p) => p._id === m.id);
                return (
                  place && (
                    <PlacePopup place={place}>
                      <button type="button" className="cd-btn cd-btn--sm cd-btn--primary" onClick={() => add(place, addDay)}>
                        Add to day {addDay}
                      </button>
                    </PlacePopup>
                  )
                );
              }}
            >
              <div className="tp-legend">
                {tab === 'plan' && (
                  <label>
                    <input type="checkbox" checked={showSaved} onChange={(e) => setShowSaved(e.target.checked)} />
                    Show wishlist pins
                  </label>
                )}
                <p role="status">
                  {road.status === 'idle' && 'Add two or more stops to see a road route.'}
                  {road.status === 'loading' && 'Finding road routes…'}
                  {road.status === 'ready' && 'Routes follow roads. Times exclude traffic and breaks.'}
                  {road.status === 'error' && (
                    <>
                      {road.error} Showing straight lines.{' '}
                      <button type="button" onClick={road.retry}>
                        Try again
                      </button>
                    </>
                  )}
                </p>
                <small>
                  Routing by <a href="https://project-osrm.org" target="_blank" rel="noreferrer">OSRM</a>, data ©{' '}
                  <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
                    OpenStreetMap
                  </a>{' '}
                  contributors (ODbL)
                </small>
              </div>
            </MapView>
          </div>
        </div>
      </section>

      {editing && <TripFormModal trip={trip} onSave={handleSaveDetails} onClose={() => setEditing(false)} />}
      {deleting && (
        <Modal title="Delete this trip?" onClose={() => setDeleting(false)}>
          <p className="cd-muted">"{trip.title}" and its itinerary will be removed. Your wishlist is not affected.</p>
          <div className="cd-form__actions">
            <button type="button" className="cd-btn" onClick={() => setDeleting(false)}>
              Keep it
            </button>
            <button type="button" className="cd-btn cd-btn--danger" onClick={handleDelete}>
              Delete trip
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}

export default function TripDetails() {
  const { id } = useParams();
  return <Planner key={id} id={id} />; // fresh state for each trip
}
