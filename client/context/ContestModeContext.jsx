'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../lib/api';

const ContestModeContext = createContext(null);

export function ContestModeProvider({ children }) {
  const [contestMode, setContestMode] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchContestMode();
  }, []);

  const fetchContestMode = async () => {
    try {
      const response = await api.get('/settings/contest-mode');
      setContestMode(response.enabled);
    } catch (err) {
    } finally {
      setLoading(false);
    }
  };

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
