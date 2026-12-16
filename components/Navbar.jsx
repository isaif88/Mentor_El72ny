'use client';

import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useContestMode } from '../context/ContestModeContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { Button } from './Button.jsx';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

function getInitials(name) {
  if (!name) return 'ME';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function Navbar() {
  const { user, logout } = useAuth();
  const { contestMode } = useContestMode();
  const { isDark, toggleTheme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    router.push('/login');
  };

  const navLinkClass = (href) => {
    const active = pathname === href || (href !== '/' && pathname?.startsWith(href));
    return active
      ? 'px-gutter-sm py-gutter-sm rounded bg-light-surface-container dark:bg-dark-surface-container text-light-primary dark:text-dark-primary border border-light-primary dark:border-dark-primary font-label text-label-md whitespace-nowrap transition-colors duration-state-change'
      : 'px-gutter-sm py-gutter-sm rounded font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-state-change whitespace-nowrap';
  };

  const learnerLinks = [
    { href: '/dashboard', label: 'Learner Dashboard' },
    { href: '/help-requests', label: 'My Requests' },
    { href: '/ask-help', label: 'Ask for Help' },
    { href: '/link-handle', label: 'Verify Handle' },
  ];

  const mentorLinks = [
    { href: '/mentor-requests', label: 'Mentor Workspace' },
  ];

  const adminLinks = [
    { href: '/admin', label: 'Committee' },
  ];

  const guestLinks = [
    { href: '/#how-it-works', label: 'How it works' },
    { href: '/#security', label: 'Security & Contest Mode' },
  ];

  const activeLinks =
    user?.role === 'LEARNER'
      ? learnerLinks
      : user?.role === 'MENTOR'
      ? mentorLinks
      : user?.role === 'ADMIN'
      ? adminLinks
      : guestLinks;

  const roleBadgeLabel =
    user?.role === 'LEARNER'
      ? user.cfVerified
        ? `CF ${user.cfRating || 'Synced'} · Verified`
        : 'Learner'
      : user?.role === 'MENTOR'
      ? 'Verified Mentor'
      : user?.role === 'ADMIN'
      ? 'ICPC Committee'
      : '';

  return (
    <header className="sticky top-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-b border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg transition-colors duration-state-change">
      <div className="max-w-[1440px] mx-auto min-h-[64px] flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm shrink-0">
          <Link href="/" className="flex items-center gap-gutter-sm text-light-on-surface dark:text-dark-on-surface cursor-pointer">
            <span className="w-8 h-8 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-headline text-title-lg" aria-hidden="true">
              M
            </span>
            <span className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
              Mentor El72ny
            </span>
          </Link>
          <span className="hidden sm:inline-block px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm whitespace-nowrap">
            BATU ICPC
          </span>
        </div>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-gutter-xs">
          {activeLinks.map((item) => (
            <Link key={item.href} href={item.href} className={navLinkClass(item.href)}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-gutter-sm shrink-0 min-w-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle Light/Dark Mode"
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="inline-flex items-center gap-gutter-xs px-gutter-sm h-8 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary text-light-on-surface dark:text-dark-on-surface font-label text-label-md transition-colors duration-state-change cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {isDark ? 'light_mode' : 'dark_mode'}
            </span>
            <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
          </button>

          {user && (
            <span
              role="status"
              className={`hidden lg:inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-sm border shrink-0 whitespace-nowrap ${
                contestMode
                  ? 'bg-warning-container text-on-warning-container border-warning'
                  : 'bg-success-container text-on-success-container border-success'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {contestMode ? 'lock_clock' : 'shield'}
              </span>
              <span className="font-label text-label-md whitespace-nowrap">
                {contestMode ? 'Contest Mode: Live' : 'Contest Mode: Off'}
              </span>
            </span>
          )}

          {user ? (
            <div className="hidden md:flex items-center gap-gutter-sm pl-gutter-sm border-l border-light-outline-variant dark:border-dark-outline-variant shrink-0">
              <div className="w-8 h-8 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-label text-label-md shrink-0">
                {getInitials(user.name)}
              </div>
              <div className="flex flex-col leading-tight">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                  {user.cfHandle || user.name}
                </span>
                <span className="font-code text-code-sm text-light-primary dark:text-dark-primary tabular-nums whitespace-nowrap">
                  {roleBadgeLabel}
                </span>
              </div>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                Logout
              </Button>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-gutter-sm">
              <Link href="/login">
                <Button variant="outline" size="sm">Login</Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Get Started</Button>
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="md:hidden inline-flex items-center justify-center w-8 h-8 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {mobileOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden py-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
          <nav aria-label="Mobile" className="flex flex-col gap-gutter-xs">
            {activeLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={navLinkClass(item.href)}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {user ? (
            <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <div className="w-8 h-8 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-label text-label-md">
                  {getInitials(user.name)}
                </div>
                <div className="flex flex-col">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    {user.cfHandle || user.name}
                  </span>
                  <span className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {roleBadgeLabel}
                  </span>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                Logout
              </Button>
            </div>
          ) : (
            <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-gutter-sm">
              <Link href="/login" onClick={() => setMobileOpen(false)} className="flex-1">
                <Button variant="outline" size="sm" className="w-full">Login</Button>
              </Link>
              <Link href="/register" onClick={() => setMobileOpen(false)} className="flex-1">
                <Button size="sm" className="w-full">Get Started</Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
