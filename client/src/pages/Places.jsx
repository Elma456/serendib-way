import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { FiMap } from 'react-icons/fi';
import api from '../api/axios';
import PageHero from '../components/PageHero';
import PlaceCard from '../components/PlaceCard';
import useDebounce from '../hooks/useDebounce';
import useWishlistToggle from '../hooks/useWishlistToggle';
import './Places.css';

const LIMIT = 12;

// Start afresh whenever the address changes, so the filters always match it
export default function Places() {
  const { search } = useLocation();
  return <Destinations key={search} />;
}

function Destinations() {
  // the home page links here with ?search= or ?category=
  const [params, setParams] = useSearchParams();
  const [options, setOptions] = useState({ categories: [], regions: [] });
  const [search, setSearch] = useState(() => params.get('search') || '');
  const [category, setCategory] = useState(() => params.get('category') || 'all');
  const [region, setRegion] = useState('all');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(search, 400);
  const toggleSave = useWishlistToggle();

  // a change of filters goes back to page 1
  const filters = JSON.stringify([debouncedSearch, category, region, sort]);
  const [pagedFilters, setPagedFilters] = useState(filters);
  if (filters !== pagedFilters) {
    setPagedFilters(filters);
    setPage(1);
  }

  // loading until the answer to exactly this request has arrived
  const request = JSON.stringify([filters, page]);
  const [result, setResult] = useState({ request: '', places: [], pages: 1, total: 0, error: '' });
  const loading = result.request !== request;
  const { places, pages, total } = result;
  const error = loading ? '' : result.error;

  // dropdown options
  useEffect(() => {
    api
      .get('/places/filters')
      .then(({ data }) => setOptions({ categories: data.categories, regions: data.regions }))
      .catch(() => {});
  }, []);

  // fetch places
  useEffect(() => {
    const controller = new AbortController();

    api
      .get('/places', {
        signal: controller.signal,
        params: { search: debouncedSearch, category, region, sort, page, limit: LIMIT },
      })
      .then(({ data }) =>
        setResult({ request, places: data.places, pages: data.pages, total: data.total, error: '' })
      )
      .catch((err) => {
        if (err.code === 'ERR_CANCELED') return;
        const message = err.response?.data?.message || 'Could not load destinations.';
        setResult((prev) => ({ ...prev, request, error: message }));
      });

    return () => controller.abort();
  }, [request, debouncedSearch, category, region, sort, page]);

  const setSaved = (id, isSaved) =>
    setResult((prev) => ({
      ...prev,
      places: prev.places.map((p) => (p._id === id ? { ...p, isSaved } : p)),
    }));

  const clearFilters = () => {
    setSearch('');
    setCategory('all');
    setRegion('all');
    setSort('newest');
    if (params.toString()) setParams({}, { replace: true });
  };

  const hasFilters = search || category !== 'all' || region !== 'all' || sort !== 'newest';

  return (
    <main className="cd-page">
      <PageHero
        eyebrow="Where to go"
        title="Destinations"
        subtitle="Discover places to visit across Sri Lanka. Tap the heart to pin one on your wishlist map."
      >
        <Link to="/map" className="cd-btn cd-btn--primary">
          <FiMap /> Browse on the map
        </Link>
        <Link to="/wishlist" className="cd-btn cd-btn--glass">
          My wishlist
        </Link>
      </PageHero>

      <div className="cd-wrap">
        <div className="filters cd-panel">
          <input
            type="search"
            className="filters__search"
            placeholder="Search by name or keyword…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">All categories</option>
            {options.categories.map((c) => (
              <option key={c} value={c}>
                {c.charAt(0).toUpperCase() + c.slice(1)}
              </option>
            ))}
          </select>

          <select value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="all">All regions</option>
            {options.regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="newest">Newest</option>
            <option value="name">Name (A–Z)</option>
            <option value="-name">Name (Z–A)</option>
            <option value="rating">Top rated</option>
          </select>

          {hasFilters && (
            <button type="button" className="filters__clear" onClick={clearFilters}>
              Clear
            </button>
          )}
        </div>

        {!loading && !error && (
          <p className="places__count">
            {total} {total === 1 ? 'place' : 'places'} found
          </p>
        )}

        {error && <div className="state state--error">{error}</div>}

        {loading ? (
          <div className="grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton" />
            ))}
          </div>
        ) : (
          !error &&
          (places.length === 0 ? (
            <div className="state">No places match your search.</div>
          ) : (
            <div className="grid">
              {places.map((p) => (
                <PlaceCard key={p._id} place={p} onToggleSave={(pl) => toggleSave(pl, setSaved)} />
              ))}
            </div>
          ))
        )}

        {pages > 1 && (
          <div className="pagination">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              ← Prev
            </button>
            <span>
              Page {page} of {pages}
            </span>
            <button disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
              Next →
            </button>
          </div>
        )}
      </div>
    </main>
  );
}