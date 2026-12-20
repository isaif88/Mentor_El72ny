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
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { contestMode } = useContestMode();
  const { isDark, toggleTheme } = useTheme();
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

  const isDashboard = pathname?.startsWith('/dashboard');
  if (isDashboard) return null;

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    setProfileOpen(false);
    router.replace('/login');
  };

  const navLinkClass = (href, tone = 'primary') => {
    const active = pathname === href;
    const tones = {
      primary: {
        active: 'text-[#1F8ACB] dark:text-[#3898EC] border-[#1F8ACB] dark:border-[#3898EC]',
        idle: 'hover:text-[#1F8ACB] dark:hover:text-[#3898EC]',
      },
      secondary: {
        active: 'text-[#B45309] dark:text-[#FACC15] border-[#F9B916] dark:border-[#FACC15]',
        idle: 'hover:text-[#B45309] dark:hover:text-[#FACC15]',
      },
      terracotta: {
        active: 'text-[#CA2129] dark:text-[#EF4444] border-[#CA2129] dark:border-[#EF4444]',
        idle: 'hover:text-[#CA2129] dark:hover:text-[#EF4444]',
      },
      teal: {
        active: 'text-[#1F8ACB] dark:text-[#3898EC] border-[#1F8ACB] dark:border-[#3898EC]',
        idle: 'hover:text-[#1F8ACB] dark:hover:text-[#3898EC]',
      },
    };
    const t = tones[tone] || tones.primary;
    return active
      ? `px-gutter-sm py-gutter-sm rounded-lg bg-light-surface-container dark:bg-dark-surface-container border-2 font-label text-label-md whitespace-nowrap transition-colors duration-state-change ${t.active}`
      : `px-gutter-sm py-gutter-sm rounded-lg font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low hover:border-2 border-2 border-transparent transition-colors duration-state-change whitespace-nowrap ${t.idle}`;
  };

  const learnerLinks = [
    { href: '/help-requests', label: 'My Requests' },
    { href: '/code-review', label: 'Code Review' },
    { href: '/code-visualization', label: 'Code Visualization' },
    { href: '/assessment', label: 'Become Mentor' },
  ];

  const codeforcesLinks =
    user?.role === 'ADMIN'
      ? [{ href: '/', label: 'Home' }]
      : [
          { href: '/', label: 'Home' },
          { href: '/contests', label: 'Contests' },
          { href: '/problemset', label: 'Problemset' },
        ];

  const mentorLinks = [
    { href: '/mentor-dashboard', label: 'Dashboard' },
    { href: '/mentor-inbox', label: 'Inbox' },
    { href: '/my-learners', label: 'My Learners' },
    { href: '/mentor-requests', label: 'Workspace' },
    { href: '/mentor-performance', label: 'Performance' },
    { href: '/code-review', label: 'Code Review' },
    { href: '/code-visualization', label: 'Code Visualization' },
  ];

  const adminLinks = [];

  const activeLinks =
    user?.role === 'LEARNER'
      ? learnerLinks
      : user?.role === 'MENTOR'
      ? mentorLinks
      : user?.role === 'ADMIN'
      ? adminLinks
      : [];

  return (
    <header className="sticky top-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-b border-light-outline-variant dark:border-dark-outline-variant transition-colors duration-state-change">
      <div className="w-full mx-auto min-h-[64px] flex items-center justify-between gap-gutter-md px-gutter-lg">
        <div className="flex items-center gap-gutter-sm shrink-0">
          <Link href="/" className="flex items-center gap-gutter-sm text-light-on-surface dark:text-dark-on-surface cursor-pointer group">
            <img
              src="/logo.png"
              alt="Mentor El72ny Logo"
              className="h-7 w-auto object-contain group-hover:scale-105 transition-transform"
            />
            <span className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
              Mentor <span className="text-[#1F8ACB] dark:text-[#3898EC]">El72ny</span>
            </span>
          </Link>
        </div>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-gutter-xs overflow-x-auto">
          {codeforcesLinks.map((item, i) => {
            const tones = ['primary', 'secondary', 'teal'];
            return (
              <Link key={item.href} href={item.href} className={navLinkClass(item.href, tones[i % tones.length])}>
                {item.label}
              </Link>
            );
          })}
          {activeLinks.map((item, i) => {
            const tones = ['teal', 'secondary', 'primary', 'terracotta', 'teal', 'secondary', 'primary'];
            return (
              <Link key={item.href} href={item.href} className={navLinkClass(item.href, tones[i % tones.length])}>
                {item.label}
              </Link>
            );
          })}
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

              {user.role === 'ADMIN' ? (
                <div className="flex items-center gap-gutter-xs">
                  <Link
                    href="/admin"
                    title="Go to Admin Dashboard"
                    className="flex items-center gap-gutter-sm h-10 px-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container border-2 border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary text-light-on-surface dark:text-dark-on-surface font-label text-label-md transition-colors duration-state-change cursor-pointer shrink-0"
                  >
                    <div className="w-8 h-8 rounded-full overflow-hidden bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-label text-label-md border-2 border-light-on-surface dark:border-dark-on-surface shrink-0">
                      {user.avatar ? (
                        <img src={user.avatar} alt={user.name || 'Avatar'} className="w-full h-full object-cover" />
                      ) : (
                        getInitials(user.name)
                      )}
                    </div>
                    <div className="hidden sm:flex items-center gap-1.5 min-w-0 pr-1">
                      <span className="font-label text-label-md max-w-[110px] truncate">
                        {user.name}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary font-code text-[10px] font-semibold uppercase shrink-0">
                        {user.role}
                      </span>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Logout"
                    title="Logout"
                    className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-error dark:hover:border-dark-error text-light-error dark:text-dark-error transition-colors cursor-pointer shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      logout
                    </span>
                  </button>
                </div>
              ) : (

                <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-gutter-sm h-10 px-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container border-2 border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary text-light-on-surface dark:text-dark-on-surface font-label text-label-md transition-colors duration-state-change cursor-pointer shrink-0"
                >
                  <div className="w-8 h-8 rounded-full overflow-hidden bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-label text-label-md border-2 border-light-on-surface dark:border-dark-on-surface shrink-0">
                    {user.avatar ? (
                      <img src={user.avatar} alt={user.name || 'Avatar'} className="w-full h-full object-cover" />
                    ) : (
                      getInitials(user.name)
                    )}
                  </div>
                  <div className="hidden sm:flex items-center gap-1.5 min-w-0">
                    <span className="font-label text-label-md max-w-[110px] truncate">
                      {user.name}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary font-code text-[10px] font-semibold uppercase shrink-0">
                      {user.role}
                    </span>
                  </div>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {profileOpen ? 'expand_less' : 'expand_more'}
                  </span>
                </button>

                {profileOpen && (
                  <div className="absolute right-0 top-full mt-2 w-60 bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-xl shadow-lg overflow-hidden z-50">
                    <div className="p-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface truncate">
                          {user.name}
                        </p>
                        <span className="px-1.5 py-0.5 rounded bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary font-code text-[10px] font-semibold uppercase shrink-0">
                          {user.role}
                        </span>
                      </div>
                      <p className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {user.username ? `@${user.username}` : user.cfHandle || user.email}
                      </p>
                      {user.inContest && (
                        <span
                          title={user.inContestName || 'Currently participating in a Codeforces contest'}
                          className="mt-1 inline-block px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-label text-[10px]"
                        >
                          In Contest{user.inContestName ? `: ${user.inContestName}` : ''}
                        </span>
                      )}
                    </div>
                    <Link
                      href={user.role === 'MENTOR' ? '/mentor-dashboard' : user.role === 'ADMIN' ? '/admin' : '/dashboard'}
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">dashboard</span>
                      Dashboard
                    </Link>
                    {user.role !== 'ADMIN' && (
                      <Link
                        href="/profile"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 px-4 py-2.5 font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
                      >
                        <span className="material-symbols-outlined text-[18px]">manage_accounts</span>
                        Profile &amp; Settings
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 text-left px-4 py-2.5 font-label text-label-md text-light-error dark:text-dark-error hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">logout</span>
                      Logout
                    </button>
                  </div>
                )}
                </div>
              )}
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
            className="md:hidden inline-flex items-center justify-center w-12 h-10 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border-2 border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface cursor-pointer"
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
            {codeforcesLinks.map((item, i) => {
              const tones = ['primary', 'secondary', 'teal'];
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass(item.href, tones[i % tones.length])}
                >
                  {item.label}
                </Link>
              );
            })}
            {activeLinks.map((item, i) => {
              const tones = ['teal', 'secondary', 'primary', 'terracotta', 'teal', 'secondary', 'primary'];
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass(item.href, tones[i % tones.length])}
                >
                  {item.label}
                </Link>
              );
            })}
            {user && null}
          </nav>

          {user ? (
            <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <div className="w-8 h-8 rounded-full overflow-hidden bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-label text-label-md">
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.name || 'Avatar'} className="w-full h-full object-cover" />
                  ) : (
                    getInitials(user.name)
                  )}
                </div>
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  {user.name || user.cfHandle}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary font-code text-[10px] font-semibold uppercase">
                  {user.role}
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
