import { useLayoutEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

// A newly opened page starts at the top. Back and forward keep the browser's position.
export default function ScrollToTop() {
  const { pathname } = useLocation();
  const type = useNavigationType();

  useLayoutEffect(() => {
    if (type !== 'POP') window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    // only a change of page counts, not a change of filters in the address
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return null;
}
