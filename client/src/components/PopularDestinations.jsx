import { Link } from 'react-router-dom';
import Reveal from './Reveal';
import DestinationCard from './DestinationCard';
import { homeCards } from '../utils/homeCards';
import './PopularDestinations.css';

export default function PopularDestinations({ places }) {
  return (
    <section className="section popular">
      <div className="container">
        <Reveal from="left">
          <div className="popular__head">
            <div>
              <div className="tag">Where to go</div>
              <h2 className="section-title">Popular Destinations</h2>
              <p className="section-sub">
                Beaches, mountains, wildlife parks and ancient cities, all within
                a few hours of each other.
              </p>
            </div>
            <Link to="/places" className="btn-outline">All Destinations</Link>
          </div>
        </Reveal>

        <div className="popular__grid">
          {/* keyed by position, so cards do not animate in again when the real ones arrive */}
          {homeCards(places, 6).map((card, i) => (
            <Reveal key={i} delay={(i % 3) * 140}>
              <DestinationCard place={card} to={card.to} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
