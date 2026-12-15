import api from './axios';

export const errorText = (err, fallback = 'Something went wrong.') =>
  err.response?.data?.message || (err.request ? 'Cannot reach the server. Please try again.' : fallback);

export const getTrips = () => api.get('/trips').then((r) => r.data.trips);
export const getTrip = (id) => api.get(`/trips/${id}`).then((r) => r.data.trip);
export const createTrip = (body) => api.post('/trips', body).then((r) => r.data.trip);
export const updateTrip = (id, body) => api.put(`/trips/${id}`, body).then((r) => r.data.trip);
export const deleteTrip = (id) => api.delete(`/trips/${id}`);
export const addStop = (id, placeId, day) =>
  api.post(`/trips/${id}/stops`, { placeId, day }).then((r) => r.data.trip);

export const getWishlist = () => api.get('/wishlist').then((r) => r.data.places || []);

// The places endpoint returns at most 50 per page, so collect every page for the map
export const getAllPlaces = async () => {
  const load = (page) => api.get('/places', { params: { page, limit: 50, sort: 'name' } });
  const first = await load(1);
  const rest = await Promise.all(
    Array.from({ length: Math.max(first.data.pages - 1, 0) }, (_, i) => load(i + 2))
  );
  return [first, ...rest].flatMap((r) => r.data.places);
};
