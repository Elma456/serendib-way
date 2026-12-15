import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { imageUrl } from '../../api/axios';
import PlaceForm from '../../components/PlaceForm';
import { hasCoords } from '../../utils/travel';
import '../../components/PlaceForm.css';
import './Admin.css';

export default function ManagePlaces() {
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | place object
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    api
      .get('/admin/places')
      .then(({ data }) => setPlaces(data.places))
      .catch((err) => setError(err.response?.data?.message || 'Could not load places.'))
      .finally(() => setLoading(false));
  }, []);

  // auto-hide the success message
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 3500);
    return () => clearTimeout(t);
  }, [notice]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return places;
    return places.filter((p) =>
      [p.name, p.location, p.region, p.category].some((v) => v?.toLowerCase().includes(q))
    );
  }, [places, query]);

  const handleSaved = (saved, wasEdit) => {
    setPlaces((prev) =>
      wasEdit ? prev.map((p) => (p._id === saved._id ? saved : p)) : [saved, ...prev]
    );
    setEditing(null);
    setNotice(wasEdit ? 'Place updated.' : 'Place added.');
  };

  const handleDelete = async (place) => {
    if (!window.confirm(`Delete "${place.name}"? This also removes it from users' wishlists.`)) return;
    setBusyId(place._id);
    try {
      await api.delete(`/admin/places/${place._id}`);
      setPlaces((prev) => prev.filter((p) => p._id !== place._id));
      setNotice('Place deleted.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete the place.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="container admin" style={{ padding: '120px 24px' }}>
      <div className="admin__inner">
        <Link to="/admin" className="admin__back">← Dashboard</Link>

        <div className="admin__head">
          <div>
            <h1>Manage Places</h1>
            <p className="admin__sub">{places.length} places in total</p>
          </div>
          <button className="btn btn--primary" onClick={() => setEditing('new')}>
            + Add place
          </button>
        </div>

        {notice && <div className="admin__notice">{notice}</div>}
        {error && (
          <div className="admin__error" onClick={() => setError('')}>
            {error} (click to dismiss)
          </div>
        )}

        <input
          type="search"
          className="admin__search"
          placeholder="Filter by name, location, region or category…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        {loading ? (
          <p className="admin__empty">Loading…</p>
        ) : filtered.length === 0 ? (
          <p className="admin__empty">
            {places.length === 0 ? 'No places yet. Click "Add place" to create one.' : 'No places match your filter.'}
          </p>
        ) : (
          <div className="admin__tablewrap">
            <table className="admin__table">
              <thead>
                <tr>
                  <th>Photo</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p._id}>
                    <td>
                      {p.images?.[0] ? (
                        <img className="admin__img" src={imageUrl(p.images[0])} alt="" />
                      ) : (
                        <div className="admin__img admin__img--empty">—</div>
                      )}
                    </td>
                    <td className="admin__name">{p.name}</td>
                    <td className="admin__cap">{p.category}</td>
                    <td>
                      {p.location}
                      <br />
                      <small>{p.region}</small>
                      {!hasCoords(p) && (
                        <>
                          <br />
                          <span className="badge badge--warn" title="Edit this place and pick its position on the map">
                            Map position needs fixing
                          </span>
                        </>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${p.isActive ? 'badge--on' : 'badge--off'}`}>
                        {p.isActive ? 'Visible' : 'Hidden'}
                      </span>
                    </td>
                    <td className="admin__actions">
                      <button
                        type="button"
                        className="btn-edit"
                        onClick={() => setEditing(p)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn--danger"
                        disabled={busyId === p._id}
                        onClick={() => handleDelete(p)}
                      >
                        {busyId === p._id ? '…' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        // a click beside the form does nothing: it is too easy to lose a half-filled form
        <div className="modal">
          <div className="modal__box" role="dialog" aria-modal="true" aria-label="Place details">
            <PlaceForm
              place={editing === 'new' ? null : editing}
              onSaved={handleSaved}
              onCancel={() => setEditing(null)}
            />
          </div>
        </div>
      )}
    </main>
  );
}
