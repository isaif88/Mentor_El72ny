'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

export default function MentorPerformancePage() {
  const { user } = useAuth();
  const [performance, setPerformance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchPerformance();
  }, []);

  const fetchPerformance = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get('/mentors/me/performance');
      setPerformance(response);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to fetch performance data' });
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
            Mentor Performance
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Track your mentorship statistics and feedback
          </p>
        </div>

        {performance ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <div className="p-[22px] rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant">
                <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Average Rating
                </span>
                <b className="block font-code text-[34px] font-light text-light-primary dark:text-dark-primary">
                  {performance.averageRating || 'N/A'}
                </b>
              </div>
              <div className="p-[22px] rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant">
                <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Total Reviews
                </span>
                <b className="block font-code text-[34px] font-light text-light-on-surface dark:text-dark-on-surface">
                  {performance.totalReviews || 0}
                </b>
              </div>
              <div className="p-[22px] rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant">
                <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Response Time
                </span>
                <b className="block font-code text-[34px] font-light text-light-on-surface dark:text-dark-on-surface">
                  {performance.avgResponseTime || 'N/A'}
                </b>
              </div>
              <div className="p-[22px] rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant">
                <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Completion Rate
                </span>
                <b className="block font-code text-[34px] font-light text-light-on-surface dark:text-dark-on-surface">
                  {performance.completionRate || 0}%
                </b>
              </div>
            </div>

            {performance.needsReassessment && (
              <div className="mb-8 p-4 bg-light-warning-container dark:bg-dark-warning-container border border-light-warning dark:border-dark-warning rounded-xl">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-label text-label-md text-light-on-warning-container dark:text-dark-on-warning-container mb-1">
                      Reassessment Required
                    </p>
                    <p className="font-body text-body-sm text-light-on-warning-container dark:text-dark-on-warning-container">
                      Your performance has dropped below the required threshold. Please complete a reassessment to continue mentoring.
                    </p>
                  </div>
                  <Link
                    href="/reassessment"
                    className="px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:bg-light-primary-container dark:hover:bg-dark-primary-container transition-colors"
                  >
                    Start Reassessment
                  </Link>
                </div>
              </div>
            )}

            <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-4">
                Recent Feedback
              </h2>
              {Array.isArray(performance.recentRatings || performance.recentFeedback) &&
              (performance.recentRatings || performance.recentFeedback).length > 0 ? (
                <div className="space-y-4">
                  {(performance.recentRatings || performance.recentFeedback).map((feedback) => (
                    <div key={feedback.id} className="p-4 bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-lg border border-light-outline-variant dark:border-dark-outline-variant">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div>
                          <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                            {feedback.learnerName || 'Learner'}
                          </p>
                          {feedback.problemName && (
                            <p className="font-code text-code-sm text-light-primary dark:text-dark-primary">
                              {feedback.problemName}
                            </p>
                          )}
                        </div>
                        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {new Date(feedback.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      {(feedback.comment || feedback.message) && (
                        <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface mb-2">
                          {feedback.comment || feedback.message}
                        </p>
                      )}
                      <div className="flex items-center gap-1">
                        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mr-1">
                          Rating:
                        </span>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <span
                            key={star}
                            className={`material-symbols-outlined text-[18px] ${
                              star <= (feedback.stars ?? feedback.rating ?? 0)
                                ? 'text-light-warning dark:text-dark-warning'
                                : 'text-light-surface-variant dark:text-dark-surface-variant'
                            }`}
                          >
                            star
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-center py-8">
                  No feedback yet
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-center">
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Performance data not available
            </p>
          </div>
        )}
      </div>
    </RouteGuard>
  );
}
