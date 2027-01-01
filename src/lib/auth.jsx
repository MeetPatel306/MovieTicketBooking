import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Navigate, useLocation } from 'react-router';
import { api } from './api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

function readSession() {
  try {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user'));
    return token && user ? { token, user } : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);

  const save = useCallback((next) => {
    if (next) {
      localStorage.setItem('token', next.token);
      localStorage.setItem('user', JSON.stringify(next.user));
    } else {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
    setSession(next);
  }, []);

  const token = session?.token;
  // For calls that need a logged-in user. An expired login logs out, and the page asks to log in again.
  const authed = useCallback(
    async (path, options) => {
      try {
        return await api(path, { ...options, token });
      } catch (error) {
        if (error.status === 401) save(null);
        throw error;
      }
    },
    [token, save]
  );

  const value = useMemo(() => ({ user: session?.user, save, authed }), [session, save, authed]);
  return <AuthContext value={value}>{children}</AuthContext>;
}

// Only ever return to a page of this site, never to an address someone put in a link.
export const safeNext = (next) => (next && /^\/(?![/\\])/.test(next) ? next : '/');

export function RequireLogin({ children }) {
  const { user } = useAuth();
  const { pathname, search } = useLocation();
  return user ? children : <Navigate to={`/login?next=${encodeURIComponent(pathname + search)}`} replace />;
}
