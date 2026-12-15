import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api'),
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Backend origin, derived from baseURL (".../api" -> "...")
const FILES_ORIGIN = API.defaults.baseURL.replace(/\/api\/?$/, '');

/**
 * Handles all three image styles:
 *  - full URL            -> used as is
 *  - /images/...         -> frontend public folder (your hero/places photos)
 *  - /uploads/...        -> served by the backend (admin uploads)
 */
export const imageUrl = (path) => {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  if (path.startsWith('/images')) return path;
  return `${FILES_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
};

export default API;