'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

export default function DashboardSidebar() {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [activeHash, setActiveHash] = useState('');

  useEffect(() => {
    const syncHash = () => {
      setActiveHash(window.location.hash || '');
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, [pathname]);

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  const sidebarItems =
    user?.role === 'LEARNER'
      ? [
          { id: 'overview', label: 'Overview', href: '/dashboard', icon: 'dashboard' },
          { id: 'analytics', label: 'Analytics & Charts', href: '/dashboard#analytics', icon: 'pie_chart' },
          { id: 'skill-profile', label: 'Skill Profile', href: '/dashboard#skills', icon: 'bar_chart' },
          { id: 'learning-path', label: 'Learning Path', href: '/dashboard#learning-path', icon: 'route' },
          { id: 'upsolve', label: 'Upsolve List', href: '/dashboard#upsolve', icon: 'assignment' },
          { id: 'resources', label: 'Resources', href: '/dashboard#resources', icon: 'library_books' },
          { id: 'saved', label: 'Saved Problems', href: '/saved-problems', icon: 'bookmark' },
          { id: 'requests', label: 'My Requests', href: '/help-requests', icon: 'question_answer' },
          { id: 'profile', label: 'Profile & Settings', href: '/profile', icon: 'manage_accounts' },
        ]
      : user?.role === 'MENTOR'
      ? [
          { id: 'overview', label: 'Performance', href: '/mentor-performance', icon: 'analytics' },
          { id: 'inbox', label: 'Inbox', href: '/mentor-inbox', icon: 'inbox' },
          { id: 'learners', label: 'My Learners', href: '/my-learners', icon: 'people' },
          { id: 'workspace', label: 'Workspace', href: '/mentor-requests', icon: 'work' },
          { id: 'profile', label: 'Profile & Settings', href: '/profile', icon: 'manage_accounts' },
        ]
      : [
          { id: 'overview', label: 'Overview', href: '/admin', icon: 'dashboard' },
          { id: 'mentors', label: 'Mentors', href: '/admin#mentors', icon: 'admin_panel_settings' },
          { id: 'learners', label: 'Learners', href: '/admin#learners', icon: 'people' },
          { id: 'assessments', label: 'Assessments', href: '/admin#assessments', icon: 'fact_check' },
          { id: 'profile', label: 'Profile & Settings', href: '/profile', icon: 'manage_accounts' },
        ];

  const isActive = (href) => {
    const [basePath, hashPart] = href.split('#');
    const targetHash = hashPart ? `#${hashPart}` : '';

    if (pathname !== basePath) {
      return false;
    }

    // If this link targets a specific #section, match that hash strictly
    if (targetHash) {
      return activeHash === targetHash;
    }

    // Overview (no hash) is active only when no section hash is selected (or #overview)
    return !activeHash || activeHash === '#overview';
  };

  const handleNavClick = (href) => {
    const [, hashPart] = href.split('#');
    setActiveHash(hashPart ? `#${hashPart}` : '');
  };

  return (
    <aside
      className={`fixed left-0 top-0 h-full bg-light-background dark:bg-dark-background border-r border-light-outline-variant dark:border-dark-outline-variant transition-all duration-300 z-40 ${
        collapsed ? 'w-16' : 'w-64'
      }`}
    >
      <div className="flex flex-col h-full">
        {/* Brand Logo -> Navigates to Home */}
        <div className="flex items-center justify-between px-3.5 h-16 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <Link
            href="/"
            title="Back to Home"
            className="flex items-center gap-2.5 group min-w-0"
          >
            <span className="w-9 h-9 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-headline text-title-lg shrink-0 shadow-sm group-hover:opacity-90 transition-opacity">
              M
            </span>
            {!collapsed && (
              <div className="flex flex-col min-w-0">
                <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface truncate leading-tight">
                  Mentor El72ny
                </span>
                <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-1">
                  <span className="material-symbols-outlined text-[12px]">home</span>
                  Back to Home
                </span>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant transition-colors cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]">
              {collapsed ? 'chevron_right' : 'chevron_left'}
            </span>
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-2.5 space-y-1">
          {sidebarItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => handleNavClick(item.href)}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-state-change ${
                  active
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                }`}
              >
                <span className="material-symbols-outlined text-[20px] shrink-0">
                  {item.icon}
                </span>
                {!collapsed && (
                  <span className="font-label text-label-sm whitespace-nowrap truncate">
                    {item.label}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer Actions */}
        <div className="p-2.5 border-t border-light-outline-variant dark:border-dark-outline-variant space-y-1">
          <button
            type="button"
            onClick={toggleTheme}
            title={collapsed ? (isDark ? 'Light Mode' : 'Dark Mode') : undefined}
            aria-label="Toggle Light/Dark Mode"
            className="flex items-center gap-3 px-3 py-2 rounded-xl w-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px] shrink-0">
              {isDark ? 'light_mode' : 'dark_mode'}
            </span>
            {!collapsed && (
              <span className="font-label text-label-sm whitespace-nowrap">
                {isDark ? 'Light Mode' : 'Dark Mode'}
              </span>
            )}
          </button>

          <Link
            href="/"
            title={collapsed ? 'Home' : undefined}
            className="flex items-center gap-3 px-3 py-2 rounded-xl w-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
          >
            <span className="material-symbols-outlined text-[20px] shrink-0">
              home
            </span>
            {!collapsed && (
              <span className="font-label text-label-sm whitespace-nowrap">
                Home Page
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? 'Logout' : undefined}
            className="flex items-center gap-3 px-3 py-2 rounded-xl w-full text-light-error dark:text-dark-error hover:bg-light-error-container/60 dark:hover:bg-dark-error-container/40 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px] shrink-0">
              logout
            </span>
            {!collapsed && (
              <span className="font-label text-label-sm whitespace-nowrap">
                Logout
              </span>
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}
