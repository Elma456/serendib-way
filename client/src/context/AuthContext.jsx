import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import API from '../api/axios';

const AuthContext = createContext(null);
const TOKEN_KEY = 'token'; // must match the key read in src/api/axios.js
const RETRY_MS = 5000;

const getMessage = (err) =>
  err.response?.data?.message ||
  (err.request ? 'Cannot reach the server. Please try again.' : err.message);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));
  // signed in, but the server could not be asked who that is
  const [offline, setOffline] = useState(false);

  const saveSession = (data) => {
    localStorage.setItem(TOKEN_KEY, data.token);
    setOffline(false);
    setUser(data.user);
    return data.user;
  };

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setOffline(false);
    setUser(null);
  }, []);

  // merge partial changes (e.g. after a profile update) into the current user
  const updateUser = (changes) => {
    setUser((prev) => ({ ...prev, ...changes }));
  };

  // after a password change the server issues a replacement token
  const updateToken = (token) => localStorage.setItem(TOKEN_KEY, token);

  const restore = useCallback(
    () =>
      API.get('/auth/me')
        .then(({ data }) => {
          setUser(data.user);
          setOffline(false);
        })
        .catch((err) => {
          // only a rejected token ends the session, not a server that is down
          if (err.response?.status === 401) logout();
          else setOffline(true);
        })
        .finally(() => setLoading(false)),
    [logout]
  );

  useEffect(() => {
    if (localStorage.getItem(TOKEN_KEY)) restore();
  }, [restore]);

  // keep trying quietly while the server is unreachable
  useEffect(() => {
    if (!offline) return undefined;
    const timer = setInterval(restore, RETRY_MS);
    return () => clearInterval(timer);
  }, [offline, restore]);

  // an expired or revoked token signs out, wherever it is noticed
  useEffect(() => {
    const id = API.interceptors.response.use(undefined, (error) => {
      const sent = error.config?.headers?.Authorization;
      const current = localStorage.getItem(TOKEN_KEY);
      // ignore late replies to requests made with an older token
      if (error.response?.status === 401 && current && sent === `Bearer ${current}`) logout();
      return Promise.reject(error);
    });
    return () => API.interceptors.response.eject(id);
  }, [logout]);

  const post = async (path, form) => {
    try {
      const { data } = await API.post(path, form);
      return saveSession(data);
    } catch (err) {
      throw new Error(getMessage(err));
    }
  };

  const value = {
    user,
    loading,
    offline,
    retry: restore,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    register: (form) => post('/auth/register', form),
    login: (form) => post('/auth/login', form),
    logout,
    updateUser,
    updateToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
