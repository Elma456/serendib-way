import { Component } from 'react';

/**
 * Keeps a crash in one part of the page from blanking the whole site.
 *   resetKey  when it changes (such as on moving to another page) the part is tried again
 *   fallback  what to show instead; pass null to show nothing
 */
export default class ErrorBoundary extends Component {
  state = { failed: false, resetKey: this.props.resetKey };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  static getDerivedStateFromProps(props, state) {
    if (props.resetKey === state.resetKey) return null;
    return { failed: false, resetKey: props.resetKey };
  }

  render() {
    const { children, fallback } = this.props;
    if (!this.state.failed) return children;
    if (fallback !== undefined) return fallback;

    return (
      <main className="cd-page">
        <div className="cd-wrap" style={{ paddingTop: 64 }}>
          <div className="cd-empty" role="alert">
            <div className="cd-empty__icon">🧭</div>
            <h3>Something went wrong</h3>
            <p>This page could not be shown. Reloading it usually helps.</p>
            <button type="button" className="cd-btn cd-btn--primary" onClick={() => window.location.reload()}>
              Reload the page
            </button>
          </div>
        </div>
      </main>
    );
  }
}
