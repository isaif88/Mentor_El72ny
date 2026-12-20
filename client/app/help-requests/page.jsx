'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext.jsx';
import { useContestMode } from '../../context/ContestModeContext.jsx';
import { Button } from '../../components/Button.jsx';
import { Spinner } from '../../components/Spinner.jsx';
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

const FILTERS = [
  { key: '', label: 'All' },
  { key: 'OPEN', label: 'Open' },
  { key: 'ASSIGNED', label: 'Assigned' },
  { key: 'ANSWERED', label: 'Answered' },
  { key: 'CLOSED', label: 'Closed' },
];

export default function HelpRequestsPage() {
  const { user } = useAuth();
  const { contestMode } = useContestMode();
  const helpBlocked = contestMode || Boolean(user?.inContest);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    fetchRequests();
  }, [statusFilter]);

  const fetchRequests = async () => {
    setLoading(true);

    try {
      const params = new URLSearchParams();
      if (statusFilter) {
        params.append('status', statusFilter);
      }
      const query = params.toString();
      const response = await api.get(query ? `/help-requests?${query}` : '/help-requests');
      setRequests(response.items || []);
    } catch (err) {

      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <RouteGuard allowedRoles={['LEARNER']}>
      <div className="flex-1 max-w-screen-2xl w-full mx-auto px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        <section className="flex flex-wrap items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              My Help Requests
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Track mentor reviews, reveal progressive Hint Ladder steps, and mark problems upsolved.
            </p>
          </div>
          {helpBlocked ? (
            <Button disabled title={user?.inContest ? 'Blocked while in contest' : 'Blocked during Contest Mode'}>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">lock</span>
              <span>{user?.inContest ? 'In Contest' : 'Contest Mode'}</span>
            </Button>
          ) : (
            <Link href="/ask-help">
              <Button>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
                <span>New Request</span>
              </Button>
            </Link>
          )}
        </section>

        <div className="flex flex-wrap gap-2">
          {[
            { key: '', label: 'All', color: '#0F766E' },
            { key: 'OPEN', label: 'Open', color: '#E5AE6C' },
            { key: 'ASSIGNED', label: 'Assigned', color: '#3FA093' },
            { key: 'ANSWERED', label: 'Answered', color: '#8FBCAD' },
            { key: 'CLOSED', label: 'Closed', color: '#8FAAB0' },
          ].map((filter) => {
            const active = statusFilter === filter.key;
            return (
              <button
                key={filter.key || 'ALL'}
                type="button"
                onClick={() => setStatusFilter(filter.key)}
                className="px-3 py-1.5 rounded-lg font-label text-label-md transition-colors cursor-pointer border"
                style={active
                  ? { backgroundColor: filter.color, color: '#141C1E', borderColor: filter.color }
                  : { backgroundColor: 'transparent', color: filter.color, borderColor: filter.color + '55' }}
              >
                {filter.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner size="lg" />
          </div>
        ) : requests.length === 0 ? (
          <div className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg">
            <EmptyState
              title="No requests found"
              description="You haven't submitted any help requests matching this filter yet."
              action={
                helpBlocked ? (
                  <Button disabled>Ask for Help ({user?.inContest ? 'In Contest' : 'Contest Mode'})</Button>
                ) : (
                  <Link href="/ask-help">
                    <Button>Ask for Help</Button>
                  </Link>
                )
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
                    Topics &amp; Verdict
                  </th>
                  <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Status
                  </th>
                  <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Mentor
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
                        <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {request.problem.tags?.join(', ') || 'General'} · {request.language}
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
                    <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                      {request.mentor ? request.mentor.name : 'Unassigned'}
                    </td>
                    <td className="px-gutter-md py-gutter-sm text-right">
                      <Link
                        href={`/help-requests/${request.id}`}
                        className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
                      >
                        Open Hint Ladder →
                      </Link>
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
