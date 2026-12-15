import { Link } from 'react-router-dom';
import PageHero from '../components/PageHero';

export default function NotFound() {
  return (
    <main className="cd-page">
      <PageHero
        eyebrow="Error 404"
        title="This road leads nowhere"
        subtitle="The page you asked for does not exist or has moved."
      >
        <Link to="/" className="cd-btn cd-btn--primary">Back to the home page</Link>
        <Link to="/places" className="cd-btn cd-btn--glass">Browse destinations</Link>
      </PageHero>
    </main>
  );
}
