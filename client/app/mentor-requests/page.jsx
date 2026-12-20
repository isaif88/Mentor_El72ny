'use client';

import { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api, ApiError } from '../../lib/api';
import { Button } from '../../components/Button.jsx';
import { Spinner, PageLoader } from '../../components/Spinner.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

const statusColors = {
  OPEN: 'bg-warning-container text-on-warning-container border-warning',
  ASSIGNED: 'bg-light-surface-container dark:bg-dark-surface-container text-light-primary dark:text-dark-primary border-light-primary dark:border-dark-primary',
  ANSWERED: 'bg-success-container text-on-success-container border-success',
  CLOSED: 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant',
};

const statusLabels = {
  OPEN: 'Open',
  ASSIGNED: 'Assigned',
  ANSWERED: 'Answered',
  CLOSED: 'Closed',
};

function MentorRequestsContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'mine' ? 'mine' : 'available';
  const [requests, setRequests] = useState([]);
  const [tab, setTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [claiming, setClaiming] = useState(null);

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab === 'mine' || paramTab === 'available') {
      setTab(paramTab);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchRequests();
  }, [tab]);

  const fetchRequests = async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      params.append('scope', tab);
      const response = await api.get(`/help-requests?${params.toString()}`);
      setRequests(response.items || []);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'FORBIDDEN' && tab === 'available') {
        setError({
          message:
            'Your mentor account is currently pending Committee approval (or Codeforces handle verification). Once approved, you can browse and claim open learner requests.',
        });
      } else if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to fetch requests' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClaim = async (requestId) => {
    setClaiming(requestId);
    setError(null);

    try {
      await api.post(`/help-requests/${requestId}/claim`);
      setTab('mine');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to claim request' });
      }
    } finally {
      setClaiming(null);
    }
  };

  return (
    <RouteGuard allowedRoles={['MENTOR']}>
      <div className="flex-1 max-w-screen-2xl w-full mx-auto px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        <section className="flex flex-wrap items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Mentor Review Queue
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Claim open help requests matched to your strong topics, inspect sanitized submissions, and approve Hint
              Ladders.
            </p>
          </div>

          <div className="flex items-center gap-gutter-xs">
            <Button
              variant={tab === 'available' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setTab('available')}
            >
              <span>Available Queue</span>
              {tab === 'available' && (
                <span className="font-code text-code-sm tabular-nums">({requests.length})</span>
              )}
            </Button>
            <Button
              variant={tab === 'mine' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setTab('mine')}
            >
              <span>My Assigned</span>
              {tab === 'mine' && (
                <span className="font-code text-code-sm tabular-nums">({requests.length})</span>
              )}
            </Button>
          </div>
        </section>

        {loading ? (
          <PageLoader label="Loading requests..." />
        ) : error ? (
          <div className="space-y-3">
            <ErrorMessage error={error} />
            <div className="flex flex-wrap gap-2">
              <Link href="/mentor-dashboard">
                <Button variant="outline" size="sm">Open Mentor Dashboard</Button>
              </Link>
              <Link href="/link-handle">
                <Button variant="outline" size="sm">Check Codeforces Verification</Button>
              </Link>
            </div>
          </div>
        ) : requests.length === 0 ? (
          <div className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg">
            <EmptyState
              title={tab === 'available' ? 'No available requests' : 'No claimed requests'}
              description={
                tab === 'available'
                  ? 'There are no open requests matching your topics at the moment.'
                  : "You haven't claimed any requests yet. Switch to Available Queue to claim one."
              }
            />
          </div>
        ) : (
          <div className="w-full overflow-x-auto rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-light-surface-container dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Problem
                  </th>
                  <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Learner
                  </th>
                  <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Topics &amp; Verdict
                  </th>
                  <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Status
                  </th>
                  <th scope="col" className="px-gutter-md py-gutter-sm text-right font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {requests.map((request) => (
                  <tr
                    key={request.id}
                    className="hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors duration-state-change"
                  >
                    <td className="px-gutter-md py-gutter-sm">
                      <div className="flex items-center gap-gutter-sm">
                        <span className="font-code text-code-sm text-light-primary dark:text-dark-primary">
                          {request.problem.contestId}
                          {request.problem.index}
                        </span>
                        <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                          {request.problem.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      <div className="flex flex-col gap-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                            {request.learner.name}
                          </span>
                          {request.learner.inContest && (
                            <span
                              title={request.learner.inContestName || 'Currently in a live contest'}
                              className="px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-label text-[10px] font-semibold"
                            >
                              In Contest
                            </span>
                          )}
                        </div>
                        <span className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {request.learner.cfHandle || 'Unlinked'} · {request.language}
                        </span>
                      </div>
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {request.problem.tags?.join(', ') || 'General'}
                        </span>
                        {request.verdict && (
                          <span className="font-code text-code-sm text-light-secondary dark:text-dark-secondary">
                            {request.verdict}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      <span
                        className={`inline-block px-gutter-sm py-0.5 rounded-sm border font-label text-label-sm ${
                          statusColors[request.status] || statusColors.CLOSED
                        }`}
                      >
                        {statusLabels[request.status] || request.status}
                      </span>
                    </td>
                    <td className="px-gutter-md py-gutter-sm text-right">
                      {tab === 'available' && request.status === 'OPEN' ? (
                        <Button
                          onClick={() => handleClaim(request.id)}
                          disabled={claiming === request.id}
                          size="sm"
                        >
                          {claiming === request.id ? <Spinner size="sm" /> : 'Claim Request'}
                        </Button>
                      ) : (
                        <Link href={`/workspace/${request.id}`}>
                          <Button size="sm">Open Workspace</Button>
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </RouteGuard>
  );
}

export default function MentorRequestsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center">
          <Spinner size="lg" />
        </div>
      }
    >
      <MentorRequestsContent />
    </Suspense>
  );
}
