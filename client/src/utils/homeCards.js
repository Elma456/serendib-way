import { imageUrl } from '../api/axios';
import { destinations } from '../data/destinations';
import { NO_PHOTO } from './imageFallback';
import { categoryMeta, featuredPlaces, placePath } from './travel';

/**
 * Destination cards for the home page, taken from the database so that the
 * admin's changes show. The built-in ones stand in until it has loaded, or if
 * the server is down.
 */
export const homeCards = (places, count, skip = []) => {
  if (!places.length) {
    return destinations
      .filter((d) => !skip.includes(d.name))
      .slice(0, count)
      .map((d) => ({ ...d, to: placePath(d, places) }));
  }

  return featuredPlaces(places, count, skip).map((p) => ({
    id: p._id,
    name: p.name,
    region: p.region,
    category: categoryMeta(p.category).label,
    image: imageUrl(p.images?.[0]) || NO_PHOTO,
    to: `/places/${p._id}`,
  }));
};
