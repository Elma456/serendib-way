import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Place from '../models/Place.js';

dotenv.config();

const places = [
  {
    name: 'Sigiriya Rock Fortress',
    description:
      'An ancient rock fortress rising 200 metres above the jungle, famous for its frescoes, mirror wall and sweeping views from the summit.',
    category: 'cultural',
    region: 'Central Province',
    location: 'Sigiriya',
    coordinates: { lat: 7.957, lng: 80.7603 },
    images: ['/images/hero/places/sigiriya.jpg'],
  },
  {
    name: 'Ella',
    description:
      'A relaxed hill town known for Nine Arch Bridge, Little Adam\'s Peak and tea-covered valleys.',
    category: 'hiking',
    region: 'Uva Province',
    location: 'Ella',
    coordinates: { lat: 6.8667, lng: 81.0466 },
    images: ['/images/hero/places/ella.jpg'],
  },
  {
    name: 'Galle Fort',
    description:
      'A Dutch-era fortified old town on the southern coast with cobbled streets, cafes and ocean-facing ramparts.',
    category: 'cultural',
    region: 'Southern Province',
    location: 'Galle',
    coordinates: { lat: 6.0269, lng: 80.2167 },
    images: ['/images/hero/places/galle-fort.jpg'],
  },
  {
    name: 'Mirissa Beach',
    description:
      'A crescent of golden sand popular for sunsets, surfing and whale watching trips.',
    category: 'beach',
    region: 'Southern Province',
    location: 'Mirissa',
    coordinates: { lat: 5.9483, lng: 80.4716 },
    images: ['/images/hero/places/mirissa-beach.jpg'],
  },
  {
    name: 'Temple of the Tooth',
    description:
      'Sri Dalada Maligawa in Kandy, a sacred Buddhist temple housing a relic of the Buddha\'s tooth.',
    category: 'cultural',
    region: 'Central Province',
    location: 'Kandy',
    coordinates: { lat: 7.2936, lng: 80.6413 },
    images: ['/images/hero/places/temple-of-the-tooth.jpg'],
  },
  {
    name: 'Yala National Park',
    description:
      'One of the best places in Sri Lanka to see leopards, elephants and sloth bears on a jeep safari.',
    category: 'wildlife',
    region: 'Southern Province',
    location: 'Yala',
    coordinates: { lat: 6.3724, lng: 81.5185 },
    images: ['/images/hero/places/yala-national-park.jpg'],
  },
];

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const filter = { name: { $in: places.map((p) => p.name) } };

  // re-creating a place gives it a new id, which empties wishlists and trips that use it
  const existing = await Place.countDocuments(filter);
  if (existing && !process.argv.includes('--force')) {
    console.log(`${existing} of these places already exist, so nothing was changed.`);
    console.log('To delete and re-create them anyway: node scripts/seedPlaces.js --force');
    process.exit(0);
  }
  await Place.deleteMany(filter);
  await Place.insertMany(places);
  console.log(`Seeded ${places.length} places`);
  process.exit(0);
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});