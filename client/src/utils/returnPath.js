/**
 * Where to go after signing in: back to the page that asked for it, filters and
 * all, or home. `state` is the router state of the sign-in page.
 */
export const returnPath = (state) => {
  const from = state?.from;
  return from?.pathname ? `${from.pathname}${from.search || ''}${from.hash || ''}` : '/';
};
