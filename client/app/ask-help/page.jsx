'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext.jsx';
import { useContestMode } from '../../context/ContestModeContext.jsx';
import { Input, Textarea } from '../../components/Input.jsx';
import { Button } from '../../components/Button.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

function AskHelpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, refreshUser } = useAuth();
  const { contestMode } = useContestMode();
  const [formData, setFormData] = useState({
    contestId: '',
    problemIndex: '',
    language: 'CPP',
    verdict: '',
    code: '',
    note: '',
  });
  const [prefilledMeta, setPrefilledMeta] = useState({ name: '', tags: [], rating: '' });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    refreshUser?.().catch(() => {});
  }, [refreshUser]);

  useEffect(() => {
    const cid = searchParams.get('contestId');
    const idx = searchParams.get('index');
    const pname = searchParams.get('name');
    const ptags = searchParams.get('tags');
    const prating = searchParams.get('rating');
    if (cid || idx) {
      setFormData((prev) => ({
        ...prev,
        contestId: cid || prev.contestId,
        problemIndex: idx || prev.problemIndex,
      }));
    }
    if (pname || ptags || prating) {
      setPrefilledMeta({
        name: pname || '',
        tags: ptags ? ptags.split(',').map((t) => t.trim()).filter(Boolean) : [],
        rating: prating || '',
      });
    }
  }, [searchParams]);

  const isBlockedByContest = Boolean(contestMode || user?.inContest);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const payload = {
        contestId: formData.contestId,
        problemIndex: formData.problemIndex,
        language: formData.language,
        code: formData.code,
      };

      if (formData.verdict) {
        payload.verdict = formData.verdict;
      }
      if (formData.note) {
        payload.note = formData.note;
      }

      const response = await api.post('/help-requests', payload);
      router.push(`/help-requests/${response.request.id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to submit help request' });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <RouteGuard allowedRoles={['LEARNER']}>
      <div className="flex-1 max-w-3xl w-full mx-auto px-gutter-lg py-section flex flex-col gap-gutter-lg">
        <div className="flex items-center justify-between gap-gutter-md">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary font-label text-label-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_back</span>
            <span>Back to Dashboard</span>
          </Link>
          <span className="px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm">
            Routed to Topic Mentor
          </span>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
            Mentor Hint Ladder Request
          </span>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Ask for Help
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Share your stuck Codeforces problem and code. A verified BATU ICPC mentor will review and send progressive
            hints without spoiling the solution.
          </p>
        </div>

        {(contestMode || user?.inContest) && (
          <div className="rounded bg-warning-container border border-warning p-gutter-md flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[20px] text-on-warning-container" aria-hidden="true">
              lock_clock
            </span>
            <p className="font-label text-label-md text-on-warning-container">
              {user?.inContest
                ? `You are currently marked In Contest${user.inContestName ? ` (${user.inContestName})` : ''}. Leave the contest on the Contests page before asking for help.`
                : 'Contest Mode is active. Help requests are disabled during live contests.'}
            </p>
          </div>
        )}

        {prefilledMeta.name && (
          <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-4 py-3 font-label text-label-md text-light-on-surface dark:text-dark-on-surface flex flex-wrap items-center justify-between gap-2">
            <div>
              Selected Problem: <strong>{formData.contestId}{formData.problemIndex} — {prefilledMeta.name}</strong>
              {prefilledMeta.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {prefilledMeta.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-label text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
            {prefilledMeta.rating && (
              <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-code text-code-sm">
                Rating {prefilledMeta.rating}
              </span>
            )}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <Input
              label="Contest ID"
              type="text"
              value={formData.contestId}
              onChange={(e) => {
                setFormData({ ...formData, contestId: e.target.value });
                setPrefilledMeta({ name: '', tags: [], rating: '' });
              }}
              placeholder="e.g., 1921"
              required
            />
            <Input
              label="Problem Index"
              type="text"
              value={formData.problemIndex}
              onChange={(e) => {
                setFormData({ ...formData, problemIndex: e.target.value });
                setPrefilledMeta({ name: '', tags: [], rating: '' });
              }}
              placeholder="e.g., C"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Language
              </label>
              <select
                value={formData.language}
                onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                className="rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
              >
                <option value="CPP">GNU C++20</option>
                <option value="JAVA">Java</option>
                <option value="PYTHON">Python 3</option>
              </select>
            </div>

            <Input
              label="Verdict (optional)"
              type="text"
              value={formData.verdict}
              onChange={(e) => setFormData({ ...formData, verdict: e.target.value })}
              placeholder="e.g., WA on test 7"
            />
          </div>

          <Textarea
            label="Your Code"
            value={formData.code}
            onChange={(e) => setFormData({ ...formData, code: e.target.value })}
            placeholder="Paste your Codeforces submission code here..."
            rows={12}
            required
            className="font-code text-code-md"
          />

          <Textarea
            label="Note for Mentor (optional)"
            value={formData.note}
            onChange={(e) => setFormData({ ...formData, note: e.target.value })}
            placeholder="Describe where you got stuck or what test case fails..."
            rows={3}
          />

          <ErrorMessage error={error} />

          <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
            <Link href="/help-requests">
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </Link>
            <Button type="submit" disabled={loading || isBlockedByContest}>
              {loading
                ? <Spinner size="sm" />
                : user?.inContest
                ? 'Blocked (In Contest)'
                : contestMode
                ? 'Contest Mode Active'
                : 'Route to Mentor'}
            </Button>
          </div>
        </form>
      </div>
    </RouteGuard>
  );
}

export default function AskHelpPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center">
          <Spinner size="lg" />
        </div>
      }
    >
      <AskHelpContent />
    </Suspense>
  );
}
