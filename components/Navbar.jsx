'use client';

import { useState, useRef, useEffect } from 'react';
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
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    setProfileOpen(false);
    router.push('/login');
  };

  const navLinkClass = (href) => {
    const active = pathname === href || (href !== '/' && pathname?.startsWith(href));
    return active
      ? 'px-gutter-sm py-gutter-sm rounded bg-light-surface-container dark:bg-dark-surface-container text-light-primary dark:text-dark-primary border border-light-primary dark:border-dark-primary font-label text-label-md whitespace-nowrap transition-colors duration-state-change'
      : 'px-gutter-sm py-gutter-sm rounded font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-state-change whitespace-nowrap';
  };

  const learnerLinks = [
    { href: '/help-requests', label: 'My Requests' },
    { href: '/assessment', label: 'Become Mentor' },
    { href: '/code-review', label: 'Code Review' },
    { href: '/code-visualization', label: 'Code Visualization' },
  ];

  const codeforcesLinks = [
    { href: 'https://codeforces.com/', label: 'Home', external: true },
    { href: 'https://codeforces.com/contests', label: 'Contests', external: true },
    { href: 'https://codeforces.com/problemset', label: 'Problemset', external: true },
    { href: 'https://codeforces.com/help', label: 'Help', external: true },
  ];

  const mentorLinks = [
    { href: '/mentor-inbox', label: 'Inbox' },
    { href: '/my-learners', label: 'My Learners' },
    { href: '/mentor-requests', label: 'Workspace' },
    { href: '/mentor-performance', label: 'Performance' },
    { href: '/code-review', label: 'Code Review' },
    { href: '/code-visualization', label: 'Code Visualization' },
  ];

  const adminLinks = [
    { href: '/admin', label: 'Admin' },
  ];

  const activeLinks =
    user?.role === 'LEARNER'
      ? learnerLinks
      : user?.role === 'MENTOR'
      ? mentorLinks
      : user?.role === 'ADMIN'
      ? adminLinks
      : [];

  return (
    <header className="sticky top-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-b border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg transition-colors duration-state-change">
      <div className="max-w-[1440px] mx-auto min-h-[64px] flex items-center justify-between gap-gutter-md overflow-hidden">
        <div className="flex items-center gap-gutter-sm shrink-0">
          <Link href="/" className="flex items-center gap-gutter-sm text-light-on-surface dark:text-dark-on-surface cursor-pointer">
            <span className="w-8 h-8 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-headline text-title-lg" aria-hidden="true">
              M
            </span>
            <span className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
              Mentor El72ny
            </span>
          </Link>
        </div>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-gutter-xs overflow-x-auto">
          {codeforcesLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="px-gutter-sm py-gutter-sm rounded font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-state-change whitespace-nowrap"
            >
              {item.label}
            </a>
          ))}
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
          </button>

          {user ? (
            <>
              {/* Saved Problems & Ask for Help */}
              <div className="hidden md:flex items-center gap-gutter-sm">
                <Link href="/saved-problems" className={navLinkClass('/saved-problems')}>
                  Saved Problems
                </Link>
                <Link href="/ask-help" className={navLinkClass('/ask-help')}>
                  Ask for Help
                </Link>
              </div>

              {/* Profile Dropdown */}
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-gutter-sm h-8 text-light-on-surface dark:text-dark-on-surface font-label text-label-md transition-colors duration-state-change cursor-pointer shrink-0"
                >
                  <div className="w-8 h-8 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-label text-label-md">
                    {getInitials(user.name)}
                  </div>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {profileOpen ? 'expand_less' : 'expand_more'}
                  </span>
                </button>

                {profileOpen && (
                  <div className="absolute right-0 top-full mt-2 w-48 bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded shadow-lg overflow-hidden">
                    <div className="p-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
                      <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                        {user.name}
                      </p>
                      <p className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {user.cfHandle || 'No handle'}
                      </p>
                    </div>
                    <Link
                      href="/dashboard"
                      onClick={() => setProfileOpen(false)}
                      className="block px-4 py-2 font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
                    >
                      Dashboard
                    </Link>
                    <Link
                      href="/learner-profile"
                      onClick={() => setProfileOpen(false)}
                      className="block px-4 py-2 font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
                    >
                      Profile
                    </Link>
                    <a
                      href="https://codeforces.com/ratings"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setProfileOpen(false)}
                      className="block px-4 py-2 font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
                    >
                      Rating
                    </a>
                    <a
                      href="https://codeforces.com/groups/my"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setProfileOpen(false)}
                      className="block px-4 py-2 font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
                    >
                      Groups
                    </a>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 font-label text-label-md text-light-secondary dark:text-dark-secondary hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </>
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
            {codeforcesLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileOpen(false)}
                className="px-gutter-sm py-gutter-sm rounded font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-state-change whitespace-nowrap"
              >
                {item.label}
              </a>
            ))}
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
            {user && (
              <>
                <Link
                  href="/saved-problems"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass('/saved-problems')}
                >
                  Saved Problems
                </Link>
                <Link
                  href="/ask-help"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass('/ask-help')}
                >
                  Ask for Help
                </Link>
              </>
            )}
          </nav>

          {user ? (
            <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <div className="w-8 h-8 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-label text-label-md">
                  {getInitials(user.name)}
                </div>
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  {user.cfHandle || user.name}
                </span>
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
