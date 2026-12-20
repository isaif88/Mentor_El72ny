'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../context/AuthContext.jsx';

export function Footer() {
  const pathname = usePathname();
  const { user } = useAuth();

  if (pathname?.startsWith('/dashboard')) return null;

  return (
    <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface transition-colors duration-state-change">
      <div className="max-w-screen-2xl mx-auto px-gutter-lg py-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 pb-3 border-b border-light-outline-variant dark:border-dark-outline-variant">

          <div className="flex flex-col gap-2">
            <Link href="/" className="inline-flex items-center gap-2.5 w-fit">
              <img
                src="/logo.png"
                alt="Mentor El72ny Logo"
                className="h-9 w-auto object-contain"
              />
              <div className="flex flex-col">
                <span className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface leading-tight">
                  Mentor El72ny
                </span>
                <span className="font-label text-[11px] uppercase tracking-wider text-light-primary dark:text-dark-primary">
                  BATU ICPC Community
                </span>
              </div>
            </Link>
            <div className="flex items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Season 2026 Active
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <h4 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface uppercase tracking-wider">
              Platform
            </h4>
            <ul className="flex flex-col gap-1.5 font-body text-[13px]">
              <li>
                <Link
                  href={user?.role === 'ADMIN' ? '/admin' : user?.role === 'MENTOR' ? '/mentor-dashboard' : user ? '/dashboard' : '/login'}
                  className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors"
                >
                  {user?.role === 'ADMIN' ? 'Admin Console' : user?.role === 'MENTOR' ? 'Mentor Dashboard' : 'Learner Dashboard'}
                </Link>
              </li>
              {user?.role !== 'ADMIN' && (
                <>
                  <li>
                    <Link href="/problemset" className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                      Topic Problemset
                    </Link>
                  </li>
                  <li>
                    <Link href="/contests" className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                      Contests Calendar
                    </Link>
                  </li>
                  <li>
                    <Link href="/code-visualization" className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                      Algorithm Visualizer
                    </Link>
                  </li>
                  <li>
                    <Link href="/code-review" className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                      Community Code Review
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          <div className="flex flex-col gap-2">
            <h4 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface uppercase tracking-wider">
              {user?.role === 'ADMIN' ? 'Administration' : 'Mentorship'}
            </h4>
            <ul className="flex flex-col gap-1.5 font-body text-[13px]">
              {user?.role === 'ADMIN' ? (
                <>
                  <li>
                    <Link href="/admin" className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                      Manage Mentors &amp; Learners
                    </Link>
                  </li>
                  <li>
                    <Link href="/admin" className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                      Assessments &amp; Moderation
                    </Link>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link href="/ask-help" className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                      Ask for a Hint
                    </Link>
                  </li>
                  <li>
                    <Link href="/help-requests" className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                      Hint Ladder Requests
                    </Link>
                  </li>
                  <li>
                    <Link href="/assessment" className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                      Become a Mentor
                    </Link>
                  </li>
                  <li>
                    <Link href="/link-handle" className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                      Verify Codeforces Handle
                    </Link>
                  </li>
                  <li>
                    <Link href="/profile" className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors">
                      Profile &amp; Settings
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          <div className="flex flex-col gap-2">
            <h4 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface uppercase tracking-wider">
              Resources &amp; Support
            </h4>
            <ul className="flex flex-col gap-1.5 font-body text-[13px]">
              <li>
                <a href="https://codeforces.com" target="_blank" rel="noopener noreferrer" className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors inline-flex items-center gap-1">
                  Codeforces
                  <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                </a>
              </li>
              <li>
                <a href="https://cp-algorithms.com" target="_blank" rel="noopener noreferrer" className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors inline-flex items-center gap-1">
                  CP-Algorithms
                  <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                </a>
              </li>
              <li>
                <a href="https://usaco.guide" target="_blank" rel="noopener noreferrer" className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors inline-flex items-center gap-1">
                  USACO Guide
                  <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-2 text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <p>© 2026 Mentor El72ny · Built for BATU ICPC Competitive Programmers.</p>
          <div className="flex items-center gap-6 font-label text-label-sm">
            <Link href="/about" className="hover:text-light-primary dark:hover:text-dark-primary transition-colors">
              About
            </Link>
            <Link href="/help" className="hover:text-light-primary dark:hover:text-dark-primary transition-colors">
              Guidelines
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
