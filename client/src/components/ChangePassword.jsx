import { useState } from 'react';
import api from '../api/axios';
import { errorText } from '../api/travel';
import { useAuth } from '../context/AuthContext';

const EMPTY = { currentPassword: '', newPassword: '', confirm: '' };

// Password section of the profile page (styled by Profile.css)
export default function ChangePassword() {
  const { updateToken } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  const fail = (text) => setStatus({ type: 'error', text });

  const submit = async (e) => {
    e.preventDefault();
    setStatus({ type: '', text: '' });
    if (!form.currentPassword) return fail('Enter your current password');
    if (form.newPassword.length < 6) return fail('The new password must be at least 6 characters');
    if (form.newPassword !== form.confirm) return fail('The new passwords do not match');

    setBusy(true);
    try {
      const { data } = await api.put('/users/profile/password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      updateToken(data.token); // older sessions are signed out, this one continues
      setForm(EMPTY);
      setStatus({ type: 'success', text: 'Password changed. Other devices have been signed out.' });
    } catch (err) {
      fail(errorText(err, 'Could not change the password'));
    } finally {
      setBusy(false);
    }
  };

  const field = (name, label, autoComplete) => (
    <label>
      {label}
      <input type="password" name={name} value={form[name]} onChange={set} autoComplete={autoComplete} />
    </label>
  );

  return (
    <form className="profile-card profile-card--second" onSubmit={submit} noValidate>
      <h2>Change password</h2>
      <div className="profile-grid">
        {field('currentPassword', 'Current password', 'current-password')}
        <span aria-hidden="true" />
        {field('newPassword', 'New password', 'new-password')}
        {field('confirm', 'Repeat new password', 'new-password')}
      </div>

      {status.text && (
        <p className={`profile-status ${status.type}`} role="status">
          {status.text}
        </p>
      )}

      <button type="submit" className="btn-primary" disabled={busy}>
        {busy ? 'Saving…' : 'Change password'}
      </button>
    </form>
  );
}
