import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { errorText } from '../api/travel';
import AuthShell from '../components/AuthShell';
import './Auth.css';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Please enter a valid email address.');
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: email.trim() });
      setSent(data.message);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell heading="Lost your way?" text="We will email you a link to choose a new password.">
      <span className="auth-eyebrow auth-eyebrow--line">Account</span>
      <h1>Forgot password</h1>

      {sent ? (
        <>
          <p className="auth-sub" role="status">{sent}</p>
          <p className="auth-sub">The link works for 30 minutes. Check your spam folder too.</p>
          <Link to="/login" className="auth-submit">Back to sign in</Link>
        </>
      ) : (
        <>
          <p className="auth-sub">Enter the email address you sign in with.</p>
          {error && <div className="auth-error" role="alert">{error}</div>}

          <form onSubmit={handleSubmit} noValidate>
            <label className="auth-field">
              <span>Email</span>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </label>

            <button className="auth-submit" type="submit" disabled={submitting}>
              {submitting ? 'Sending...' : 'Send the link'}
            </button>
          </form>

          <p className="auth-switch">
            Remembered it? <Link to="/login">Sign in</Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
