import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AddToTripModal from '../components/AddToTripModal';

/**
 * const [addToTrip, tripModal] = useAddToTrip(onAdded);
 * Call addToTrip(place) from a button and render {tripModal} once in the page.
 * onAdded(trip) is optional and runs after the place was added. Guests are sent to login.
 */
export default function useAddToTrip(onAdded) {
  const [place, setPlace] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  const open = (p) => {
    if (!localStorage.getItem('token')) navigate('/login', { state: { from: location } });
    else setPlace(p);
  };

  const modal = place && (
    <AddToTripModal place={place} onAdded={onAdded} onClose={() => setPlace(null)} />
  );

  return [open, modal];
}
