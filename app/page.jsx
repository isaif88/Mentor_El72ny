'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '../components/Button.jsx';

export default function LandingPage() {
  const [filter, setFilter] = useState('all');

  // Mock data - Codeforces-style contests
  const contests = [
    {
      id: 1,
      name: 'Codeforces Round 900 (Div. 2)',
      startTime: '2026-12-20T18:00:00Z',
      duration: '2:00',
      status: 'upcoming',
      participants: 0,
    },
    {
      id: 2,
      name: 'Educational Codeforces Round 150',
      startTime: '2026-12-25T14:00:00Z',
      duration: '2:00',
      status: 'upcoming',
      participants: 0,
    },
    {
      id: 3,
      name: 'Codeforces Round 899 (Div. 1 + Div. 2)',
      startTime: '2026-12-15T17:35:00Z',
      duration: '2:30',
      status: 'finished',
      participants: 25000,
    },
    {
      id: 4,
      name: 'Codeforces Round 898 (Div. 2)',
      startTime: '2026-12-10T17:35:00Z',
      duration: '2:00',
      status: 'finished',
      participants: 23000,
    },
    {
      id: 5,
      name: 'ICPC 2026 Regional',
      startTime: '2026-12-18T10:00:00Z',
      duration: '5:00',
      status: 'live',
      participants: 150,
    },
    {
      id: 6,
      name: 'Codeforces Round 897 (Div. 2)',
      startTime: '2026-12-05T17:35:00Z',
      duration: '2:00',
      status: 'finished',
      participants: 21000,
    },
  ];

  const filteredContests = filter === 'all'
    ? contests
    : contests.filter(c => c.status === filter);

  return (
    <div className="flex-1 max-w-screen-2xl w-full mx-auto px-gutter-lg py-section flex flex-col gap-section">
      {/* Hero */}
      <section className="text-center py-8">
        <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface mb-4">
          Mentor El72ny
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant mb-8 max-w-2xl mx-auto">
          Competitive programming mentorship for BATU ICPC
        </p>
        <div className="flex gap-4 justify-center">
          <Link href="/register">
            <Button size="lg">Get Started</Button>
          </Link>
          <Link href="/login">
            <Button variant="outline" size="lg">Login</Button>
          </Link>
        </div>
      </section>

      {/* Contests - Codeforces style */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Contests
          </h2>
          <div className="flex gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded font-label text-label-sm transition-colors ${
                filter === 'all'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('upcoming')}
              className={`px-3 py-1 rounded font-label text-label-sm transition-colors ${
                filter === 'upcoming'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
              }`}
            >
              Upcoming
            </button>
            <button
              onClick={() => setFilter('live')}
              className={`px-3 py-1 rounded font-label text-label-sm transition-colors ${
                filter === 'live'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
              }`}
            >
              Live
            </button>
            <button
              onClick={() => setFilter('finished')}
              className={`px-3 py-1 rounded font-label text-label-sm transition-colors ${
                filter === 'finished'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
              }`}
            >
              Finished
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-light-surface-container dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant">
                <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Status
                </th>
                <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Contest
                </th>
                <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Start Time
                </th>
                <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Duration
                </th>
                <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Participants
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {filteredContests.map((contest) => (
                <tr key={contest.id} className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors">
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-sm font-label text-label-sm ${
                      contest.status === 'live'
                        ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                        : contest.status === 'upcoming'
                        ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                        : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}>
                      {contest.status === 'live' ? 'LIVE' : contest.status === 'upcoming' ? 'Before' : 'Finished'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {contest.name}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                    {new Date(contest.startTime).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                    {contest.duration}
                  </td>
                  <td className="px-4 py-3 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                    {contest.participants.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Features */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-light-surface-container dark:bg-dark-surface-container rounded border border-light-outline-variant dark:border-dark-outline-variant">
          <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-2">
            For Learners
          </h3>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Get personalized hints from verified mentors when you're stuck on problems.
          </p>
        </div>
        <div className="p-6 bg-light-surface-container dark:bg-dark-surface-container rounded border border-light-outline-variant dark:border-dark-outline-variant">
          <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-2">
            For Mentors
          </h3>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Help beginners improve their competitive programming skills through structured guidance.
          </p>
        </div>
        <div className="p-6 bg-light-surface-container dark:bg-dark-surface-container rounded border border-light-outline-variant dark:border-dark-outline-variant">
          <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-2">
            Built for BATU ICPC
          </h3>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Designed specifically for competitive programming teams preparing for ICPC.
          </p>
        </div>
      </section>
    </div>
  );
}
