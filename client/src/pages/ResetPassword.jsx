import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../api/axios';
import { errorText } from '../api/travel';
import AuthShell from '../components/AuthShell';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

// Opened from the emailed link: /reset-password#token=...
export default function ResetPassword() {
  const { hash } = useLocation();
  const token = new URLSearchParams(hash.slice(1)).get('token');
  const { logout } = useAuth();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (password !== confirm) return setError('Passwords do not match.');
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/reset-password', { token, password });
      logout(); // the old session is no longer accepted
      setDone(data.message);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSubmitting(false);
    }
  };

  let content;
  if (done) {
    content = (
      <>
        <p className="auth-sub" role="status">{done}</p>
        <Link to="/login" className="auth-submit">Sign in</Link>
      </>
    );
  } else if (!token) {
    content = (
      <>
        <p className="auth-sub">
          This page only works from the link in a password reset email. Open the whole link, or ask
          for a new one.
        </p>
        <Link to="/forgot-password" className="auth-submit">Ask for a new link</Link>
      </>
    );
  } else {
    content = (
      <>
        <p className="auth-sub">Use at least 6 characters.</p>
        {error && (
          <div className="auth-error" role="alert">
            {error} <Link to="/forgot-password">Ask for a new link</Link>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <label className="auth-field">
            <span>New password</span>
            <div className="auth-password">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                maxLength={128}
              />
              <button type="button" onClick={() => setShowPassword((s) => !s)}>
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </label>

          <label className="auth-field">
            <span>Confirm new password</span>
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              maxLength={128}
            />
          </label>

          <button className="auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Change password'}
          </button>
        </form>
      </>
    );
  }

  return (
    <AuthShell heading="Back on the trail" text="Choose a new password and carry on planning.">
      <span className="auth-eyebrow auth-eyebrow--line">Account</span>
      <h1>New password</h1>
      {content}
    </AuthShell>
  );
}
