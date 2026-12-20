'use client';

import Link from 'next/link';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

function getInitials(name) {
  if (!name) return 'ME';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function DashboardTopbar() {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-30 h-16 bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur border-b border-light-outline-variant dark:border-dark-outline-variant px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary font-label text-label-sm transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          <span className="hidden sm:inline">Home</span>
        </Link>
        {user?.role !== 'ADMIN' && (
          <div className="hidden md:flex items-center gap-2 text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <Link href="/problemset" className="px-2.5 py-1 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors">
              Problemset
            </Link>
            <Link href="/contests" className="px-2.5 py-1 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors">
              Contests
            </Link>
            <Link href="/code-visualization" className="px-2.5 py-1 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors">
              Visualizer
            </Link>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {user?.role === 'LEARNER' && (
          <Link
            href="/ask-help"
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-90 transition-opacity"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            <span>Ask for Help</span>
          </Link>
        )}

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle Light/Dark Mode"
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="w-9 h-9 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary flex items-center justify-center text-light-on-surface dark:text-dark-on-surface transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">
            {isDark ? 'light_mode' : 'dark_mode'}
          </span>
        </button>

        {user && (
          user.role === 'ADMIN' ? (
            <div className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
              <div className="w-7 h-7 rounded-full overflow-hidden bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-label text-label-sm">
                {getInitials(user.name)}
              </div>
              <div className="hidden sm:flex items-center gap-1.5 text-left">
                <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface leading-tight">
                  {user.name}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary font-code text-[10px] font-semibold uppercase leading-tight">
                  {user.role}
                </span>
              </div>
            </div>
          ) : (
            <Link
              href="/profile"
              className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors"
            >
              <div className="w-7 h-7 rounded-full overflow-hidden bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-label text-label-sm">
                {user.avatar ? (
                  <img src={user.avatar} alt={user.name || 'Avatar'} className="w-full h-full object-cover" />
                ) : (
                  getInitials(user.name)
                )}
              </div>
              <div className="hidden sm:flex items-center gap-1.5 text-left">
                <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface leading-tight">
                  {user.name}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary font-code text-[10px] font-semibold uppercase leading-tight">
                  {user.role}
                </span>
              </div>
            </Link>
          )
        )}
      </div>
    </header>
  );
}
