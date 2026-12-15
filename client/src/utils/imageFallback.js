export const NO_PHOTO = '/images/no-photo.svg';

/**
 * Any picture that fails to load (for example an upload whose file is gone) is
 * replaced by a placeholder. Image errors do not bubble, so they are caught on
 * the way down.
 */
export const installImageFallback = () => {
  document.addEventListener(
    'error',
    (event) => {
      const el = event.target;
      if (el.tagName === 'IMG' && !el.src.endsWith(NO_PHOTO)) el.src = NO_PHOTO;
    },
    true
  );
};
