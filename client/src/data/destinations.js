// Stand-ins for the home page while the database has not answered (see utils/homeCards.js)
export const destinations = [
  { id: 'sigiriya', name: 'Sigiriya Rock', region: 'Matale', category: 'Cultural', image: '/images/hero/places/sigiriya.jpg' },
  { id: 'galle-fort', name: 'Galle Fort', region: 'Galle', category: 'Cultural', image: '/images/hero/places/galle-fort.jpg' },
  { id: 'mirissa-beach', name: 'Mirissa Beach', region: 'Matara', category: 'Beach', image: '/images/hero/places/mirissa-beach.jpg' },
  { id: 'ella', name: 'Ella', region: 'Badulla', category: 'Hiking', image: '/images/hero/places/ella.jpg' },
  { id: 'temple-of-the-tooth', name: 'Temple of the Tooth', region: 'Kandy', category: 'Cultural', image: '/images/hero/places/temple-of-the-tooth.jpg' },
  { id: 'yala-national-park', name: 'Yala National Park', region: 'Hambantota', category: 'Wildlife', image: '/images/hero/places/yala-national-park.jpg' },
];

// the first tile is the large one on the home page
export const categories = [
  { key: 'wildlife', label: 'Wildlife', text: 'Safaris and national parks', image: '/images/hero/places/yala-national-park.jpg' },
  { key: 'beach', label: 'Beaches', text: 'Golden sand and clear water', image: '/images/hero/places/mirissa-beach.jpg' },
  { key: 'hiking', label: 'Hiking', text: 'Trails, peaks and tea hills', image: '/images/hero/places/ella.jpg' },
  { key: 'cultural', label: 'Cultural', text: 'Forts, temples and old cities', image: '/images/hero/places/sigiriya.jpg' },
  { key: 'city', label: 'City', text: 'Markets, food and nightlife', image: '/images/hero/places/temple-of-the-tooth.jpg' },
];

/**
 * Home page slideshow. Only photos wide enough to fill the screen belong here.
 * `place` is used to find the matching destination in the database.
 */
export const heroSlides = [
  {
    word: 'misty hills',
    label: 'Ella',
    caption: 'Nine Arch Bridge, Ella',
    photo: '/images/hero/nine-arch-hero.jpg',
    place: { name: 'Ella', image: '/images/hero/places/ella.jpg' },
  },
  {
    word: 'golden coast',
    label: 'Galle Fort',
    caption: 'Lighthouse at Galle Fort',
    photo: '/images/hero/places/galle-fort.jpg',
    place: { name: 'Galle Fort', image: '/images/hero/places/galle-fort.jpg' },
  },
  {
    word: 'wild heart',
    label: 'Yala',
    caption: 'Elephants in Yala National Park',
    photo: '/images/hero/places/yala-national-park.jpg',
    place: { name: 'Yala National Park', image: '/images/hero/places/yala-national-park.jpg' },
  },
];
