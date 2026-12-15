import { useState, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { errorText } from '../api/travel';
import { useToast } from '../context/ToastContext';

/**
 * Returns ONE function:  toggleSave(place, onChange)
 *   place    -> place object (needs _id and isSaved)
 *   onChange -> (placeId, newIsSaved) => void  (updates the page's state)
 *
 * Used by Places.jsx (heart on cards), PlaceDetails.jsx (Save button)
 * and MapExplore.jsx (heart in the map popup).
 */
export default function useWishlistToggle() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [busyIds, setBusyIds] = useState(() => new Set()); // ids being saved/removed

  const setBusy = (id, value) =>
    setBusyIds((prev) => {
      const copy = new Set(prev);
      if (value) copy.add(id);
      else copy.delete(id);
      return copy;
    });

  const toggle = useCallback(
    async (place, onChange) => {
      const id = place?._id;
      if (!id || busyIds.has(id)) return;

      // signing in brings the visitor back to this page
      const toLogin = () => navigate('/login', { state: { from: location } });

      // guests go to login instead of calling the API
      if (!localStorage.getItem('token')) {
        toLogin();
        return;
      }

      const next = !place.isSaved;
      onChange?.(id, next); // optimistic update
      setBusy(id, true);
      try {
        if (next) {
          await api.post(`/wishlist/${id}`);
          toast(`${place.name} is now pinned on your wishlist map`, {
            link: { to: `/wishlist?focus=${id}`, label: 'View on map' },
          });
        } else {
          await api.delete(`/wishlist/${id}`);
          toast(`${place.name} removed from your wishlist`);
        }
      } catch (err) {
        onChange?.(id, !next); // roll back on failure
        if (err.response?.status === 401) {
          toLogin();
          return;
        }
        toast(errorText(err, 'Wishlist update failed'), { type: 'error' });
      } finally {
        setBusy(id, false);
      }
    },
    [busyIds, location, navigate, toast]
  );

  return toggle;
}
