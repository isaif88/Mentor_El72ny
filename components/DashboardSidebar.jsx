'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../context/AuthContext.jsx';

export default function DashboardSidebar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    logout();
  };

  const sidebarItems = user?.role === 'LEARNER'
    ? [
        { id: 'overview', label: 'Overview', href: '/dashboard', icon: 'dashboard' },
        { id: 'skill-profile', label: 'Skill Profile', href: '/dashboard#skills', icon: 'bar_chart' },
        { id: 'learning-path', label: 'Learning Path', href: '/dashboard#learning-path', icon: 'route' },
        { id: 'upsolve', label: 'Upsolve List', href: '/dashboard#upsolve', icon: 'assignment' },
        { id: 'resources', label: 'Resources', href: '/dashboard#resources', icon: 'library_books' },
        { id: 'saved', label: 'Saved Problems', href: '/saved-problems', icon: 'bookmark' },
        { id: 'requests', label: 'My Requests', href: '/help-requests', icon: 'question_answer' },
        { id: 'profile', label: 'Profile', href: '/learner-profile', icon: 'person' },
      ]
    : user?.role === 'MENTOR'
    ? [
        { id: 'overview', label: 'Overview', href: '/mentor-performance', icon: 'dashboard' },
        { id: 'inbox', label: 'Inbox', href: '/mentor-inbox', icon: 'inbox' },
        { id: 'learners', label: 'My Learners', href: '/my-learners', icon: 'people' },
        { id: 'workspace', label: 'Workspace', href: '/mentor-requests', icon: 'work' },
        { id: 'performance', label: 'Performance', href: '/mentor-performance', icon: 'analytics' },
        { id: 'profile', label: 'Profile', href: '/learner-profile', icon: 'person' },
      ]
    : [
        { id: 'overview', label: 'Overview', href: '/admin', icon: 'dashboard' },
        { id: 'mentors', label: 'Mentors', href: '/admin', icon: 'admin_panel_settings' },
        { id: 'learners', label: 'Learners', href: '/admin', icon: 'people' },
        { id: 'assessments', label: 'Assessments', href: '/admin', icon: 'fact_check' },
      ];

  const isActive = (href) => {
    if (href.includes('#')) {
      return pathname === href.split('#')[0];
    }
    return pathname === href;
  };

  return (
    <aside className={`fixed left-0 top-0 h-full bg-light-surface dark:bg-dark-surface border-r border-light-outline-variant dark:border-dark-outline-variant transition-all duration-300 z-40 ${collapsed ? 'w-16' : 'w-64'}`}>
      <div className="flex flex-col h-full">
        {/* Brand */}
        <div className="flex items-center justify-between p-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-headline text-title-lg">
              M
            </span>
            {!collapsed && (
              <span className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                Dashboard
              </span>
            )}
          </div>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
          >
            <span className="material-symbols-outlined text-[20px]">
              {collapsed ? 'chevron_right' : 'chevron_left'}
            </span>
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-2">
          {sidebarItems.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg mb-1 transition-colors ${
                isActive(item.href)
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[20px] shrink-0">
                {item.icon}
              </span>
              {!collapsed && (
                <span className="font-label text-label-sm whitespace-nowrap">
                  {item.label}
                </span>
              )}
            </Link>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2 rounded-lg w-full text-light-secondary dark:text-dark-secondary hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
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
