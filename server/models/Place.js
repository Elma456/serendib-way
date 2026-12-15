import mongoose from 'mongoose';

export const MAX_PHOTOS = 6;

const placeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: {
      type: String,
      required: true,
      enum: ['beach', 'hiking', 'cultural', 'wildlife', 'city', 'adventure', 'other'],
    },
    region: { type: String, required: true, trim: true }, // e.g. "Southern Province"
    location: { type: String, required: true, trim: true }, // e.g. "Galle"
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    images: [{ type: String }],
    averageRating: { type: Number, default: 0 },
    numReviews: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

placeSchema.index({ category: 1, region: 1 });

export default mongoose.model('Place', placeSchema);
