'use client';

import { useState } from 'react';
import { Spinner } from '../../components/Spinner.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

export default function ContestsPage() {
  const [filter, setFilter] = useState('all');
  const [registeredIds, setRegisteredIds] = useState([]);

  const toggleRegister = (id) => {
    setRegisteredIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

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
    <RouteGuard allowedRoles={['LEARNER', 'MENTOR', 'ADMIN']}>
      <div className="max-w-screen-2xl mx-auto px-gutter-lg py-section">
        <div className="mb-8">
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
            Contests
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Browse upcoming and past contests
          </p>
        </div>

        <div className="mb-6 flex flex-wrap gap-3">
          {[
            { key: 'all', label: 'All', color: '#0F766E' },
            { key: 'upcoming', label: 'Upcoming', color: '#E5AE6C' },
            { key: 'live', label: 'Live', color: '#D9775F' },
            { key: 'finished', label: 'Finished', color: '#3FA093' },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className="px-4 py-2 rounded-lg font-label text-label-md transition-colors cursor-pointer"
              style={filter === f.key
                ? { backgroundColor: f.color, color: '#141C1E' }
                : { backgroundColor: 'transparent', color: f.color, border: '1px solid ' + f.color + '55' }}
            >
              {f.label}
            </button>
          ))}
        </div>

        {filteredContests.length > 0 ? (
          <div className={`grid gap-4 ${
            filteredContests.length === 1
              ? 'grid-cols-1 max-w-lg mx-auto'
              : filteredContests.length === 2
              ? 'grid-cols-1 sm:grid-cols-2'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          }`}>
            {filteredContests.map((contest) => (
              <div key={contest.id} className="p-5 bg-light-surface dark:bg-dark-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface mb-1 line-clamp-2">
                      {contest.name}
                    </h3>
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Duration: {contest.duration}
                    </p>
                  </div>
                  <span className={`px-2 py-1 rounded-lg font-label text-label-sm shrink-0 ${
                    contest.status === 'upcoming'
                      ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary'
                      : contest.status === 'live'
                      ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                      : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}>
                    {contest.status}
                  </span>
                </div>
                <div className="flex items-center justify-between mb-4">
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {new Date(contest.startTime).toLocaleString()}
                  </p>
                  {contest.participants > 0 && (
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {contest.participants.toLocaleString()}
                    </p>
                  )}
                </div>
                {contest.status === 'upcoming' && (
                  <button
                    type="button"
                    onClick={() => toggleRegister(contest.id)}
                    className={`w-full px-4 py-2 rounded-lg font-label text-label-md transition-colors cursor-pointer ${
                      registeredIds.includes(contest.id)
                        ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                        : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container'
                    }`}
                  >
                    {registeredIds.includes(contest.id) ? 'Registered ✓' : 'Register'}
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No contests found"
            description="No contests match your criteria."
          />
        )}
      </div>
    </RouteGuard>
  );
}
