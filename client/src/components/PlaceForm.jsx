import { useEffect, useMemo, useRef, useState } from 'react';
import api, { imageUrl } from '../api/axios';
import LocationPicker from './LocationPicker';
import { inSriLanka } from '../utils/travel';
import './PlaceForm.css';

const CATEGORIES = ['beach', 'hiking', 'cultural', 'wildlife', 'city', 'adventure', 'other'];
const REGIONS = [
  'Western Province', 'Central Province', 'Southern Province', 'Northern Province',
  'Eastern Province', 'North Western Province', 'North Central Province',
  'Uva Province', 'Sabaragamuwa Province',
];

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB per photo
const MAX_PHOTOS = 6;

export default function PlaceForm({ place = null, onSaved, onCancel }) {
  const isEdit = Boolean(place);

  const [initial] = useState(() => ({
    name: place?.name || '',
    description: place?.description || '',
    category: place?.category || 'beach',
    region: place?.region || REGIONS[0],
    location: place?.location || '',
    lat: place?.coordinates?.lat ?? '',
    lng: place?.coordinates?.lng ?? '',
    isActive: place?.isActive ?? true,
  }));
  const [form, setForm] = useState(initial);
  const [newFiles, setNewFiles] = useState([]);
  const [removeImages, setRemoveImages] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const existing = place?.images || [];
  const keptCount = existing.length - removeImages.length;

  const changed =
    newFiles.length > 0 ||
    removeImages.length > 0 ||
    Object.keys(initial).some((key) => String(form[key]) !== String(initial[key]));

  // closing never throws away typed work without asking
  const cancel = () => {
    if (saving) return;
    if (changed && !window.confirm('Close without saving your changes?')) return;
    onCancel();
  };

  const latestCancel = useRef(cancel);
  useEffect(() => {
    latestCancel.current = cancel;
  });
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && latestCancel.current();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // previews for newly chosen files
  const previews = useMemo(() => newFiles.map((f) => URL.createObjectURL(f)), [newFiles]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  const set = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };

  const onPickFiles = (e) => {
    const picked = Array.from(e.target.files);
    e.target.value = '';

    const tooBig = picked.find((f) => f.size > MAX_SIZE);
    if (tooBig) {
      setError(`"${tooBig.name}" is larger than 5 MB.`);
      return;
    }
    if (keptCount + newFiles.length + picked.length > MAX_PHOTOS) {
      setError(`A place can have at most ${MAX_PHOTOS} photos.`);
      return;
    }
    setError('');
    setNewFiles((prev) => [...prev, ...picked]);
  };

  const toggleRemove = (img) =>
    setRemoveImages((prev) => (prev.includes(img) ? prev.filter((i) => i !== img) : [...prev, img]));

  const submit = async (e) => {
    e.preventDefault();
    setError('');

    if (keptCount + newFiles.length < 1) {
      return setError('Please keep or upload at least one photo.');
    }

    const lat = Number(form.lat);
    const lng = Number(form.lng);
    if (form.lat === '' || form.lng === '') {
      return setError('Please pick the position on the map.');
    }
    if (!inSriLanka(lat, lng)) {
      return setError('The position is outside Sri Lanka. Click the map to pick the right spot.');
    }

    const fd = new FormData();
    ['name', 'description', 'category', 'region', 'location'].forEach((k) =>
      fd.append(k, form[k].trim())
    );
    fd.append('lat', lat);
    fd.append('lng', lng);
    fd.append('isActive', form.isActive);
    newFiles.forEach((f) => fd.append('images', f)); // must match upload.array('images')
    if (isEdit && removeImages.length) fd.append('removeImages', JSON.stringify(removeImages));

    setSaving(true);
    try {
      const res = isEdit
        ? await api.put(`/admin/places/${place._id}`, fd)
        : await api.post('/admin/places', fd);

      // works whether the backend returns { place } or the place itself
      const saved = res.data.place || res.data;
      onSaved(saved, isEdit);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save the place.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="pf" onSubmit={submit}>
      <h2>{isEdit ? 'Edit place' : 'Add a new place'}</h2>

      <label>
        Name
        <input name="name" value={form.name} onChange={set} required maxLength={100} />
      </label>

      <label>
        Description
        <textarea name="description" value={form.description} onChange={set} rows={4} required />
      </label>

      <div className="pf__row">
        <label>
          Category
          <select name="category" value={form.category} onChange={set}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c.charAt(0).toUpperCase() + c.slice(1)}
              </option>
            ))}
          </select>
        </label>

        <label>
          Region
          <select name="region" value={form.region} onChange={set}>
            {REGIONS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
      </div>

      <label>
        Location (town or area)
        <input name="location" value={form.location} onChange={set} required placeholder="e.g. Galle" />
      </label>

      <div>
        <span className="pf__label">Position on the map</span>
        <LocationPicker
          value={{ lat: form.lat, lng: form.lng }}
          category={form.category}
          onChange={(point) => setForm((f) => ({ ...f, ...point }))}
        />
      </div>

      {isEdit && existing.length > 0 && (
        <div>
          <span className="pf__label">Current photos</span>
          <div className="pf__thumbs">
            {existing.map((img) => (
              <button
                type="button"
                key={img}
                className={`pf__thumb ${removeImages.includes(img) ? 'is-removed' : ''}`}
                onClick={() => toggleRemove(img)}
                title={removeImages.includes(img) ? 'Click to keep' : 'Click to remove'}
              >
                <img src={imageUrl(img)} alt="" />
                <span>{removeImages.includes(img) ? 'Will be removed' : '✕ Remove'}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <span className="pf__label">
          {isEdit ? 'Add more photos' : 'Photos'} (JPG, PNG or WEBP, max 5 MB each)
        </span>
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={onPickFiles} />
        {previews.length > 0 && (
          <div className="pf__thumbs">
            {previews.map((src, i) => (
              <div key={src} className="pf__thumb">
                <img src={src} alt="" />
                <button
                  type="button"
                  className="pf__x"
                  aria-label="Remove photo"
                  onClick={() => setNewFiles((p) => p.filter((_, idx) => idx !== i))}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <label className="pf__check">
        <input type="checkbox" name="isActive" checked={form.isActive} onChange={set} />
        Visible to the public
      </label>

      {error && <div className="pf__error">{error}</div>}

      <div className="pf__actions">
        <button type="button" className="btn btn--ghost" onClick={cancel} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add place'}
        </button>
      </div>
    </form>
  );
}
