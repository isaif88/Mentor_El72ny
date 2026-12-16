'use client';

import { useState, useEffect } from 'react';
import { api, ApiError } from '../../lib/api';
import { Spinner } from '../../components/Spinner.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';
import { Button } from '../../components/Button.jsx';
import { Input, Textarea } from '../../components/Input.jsx';

export default function CodeReviewPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    contestId: '',
    problemIndex: '',
    problemName: '',
    code: '',
    notes: '',
  });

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

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const response = await api.post('/code-reviews', formData);
      if (response?.item) {
        setReviews((prev) => [response.item, ...prev]);
      }
      setFormData({ contestId: '', problemIndex: '', problemName: '', code: '', notes: '' });
      setShowModal(false);
    } catch (err) {
      setError(err instanceof ApiError ? err : { message: 'Failed to submit code review' });
    } finally {
      setSubmitting(false);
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
      <div className="max-w-screen-2xl w-full mx-auto px-gutter-lg py-section">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
              Code Review
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Get your accepted or stuck solutions reviewed by BATU ICPC mentors and peers
            </p>
          </div>
          <Button type="button" onClick={() => setShowModal(true)}>
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>Submit for Review</span>
          </Button>
        </div>

        {showModal && (
          <form
            onSubmit={handleSubmitReview}
            className="mb-8 p-6 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-primary dark:border-dark-primary space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Submit Code for Community Review
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Contest ID"
                value={formData.contestId}
                onChange={(e) => setFormData({ ...formData, contestId: e.target.value })}
                placeholder="1921"
                required
              />
              <Input
                label="Problem Index"
                value={formData.problemIndex}
                onChange={(e) => setFormData({ ...formData, problemIndex: e.target.value })}
                placeholder="C"
                required
              />
              <Input
                label="Problem Name"
                value={formData.problemName}
                onChange={(e) => setFormData({ ...formData, problemName: e.target.value })}
                placeholder="Sending Messages"
                required
              />
            </div>
            <Textarea
              label="Code"
              rows={6}
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              placeholder="Paste your C++ / Java / Python solution..."
              className="font-code text-code-sm"
              required
            />
            <Textarea
              label="Notes / Questions"
              rows={2}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="What would you like feedback on?"
              required
            />
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? <Spinner size="sm" /> : 'Post Submission'}
              </Button>
            </div>
          </form>
        )}

        {reviews.length > 0 ? (
          <div className="space-y-4">
            {reviews.map((review) => (
              <div key={review.id} className="p-6 bg-light-surface dark:bg-dark-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant">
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
                  <span
                    className={`px-3 py-1 rounded-full font-label text-label-sm ${
                      review.status === 'REVIEWED'
                        ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                        : 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container'
                    }`}
                  >
                    {review.status}
                  </span>
                </div>

                <pre className="mb-4 p-4 bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-xl border border-light-outline-variant dark:border-dark-outline-variant font-code text-code-sm text-light-on-surface dark:text-dark-on-surface overflow-x-auto max-h-64">
                  {review.code}
                </pre>

                <div className="mb-4">
                  <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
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
                        <div key={r.id} className="p-3 bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
                          <div className="flex items-center justify-between mb-2">
                            <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                              {r.reviewer.name}
                            </p>
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <span
                                  key={star}
                                  className={`material-symbols-outlined text-[16px] ${
                                    star <= r.rating ? 'text-light-warning dark:text-dark-warning' : 'text-light-outline dark:text-dark-outline'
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
