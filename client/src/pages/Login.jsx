import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { returnPath } from '../utils/returnPath';
import './Auth.css';

export default function Login() {
  const { login, isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const back = returnPath(location.state);

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={isAdmin ? '/admin' : back} replace />;
  }

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      return setError('Please enter your email and password');
    }
    setError('');
    setSubmitting(true);
    try {
      const user = await login({ email: form.email.trim(), password: form.password });
      navigate(user.role === 'admin' ? '/admin' : back, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <aside className="auth-visual">
        <div className="auth-visual__overlay" />
        <div className="auth-visual__content">
          <span className="auth-eyebrow">Serendib Way · Sri Lanka</span>
          <h2>Welcome back, traveller</h2>
          <p>Sign in to see your wishlist, trips and saved places.</p>
        </div>
      </aside>

      <section className="auth-panel">
        <div className="auth-card">
          <span className="auth-eyebrow auth-eyebrow--line">Sign in</span>
          <h1>Welcome back</h1>
          <p className="auth-sub">Travellers and admins sign in here.</p>

          {error && <div className="auth-error" role="alert">{error}</div>}

          <form onSubmit={handleSubmit} noValidate>
            <label className="auth-field">
              <span>Email</span>
              <input
                type="email"
                name="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                autoComplete="email"
              />
            </label>

            <label className="auth-field">
              <span>Password</span>
              <div className="auth-password">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Your password"
                  value={form.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                />
                <button type="button" onClick={() => setShowPassword((s) => !s)}>
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            <p className="auth-forgot">
              <Link to="/forgot-password">Forgot your password?</Link>
            </p>

            <button className="auth-submit" type="submit" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="auth-switch">
            New here? <Link to="/register" state={location.state}>Create an account</Link>
          </p>
        </div>
      </section>
    </main>
  );
}