import mongoose from 'mongoose';
import Place, { MAX_PHOTOS } from '../models/Place.js';
import User from '../models/User.js';
import Trip from '../models/Trip.js';
import Review from '../models/Review.js';
import { deleteUploads } from '../utils/files.js';
import { inSriLanka } from '../utils/geo.js';
import { removeUserReviews } from '../utils/ratings.js';

// ---------- helpers ----------
const buildPlaceData = (body) => {
  const data = {};
  ['name', 'description', 'category', 'region', 'location'].forEach((f) => {
    if (body[f] !== undefined) data[f] = String(body[f]).trim();
  });
  if (data.category) data.category = data.category.toLowerCase();

  if (body.lat !== undefined || body.lng !== undefined) {
    data.coordinates = { lat: Number(body.lat), lng: Number(body.lng) };
  }
  if (body.isActive !== undefined) {
    data.isActive = body.isActive === true || body.isActive === 'true';
  }
  return data;
};

const validCoords = (c) => Boolean(c) && inSriLanka(c.lat, c.lng);
const BAD_COORDS = 'The position must be in Sri Lanka. Pick it on the map.';

const getUserStats = async () => {
  const [activeUsers, deactivatedUsers, deletedUsers] = await Promise.all([
    User.countDocuments({ role: 'user', isDeleted: false, isActive: { $ne: false } }),
    User.countDocuments({ role: 'user', isDeleted: false, isActive: false }),
    User.countDocuments({ role: 'user', isDeleted: true }),
  ]);
  return { activeUsers, deactivatedUsers, deletedUsers };
};

// The traveller account an admin wants to change. Admin accounts are off limits.
const findTraveller = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400);
    throw new Error('Invalid user id');
  }

  const user = await User.findById(id);
  if (!user || user.isDeleted) {
    res.status(404);
    throw new Error('User not found');
  }
  if (user.role === 'admin') {
    res.status(403);
    throw new Error('Admin accounts cannot be deactivated or deleted');
  }
  return user;
};

// =====================================================
// PLACES
// =====================================================

// ---------- GET /api/admin/places ----------
export const adminGetPlaces = async (req, res, next) => {
  try {
    const places = await Place.find().sort({ createdAt: -1 }).lean();
    res.json({ success: true, count: places.length, places });
  } catch (err) {
    next(err);
  }
};

// ---------- POST /api/admin/places ----------
export const createPlace = async (req, res, next) => {
  const uploaded = (req.files || []).map((f) => f.savedUrl || `/uploads/${f.filename}`);
  try {
    const data = buildPlaceData(req.body || {});

    if (!validCoords(data.coordinates)) {
      res.status(400);
      throw new Error(BAD_COORDS);
    }

    const place = await Place.create({ ...data, images: uploaded });
    res.status(201).json({ success: true, place });
  } catch (err) {
    deleteUploads(uploaded); // don't leave orphan files if saving failed
    if (err.name === 'ValidationError') res.status(400);
    next(err);
  }
};

// ---------- PUT /api/admin/places/:id ----------
// Optional body field: removeImages = JSON array of image paths to delete
export const updatePlace = async (req, res, next) => {
  const uploaded = (req.files || []).map((f) => f.savedUrl || `/uploads/${f.filename}`);
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400);
      throw new Error('Invalid place id');
    }

    const place = await Place.findById(id);
    if (!place) {
      res.status(404);
      throw new Error('Place not found');
    }

    const body = req.body || {};
    const data = buildPlaceData(body);
    if (data.coordinates && !validCoords(data.coordinates)) {
      res.status(400);
      throw new Error(BAD_COORDS);
    }

    // images to remove
    let requested = [];
    if (body.removeImages) {
      try {
        requested = JSON.parse(body.removeImages);
      } catch {
        requested = null;
      }
      if (!Array.isArray(requested)) {
        res.status(400);
        throw new Error('removeImages must be a JSON array');
      }
    }

    // only pictures that belong to this place can be removed
    const toRemove = place.images.filter((img) => requested.includes(img));
    const remaining = place.images.filter((img) => !toRemove.includes(img));
    // counted against what the place already has, not only against this upload
    if (uploaded.length && remaining.length + uploaded.length > MAX_PHOTOS) {
      res.status(400);
      throw new Error(`A place can have at most ${MAX_PHOTOS} photos`);
    }
    place.set({ ...data, images: [...remaining, ...uploaded] });
    await place.save();

    deleteUploads(toRemove);
    res.json({ success: true, place });
  } catch (err) {
    deleteUploads(uploaded);
    if (err.name === 'ValidationError') res.status(400);
    next(err);
  }
};

// ---------- DELETE /api/admin/places/:id ----------
export const deletePlace = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400);
      throw new Error('Invalid place id');
    }

    const place = await Place.findByIdAndDelete(id);
    if (!place) {
      res.status(404);
      throw new Error('Place not found');
    }

    deleteUploads(place.images);
    // remove it from every user's wishlist
    await User.updateMany({ wishlist: id }, { $pull: { wishlist: id } });
    // ...from every trip itinerary
    await Trip.updateMany({ 'stops.place': id }, { $pull: { stops: { place: id } } });
    // ...and drop its reviews
    await Review.deleteMany({ place: id });

    res.json({ success: true, message: 'Place deleted', id });
  } catch (err) {
    next(err);
  }
};

// =====================================================
// USERS
// =====================================================

// ---------- GET /api/admin/users ----------
export const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find({ role: 'user', isDeleted: false })
      .select('-password')
      .sort({ createdAt: -1 });

    const stats = await getUserStats();
    res.json({ success: true, stats, users });
  } catch (err) {
    next(err);
  }
};

// ---------- PATCH /api/admin/users/:id  { isActive: true | false } ----------
// A deactivated account keeps everything but cannot be signed in to.
export const setUserActive = async (req, res, next) => {
  try {
    const { isActive } = req.body || {};
    if (typeof isActive !== 'boolean') {
      res.status(400);
      throw new Error('isActive must be true or false');
    }

    const user = await findTraveller(req, res);
    await User.updateOne(
      { _id: user._id },
      { $set: { isActive }, $unset: { resetTokenHash: 1, resetTokenExpires: 1 } }
    );
    user.isActive = isActive;

    const stats = await getUserStats();
    res.json({
      success: true,
      message: isActive ? 'User activated' : 'User deactivated',
      user,
      stats,
    });
  } catch (err) {
    next(err);
  }
};

// ---------- DELETE /api/admin/users/:id (soft delete) ----------
export const deleteUser = async (req, res, next) => {
  try {
    const user = await findTraveller(req, res);

    user.isDeleted = true;
    user.deletedAt = new Date();
    user.deletedBy = req.user._id;
    user.releaseEmail(); // the address can be registered again
    await user.save();
    await removeUserReviews(user._id);

    const stats = await getUserStats();
    res.json({ success: true, message: 'User deleted successfully', stats });
  } catch (err) {
    next(err);
  }
};
