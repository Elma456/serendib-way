import mongoose from 'mongoose';
import Place from '../models/Place.js';
import User from '../models/User.js';
import { text } from '../utils/auth.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getSavedIds = async (req) => {
  if (!req.user) return new Set();
  const u = await User.findById(req.user._id).select('wishlist');
  return new Set((u?.wishlist || []).map((id) => id.toString()));
};

const SORTS = {
  newest: { createdAt: -1 },
  name: { name: 1 },
  '-name': { name: -1 },
  rating: { averageRating: -1, numReviews: -1, name: 1 },
};

// GET /api/places?search=&category=&region=&sort=&page=&limit=
export const getPlaces = async (req, res, next) => {
  try {
    // a repeated parameter arrives as a list: only plain text is accepted
    const search = text(req.query.search).slice(0, 100);
    const category = text(req.query.category);
    const region = text(req.query.region);
    const sort = text(req.query.sort);
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 12, 1), 50);

    const filter = { isActive: true };

    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: rx }, { description: rx }, { location: rx }, { region: rx }];
    }
    if (category && category !== 'all') filter.category = category.toLowerCase();
    if (region && region !== 'all') filter.region = region;

    const [total, places, savedIds] = await Promise.all([
      Place.countDocuments(filter),
      Place.find(filter)
        .select('name category region location images averageRating numReviews coordinates')
        .sort(Object.hasOwn(SORTS, sort) ? SORTS[sort] : SORTS.newest)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      getSavedIds(req),
    ]);

    const data = places.map((p) => ({ ...p, isSaved: savedIds.has(p._id.toString()) }));

    res.json({
      success: true,
      total,
      page,
      pages: Math.ceil(total / limit),
      count: data.length,
      places: data,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/places/filters  -> options for the filter dropdowns
export const getFilterOptions = async (req, res, next) => {
  try {
    const [categories, regions] = await Promise.all([
      Place.distinct('category', { isActive: true }),
      Place.distinct('region', { isActive: true }),
    ]);
    res.json({ success: true, categories: categories.sort(), regions: regions.sort() });
  } catch (err) {
    next(err);
  }
};

// GET /api/places/:id
export const getPlaceById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400);
      throw new Error('Invalid place id');
    }
    const place = await Place.findOne({ _id: id, isActive: true }).lean();
    if (!place) {
      res.status(404);
      throw new Error('Place not found');
    }
    const savedIds = await getSavedIds(req);
    res.json({ success: true, place: { ...place, isSaved: savedIds.has(id) } });
  } catch (err) {
    next(err);
  }
};
