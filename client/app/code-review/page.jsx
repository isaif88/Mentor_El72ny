'use client';

import { useState, useEffect } from 'react';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';
import { Button } from '../../components/Button.jsx';
import { Input, Textarea } from '../../components/Input.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';

export default function CodeReviewPage() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [commentDrafts, setCommentDrafts] = useState({});
  const [commentLoading, setCommentLoading] = useState(null);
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
      setError(err instanceof ApiError ? err : { message: 'Failed to load code reviews' });
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const response = await api.post('/code-reviews', {
        contestId: Number(formData.contestId),
        problemIndex: formData.problemIndex.trim(),
        problemName: formData.problemName.trim() || undefined,
        code: formData.code,
        notes: formData.notes.trim() || undefined,
      });
      if (response?.item) {
        setReviews((prev) => [response.item, ...prev]);
      }
      setFormData({ contestId: '', problemIndex: '', problemName: '', code: '', notes: '' });
      setShowModal(false);
    } catch (err) {
      setError(err instanceof ApiError ? err : { message: 'Failed to post code review' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddComment = async (reviewId) => {
    const text = (commentDrafts[reviewId] || '').trim();
    if (!text) return;
    setCommentLoading(reviewId);
    setError(null);
    try {
      const res = await api.post(`/code-reviews/${reviewId}/comments`, { comment: text });
      if (res?.comment) {
        setReviews((prev) =>
          prev.map((r) =>
            r.id === reviewId
              ? { ...r, status: 'REVIEWED', comments: [...(r.comments || []), res.comment] }
              : r
          )
        );
        setCommentDrafts((prev) => ({ ...prev, [reviewId]: '' }));
      }
    } catch (err) {
      setError(err instanceof ApiError ? err : { message: 'Failed to post review comment' });
    } finally {
      setCommentLoading(null);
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

  return (
    <RouteGuard allowedRoles={['LEARNER', 'MENTOR']}>
      <div className="max-w-screen-2xl w-full mx-auto px-gutter-lg py-section">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
              Code Review
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {user?.role === 'LEARNER'
                ? 'Submit your Codeforces solutions and receive structured feedback from verified mentors.'
                : 'Inspect learner submissions and leave constructive code review comments.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={fetchReviews}>
              <span className="material-symbols-outlined text-[18px]">refresh</span>
              <span>Refresh</span>
            </Button>
            {user?.role === 'LEARNER' && (
              <Button type="button" onClick={() => setShowModal(true)}>
                <span className="material-symbols-outlined text-[18px]">add</span>
                <span>Submit for Review</span>
              </Button>
            )}
          </div>
        </div>

        <ErrorMessage error={error} className="mb-6" />

        {showModal && user?.role === 'LEARNER' && (
          <form
            onSubmit={handleSubmitReview}
            className="mb-8 p-6 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-primary dark:border-dark-primary space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Submit Code for Mentor Review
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
                type="number"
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
              <div
                key={review.id}
                className="p-6 bg-light-surface dark:bg-dark-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant"
              >
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-label text-label-md">
                      {review.author?.name?.[0] || 'L'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                          {review.author?.name || 'Learner'}
                        </p>
                        {review.author?.inContest && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-label text-[10px]">
                            In Contest
                          </span>
                        )}
                      </div>
                      <p className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {review.contestId}{review.problemIndex} · {review.problemName || 'Codeforces Problem'}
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

                {review.notes && (
                  <div className="mb-4">
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                      Learner Notes:
                    </p>
                    <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                      {review.notes}
                    </p>
                  </div>
                )}

                {review.comments && review.comments.length > 0 && (
                  <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-4 mb-4">
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-3">
                      Mentor Reviews ({review.comments.length})
                    </p>
                    <div className="space-y-3">
                      {review.comments.map((c) => (
                        <div
                          key={c.id}
                          className="p-3 bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-xl border border-light-outline-variant dark:border-dark-outline-variant"
                        >
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                                {c.mentor?.name || 'Mentor'}
                                {c.mentor?.cfHandle ? ` (@${c.mentor.cfHandle})` : ''}
                              </p>
                              {c.mentor?.inContest && (
                                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-label text-[10px] font-semibold">
                                  In Contest
                                </span>
                              )}
                            </div>
                            <span className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {new Date(c.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                            {c.comment}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {user?.role === 'MENTOR' && (
                  <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-4 flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={commentDrafts[review.id] || ''}
                      onChange={(e) =>
                        setCommentDrafts((prev) => ({ ...prev, [review.id]: e.target.value }))
                      }
                      placeholder="Write a mentor review comment (complexity, edge cases, clean code)..."
                      className="flex-1 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-4 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={commentLoading === review.id || !(commentDrafts[review.id] || '').trim()}
                      onClick={() => handleAddComment(review.id)}
                    >
                      {commentLoading === review.id ? <Spinner size="sm" /> : 'Post Review'}
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No code reviews yet"
            description={
              user?.role === 'LEARNER'
                ? 'Submit your code for mentor review.'
                : 'No learner code submissions are waiting for review yet.'
            }
          />
        )}
      </div>
    </RouteGuard>
  );
}
