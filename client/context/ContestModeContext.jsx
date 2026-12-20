'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';

const ContestModeContext = createContext(null);

export function ContestModeProvider({ children }) {
  const [contestMode, setContestMode] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchContestMode = useCallback(async () => {
    try {
      const response = await api.get('/settings/contest-mode');
      setContestMode(Boolean(response.enabled));
    } catch (err) {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchContestMode();
    const handleFocus = () => fetchContestMode();
    window.addEventListener('focus', handleFocus);
    const interval = setInterval(fetchContestMode, 30000);
    return () => {
      window.removeEventListener('focus', handleFocus);
      clearInterval(interval);
    };
  }, [fetchContestMode]);

  return (
    <ContestModeContext.Provider value={{ contestMode, loading, refresh: fetchContestMode }}>
      {children}
    </ContestModeContext.Provider>
  );
}

export function useContestMode() {
  const context = useContext(ContestModeContext);
  if (!context) {
    throw new Error('useContestMode must be used within ContestModeProvider');
  }
  return context;
}
