'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const storedToken = localStorage.getItem('token');
        const storedUser = localStorage.getItem('user');
        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));

          // Fetch fresh data from /auth/me to get profile data
          try {
            const meData = await api.get('/auth/me');
            const mergedUser = {
              ...meData.user,
              ...(meData.profile || {}),
            };
            localStorage.setItem('user', JSON.stringify(mergedUser));
            setUser(mergedUser);
          } catch (e) {
            // If /auth/me fails, keep using stored user
            console.error('Failed to fetch /auth/me:', e);
          }
        }
      } catch (e) {
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  // TODO: Replace localStorage with httpOnly cookie for token storage (pending implementation)

  const login = (userData, tokenData) => {
    try {
      localStorage.setItem('token', tokenData);
      // Merge profile data into user object for easier access
      const mergedUser = {
        ...userData.user,
        ...(userData.profile || {}),
      };
      localStorage.setItem('user', JSON.stringify(mergedUser));
      setToken(tokenData);
      setUser(mergedUser);
    } catch (e) {
    }
  };

  const logout = () => {
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    } catch (e) {
    }
    setToken(null);
    setUser(null);
  };

  const updateUser = (userData) => {
    try {
      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);
    } catch (e) {
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
