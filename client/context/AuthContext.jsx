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
        if (storedToken) {
          setToken(storedToken);
          if (storedUser) {
            const parsedUser = JSON.parse(storedUser);
            if (parsedUser?.id && parsedUser?.role) {
              setUser(parsedUser);
            }
          }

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
            // If token is invalid or user no longer exists, clear stale session cleanly
            if (
              e?.code === 'UNAUTHENTICATED' ||
              e?.code === 'NOT_FOUND' ||
              !storedUser ||
              !JSON.parse(storedUser)?.role
            ) {
              localStorage.removeItem('token');
              localStorage.removeItem('user');
              setToken(null);
              setUser(null);
            }
          }
        }
      } catch (e) {
      } finally {
        setLoading(false);
      }
    };

    initAuth();

    const syncSession = () => {
      const currentToken = localStorage.getItem('token');
      if (!currentToken) {
        localStorage.removeItem('user');
        setToken(null);
        setUser(null);
      }
    };

    const handlePageShow = (event) => {
      if (event.persisted) {
        const currentToken = localStorage.getItem('token');
        if (!currentToken) {
          localStorage.removeItem('user');
          setToken(null);
          setUser(null);
        } else {
          api.get('/auth/me').catch(() => {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            setToken(null);
            setUser(null);
          });
        }
      }
    };

    const handleStorage = (event) => {
      if (event.key === 'token' && !event.newValue) {
        syncSession();
      }
    };

    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  // TODO: Replace localStorage with httpOnly cookie for token storage (pending implementation)

  const login = (userData, tokenData) => {
    try {
      localStorage.setItem('token', tokenData);
      const baseUser = userData?.user ?? userData ?? {};
      const mergedUser = {
        ...baseUser,
        ...(userData?.profile || {}),
      };
      localStorage.setItem('user', JSON.stringify(mergedUser));
      setToken(tokenData);
      setUser(mergedUser);
    } catch (e) {
    }
  };

  const logout = () => {
    try {
      if (localStorage.getItem('token')) {
        api.post('/auth/logout').catch(() => {});
      }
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
