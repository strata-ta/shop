import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On app start, if a token exists, ask the backend who it belongs to
  useEffect(() => {
    const restore = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await api.get('/api/auth/me');
        setUser(res.data.user);
      } catch {
        // Token invalid or expired — clear it
        localStorage.removeItem('token');
      } finally {
        setLoading(false);
      }
    };
    restore();
  }, []);

  const notifyCart = () => window.dispatchEvent(new Event('cart-refresh'));

  const login = async (email, password) => {
    const res = await api.post('/api/auth/login', { email, password });
    localStorage.setItem('token', res.data.token);
    setUser(res.data.user);
    notifyCart(); // cart merged server-side — refetch the combined list
    return res.data.user;
  };

  const register = async (firstName, lastName, email, password) => {
    const res = await api.post('/api/auth/register', {
      firstName,
      lastName,
      email,
      password,
    });
    localStorage.setItem('token', res.data.token);
    setUser(res.data.user);
    notifyCart();
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    notifyCart(); // next cart requests use the guest session key again
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
