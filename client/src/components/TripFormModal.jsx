import { useState } from 'react';
import Modal from './Modal';
import { imageUrl } from '../api/axios';
import { errorText } from '../api/travel';
import { spreadAcrossDays } from '../utils/travel';

/**
 * Create or edit a trip.
 *   trip        existing trip (edit) or undefined (new)
 *   places      saved places that can be picked for a new trip
 *   selectedIds places ticked when the dialog opens
 *   onSave      async (data) => void ; throw to keep the dialog open with the error
 */
export default function TripFormModal({ trip, places = [], selectedIds = [], onSave, onClose }) {
  const [form, setForm] = useState({
    title: trip?.title || '',
    startDate: trip?.startDate || '',
    days: trip?.days || 3,
    notes: trip?.notes || '',
  });
  const [picked, setPicked] = useState(selectedIds);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (e) => {
    setError('');
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  };

  const togglePick = (id) =>
    setPicked((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  const shortened = trip?.stops.some((s) => s.day > Number(form.days));

  const submit = async (e) => {
    e.preventDefault();
    const days = Number(form.days);
    if (!form.title.trim()) return setError('Give your trip a name');
    if (!Number.isInteger(days) || days < 1 || days > 30) return setError('Choose between 1 and 30 days');

    const data = { ...form, title: form.title.trim(), days };
    if (!trip) data.stops = spreadAcrossDays(picked, days);

    setSaving(true);
    setError('');
    try {
      await onSave(data);
    } catch (err) {
      setError(errorText(err, 'Could not save the trip.'));
      setSaving(false);
    }
    return undefined;
  };

  return (
    <Modal title={trip ? 'Edit trip' : 'Plan a new trip'} onClose={onClose}>
      <form className="cd-form" onSubmit={submit} noValidate>
        <label>
          Trip name
          <input name="title" value={form.title} onChange={set} maxLength={80} placeholder="e.g. Hill country escape" />
        </label>

        <div className="cd-form__row">
          <label>
            <span>Start date <small>(optional)</small></span>
            <input type="date" name="startDate" value={form.startDate} onChange={set} />
          </label>
          <label>
            Number of days
            <input type="number" name="days" min="1" max="30" value={form.days} onChange={set} />
          </label>
        </div>
        {shortened && (
          <p className="cd-hint">Stops on the removed days will move to day {form.days || 1}.</p>
        )}

        <label>
          <span>Notes <small>(optional)</small></span>
          <textarea name="notes" rows={3} value={form.notes} onChange={set} maxLength={1000} placeholder="Budget, who is coming, things to pack…" />
        </label>

        {!trip && places.length > 0 && (
          <fieldset className="cd-chooser">
            <legend>
              Add places from your wishlist <small>({picked.length} chosen)</small>
            </legend>
            <div>
              {places.map((p) => (
                <label key={p._id} className={picked.includes(p._id) ? 'is-picked' : ''}>
                  <input type="checkbox" checked={picked.includes(p._id)} onChange={() => togglePick(p._id)} />
                  {p.images?.[0] && <img src={imageUrl(p.images[0])} alt="" />}
                  <span>
                    <b>{p.name}</b>
                    <small>{p.location}</small>
                  </span>
                </label>
              ))}
            </div>
            <p className="cd-hint">They are spread across your days. You can rearrange them in the planner.</p>
          </fieldset>
        )}

        {error && <p className="cd-alert">{error}</p>}

        <div className="cd-form__actions">
          <button type="button" className="cd-btn" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="cd-btn cd-btn--primary" disabled={saving}>
            {saving ? 'Saving…' : trip ? 'Save changes' : 'Create trip'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
