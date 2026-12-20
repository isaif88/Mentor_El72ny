'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';

const AuthContext = createContext(null);

function mergeUserAndProfile(baseUser, profile) {
  if (!baseUser) return null;
  const merged = {
    ...(profile || {}),
    ...baseUser,
  };
  if (profile) {

    merged.profileId = profile.id ?? merged.profileId;
    merged.id = baseUser.id;
    merged.role = baseUser.role;
    if (profile.cfHandle !== undefined) merged.cfHandle = profile.cfHandle;
    if (profile.cfVerified !== undefined) merged.cfVerified = profile.cfVerified;
    if (profile.cfRating !== undefined) merged.cfRating = profile.cfRating;
    if (profile.preferredLanguage !== undefined) merged.preferredLanguage = profile.preferredLanguage;
    if (profile.goal !== undefined) merged.goal = profile.goal;
    if (profile.level !== undefined) merged.level = profile.level;
    if (profile.status !== undefined) merged.mentorStatus = profile.status;
    if (profile.isAcceptingRequests !== undefined) merged.isAcceptingRequests = profile.isAcceptingRequests;
    if (profile.maxCapacity !== undefined) merged.maxCapacity = profile.maxCapacity;
    if (profile.averageRating !== undefined) merged.averageRating = profile.averageRating;
    if (profile.ratingsCount !== undefined) merged.ratingsCount = profile.ratingsCount;
  }
  return merged;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const storedToken = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!storedToken) return null;
    const meData = await api.get('/auth/me');
    const mergedUser = mergeUserAndProfile(meData.user, meData.profile);
    if (mergedUser) {
      localStorage.setItem('user', JSON.stringify(mergedUser));
      setUser(mergedUser);
    }
    return mergedUser;
  }, []);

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

          try {
            await refreshUser();
          } catch (e) {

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
      const currentUser = localStorage.getItem('user');
      if (!currentToken) {
        localStorage.removeItem('user');
        setToken(null);
        setUser(null);
        return;
      }
      setToken(currentToken);
      if (currentUser) {
        try {
          setUser(JSON.parse(currentUser));
        } catch {
        }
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
          refreshUser().catch(() => {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            setToken(null);
            setUser(null);
          });
        }
      }
    };

    const handleStorage = (event) => {
      if (event.key === 'token' || event.key === 'user') {
        syncSession();
      }
    };

    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('storage', handleStorage);
    };
  }, [refreshUser]);

  const login = (userData, tokenData) => {
    try {
      localStorage.setItem('token', tokenData);
      const baseUser = userData?.user ?? userData ?? {};
      const mergedUser = mergeUserAndProfile(baseUser, userData?.profile);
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
    <AuthContext.Provider value={{ user, token, loading, login, logout, updateUser, refreshUser }}>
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
