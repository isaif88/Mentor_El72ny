'use client';

import { useState, useEffect } from 'react';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

const SAVED_CONTESTS_KEY = 'el72ny_bookmarked_contests';

export default function ContestsPage() {
  const { user, loading: authLoading, updateUser } = useAuth();
  const [filter, setFilter] = useState('all');
  const [contests, setContests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookmarkedIds, setBookmarkedIds] = useState([]);
  const [contestSaving, setContestSaving] = useState(false);
  const [statusError, setStatusError] = useState(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED_CONTESTS_KEY) || '[]');
      if (Array.isArray(saved)) setBookmarkedIds(saved);
    } catch {
      setBookmarkedIds([]);
    }
  }, []);

  useEffect(() => {
    if (authLoading || !user) return;

    const fetchContests = async () => {
      setLoading(true);
      try {
        const res = await api.get('/codeforces/contests');
        setContests(res.items || []);
      } catch (err) {
        if (!(err instanceof ApiError && err.code === 'UNAUTHENTICATED')) {
          console.error('Failed to fetch contests:', err);
        }
        setContests([]);
      } finally {
        setLoading(false);
      }
    };
    fetchContests();
  }, [authLoading, user]);

  const toggleBookmark = async (contest) => {
    const isAlready = bookmarkedIds.includes(contest.id);
    setStatusError(null);

    if (!isAlready && user?.role === 'LEARNER') {
      try {
        await api.post('/learners/me/saved-problems', {
          contestId: contest.id ? Number(contest.id) : undefined,
          title: `Contest: ${contest.name}`,
          url: contest.url || `https://codeforces.com/contest/${contest.id}`,
          topicName: 'contest',
          status: 'SAVED',
          notes: `Bookmarked Codeforces Round #${contest.id}`,
        });
      } catch (err) {
        setStatusError(err?.message || 'Failed to sync bookmark to Saved Problems.');
        return;
      }
    }

    setBookmarkedIds((prev) => {
      const next = isAlready ? prev.filter((item) => item !== contest.id) : [...prev, contest.id];
      try {
        localStorage.setItem(SAVED_CONTESTS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleSetInContest = async (inContest, contest = null) => {
    setContestSaving(true);
    setStatusError(null);
    try {
      const res = await api.post('/codeforces/contest-status', {
        inContest,
        contestId: contest?.id || null,
        contestName: contest?.name || null,
      });
      updateUser({
        ...user,
        inContest: Boolean(res.inContest),
        inContestId: res.inContestId || null,
        inContestName: res.inContestName || null,
      });
    } catch (err) {
      setStatusError(err?.message || 'Failed to update contest status.');
    } finally {
      setContestSaving(false);
    }
  };

  const filteredContests =
    filter === 'all' ? contests : contests.filter((c) => c.status === filter);

  return (
    <RouteGuard allowedRoles={['LEARNER', 'MENTOR']}>
      <div className="max-w-screen-2xl w-full mx-auto px-gutter-lg py-section animate-fade-up">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 text-left">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
              Contests
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Live &amp; upcoming Codeforces rounds synced directly from Codeforces
            </p>
          </div>
          {user?.inContest && (
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-700 dark:text-amber-300">
              <span className="font-label text-label-md">
                Status: In Contest {user.inContestName ? `(${user.inContestName})` : ''}
              </span>
              <button
                type="button"
                disabled={contestSaving}
                onClick={() => handleSetInContest(false)}
                className="px-2.5 py-1 rounded-lg bg-amber-500 text-white font-label text-label-sm cursor-pointer"
              >
                Leave Contest
              </button>
            </div>
          )}
        </div>

        {statusError && (
          <div className="mb-4 px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-sm flex items-center justify-between">
            <span>{statusError}</span>
            <button type="button" onClick={() => setStatusError(null)} className="text-xs underline cursor-pointer">
              Dismiss
            </button>
          </div>
        )}

        <div className="mb-6 flex flex-wrap gap-3">
          {[
            { key: 'all', label: 'All' },
            { key: 'upcoming', label: 'Upcoming' },
            { key: 'live', label: 'Live' },
            { key: 'finished', label: 'Finished' },
          ].map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`px-4 py-2 rounded-xl font-label text-label-md transition-all cursor-pointer border ${
                filter === f.key
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
                  : 'bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Spinner />
          </div>
        ) : filteredContests.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 auto-rows-fr">
            {filteredContests.map((contest) => (
              <div
                key={contest.id}
                className="h-full flex flex-col justify-between p-5 bg-light-surface dark:bg-dark-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary card-interactive"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface line-clamp-2">
                      {contest.name}
                    </h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label text-label-sm shrink-0 uppercase ${
                        contest.status === 'upcoming'
                          ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                          : contest.status === 'live'
                          ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                          : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {contest.status}
                    </span>
                  </div>
                  <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                    Duration: {contest.duration}
                  </p>
                  {contest.startTime && (
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-4">
                      {new Date(contest.startTime).toLocaleString()}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <a
                    href={contest.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      if (contest.status === 'live') {
                        handleSetInContest(true, contest);
                      }
                    }}
                    className="flex-1 text-center px-3 py-2 rounded-xl bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-sm hover:bg-light-primary hover:text-light-on-primary dark:hover:bg-dark-primary dark:hover:text-dark-on-primary transition-colors"
                  >
                    {contest.status === 'live' ? 'Enter Contest on CF' : 'Open on Codeforces'}
                  </a>
                  {contest.status === 'upcoming' && (
                    <button
                      type="button"
                      onClick={() => toggleBookmark(contest)}
                      title="Bookmark & sync to Saved Problems"
                      className={`px-3 py-2 rounded-xl font-label text-label-sm transition-colors cursor-pointer ${
                        bookmarkedIds.includes(contest.id)
                          ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                          : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      }`}
                    >
                      {bookmarkedIds.includes(contest.id) ? 'Saved ✓' : 'Bookmark Locally'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No contests found"
            description="No contests match this filter right now."
          />
        )}
      </div>
    </RouteGuard>
  );
}
