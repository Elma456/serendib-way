import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../api/axios';
import { errorText } from '../api/travel';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { plural } from '../utils/travel';
import './Reviews.css';

const MAX_COMMENT = 600;
const WORDS = ['Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

export function Stars({ value }) {
  return (
    <span className="rv-stars" role="img" aria-label={`${value} out of 5 stars`}>
      <span aria-hidden="true">★★★★★</span>
      <span className="rv-stars__fill" style={{ width: `${(value / 5) * 100}%` }} aria-hidden="true">
        ★★★★★
      </span>
    </span>
  );
}

const when = (date) =>
  new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/**
 * Ratings and comments for one destination.
 * onSummary receives { averageRating, numReviews } whenever they are loaded or change.
 */
export default function Reviews({ placeId, onSummary }) {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const [data, setData] = useState(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const userId = user?.id || user?._id;

  const show = (next) => {
    setData(next);
    setRating(next.mine?.rating || 0);
    setComment(next.mine?.comment || '');
    onSummary?.({ averageRating: next.averageRating, numReviews: next.numReviews });
  };

  // reload when the visitor signs in or out, so "your review" is right
  useEffect(() => {
    let current = true;
    api
      .get(`/places/${placeId}/reviews`)
      .then((res) => current && show(res.data))
      .catch((err) => current && setError(errorText(err, 'Could not load reviews')));
    return () => {
      current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeId, userId]);

  const send = async (request, message) => {
    setBusy(true);
    setError('');
    try {
      const res = await request();
      show(res.data);
      toast(message);
    } catch (err) {
      setError(errorText(err, 'That did not work. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    if (!rating) return setError('Choose a rating from 1 to 5 stars');
    return send(
      () => api.put(`/places/${placeId}/reviews`, { rating, comment }),
      data.mine ? 'Your review was updated' : 'Thanks for your review'
    );
  };

  const remove = (review) => {
    const whose = review.mine ? 'your review' : `the review by ${review.author}`;
    if (!window.confirm(`Delete ${whose}?`)) return;
    send(() => api.delete(`/reviews/${review._id}`), 'Review deleted');
  };

  return (
    <section className="rv cd-panel" aria-labelledby="rv-title">
      <div className="rv__head">
        <h2 id="rv-title">Traveller reviews</h2>
        {data?.numReviews > 0 && (
          <p className="rv__summary">
            <b>{data.averageRating.toFixed(1)}</b>
            <Stars value={data.averageRating} />
            <span>{plural(data.numReviews, 'review')}</span>
          </p>
        )}
      </div>

      {error && <p className="cd-alert" role="alert">{error}</p>}

      {!data ? (
        !error && <p className="cd-muted">Loading reviews…</p>
      ) : (
        <>
          {isAuthenticated ? (
            <form className="rv__form" onSubmit={submit}>
              <fieldset className="rv__pick">
                <legend>{data.mine ? 'Your review' : 'Rate this place'}</legend>
                {[1, 2, 3, 4, 5].map((n) => (
                  <label key={n} className={n <= rating ? 'is-on' : ''} title={WORDS[n - 1]}>
                    <input
                      type="radio"
                      name="rating"
                      value={n}
                      checked={rating === n}
                      onChange={() => setRating(n)}
                      aria-label={`${plural(n, 'star')}, ${WORDS[n - 1]}`}
                    />
                    <span aria-hidden="true">★</span>
                  </label>
                ))}
                <em>{rating ? WORDS[rating - 1] : ''}</em>
              </fieldset>
              <textarea
                rows={3}
                maxLength={MAX_COMMENT}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="What should other travellers know? (optional)"
                aria-label="Your comment"
              />
              <button type="submit" className="cd-btn cd-btn--primary" disabled={busy}>
                {busy ? 'Saving…' : data.mine ? 'Update review' : 'Post review'}
              </button>
            </form>
          ) : (
            <p className="rv__guest">
              <Link to="/login" state={{ from: location }}>Sign in</Link> to rate this place.
            </p>
          )}

          {data.reviews.length === 0 ? (
            <p className="cd-muted">No reviews yet. Be the first to share your visit.</p>
          ) : (
            <ul className="rv__list">
              {data.reviews.map((r) => (
                <li key={r._id}>
                  <div className="rv__meta">
                    <b>{r.mine ? 'You' : r.author}</b>
                    <Stars value={r.rating} />
                    <time dateTime={r.updatedAt}>{when(r.updatedAt)}</time>
                    {(r.mine || isAdmin) && (
                      <button type="button" onClick={() => remove(r)} disabled={busy}>
                        Delete
                      </button>
                    )}
                  </div>
                  {r.comment && <p>{r.comment}</p>}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
