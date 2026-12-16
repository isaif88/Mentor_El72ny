'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { api, ApiError } from '../../../lib/api';
import { useContestMode } from '../../../context/ContestModeContext.jsx';
import { Button } from '../../../components/Button.jsx';
import { Spinner } from '../../../components/Spinner.jsx';
import { ErrorMessage } from '../../../components/ErrorMessage.jsx';
import { RouteGuard } from '../../../components/RouteGuard.jsx';
import { Textarea } from '../../../components/Input.jsx';

const strengthColors = {
  WEAK: 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container border-light-error dark:border-dark-error',
  MEDIUM: 'bg-warning-container text-on-warning-container border-warning',
  STRONG: 'bg-success-container text-on-success-container border-success',
};

const levelTitles = {
  1: 'Level 1 · Gentle Nudge',
  2: 'Level 2 · Concept',
  3: 'Level 3 · Approach',
  4: 'Level 4 · Live 10-min Session',
};

export default function WorkspacePage() {
  const router = useRouter();
  const params = useParams();
  const { contestMode } = useContestMode();
  const [request, setRequest] = useState(null);
  const [hints, setHints] = useState([]);
  const [topicHistory, setTopicHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [generatingDraft, setGeneratingDraft] = useState(false);
  const [saving, setSaving] = useState(null);
  const [sending, setSending] = useState(null);
  const [drafts, setDrafts] = useState({ 1: '', 2: '', 3: '', 4: '' });
  const [aiError, setAiError] = useState(null);

  useEffect(() => {
    fetchRequest();
  }, [params.id]);

  const fetchRequest = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get(`/help-requests/${params.id}`);
      setRequest(response.request);
      setHints(response.hints || []);
      setTopicHistory(response.topicHistory || []);

      const newDrafts = { 1: '', 2: '', 3: '', 4: '' };
      response.hints?.forEach((hint) => {
        newDrafts[hint.level] = hint.finalText || hint.aiDraft || '';
      });
      setDrafts(newDrafts);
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

  const handleGenerateDraft = async () => {
    setGeneratingDraft(true);
    setAiError(null);

    try {
      const response = await api.post(`/help-requests/${params.id}/draft-hints`);
      response.hints.forEach((hint) => {
        setDrafts((prev) => ({ ...prev, [hint.level]: hint.aiDraft }));
      });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'AI_OUTPUT_REJECTED') {
          setAiError({ message: 'AI output rejected. Please write the hints manually.' });
        } else if (err.code === 'AI_UNAVAILABLE') {
          setAiError({ message: 'AI service unavailable. Please try again later or write hints manually.' });
        } else {
          setAiError(err);
        }
      } else {
        setAiError({ message: 'Failed to generate draft' });
      }
    } finally {
      setGeneratingDraft(false);
    }
  };

  const handleSaveHint = async (level) => {
    setSaving(level);
    setError(null);

    try {
      const response = await api.put(`/help-requests/${params.id}/hints/${level}`, {
        finalText: drafts[level],
      });
      setHints((prev) => {
        const exists = prev.some((h) => h.level === level);
        return exists
          ? prev.map((h) => (h.level === level ? response.hint : h))
          : [...prev, response.hint];
      });
      return response.hint;
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to save hint' });
      }
      return null;
    } finally {
      setSaving(null);
    }
  };

  const handleSendHint = async (level) => {
    setSending(level);
    setError(null);

    try {
      const existing = hints.find((h) => h.level === level);
      if (!existing || existing.finalText !== drafts[level]) {
        const saved = await api.put(`/help-requests/${params.id}/hints/${level}`, {
          finalText: drafts[level],
        });
        setHints((prev) => {
          const exists = prev.some((h) => h.level === level);
          return exists
            ? prev.map((h) => (h.level === level ? saved.hint : h))
            : [...prev, saved.hint];
        });
      }

      const response = await api.post(`/help-requests/${params.id}/hints/${level}/send`);
      setHints((prev) => prev.map((h) => (h.level === level ? response.hint : h)));
      if (response.request) {
        setRequest(response.request);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'LEVEL_LOCKED') {
          setError({
            message: 'This level is locked. Previous hint must be sent and learner must mark it as "Still Stuck".',
          });
        } else {
          setError(err);
        }
      } else {
        setError({ message: 'Failed to send hint' });
      }
    } finally {
      setSending(null);
    }
  };

  const isLevelLocked = (level) => {
    if (level === 1) return false;
    const prevHint = hints.find((h) => h.level === level - 1);
    if (!prevHint || !prevHint.sentAt) return true;
    if (prevHint.learnerFeedback !== 'STILL_STUCK') return true;
    return false;
  };

  const getHintStatus = (level) => {
    const hint = hints.find((h) => h.level === level);
    if (!hint || !hint.sentAt) return 'draft';
    if (hint.learnerFeedback === 'HELPED') return 'helped';
    if (hint.learnerFeedback === 'STILL_STUCK') return 'still_stuck';
    return 'sent';
  };

  if (loading) {
    return (
      <RouteGuard allowedRoles={['MENTOR']}>
        <div className="max-w-screen-2xl w-full mx-auto px-gutter-lg py-section flex justify-center">
          <Spinner size="lg" />
        </div>
      </RouteGuard>
    );
  }

  if (error || !request) {
    return (
      <RouteGuard allowedRoles={['MENTOR']}>
        <div className="max-w-screen-2xl w-full mx-auto px-gutter-lg py-section flex flex-col gap-gutter-md">
          <ErrorMessage error={error || { message: 'Request not found' }} />
          <div>
            <Button variant="outline" onClick={() => router.push('/mentor-requests')}>
              Back to Requests
            </Button>
          </div>
        </div>
      </RouteGuard>
    );
  }

  const codeLines = (request.code || '').split('\n');

  return (
    <RouteGuard allowedRoles={['MENTOR']}>
      <div className="flex-1 max-w-screen-2xl w-full mx-auto px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        {/* Request Header Bar */}
        <section className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                HELP-{request.id}
              </span>
              <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {request.problem.contestId}
                {request.problem.index} — {request.problem.name}
              </h1>
              {request.verdict && (
                <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-sm bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container border border-light-error dark:border-dark-error font-code text-code-sm tabular-nums">
                  {request.verdict}
                </span>
              )}
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Learner{' '}
              <span className="font-code text-code-sm text-light-on-surface dark:text-dark-on-surface">
                {request.learner?.cfHandle || request.learner?.name}
              </span>{' '}
              · Topics:{' '}
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                {request.problem.tags?.join(', ') || 'General'}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md">
              <span className="material-symbols-outlined text-[16px] text-success" aria-hidden="true">
                verified_user
              </span>
              <span>AI Input Sanitized</span>
            </span>
            <Link href="/mentor-requests">
              <Button variant="outline" size="sm">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_back</span>
                <span>Back to Queue</span>
              </Button>
            </Link>
          </div>
        </section>

        {/* 2-Pane Split Workbench */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Left Pane (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
            <article className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
              <header className="px-gutter-md py-gutter-sm bg-light-surface-container dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm">
                  <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                    code
                  </span>
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Learner Submission ({request.language})
                  </h2>
                </div>
                <span className="px-gutter-sm py-gutter-xs rounded-sm bg-warning-container text-on-warning-container border border-warning font-label text-label-sm">
                  Untrusted Input · Prompt-Injection Guard Active
                </span>
              </header>

              <div className="p-gutter-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest overflow-x-auto max-h-[420px] overflow-y-auto">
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

              <footer className="px-gutter-md py-gutter-sm bg-light-surface-container dark:bg-dark-surface-container border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Learner Note:
                  </span>{' '}
                  {request.note ? `"${request.note}"` : 'No note attached.'}
                </p>
                <a
                  href={request.problem.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                >
                  Open Problem on CF →
                </a>
              </footer>
            </article>

            {/* Problem Meta + Topic History */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-stretch">
              <article className="h-full rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                <header className="flex items-center justify-between gap-gutter-sm">
                  <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Problem Details
                  </h3>
                  {request.problem.rating && (
                    <span className="font-code text-code-sm text-light-primary dark:text-dark-primary tabular-nums">
                      Rating {request.problem.rating}
                    </span>
                  )}
                </header>
                <div className="flex flex-wrap gap-gutter-xs">
                  {request.problem.tags?.map((tag) => (
                    <span
                      key={tag}
                      className="px-gutter-sm py-0.5 rounded-sm bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                {request.failingTest && (
                  <pre className="mt-1 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm font-code text-code-sm text-light-on-surface dark:text-dark-on-surface overflow-x-auto">
                    {request.failingTest}
                  </pre>
                )}
              </article>

              <article className="h-full rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                <header className="flex items-center justify-between gap-gutter-sm">
                  <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Learner Topic History
                  </h3>
                  <span className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {topicHistory.length} topics
                  </span>
                </header>
                {topicHistory.length > 0 ? (
                  <div className="flex flex-col gap-gutter-sm">
                    {topicHistory.map((topic) => (
                      <div key={topic.topicId} className="flex items-center justify-between gap-gutter-sm">
                        <div>
                          <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface capitalize">
                            {topic.name}
                          </p>
                          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                            Solved: {topic.solvedCount} · Failed: {topic.failedCount}
                          </p>
                        </div>
                        <div className="flex items-center gap-gutter-xs">
                          <div className="w-20 h-2 bg-light-surface-container dark:bg-dark-surface-container rounded overflow-hidden">
                            <div
                              className="h-full bg-light-primary dark:bg-dark-primary"
                              style={{ width: `${topic.score}%` }}
                            />
                          </div>
                          <span
                            className={`px-1.5 py-0.5 rounded-sm border font-label text-label-sm ${
                              strengthColors[topic.strength] || strengthColors.MEDIUM
                            }`}
                          >
                            {topic.score}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    No topic history available.
                  </p>
                )}
              </article>
            </div>
          </div>

          {/* Right Pane (5 cols): Hint Ladder */}
          <aside className="lg:col-span-5 flex flex-col gap-gutter-md">
            <div className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
              <header className="flex flex-wrap items-start justify-between gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                    Hint Ladder
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                    AI-drafted progressive hints. Never reveals full code. Edit and approve before sending.
                  </p>
                </div>
                <div className="flex items-center gap-gutter-xs">
                  <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-sm bg-success-container text-on-success-container border border-success font-label text-label-sm shrink-0">
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      check_circle
                    </span>
                    <span>Output Filter Clean</span>
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleGenerateDraft}
                    disabled={generatingDraft || contestMode}
                  >
                    {generatingDraft ? <Spinner size="sm" /> : 'AI Draft'}
                  </Button>
                </div>
              </header>

              <ErrorMessage error={aiError} />

              <div className="flex flex-col gap-gutter-sm">
                {[1, 2, 3, 4].map((level) => {
                  const locked = isLevelLocked(level);
                  const status = getHintStatus(level);
                  const hint = hints.find((h) => h.level === level);
                  const isSent = Boolean(hint?.sentAt);

                  return (
                    <article
                      key={level}
                      className={`rounded border p-gutter-md flex flex-col gap-gutter-sm ${
                        isSent
                          ? 'bg-light-surface-container dark:bg-dark-surface-container border-light-primary dark:border-dark-primary'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-light-outline-variant dark:border-dark-outline-variant'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <span
                          className={`px-gutter-sm py-gutter-xs rounded-sm border font-label text-label-sm ${
                            isSent
                              ? 'bg-success-container text-on-success-container border-success'
                              : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant'
                          }`}
                        >
                          {levelTitles[level]}
                        </span>

                        <div className="flex items-center gap-gutter-xs">
                          {locked && (
                            <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">lock</span>
                              <span>Locked</span>
                            </span>
                          )}
                          {!locked && status === 'draft' && (
                            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              Pending Review
                            </span>
                          )}
                          {status === 'sent' && (
                            <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                              Sent
                            </span>
                          )}
                          {status === 'helped' && (
                            <span className="font-label text-label-sm text-success">Helped ✓</span>
                          )}
                          {status === 'still_stuck' && (
                            <span className="font-label text-label-sm text-warning">Still Stuck</span>
                          )}
                        </div>
                      </div>

                      {level <= 3 && drafts[level] && !isSent && (
                        <p className="font-label text-label-sm text-warning">
                          Draft ready — review and edit before approving
                        </p>
                      )}

                      <Textarea
                        value={drafts[level]}
                        onChange={(e) => setDrafts((prev) => ({ ...prev, [level]: e.target.value }))}
                        placeholder={
                          level === 4
                            ? 'Unlocks if learner remains stuck after Level 3 (live session note)...'
                            : 'Write or edit your progressive hint...'
                        }
                        rows={3}
                        disabled={locked || isSent}
                        className="font-body text-body-md"
                      />

                      {!locked && !isSent && (
                        <div className="flex items-center justify-end gap-gutter-xs">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleSaveHint(level)}
                            disabled={saving === level}
                          >
                            {saving === level ? <Spinner size="sm" /> : 'Save Draft'}
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleSendHint(level)}
                            disabled={sending === level || !drafts[level] || contestMode}
                          >
                            {sending === level ? <Spinner size="sm" /> : 'Approve & Send'}
                          </Button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              <footer className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Only approved and sent levels are visible to the learner.
                </p>
              </footer>
            </div>
          </aside>
        </div>

        <ErrorMessage error={error} />
      </div>
    </RouteGuard>
  );
}
