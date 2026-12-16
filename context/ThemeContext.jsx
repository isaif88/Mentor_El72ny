'use client';

import { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('el72ny_theme') || localStorage.getItem('darkMode');
      let initial = 'dark';
      if (saved === 'light' || saved === 'false') {
        initial = 'light';
      } else if (saved === 'dark' || saved === 'true') {
        initial = 'dark';
      }
      setTheme(initial);
      document.documentElement.classList.toggle('dark', initial === 'dark');
      document.body.classList.toggle('dark', initial === 'dark');
    } catch (e) {
      document.documentElement.classList.add('dark');
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.classList.toggle('dark', next === 'dark');
    document.body.classList.toggle('dark', next === 'dark');
    try {
      localStorage.setItem('el72ny_theme', next);
      localStorage.setItem('darkMode', String(next === 'dark'));
    } catch (e) {}
  };

  return (
    <ThemeContext.Provider value={{ theme, isDark: theme === 'dark', toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}
