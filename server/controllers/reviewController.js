import mongoose from 'mongoose';
import Place from '../models/Place.js';
import Review, { MAX_COMMENT } from '../models/Review.js';
import { asyncHandler } from '../middleware/errorMiddleware.js';
import { text } from '../utils/auth.js';
import { updateRating } from '../utils/ratings.js';

const LIMIT = 50;

const reject = (res, status, message) => {
  res.status(status);
  throw new Error(message);
};

const findPlace = async (req, res) => {
  const { placeId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(placeId)) reject(res, 400, 'Invalid place id');
  const place = await Place.findOne({ _id: placeId, isActive: true }).select('_id');
  if (!place) reject(res, 404, 'Place not found');
  return place._id;
};

// other visitors see "Nimal P.", never an email address
const shortName = (name = '') => {
  const [first, ...rest] = name.trim().split(/\s+/);
  return rest.length ? `${first} ${rest.at(-1)[0].toUpperCase()}.` : first || 'Traveller';
};

const serialize = (review, req) => ({
  _id: review._id,
  rating: review.rating,
  comment: review.comment,
  createdAt: review.createdAt,
  updatedAt: review.updatedAt,
  author: shortName(review.user?.name),
  mine: Boolean(req.user && String(review.user?._id) === String(req.user._id)),
});

// the list for a place; the caller's own review is returned separately
const payload = async (req, placeId) => {
  const withName = (query) => query.populate('user', 'name').lean();
  const [reviews, own, place] = await Promise.all([
    withName(Review.find({ place: placeId }).sort({ updatedAt: -1 }).limit(LIMIT)),
    req.user ? withName(Review.findOne({ place: placeId, user: req.user._id })) : null,
    Place.findById(placeId).select('averageRating numReviews').lean(),
  ]);
  return {
    success: true,
    averageRating: place.averageRating,
    numReviews: place.numReviews,
    mine: own ? serialize(own, req) : null,
    reviews: reviews.map((r) => serialize(r, req)),
  };
};

// GET /api/places/:placeId/reviews   (public)
export const getReviews = asyncHandler(async (req, res) => {
  const placeId = await findPlace(req, res);
  res.json(await payload(req, placeId));
});

// PUT /api/places/:placeId/reviews   { rating, comment }  (writes or replaces your review)
export const saveReview = asyncHandler(async (req, res) => {
  const placeId = await findPlace(req, res);
  const rating = req.body?.rating;
  const comment = text(req.body?.comment);

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    reject(res, 400, 'Choose a rating from 1 to 5 stars');
  }
  if (comment.length > MAX_COMMENT) reject(res, 400, `Keep your review under ${MAX_COMMENT} characters`);

  await Review.updateOne(
    { place: placeId, user: req.user._id },
    { $set: { rating, comment } },
    { upsert: true, runValidators: true }
  );
  await updateRating(placeId);
  res.json(await payload(req, placeId));
});

// DELETE /api/reviews/:id   (your own review, or any review for an admin)
export const deleteReview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) reject(res, 400, 'Invalid review id');

  const review = await Review.findById(id);
  if (!review) reject(res, 404, 'Review not found');
  if (String(review.user) !== String(req.user._id) && req.user.role !== 'admin') {
    reject(res, 403, 'You can only delete your own review');
  }

  await review.deleteOne();
  await updateRating(review.place);
  res.json(await payload(req, review.place));
});
