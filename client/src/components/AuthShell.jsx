// The two-column layout of the account pages: a photo beside a card
export default function AuthShell({ heading, text, children }) {
  return (
    <main className="auth-page">
      <aside className="auth-visual">
        <div className="auth-visual__overlay" />
        <div className="auth-visual__content">
          <span className="auth-eyebrow">Serendib Trails · Sri Lanka</span>
          <h2>{heading}</h2>
          <p>{text}</p>
        </div>
      </aside>

      <section className="auth-panel">
        <div className="auth-card">{children}</div>
      </section>
    </main>
  );
}
