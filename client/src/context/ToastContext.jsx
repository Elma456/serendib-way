import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiAlertCircle, FiCheckCircle, FiX } from 'react-icons/fi';

const ToastContext = createContext(() => {});

/**
 * const toast = useToast();
 * toast('Saved', { link: { to: '/wishlist', label: 'View on map' }, type: 'error' });
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const toast = useCallback(
    (message, { link, type = 'success' } = {}) => {
      const id = ++nextId.current;
      // keep the stack short: only the three newest
      setToasts((list) => [...list.slice(-2), { id, message, link, type }]);
      setTimeout(() => dismiss(id), 5000);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="cd-toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`cd-toast cd-toast--${t.type}`}>
            {t.type === 'error' ? <FiAlertCircle /> : <FiCheckCircle />}
            <span>{t.message}</span>
            {t.link && (
              <Link to={t.link.to} onClick={() => dismiss(t.id)}>
                {t.link.label}
              </Link>
            )}
            <button type="button" aria-label="Dismiss" onClick={() => dismiss(t.id)}>
              <FiX />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
