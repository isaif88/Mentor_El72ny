'use client';

import { useState, useEffect } from 'react';
import { api, ApiError } from '../../lib/api';
import { useContestMode } from '../../context/ContestModeContext.jsx';
import { Button } from '../../components/Button.jsx';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/Card.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

export default function AdminPage() {
  const { contestMode, refresh: refreshContestMode } = useContestMode();
  const [mentors, setMentors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [showRejectDialog, setShowRejectDialog] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [toggleLoading, setToggleLoading] = useState(false);

  useEffect(() => {
    fetchMentors();
  }, []);

  const fetchMentors = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get('/admin/mentors?status=PENDING');
      setMentors(response.items || []);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to fetch mentors' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (mentorId) => {
    setActionLoading(mentorId);
    setError(null);

    try {
      await api.post(`/admin/mentors/${mentorId}/approve`);
      setMentors(mentors.filter((m) => m.id !== mentorId));
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to approve mentor' });
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async () => {
    if (!showRejectDialog || !rejectReason.trim()) return;

    setActionLoading(showRejectDialog);
    setError(null);

    try {
      await api.post(`/admin/mentors/${showRejectDialog}/reject`, { reason: rejectReason });
      setMentors(mentors.filter((m) => m.id !== showRejectDialog));
      setShowRejectDialog(null);
      setRejectReason('');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to reject mentor' });
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleContestMode = async () => {
    setToggleLoading(true);
    setError(null);

    try {
      await api.put('/admin/settings/contest-mode', { enabled: !contestMode });
      await refreshContestMode();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to toggle contest mode' });
      }
    } finally {
      setToggleLoading(false);
    }
  };

  return (
    <RouteGuard allowedRoles={['ADMIN']}>
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        {/* Header + Contest Mode Toggle */}
        <section className="flex flex-wrap items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              BATU ICPC Committee Oversight
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Approve verified mentors, monitor Hint Ladder quality, and enforce live Contest Mode &amp; security
              guardrails.
            </p>
          </div>

          <Button
            onClick={handleToggleContestMode}
            disabled={toggleLoading}
            variant={contestMode ? 'error' : 'secondary'}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              lock_clock
            </span>
            <span>
              {toggleLoading ? 'Updating...' : contestMode ? 'Disable Contest Mode' : 'Enable Contest Mode'}
            </span>
          </Button>
        </section>

        {/* Top KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
          <article className="h-full rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Active Verified Mentors
            </span>
            <div className="flex items-baseline justify-between">
              <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                18
              </span>
              <span className="font-code text-code-sm text-light-primary dark:text-dark-primary tabular-nums">
                {mentors.length} pending
              </span>
            </div>
          </article>

          <article className="h-full rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Beginner Dropout Rate
            </span>
            <div className="flex items-baseline justify-between">
              <span className="font-headline text-headline-md text-success tabular-nums">14%</span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Down from 38%
              </span>
            </div>
          </article>

          <article className="h-full rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Hint Quality Score
            </span>
            <div className="flex items-baseline justify-between">
              <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                4.8 / 5
              </span>
              <span className="font-code text-code-sm text-success tabular-nums">0 leaks</span>
            </div>
          </article>

          <article className="h-full rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Security Guardrails
            </span>
            <div className="flex items-baseline justify-between">
              <span className="font-title text-title-md text-light-primary dark:text-dark-primary">
                RBAC + Rate Limit
              </span>
              <span className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {contestMode ? 'Locked' : 'Ready'}
              </span>
            </div>
          </article>
        </section>

        {/* Pending Mentor Applications Table */}
        <section className="flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Pending Mentor Applications
            </h2>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Review Codeforces verification before granting Hint Ladder access
            </span>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : error ? (
            <ErrorMessage error={error} />
          ) : mentors.length === 0 ? (
            <div className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg text-center">
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No pending mentor applications to review.
              </p>
            </div>
          ) : (
            <div className="w-full overflow-x-auto rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-light-surface-container dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Applicant
                    </th>
                    <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      CF Handle &amp; Rating
                    </th>
                    <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Verification
                    </th>
                    <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Status
                    </th>
                    <th scope="col" className="px-gutter-md py-gutter-sm text-right font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Decision
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                  {mentors.map((mentor) => (
                    <tr
                      key={mentor.id}
                      className="hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors duration-state-change"
                    >
                      <td className="px-gutter-md py-gutter-sm">
                        <div className="flex flex-col">
                          <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                            {mentor.name}
                          </span>
                          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {mentor.email}
                          </span>
                        </div>
                      </td>
                      <td className="px-gutter-md py-gutter-sm font-code text-code-sm text-light-primary dark:text-dark-primary tabular-nums">
                        {mentor.cfHandle || 'Not linked'}
                        {mentor.cfRating ? ` · ${mentor.cfRating}` : ''}
                      </td>
                      <td className="px-gutter-md py-gutter-sm">
                        {mentor.cfVerified ? (
                          <span className="inline-block px-gutter-sm py-0.5 rounded-sm bg-success-container text-on-success-container border border-success font-label text-label-sm">
                            Verified
                          </span>
                        ) : (
                          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Unverified
                          </span>
                        )}
                      </td>
                      <td className="px-gutter-md py-gutter-sm">
                        <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {mentor.status}
                        </span>
                      </td>
                      <td className="px-gutter-md py-gutter-sm text-right">
                        <div className="inline-flex items-center gap-gutter-xs">
                          <Button
                            size="sm"
                            onClick={() => handleApprove(mentor.id)}
                            disabled={actionLoading === mentor.id}
                          >
                            {actionLoading === mentor.id ? <Spinner size="sm" /> : 'Approve'}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setShowRejectDialog(mentor.id)}
                            disabled={actionLoading === mentor.id}
                          >
                            Reject
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Reject Mentor Modal */}
        {showRejectDialog && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-gutter-md">
            <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg max-w-md w-full flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                Reject Mentor Application
              </h2>
              <div className="flex flex-col gap-gutter-xs">
                <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Reason for rejection
                </label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Explain why this mentor application is being rejected..."
                  rows={4}
                  className="rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus:outline-none resize-none"
                />
              </div>
              <div className="flex gap-gutter-sm">
                <Button
                  onClick={handleReject}
                  disabled={actionLoading || !rejectReason.trim()}
                  className="flex-1"
                >
                  {actionLoading ? <Spinner size="sm" /> : 'Confirm Reject'}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowRejectDialog(null);
                    setRejectReason('');
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </RouteGuard>
  );
}
