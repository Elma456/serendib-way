import { lazy, Suspense, useEffect, useState } from 'react';
import { getAllPlaces } from '../api/travel';
import ErrorBoundary from '../components/ErrorBoundary';
import Hero from '../components/Hero';
import Marquee from '../components/Marquee';
import HomeStats from '../components/HomeStats';
import Categories from '../components/Categories';
import PopularDestinations from '../components/PopularDestinations';
import HowItWorks from '../components/HowItWorks';
import CallToAction from '../components/CallToAction';
import ScrollProgress from '../components/ScrollProgress';
import './Home.css';

// the map library is large and sits low on the page, so it arrives afterwards
const HomeMap = lazy(() => import('../components/HomeMap'));

export default function Home() {
  // loaded once and shared by the sections below
  const [places, setPlaces] = useState([]);

  useEffect(() => {
    // the page still works if the server is down: it falls back to the built-in photos
    getAllPlaces()
      .then(setPlaces)
      .catch(() => {});
  }, []);

  return (
    <main className="home">
      <ScrollProgress />
      <Hero places={places} />
      <Marquee places={places} />
      <HomeStats places={places} />
      <Categories places={places} />
      <PopularDestinations places={places} />
      <HowItWorks />
      {/* if the map cannot be loaded, the rest of the page stays */}
      <ErrorBoundary fallback={null}>
        <Suspense fallback={<div style={{ minHeight: 640 }} />}>
          <HomeMap places={places} setPlaces={setPlaces} />
        </Suspense>
      </ErrorBoundary>
      <CallToAction />
    </main>
  );
}
