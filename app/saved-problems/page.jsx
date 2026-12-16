'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button } from '../../components/Button.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

export default function SavedProblemsPage() {
  const { user } = useAuth();
  const [savedProblems, setSavedProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchSavedProblems();
  }, []);

  const fetchSavedProblems = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get('/saved-problems');
      setSavedProblems(response.items || []);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to fetch saved problems' });
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <RouteGuard allowedRoles={['LEARNER']}>
        <div className="max-w-[1440px] mx-auto px-gutter-lg py-section">
          <div className="flex justify-center py-12">
            <Spinner size="lg" />
          </div>
        </div>
      </RouteGuard>
    );
  }

  if (error) {
    return (
      <RouteGuard allowedRoles={['LEARNER']}>
        <div className="max-w-[1440px] mx-auto px-gutter-lg py-section">
          <ErrorMessage error={error} />
        </div>
      </RouteGuard>
    );
  }

  return (
    <RouteGuard allowedRoles={['LEARNER']}>
      <div className="max-w-[1440px] mx-auto px-gutter-lg py-section">
        <div className="mb-8">
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
            Saved Problems
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Problems you've saved to revisit later
          </p>
        </div>

        {savedProblems.length > 0 ? (
          <div className="space-y-4">
            {savedProblems.map((problem) => (
              <div
                key={problem.id}
                className="p-4 bg-light-surface-container dark:bg-dark-surface-container rounded border border-light-outline-variant dark:border-dark-outline-variant"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex-1">
                    <Link
                      href={problem.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-code text-code-md text-light-primary dark:text-dark-primary hover:underline"
                    >
                      {problem.contestId}{problem.index} - {problem.name}
                    </Link>
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                      Topic: {problem.topic} · Rating: {problem.rating}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-1 rounded-sm font-label text-label-sm ${
                      problem.status === 'SOLVED'
                        ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                        : problem.status === 'IN_PROGRESS'
                        ? 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {problem.status}
                  </span>
                </div>
                {problem.notes && (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2">
                    {problem.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No saved problems yet"
            description="Save difficult problems to revisit them later."
            action={
              <Link href="/ask-help">
                <Button>Ask for Help</Button>
              </Link>
            }
          />
        )}
      </div>
    </RouteGuard>
  );
}
