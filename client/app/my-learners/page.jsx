'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

export default function MyLearnersPage() {
  const { user } = useAuth();
  const [learners, setLearners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchLearners();
  }, []);

  const fetchLearners = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get('/mentors/my-learners');
      setLearners(response.items || []);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to fetch learners' });
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <RouteGuard allowedRoles={['MENTOR']}>
        <div className="max-w-screen-2xl mx-auto px-gutter-lg py-section">
          <div className="flex justify-center py-12">
            <Spinner size="lg" />
          </div>
        </div>
      </RouteGuard>
    );
  }

  if (error) {
    return (
      <RouteGuard allowedRoles={['MENTOR']}>
        <div className="max-w-screen-2xl mx-auto px-gutter-lg py-section">
          <ErrorMessage error={error} />
        </div>
      </RouteGuard>
    );
  }

  return (
    <RouteGuard allowedRoles={['MENTOR']}>
      <div className="max-w-screen-2xl mx-auto px-gutter-lg py-section">
        <div className="mb-8">
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
            My Learners
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Track your assigned learners and their progress
          </p>
        </div>

        {learners.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {learners.map((learner) => (
              <div key={learner.id} className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-label text-label-lg shrink-0">
                    {(learner.name || 'L')[0].toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface truncate">
                        {learner.name || 'Learner'}
                      </p>
                      {learner.inContest && (
                        <span
                          title={learner.inContestName || 'Currently in a live Codeforces contest'}
                          className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-label text-[10px] font-semibold"
                        >
                          In Contest
                        </span>
                      )}
                    </div>
                    <p className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {learner.cfHandle ? `@${learner.cfHandle}` : learner.username ? `@${learner.username}` : 'Unlinked'}
                    </p>
                  </div>
                </div>
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between">
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Rating</span>
                    <span className="font-code text-code-sm text-light-on-surface dark:text-dark-on-surface">{learner.cfRating || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Active Requests</span>
                    <span className="font-code text-code-sm text-light-on-surface dark:text-dark-on-surface">{learner.activeRequests || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Solved</span>
                    <span className="font-code text-code-sm text-light-on-surface dark:text-dark-on-surface">{learner.solvedRequests || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Last Active</span>
                    <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                      {learner.lastActive ? new Date(learner.lastActive).toLocaleDateString() : 'Never'}
                    </span>
                  </div>
                </div>
                <Link
                  href={learner.activeRequestId ? `/workspace/${learner.activeRequestId}` : '/mentor-requests'}
                  className="block w-full text-center py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:bg-light-primary-container dark:hover:bg-dark-primary-container transition-colors"
                >
                  {learner.activeRequestId ? 'Open Active Request' : 'View Queue'}
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No learners assigned"
            description="You haven't been assigned any learners yet."
          />
        )}
      </div>
    </RouteGuard>
  );
}
