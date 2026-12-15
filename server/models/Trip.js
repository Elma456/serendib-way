import mongoose from 'mongoose';

export const MAX_DAYS = 30;
export const MAX_STOPS = 60;

// One place on the itinerary. The order of the array is the visiting order.
const stopSchema = new mongoose.Schema({
  place: { type: mongoose.Schema.Types.ObjectId, ref: 'Place', required: true },
  day: { type: Number, default: 1, min: 1, max: MAX_DAYS },
  note: { type: String, default: '', trim: true, maxlength: [300, 'A note can be at most 300 characters'] },
});

const tripSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: {
      type: String,
      required: [true, 'Trip name is required'],
      trim: true,
      maxlength: [80, 'Trip name can be at most 80 characters'],
    },
    // stored as "YYYY-MM-DD" so the date never shifts between time zones
    startDate: { type: String, default: '' },
    days: {
      type: Number,
      default: 1,
      min: [1, 'A trip needs at least 1 day'],
      max: [MAX_DAYS, `A trip can be at most ${MAX_DAYS} days`],
    },
    notes: { type: String, default: '', trim: true, maxlength: [1000, 'Notes can be at most 1000 characters'] },
    stops: [stopSchema],
  },
  { timestamps: true }
);

export default mongoose.model('Trip', tripSchema);
