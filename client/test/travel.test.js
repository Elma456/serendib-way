import { describe, expect, test } from 'vitest';
import { homeCards } from '../src/utils/homeCards';
import { addToDay, featuredPlaces, shiftStop, spreadAcrossDays, tripStatus } from '../src/utils/travel';

const place = (name, averageRating = 0, numReviews = 0) => ({
  _id: name,
  name,
  averageRating,
  numReviews,
  category: 'beach',
  region: 'Southern Province',
  images: [`/images/${name}.jpg`],
});

describe('home page destinations', () => {
  const places = [place('Cove'), place('Bay', 4, 1), place('Arch'), place('Dune', 4, 9)];

  test('puts the best rated first and can leave names out', () => {
    expect(featuredPlaces(places, 3).map((p) => p.name)).toEqual(['Dune', 'Bay', 'Arch']);
    expect(featuredPlaces(places, 3, ['dune']).map((p) => p.name)).toEqual(['Bay', 'Arch', 'Cove']);
    expect(places[0].name).toBe('Cove'); // the list passed in is not reordered
  });

  test('come from the database once it has answered', () => {
    expect(homeCards(places, 1)[0]).toMatchObject({
      name: 'Dune',
      category: 'Beach',
      image: '/images/Dune.jpg',
      to: '/places/Dune',
    });
  });

  test('fall back to the built-in ones until then', () => {
    expect(homeCards([], 6)).toHaveLength(6);
    expect(homeCards([], 3, ['Ella', 'Galle Fort', 'Yala National Park']).map((c) => c.id)).toEqual([
      'sigiriya',
      'mirissa-beach',
      'temple-of-the-tooth',
    ]);
  });
});

describe('trip planning', () => {
  const stops = [
    { place: { _id: 'a' }, day: 1 },
    { place: { _id: 'b' }, day: 2 },
  ];

  test('moves a stop to the next day at the edge of one', () => {
    expect(shiftStop(stops, 'a', 1, 2).map((s) => [s.place._id, s.day])).toEqual([['a', 2], ['b', 2]]);
    expect(shiftStop(stops, 'a', -1, 2)).toBe(stops);
  });

  test('adds a place only once', () => {
    expect(addToDay(stops, { _id: 'a' }, 2)).toBe(stops);
    expect(addToDay(stops, { _id: 'c' }, 1).map((s) => s.place._id)).toEqual(['a', 'c', 'b']);
  });

  test('shares places across days', () => {
    expect(spreadAcrossDays(['a', 'b', 'c', 'd'], 2).map((s) => s.day)).toEqual([1, 1, 2, 2]);
  });

  test('knows whether a trip is coming or over', () => {
    const now = new Date(2026, 5, 10);
    expect(tripStatus({ startDate: '', days: 1 }, now).key).toBe('draft');
    expect(tripStatus({ startDate: '2026-06-11', days: 1 }, now).label).toBe('Tomorrow');
    expect(tripStatus({ startDate: '2026-06-09', days: 3 }, now).key).toBe('now');
    expect(tripStatus({ startDate: '2026-06-01', days: 3 }, now).key).toBe('done');
  });
});
