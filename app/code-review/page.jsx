'use client';

import { useState, useEffect } from 'react';
import { api, ApiError } from '../../lib/api';
import { Spinner } from '../../components/Spinner.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

export default function CodeReviewPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchReviews();
  }, []);

  const fetchReviews = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get('/code-reviews');
      setReviews(response.items || []);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to fetch code reviews' });
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <RouteGuard allowedRoles={['LEARNER', 'MENTOR']}>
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
      <RouteGuard allowedRoles={['LEARNER', 'MENTOR']}>
        <div className="max-w-screen-2xl mx-auto px-gutter-lg py-section">
          <ErrorMessage error={error} />
        </div>
      </RouteGuard>
    );
  }

  return (
    <RouteGuard allowedRoles={['LEARNER', 'MENTOR']}>
      <div className="max-w-screen-2xl mx-auto px-gutter-lg py-section">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
              Code Review
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Get your code reviewed by the community
            </p>
          </div>
          <button className="px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:bg-light-primary-container dark:hover:bg-dark-primary-container transition-colors">
            Submit for Review
          </button>
        </div>

        {reviews.length > 0 ? (
          <div className="space-y-4">
            {reviews.map((review) => (
              <div key={review.id} className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-label text-label-md">
                      {review.author.name[0]}
                    </div>
                    <div>
                      <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {review.author.name}
                      </p>
                      <p className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {review.problem.contestId}{review.problem.index} · {review.problem.name}
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-lg bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container font-label text-label-sm">
                    {review.status}
                  </span>
                </div>

                <pre className="mb-4 p-4 bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-lg border border-light-outline-variant dark:border-dark-outline-variant font-code text-code-sm text-light-on-surface dark:text-dark-on-surface overflow-x-auto max-h-64">
                  {review.code}
                </pre>

                <div className="mb-4">
                  <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">
                    Notes:
                  </p>
                  <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                    {review.notes}
                  </p>
                </div>

                {review.reviews && review.reviews.length > 0 && (
                  <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-4">
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-3">
                      Reviews ({review.reviews.length})
                    </p>
                    <div className="space-y-3">
                      {review.reviews.map((r) => (
                        <div key={r.id} className="p-3 bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-lg border border-light-outline-variant dark:border-dark-outline-variant">
                          <div className="flex items-center justify-between mb-2">
                            <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                              {r.reviewer.name}
                            </p>
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <span
                                  key={star}
                                  className={`material-symbols-outlined text-[16px] ${
                                    star <= r.rating ? 'text-light-warning dark:text-dark-warning' : 'text-light-surface-variant dark:text-dark-surface-variant'
                                  }`}
                                >
                                  star
                                </span>
                              ))}
                            </div>
                          </div>
                          <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                            {r.comment}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No code reviews"
            description="Submit your code for community review."
          />
        )}
      </div>
    </RouteGuard>
  );
}
