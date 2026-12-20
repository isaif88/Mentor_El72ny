'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

export default function MentorInboxPage() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchRequests();
  }, [filter]);

  const fetchRequests = async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      params.set('scope', 'mine');
      if (filter !== 'all' && filter !== 'unread') {
        params.set('status', filter);
      }
      const response = await api.get(`/help-requests?${params.toString()}`);
      const items = response.items || [];
      setRequests(
        filter === 'unread'
          ? items.filter((r) => r.status === 'OPEN' || r.status === 'ASSIGNED')
          : items
      );
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to fetch requests' });
      }
    } finally {
      setLoading(false);
    }
  };

  const filterOptions = [
    { value: 'all', label: 'All' },
    { value: 'unread', label: 'Unread' },
    { value: 'OPEN', label: 'New Requests' },
    { value: 'ASSIGNED', label: 'In Progress' },
    { value: 'ANSWERED', label: 'Completed' },
  ];

  const getPriority = (request) => {
    if (request.priority === 'URGENT') return 'urgent';
    if (request.priority === 'HIGH') return 'high';
    if (request.status === 'OPEN') return 'normal';
    return 'low';
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'urgent': return 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container';
      case 'high': return 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container';
      case 'normal': return 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container';
      default: return 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant';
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
            Mentor Inbox
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Smart inbox to manage your mentorship requests
          </p>
        </div>

        <div className="mb-6 flex gap-4">
          {filterOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => setFilter(option.value)}
              className={`px-4 py-2 rounded-lg font-label text-label-md transition-colors ${
                filter === option.value
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        {requests.length > 0 ? (
          <div className="space-y-3">
            {requests.map((request) => {
              const isActionable = request.status === 'OPEN' || request.status === 'ASSIGNED';
              const tags = request.problem?.tags || request.tags || [];
              return (
              <Link
                key={request.id}
                href={`/workspace/${request.id}`}
                className={`block p-4 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors ${
                  isActionable ? 'border-l-4 border-l-light-primary dark:border-l-dark-primary' : ''
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-label text-label-md">
                      {(request.learner?.name || 'L')[0].toUpperCase()}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                          {request.learner?.name || 'Learner'}
                        </p>
                        {request.learner?.inContest && (
                          <span
                            title={request.learner.inContestName || 'Currently in a live contest'}
                            className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-label text-[10px] font-semibold"
                          >
                            In Contest
                          </span>
                        )}
                      </div>
                      <p className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {request.learner?.cfHandle || 'Unlinked'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-1 rounded-lg font-label text-label-sm ${getPriorityColor(getPriority(request))}`}
                    >
                      {getPriority(request).toUpperCase()}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-lg font-label text-label-sm ${
                        request.status === 'OPEN'
                          ? 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container'
                          : request.status === 'ASSIGNED'
                          ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                          : 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                      }`}
                    >
                      {request.status}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-4 mb-2">
                  <p className="font-code text-code-sm text-light-primary dark:text-dark-primary">
                    {request.problem.contestId}{request.problem.index}
                  </p>
                  <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {request.problem.name}
                  </p>
                </div>
                <div className="flex items-center justify-between">
                  <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {new Date(request.createdAt).toLocaleDateString()} · {tags.join(', ') || 'No tags'}
                  </p>
                  {isActionable && (
                    <span className="px-2 py-1 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm">
                      Action Needed
                    </span>
                  )}
                </div>
              </Link>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="No requests found"
            description="No mentorship requests match your criteria."
          />
        )}
      </div>
    </RouteGuard>
  );
}
