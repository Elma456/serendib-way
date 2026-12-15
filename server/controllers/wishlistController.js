import mongoose from 'mongoose';
import User from '../models/User.js';
import Place from '../models/Place.js';

// GET /api/wishlist
export const getWishlist = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'wishlist',
      match: { isActive: true },
      select: 'name category region location images averageRating numReviews coordinates',
    });

    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    const places = (user.wishlist || [])
      .filter(Boolean) // skip any place that failed to populate
      .map((p) => ({ ...p.toObject(), isSaved: true }))
      .reverse(); // most recently saved first

    res.json({ success: true, count: places.length, places });
  } catch (err) {
    next(err);
  }
};

// POST /api/wishlist/:placeId  (save)
export const addToWishlist = async (req, res, next) => {
  try {
    const { placeId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(placeId)) {
      res.status(400);
      throw new Error('Invalid place id');
    }
    const exists = await Place.exists({ _id: placeId, isActive: true });
    if (!exists) {
      res.status(404);
      throw new Error('Place not found');
    }
    await User.updateOne({ _id: req.user._id }, { $addToSet: { wishlist: placeId } });
    res.status(200).json({ success: true, isSaved: true, placeId });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/wishlist/:placeId  (remove)
export const removeFromWishlist = async (req, res, next) => {
  try {
    const { placeId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(placeId)) {
      res.status(400);
      throw new Error('Invalid place id');
    }
    await User.updateOne({ _id: req.user._id }, { $pull: { wishlist: placeId } });
    res.json({ success: true, isSaved: false, placeId });
  } catch (err) {
    next(err);
  }
};