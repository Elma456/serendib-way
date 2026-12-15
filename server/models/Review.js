import mongoose from 'mongoose';

export const MAX_COMMENT = 600;

const reviewSchema = new mongoose.Schema(
  {
    place: { type: mongoose.Schema.Types.ObjectId, ref: 'Place', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: { validator: Number.isInteger, message: 'Rating must be a whole number' },
    },
    comment: { type: String, default: '', trim: true, maxlength: MAX_COMMENT },
  },
  { timestamps: true }
);

// one review per person per place
reviewSchema.index({ place: 1, user: 1 }, { unique: true });

export default mongoose.model('Review', reviewSchema);
