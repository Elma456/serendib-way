import mongoose from 'mongoose';
import Trip, { MAX_DAYS, MAX_STOPS } from '../models/Trip.js';
import User from '../models/User.js';
import Place from '../models/Place.js';

const PLACE_FIELDS = 'name category region location images averageRating numReviews coordinates isActive';
const POPULATE = { path: 'stops.place', select: PLACE_FIELDS };

// ---------- helpers ----------
const fail = (res, status, message) => {
  res.status(status);
  throw new Error(message);
};

// drop stops whose place has since been deleted
const serialize = (trip) => {
  const t = trip.toObject();
  t.stops = t.stops.filter((s) => s.place);
  return t;
};

// every query is scoped to the logged-in user
const findOwnTrip = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) fail(res, 400, 'Invalid trip id');
  const trip = await Trip.findOne({ _id: id, user: req.user._id });
  if (!trip) fail(res, 404, 'Trip not found');
  return trip;
};

const isRealDate = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
};

// Validate the editable trip fields that are present in the request body
const readDetails = (body, res) => {
  const data = {};

  if (body.title !== undefined) {
    data.title = String(body.title).trim();
    if (!data.title) fail(res, 400, 'Trip name is required');
  }
  if (body.notes !== undefined) data.notes = String(body.notes || '');
  if (body.startDate !== undefined) {
    data.startDate = String(body.startDate || '');
    if (data.startDate && !isRealDate(data.startDate)) fail(res, 400, 'Invalid start date');
  }
  if (body.days !== undefined) {
    data.days = Number(body.days);
    if (!Number.isInteger(data.days) || data.days < 1 || data.days > MAX_DAYS) {
      fail(res, 400, `Number of days must be between 1 and ${MAX_DAYS}`);
    }
  }
  return data;
};

/**
 * Validate a full list of stops: [{ _id?, place, day, note }].
 * Places already on the trip are accepted even if an admin has hidden them since;
 * newly added places must exist and be visible.
 */
const readStops = async (input, days, existing, res) => {
  if (!Array.isArray(input)) fail(res, 400, 'Stops must be a list');
  if (input.length > MAX_STOPS) fail(res, 400, `A trip can have at most ${MAX_STOPS} stops`);

  const seen = new Set();
  const stops = input.map((s) => {
    const placeId = String(s?.place?._id || s?.place || '');
    if (!mongoose.Types.ObjectId.isValid(placeId)) fail(res, 400, 'Invalid place id');
    if (seen.has(placeId)) fail(res, 400, 'A place can only be added to a trip once');
    seen.add(placeId);

    const day = Number(s.day ?? 1);
    if (!Number.isInteger(day) || day < 1) fail(res, 400, 'Invalid day number');

    const stop = { place: placeId, day: Math.min(day, days), note: String(s.note || '') };
    if (s._id && mongoose.Types.ObjectId.isValid(s._id)) stop._id = s._id;
    return stop;
  });

  const already = new Set(existing.map((s) => String(s.place)));
  const added = stops.map((s) => s.place).filter((id) => !already.has(id));
  if (added.length) {
    const found = await Place.countDocuments({ _id: { $in: added }, isActive: true });
    if (found !== added.length) fail(res, 404, 'One of the places is no longer available');
  }

  return stops.sort((a, b) => a.day - b.day); // stable: keeps the order inside each day
};

// ---------- GET /api/trips/overview ----------
export const getTripsOverview = async (req, res, next) => {
  try {
    const [trips, user] = await Promise.all([
      Trip.find({ user: req.user._id }).sort({ createdAt: -1 }),
      User.findById(req.user._id).populate({
        path: 'wishlist',
        match: { isActive: true },
        select: 'name category region location images averageRating numReviews coordinates',
      }),
    ]);

    const wishlist = (user?.wishlist || []).filter(Boolean).reverse();

    res.json({
      success: true,
      trips,
      wishlist,
      stats: { tripCount: trips.length, wishlistCount: wishlist.length },
    });
  } catch (err) {
    next(err);
  }
};

// ---------- GET /api/trips ----------
export const getTrips = async (req, res, next) => {
  try {
    const trips = await Trip.find({ user: req.user._id }).sort({ createdAt: -1 }).populate(POPULATE);
    res.json({ success: true, count: trips.length, trips: trips.map(serialize) });
  } catch (err) {
    next(err);
  }
};

// ---------- GET /api/trips/:id ----------
export const getTrip = async (req, res, next) => {
  try {
    const trip = await findOwnTrip(req, res);
    await trip.populate(POPULATE);
    res.json({ success: true, trip: serialize(trip) });
  } catch (err) {
    next(err);
  }
};

// ---------- POST /api/trips ----------
export const createTrip = async (req, res, next) => {
  try {
    const body = req.body || {};
    const data = readDetails({ ...body, title: body.title ?? '' }, res);
    const days = data.days ?? 1;
    const stops = await readStops(body.stops ?? [], days, [], res);

    const trip = await Trip.create({ ...data, days, stops, user: req.user._id });
    await trip.populate(POPULATE);
    res.status(201).json({ success: true, trip: serialize(trip) });
  } catch (err) {
    next(err);
  }
};

// ---------- PUT /api/trips/:id  (details and/or the whole itinerary) ----------
export const updateTrip = async (req, res, next) => {
  try {
    const trip = await findOwnTrip(req, res);
    const body = req.body || {};
    const data = readDetails(body, res);
    const days = data.days ?? trip.days;

    if (body.stops !== undefined) {
      data.stops = await readStops(body.stops, days, trip.stops, res);
    } else if (days < trip.days) {
      // trip got shorter: move later stops onto the new last day
      trip.stops.forEach((s) => {
        if (s.day > days) s.day = days;
      });
    }

    trip.set(data);
    await trip.save();
    await trip.populate(POPULATE);
    res.json({ success: true, trip: serialize(trip) });
  } catch (err) {
    next(err);
  }
};

// ---------- POST /api/trips/:id/stops  (quick "Add to trip") ----------
export const addStop = async (req, res, next) => {
  try {
    const trip = await findOwnTrip(req, res);
    const { placeId, day = 1 } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(placeId)) fail(res, 400, 'Invalid place id');
    const dayNum = Number(day);
    if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > trip.days) {
      fail(res, 400, `Day must be between 1 and ${trip.days}`);
    }
    if (trip.stops.some((s) => String(s.place) === String(placeId))) {
      fail(res, 409, 'This place is already in that trip');
    }
    if (trip.stops.length >= MAX_STOPS) fail(res, 400, `A trip can have at most ${MAX_STOPS} stops`);
    const exists = await Place.exists({ _id: placeId, isActive: true });
    if (!exists) fail(res, 404, 'Place not found');

    // insert after the last stop of the same (or an earlier) day
    let index = trip.stops.findIndex((s) => s.day > dayNum);
    if (index === -1) index = trip.stops.length;
    trip.stops.splice(index, 0, { place: placeId, day: dayNum });

    await trip.save();
    await trip.populate(POPULATE);
    res.status(201).json({ success: true, trip: serialize(trip) });
  } catch (err) {
    next(err);
  }
};

// ---------- DELETE /api/trips/:id ----------
export const deleteTrip = async (req, res, next) => {
  try {
    const trip = await findOwnTrip(req, res);
    await trip.deleteOne();
    res.json({ success: true, message: 'Trip deleted', id: req.params.id });
  } catch (err) {
    next(err);
  }
};
