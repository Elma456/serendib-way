import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FiX } from 'react-icons/fi';

export default function Modal({ title, onClose, children }) {
  const boxRef = useRef(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  });

  // Escape closes, the page behind stops scrolling, focus returns afterwards
  useEffect(() => {
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    boxRef.current.focus();

    const onKey = (e) => e.key === 'Escape' && closeRef.current();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  return createPortal(
    <div className="cd-modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="cd-modal__box" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={boxRef}>
        <div className="cd-modal__head">
          <h2>{title}</h2>
          <button type="button" className="cd-icon-btn" onClick={onClose} aria-label="Close">
            <FiX />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}
