import Place from '../models/Place.js';

// Static page content (edit the text here, no frontend change needed)
const ABOUT_CONTENT = {
  eyebrow: 'About Serendib Trails',
  title: 'Discover, save & plan your Sri Lanka journey',
  intro:
    'Serendib Trails is a travel companion built for exploring the Pearl of the Indian Ocean — from misty hill country trails and golden beaches to ancient cities and wild safaris, all in one place.',
  mission: {
    heading: 'Our mission: make travel planning simple & inspiring',
    paragraphs: [
      "Planning a trip should feel as exciting as taking it. We bring Sri Lanka's most loved places together — beaches, wildlife, hiking, culture and heritage — with clear details, photos and locations so you can choose with confidence.",
      "Browse by category or region, read what other travellers think, and keep your favourites in a personal wishlist that's always ready when you start planning.",
    ],
  },
  features: [
    {
      step: 1,
      title: 'Discover',
      icon: 'search',
      description:
        'Search and filter destinations by category and region, and sort them by traveller ratings.',
      requiresLogin: false,
    },
    {
      step: 2,
      title: 'Save',
      icon: 'heart',
      description:
        'Tap the heart to add a destination to your wishlist and keep your favourites together.',
      requiresLogin: true,
    },
    {
      step: 3,
      title: 'Map',
      icon: 'map-pin',
      description:
        'See every destination on an interactive map to understand distances and plan your route.',
      requiresLogin: false,
    },
    {
      step: 4,
      title: 'Plan',
      icon: 'calendar',
      description:
        "Review your saved places under My Trips and turn them into a journey you're excited about.",
      requiresLogin: true,
    },
  ],
};

// GET /api/about   (PUBLIC: guests and logged-in users)
export const getAbout = async (req, res, next) => {
  try {
    const filter = { isActive: true };

    // Live numbers from the database
    const [destinations, regions, categories] = await Promise.all([
      Place.countDocuments(filter),
      Place.distinct('region', filter),
      Place.distinct('category', filter),
    ]);

    // optionalAuth (see route) sets req.user only when a valid token is sent
    const isLoggedIn = Boolean(req.user);

    // Browsers/CDNs may cache this briefly; the page is the same for everyone
    res.set('Cache-Control', 'public, max-age=300');

    res.json({
      success: true,
      ...ABOUT_CONTENT,
      stats: {
        destinations,
        provinces: regions.filter(Boolean).length,
        categories: categories.filter(Boolean).length,
      },
      // lets the frontend switch the bottom banner: "Sign up free" vs "Start exploring"
      viewer: { isLoggedIn },
    });
  } catch (err) {
    next(err);
  }
};