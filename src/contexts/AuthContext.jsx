import React, { createContext, useContext, useState, useEffect } from 'react';
import { TOKEN_KEY } from '../config/api';

const AuthContext = createContext(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const normalizeUser = (userData = {}) => {
    const fallbackEmail = userData.email || '';
    const fallbackName = fallbackEmail ? fallbackEmail.split('@')[0] : 'User';
    return {
      id: userData.id || userData._id || '1',
      name: userData.name || fallbackName,
      email: fallbackEmail,
      avatar:
        userData.avatar ||
        'https://images.pexels.com/photos/91227/pexels-photo-91227.jpeg?auto=compress&cs=tinysrgb&w=400',
      memberSince: userData.memberSince || userData.signupTime || userData.createdAt || new Date().toISOString(),
      createdAt: userData.createdAt || userData.signupTime || new Date().toISOString(),
    };
  };

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    // Users saved by the old version have no login token: ask them to log in again.
    if (storedUser && !localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem('user');
    } else if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        setUser(normalizeUser(parsedUser));
      } catch (error) {
        localStorage.removeItem('user');
      }
    }
    setIsLoading(false);
  }, []);

  // ✅ Login — saves real user and login token from backend
  const login = async (email, userData, token) => {
    setIsLoading(true);
    try {
      const resolvedUser = normalizeUser(userData || { email });
      localStorage.setItem(TOKEN_KEY, token);
      setUser(resolvedUser);
      localStorage.setItem('user', JSON.stringify(resolvedUser));
      return true;
    } catch (error) {
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // ✅ Signup — now accepts real user data from backend and auto logs in
  const signup = async (name, email, userData, token) => {
    setIsLoading(true);
    try {
      const resolvedUser = normalizeUser(userData || { name, email });
      localStorage.setItem(TOKEN_KEY, token);
      setUser(resolvedUser);
      localStorage.setItem('user', JSON.stringify(resolvedUser));
      return true;
    } catch (error) {
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem(TOKEN_KEY);
  };

  const updateProfile = (updates = {}) => {
    setUser((prevUser) => {
      if (!prevUser) return prevUser;
      const updatedUser = normalizeUser({ ...prevUser, ...updates });
      localStorage.setItem('user', JSON.stringify(updatedUser));
      return updatedUser;
    });
  };

  return (
    <AuthContext.Provider value={{ user, login, signup, logout, updateProfile, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};