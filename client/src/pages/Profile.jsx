import { useEffect, useMemo, useRef, useState } from 'react';
import api, { imageUrl } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import ChangePassword from '../components/ChangePassword';
import './Profile.css';

const MAX_SIZE = 2 * 1024 * 1024; // 2 MB, matches the backend
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

export default function Profile() {
  const { updateUser } = useAuth();
  const fileRef = useRef(null);

  const [form, setForm] = useState({ name: '', email: '', phone: '', homeCity: '' });
  const [savedPhoto, setSavedPhoto] = useState('');
  const [savedEmail, setSavedEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  // Load profile
  useEffect(() => {
    let active = true;
    api
      .get('/users/profile')
      .then(({ data }) => {
        if (!active) return;
        setForm({
          name: data.name || '',
          email: data.email || '',
          phone: data.phone || '',
          homeCity: data.homeCity || '',
        });
        setSavedPhoto(data.profilePhoto || '');
        setSavedEmail(data.email || '');
      })
      .catch((err) =>
        setStatus({ type: 'error', text: err.response?.data?.message || 'Failed to load profile' })
      )
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  // Local preview for a newly chosen photo
  const preview = useMemo(() => (photoFile ? URL.createObjectURL(photoFile) : ''), [photoFile]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!ALLOWED.includes(file.type)) {
      setStatus({ type: 'error', text: 'Only JPG, PNG or WEBP images are allowed' });
      return;
    }
    if (file.size > MAX_SIZE) {
      setStatus({ type: 'error', text: 'Image must be 2 MB or smaller' });
      return;
    }
    setStatus({ type: '', text: '' });
    setPhotoFile(file);
  };

  const handleRemovePhoto = async () => {
    // Only a new, unsaved photo is selected: just discard it
    if (photoFile) {
      setPhotoFile(null);
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    try {
      const { data } = await api.delete('/users/profile/photo');
      setSavedPhoto('');
      updateUser({ profilePhoto: data.profilePhoto });
      setStatus({ type: 'success', text: 'Profile photo removed' });
    } catch (err) {
      setStatus({ type: 'error', text: err.response?.data?.message || 'Could not remove photo' });
    }
  };

  const emailChanged = form.email.trim().toLowerCase() !== savedEmail;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: '', text: '' });

    if (!form.name.trim()) {
      setStatus({ type: 'error', text: 'Name is required' });
      return;
    }

    if (emailChanged && !currentPassword) {
      setStatus({ type: 'error', text: 'Enter your current password to change your email' });
      return;
    }

    const formData = new FormData();
    Object.entries(form).forEach(([key, value]) => formData.append(key, value));
    if (emailChanged) formData.append('currentPassword', currentPassword);
    if (photoFile) formData.append('profilePhoto', photoFile);

    try {
      setSaving(true);
      const { data } = await api.put('/users/profile', formData, {
        // needed if your axios instance defaults to application/json
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSavedPhoto(data.profilePhoto || '');
      setSavedEmail(data.email || '');
      setForm((f) => ({ ...f, email: data.email || '' }));
      setCurrentPassword('');
      setPhotoFile(null);
      if (fileRef.current) fileRef.current.value = '';
      updateUser(data); // refreshes the navbar name and photo
      setStatus({ type: 'success', text: 'Profile updated successfully' });
    } catch (err) {
      setStatus({ type: 'error', text: err.response?.data?.message || 'Update failed' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="profile-page"><p>Loading profile…</p></div>;

  const avatar = preview || imageUrl(savedPhoto);
  const initial = (form.name || '?').trim().charAt(0).toUpperCase();

  return (
    <div className="profile-page">
      <div className="profile-container">
        <h1 className="profile-title">My Profile</h1>
        <p className="profile-subtitle">Manage your personal details</p>

        <form className="profile-card" onSubmit={handleSubmit}>
          {/* Photo */}
          <div className="profile-photo-row">
            {avatar ? (
              <img className="profile-avatar" src={avatar} alt="Profile" />
            ) : (
              <div className="profile-avatar profile-avatar--placeholder">{initial}</div>
            )}

            <div className="profile-photo-actions">
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFile}
                hidden
              />
              <button type="button" className="btn-outline" onClick={() => fileRef.current.click()}>
                {avatar ? 'Change photo' : 'Upload photo'}
              </button>
              {(photoFile || savedPhoto) && (
                <button type="button" className="btn-link" onClick={handleRemovePhoto}>
                  Remove
                </button>
              )}
              <small>JPG, PNG or WEBP, up to 2 MB</small>
            </div>
          </div>

          {/* Fields */}
          <div className="profile-grid">
            <label>
              Full name
              <input name="name" value={form.name} onChange={handleChange} required />
            </label>

            <label>
              Email address
              <input type="email" name="email" value={form.email} onChange={handleChange} required />
              <small>You sign in with this address</small>
            </label>

            {emailChanged && (
              <label>
                Current password
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <small>Needed to change your email address</small>
              </label>
            )}

            <label>
              Phone number <span className="optional">(optional)</span>
              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="+94 77 123 4567"
              />
              <small>Only visible to you and the site administrator</small>
            </label>

            <label>
              Home city
              <input
                name="homeCity"
                value={form.homeCity}
                onChange={handleChange}
                placeholder="Colombo"
              />
            </label>
          </div>

          {status.text && <p className={`profile-status ${status.type}`}>{status.text}</p>}

          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </form>

        <ChangePassword />
      </div>
    </div>
  );
}