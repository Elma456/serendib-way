import { Link } from 'react-router-dom';
import './Footer.css';

const YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div>
          <Link to="/" className="footer__logo">Serendib Way</Link>
          <p>Discover, save and plan your journey across Sri Lanka.</p>
        </div>

        <ul className="footer__links">
          <li><Link to="/places">Destinations</Link></li>
          <li><Link to="/map">Map</Link></li>
          <li><Link to="/wishlist">Wishlist</Link></li>
          <li><Link to="/trips">My Trips</Link></li>
          <li><Link to="/about">About</Link></li>
        </ul>
      </div>

      <p className="footer__copy">
        © {YEAR} Serendib Way. All rights reserved.
      </p>
    </footer>
  );
}