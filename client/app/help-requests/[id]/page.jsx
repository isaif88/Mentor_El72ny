'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { api, ApiError } from '../../../lib/api';
import { Button } from '../../../components/Button.jsx';
import { Spinner } from '../../../components/Spinner.jsx';
import { ErrorMessage } from '../../../components/ErrorMessage.jsx';
import { RouteGuard } from '../../../components/RouteGuard.jsx';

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

const levelNames = {
  1: 'Level 1 · Gentle Nudge',
  2: 'Level 2 · Concept',
  3: 'Level 3 · Approach',
  4: 'Level 4 · 10-Min Live Session',
};

export default function RequestDetailPage() {
  const router = useRouter();
  const params = useParams();
  const [request, setRequest] = useState(null);
  const [hints, setHints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [showCloseDialog, setShowCloseDialog] = useState(false);

  useEffect(() => {
    fetchRequest();
  }, [params.id]);

  useEffect(() => {
    if (!request || request.status === 'CLOSED') return;
    const interval = setInterval(() => {
      api.get(`/help-requests/${params.id}`)
        .then((response) => {
          setRequest(response.request);
          setHints(response.hints || []);
        })
        .catch(() => {});
    }, 15000);
    return () => clearInterval(interval);
  }, [params.id, request?.status]);

  const fetchRequest = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get(`/help-requests/${params.id}`);
      setRequest(response.request);
      setHints(response.hints || []);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to fetch request' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFeedback = async (feedback) => {
    setSubmittingFeedback(true);
    setError(null);

    try {
      const sentHints = hints.filter((h) => h.sentAt);
      const latestHint = sentHints[sentHints.length - 1] || hints[hints.length - 1];
      const response = await api.post(
        `/help-requests/${params.id}/hints/${latestHint.level}/feedback`,
        { feedback }
      );
      setRequest(response.request);
      setHints(hints.map((h) => (h.id === latestHint.id ? response.hint : h)));
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to submit feedback' });
      }
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const handleCloseRequest = async (solved) => {
    setError(null);

    try {
      await api.post(`/help-requests/${params.id}/close`, { solved });
      setShowCloseDialog(false);
      fetchRequest();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to close request' });
      }
    }
  };

  if (loading) {
    return (
      <RouteGuard allowedRoles={['LEARNER']}>
        <div className="max-w-screen-2xl w-full mx-auto px-gutter-lg py-section flex justify-center">
          <Spinner size="lg" />
        </div>
      </RouteGuard>
    );
  }

  if (error || !request) {
    return (
      <RouteGuard allowedRoles={['LEARNER']}>
        <div className="max-w-screen-2xl w-full mx-auto px-gutter-lg py-section flex flex-col gap-gutter-md">
          <ErrorMessage error={error || { message: 'Request not found' }} />
          <div>
            <Button variant="outline" onClick={() => router.push('/help-requests')}>
              Back to Requests
            </Button>
          </div>
        </div>
      </RouteGuard>
    );
  }

  const sentHints = hints.filter((h) => h.sentAt);
  const latestSentHint = sentHints[sentHints.length - 1];
  const canGiveFeedback =
    latestSentHint && latestSentHint.sentAt && !latestSentHint.learnerFeedback && request.status !== 'CLOSED';
  const codeLines = (request.code || '').split('\n');

  return (
    <RouteGuard allowedRoles={['LEARNER']}>
      <div className="flex-1 max-w-screen-2xl w-full mx-auto px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">

        <section className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <Link
                href="/help-requests"
                className="inline-flex items-center gap-gutter-xs text-light-primary dark:text-dark-primary font-label text-label-md hover:underline"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_back</span>
                <span>Back to Requests</span>
              </Link>
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">·</span>
              <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {request.problem.contestId}
                {request.problem.index} — {request.problem.name}
              </h1>
              {request.verdict && (
                <span className="px-gutter-sm py-gutter-xs rounded-sm bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container border border-light-error dark:border-dark-error font-code text-code-sm tabular-nums">
                  {request.verdict}
                </span>
              )}
              <span
                className={`px-gutter-sm py-gutter-xs rounded-sm border font-label text-label-sm ${
                  statusColors[request.status] || statusColors.CLOSED
                }`}
              >
                {statusLabels[request.status] || request.status}
              </span>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {request.mentor ? (
                <>
                  Reviewed by Mentor{' '}
                  <span className="text-light-on-surface dark:text-dark-on-surface font-label text-label-md">
                    {request.mentor.name}
                  </span>
                </>
              ) : (
                'Waiting for a topic-verified mentor to claim this request'
              )}
              {request.problem.tags?.length > 0 ? ` · Topics: ${request.problem.tags.join(', ')}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <Button variant="outline" size="sm" onClick={fetchRequest}>
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">refresh</span>
              <span>Refresh</span>
            </Button>
            {request.status !== 'CLOSED' && (
              <Button variant="success" onClick={() => setShowCloseDialog(true)}>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">task_alt</span>
                <span>Mark as Upsolved / Close</span>
              </Button>
            )}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">

          <div className="lg:col-span-6 flex flex-col gap-gutter-md">
            <section className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
              <header className="px-gutter-md py-gutter-sm bg-light-surface-container dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
                <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Your Submission
                </span>
                <span className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {request.language}
                </span>
              </header>
              <div className="p-gutter-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest overflow-x-auto">
                <pre className="font-code text-code-md text-light-on-surface dark:text-dark-on-surface leading-relaxed tabular-nums">
                  {codeLines.map((line, i) => (
                    <div key={i} className="flex">
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant select-none mr-4 w-7 text-right shrink-0">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="whitespace-pre">{line}</span>
                    </div>
                  ))}
                </pre>
              </div>
              {request.note && (
                <footer className="px-gutter-md py-gutter-sm bg-light-surface-container dark:bg-dark-surface-container border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                      Your Note:
                    </span>{' '}
                    {request.note}
                  </p>
                </footer>
              )}
            </section>

            <section className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
              <div className="flex flex-wrap items-center gap-gutter-xs">
                {request.problem.tags?.map((tag) => (
                  <span
                    key={tag}
                    className="px-gutter-sm py-0.5 rounded-sm bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    {tag}
                  </span>
                ))}
                {request.problem.rating && (
                  <span className="font-code text-code-sm text-light-primary dark:text-dark-primary ml-1 tabular-nums">
                    Rating {request.problem.rating}
                  </span>
                )}
              </div>
              <a
                href={request.problem.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
              >
                Open on Codeforces →
              </a>
            </section>
          </div>

          <section className="lg:col-span-6 rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <header className="border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm flex items-center justify-between">
              <div>
                <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  Your Hint Ladder
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Try fixing your code after each hint before requesting the next level.
                </p>
              </div>
              <span className="font-code text-code-sm text-light-primary dark:text-dark-primary tabular-nums">
                {sentHints.length} / 4 sent
              </span>
            </header>

            {hints.length === 0 ? (
              <div className="rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg text-center flex flex-col items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-[28px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                  hourglass_top
                </span>
                <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Waiting for Mentor Review
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-sm">
                  No hints sent yet. A verified BATU ICPC mentor will review your code and unlock Level 1 shortly.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-gutter-sm">
                {hints.map((hint) => {
                  const isSent = Boolean(hint.sentAt);
                  return (
                    <article
                      key={hint.id}
                      className={`rounded border p-gutter-md flex flex-col gap-gutter-xs ${
                        isSent
                          ? 'bg-light-surface-container dark:bg-dark-surface-container border-light-primary dark:border-dark-primary'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-light-outline-variant dark:border-dark-outline-variant opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <span
                          className={`font-label text-label-md ${
                            isSent
                              ? 'text-light-primary dark:text-dark-primary'
                              : 'text-light-on-surface dark:text-dark-on-surface'
                          }`}
                        >
                          {levelNames[hint.level] || `Level ${hint.level}`}
                        </span>
                        <div className="flex items-center gap-gutter-sm">
                          {isSent && !hint.learnerFeedback && (
                            <span className="font-label text-label-sm text-success">Unlocked</span>
                          )}
                          {hint.learnerFeedback === 'HELPED' && (
                            <span className="font-label text-label-sm text-success">Helped ✓</span>
                          )}
                          {hint.learnerFeedback === 'STILL_STUCK' && (
                            <span className="font-label text-label-sm text-warning">Still Stuck</span>
                          )}
                          {!isSent && (
                            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              Pending Mentor Approval
                            </span>
                          )}
                        </div>
                      </div>
                      {isSent && (
                        <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-pretty">
                          {hint.finalText}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}

            {canGiveFeedback && (
              <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
                <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  Did Level {latestSentHint.level} help you get Accepted?
                </span>
                <div className="flex gap-gutter-sm">
                  <Button
                    onClick={() => handleFeedback('HELPED')}
                    disabled={submittingFeedback}
                    className="flex-1"
                  >
                    {submittingFeedback ? <Spinner size="sm" /> : 'Yes, It Helped!'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => handleFeedback('STILL_STUCK')}
                    disabled={submittingFeedback}
                    className="flex-1"
                  >
                    {submittingFeedback ? <Spinner size="sm" /> : 'Still Stuck (Unlock Next)'}
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>

        {showCloseDialog && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-gutter-md">
            <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg max-w-md w-full flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                Close Help Request
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Did you solve this problem on Codeforces?
              </p>
              <div className="flex gap-gutter-sm">
                <Button onClick={() => handleCloseRequest(true)} className="flex-1">
                  Yes, Solved
                </Button>
                <Button variant="outline" onClick={() => handleCloseRequest(false)} className="flex-1">
                  No, Close Anyway
                </Button>
              </div>
              <Button variant="ghost" onClick={() => setShowCloseDialog(false)} className="w-full">
                Cancel
              </Button>
            </div>
          </div>
        )}

        <ErrorMessage error={error} />
      </div>
    </RouteGuard>
  );
}
