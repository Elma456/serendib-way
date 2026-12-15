import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { FiMenu, FiX } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { imageUrl } from '../api/axios';
import './Navbar.css';

const links = [
  { to: '/', label: 'Home' },
  { to: '/places', label: 'Destinations' },
  { to: '/map', label: 'Map' },
  { to: '/wishlist', label: 'Wishlist' },
  { to: '/trips', label: 'My Trips' },
  { to: '/about', label: 'About' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, isAuthenticated, isAdmin, loading, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const close = () => setOpen(false);

  const handleLogout = () => {
    logout();
    close();
    navigate('/');
  };

  return (
    <header className={`navbar ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="container navbar__inner">
        <Link to="/" className="navbar__logo" onClick={close}>
          <span className="navbar__mark" aria-hidden="true" />
          <span>
            <b>Serendib Way</b> 
            <small>Sri Lanka</small>
          </span>
        </Link>

        <nav className={`navbar__menu ${open ? 'is-open' : ''}`}>
          <ul>
            {links.map(({ to, label }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={to === '/'}
                  className={({ isActive }) => (isActive ? 'active' : '')}
                  onClick={close}
                >
                  {label}
                </NavLink>
              </li>
            ))}

            {isAdmin && (
              <li>
                <NavLink
                  to="/admin"
                  className={({ isActive }) => (isActive ? 'active' : '')}
                  onClick={close}
                >
                  Dashboard
                </NavLink>
              </li>
            )}
          </ul>

          <div className="navbar__auth">
            {loading ? null : isAuthenticated ? (
              <>
                <Link to="/profile" className="navbar__login" onClick={close}>
                  <span className="nav-user">
                    {user.profilePhoto && (
                      <img
                        className="nav-avatar"
                        src={imageUrl(user.profilePhoto)}
                        alt=""
                      />
                    )}
                    Hi, {user.name?.split(' ')[0]}
                  </span>
                </Link>
                <button type="button" className="btn btn--sm" onClick={handleLogout}>
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="navbar__login" onClick={close}>Login</Link>
                <Link to="/register" className="btn btn--sm" onClick={close}>Sign up</Link>
              </>
            )}
          </div>
        </nav>

        <button className="navbar__toggle" onClick={() => setOpen(!open)} aria-label="Toggle menu">
          {open ? <FiX size={22} /> : <FiMenu size={22} />}
        </button>
      </div>
    </header>
  );
}