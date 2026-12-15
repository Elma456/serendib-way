import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { returnPath } from '../utils/returnPath';
import './Auth.css';

const REDIRECT_SECONDS = 3;

export default function Register() {
  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const back = returnPath(location.state);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [countdown, setCountdown] = useState(REDIRECT_SECONDS);

  // After a successful registration, count down and then move on
  useEffect(() => {
    if (!success) return;
    if (countdown <= 0) {
      navigate(back, { replace: true });
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [success, countdown, navigate, back]);

  // Already logged in (but not just registered): nothing to do here
  if (isAuthenticated && !success) return <Navigate to={back} replace />;

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  };

  const validate = () => {
    if (!form.name.trim()) return 'Please enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return 'Please enter a valid email address.';
    if (form.password.length < 6) return 'Password must be at least 6 characters.';
    if (form.password !== form.confirmPassword) return 'Passwords do not match.';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccess('');

    const problem = validate();
    if (problem) return setError(problem);

    setError('');
    setSubmitting(true);
    try {
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      setSuccess(`Registration successful! Welcome, ${user.name.split(' ')[0]}.`);
      setCountdown(REDIRECT_SECONDS);
    } catch (err) {
      setError(`Registration failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <aside className="auth-visual">
        <div className="auth-visual__overlay" />
        <div className="auth-visual__content">
          <span className="auth-eyebrow">Serendib Trails · Sri Lanka</span>
          <h2>Your island adventure starts here</h2>
          <p>
            Create a free account to save your favourite places, build trips and
            plan every stop across Sri Lanka.
          </p>
        </div>
      </aside>

      <section className="auth-panel">
        <div className="auth-card">
          {success ? (
            <div className="auth-success-screen" role="status">
              <div className="auth-success-icon">✓</div>
              <h1>You're all set!</h1>
              <p className="auth-sub">{success}</p>
              <p className="auth-redirect">
                Taking you {back === '/' ? 'to the home page' : 'back'} in {countdown}s...
              </p>
              <button
                className="auth-submit"
                type="button"
                onClick={() => navigate(back, { replace: true })}
              >
                Continue now
              </button>
            </div>
          ) : (
            <>
              <span className="auth-eyebrow auth-eyebrow--line">Join us</span>
              <h1>Create your account</h1>
              <p className="auth-sub">It only takes a minute.</p>

              {error && (
                <div className="auth-alert auth-alert--error" role="alert">
                  <span className="auth-alert__icon">!</span>
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <label className="auth-field">
                  <span>Full name</span>
                  <input type="text" name="name" placeholder="Nimal Perera"
                    value={form.name} onChange={handleChange} autoComplete="name" />
                </label>

                <label className="auth-field">
                  <span>Email</span>
                  <input type="email" name="email" placeholder="you@example.com"
                    value={form.email} onChange={handleChange} autoComplete="email" />
                </label>

                <label className="auth-field">
                  <span>Phone <em>(optional)</em></span>
                  <input type="tel" name="phone" placeholder="077 123 4567"
                    value={form.phone} onChange={handleChange} autoComplete="tel" />
                </label>

                <label className="auth-field">
                  <span>Password</span>
                  <div className="auth-password">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      placeholder="At least 6 characters"
                      value={form.password}
                      onChange={handleChange}
                      autoComplete="new-password"
                    />
                    <button type="button" onClick={() => setShowPassword((s) => !s)}>
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </label>

                <label className="auth-field">
                  <span>Confirm password</span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    placeholder="Re-enter your password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    autoComplete="new-password"
                  />
                </label>

                <button className="auth-submit" type="submit" disabled={submitting}>
                  {submitting ? 'Creating account...' : 'Create account'}
                </button>
              </form>

              <p className="auth-switch">
                Already have an account? <Link to="/login" state={location.state}>Sign in</Link>
              </p>
            </>
          )}
        </div>
      </section>
    </main>
  );
}