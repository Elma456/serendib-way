import { useAuth } from '../context/AuthContext';

// Shown on private pages while the server cannot be reached
export default function Offline() {
  const { retry } = useAuth();

  return (
    <main className="cd-page">
      <div className="cd-wrap" style={{ paddingTop: 64 }}>
        <div className="cd-empty" role="alert">
          <div className="cd-empty__icon">📡</div>
          <h3>Cannot reach the server</h3>
          <p>You are still signed in. This page will appear as soon as the connection is back.</p>
          <button type="button" className="cd-btn cd-btn--primary" onClick={retry}>
            Try again
          </button>
        </div>
      </div>
    </main>
  );
}
