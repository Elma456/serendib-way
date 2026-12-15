import mongoose from 'mongoose';
import Place from '../models/Place.js';
import Review from '../models/Review.js';

/** Recalculates a place's average rating and review count from its reviews. */
export const updateRating = async (placeId) => {
  const [totals] = await Review.aggregate([
    { $match: { place: new mongoose.Types.ObjectId(String(placeId)) } },
    { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const summary = {
    averageRating: totals ? Math.round(totals.average * 10) / 10 : 0,
    numReviews: totals?.count || 0,
  };
  await Place.updateOne({ _id: placeId }, summary, { timestamps: false });
  return summary;
};

/** Removes everything a person wrote and corrects the affected places. */
export const removeUserReviews = async (userId) => {
  const places = await Review.distinct('place', { user: userId });
  await Review.deleteMany({ user: userId });
  await Promise.all(places.map(updateRating));
};
