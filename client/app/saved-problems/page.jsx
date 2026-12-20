'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext.jsx';
import { useContestMode } from '../../context/ContestModeContext.jsx';
import { Button } from '../../components/Button.jsx';
import { Input } from '../../components/Input.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

const STATUS_CYCLE = {
  SAVED: 'IN_PROGRESS',
  IN_PROGRESS: 'SOLVED',
  SOLVED: 'SAVED',
  NEED_PRACTICE: 'IN_PROGRESS',
  NEED_MENTOR_HELP: 'IN_PROGRESS',
};

export default function SavedProblemsPage() {
  const { user } = useAuth();
  const { contestMode } = useContestMode();
  const helpBlocked = contestMode || Boolean(user?.inContest);

  const [filter, setFilter] = useState('ALL');
  const [showAddForm, setShowAddForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [newProblem, setNewProblem] = useState({
    contestId: '',
    index: '',
    name: '',
    topic: 'greedy',
    rating: '1000',
    notes: '',
  });

  const [savedProblems, setSavedProblems] = useState([]);

  const loadSavedProblems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/learners/me/saved-problems');
      setSavedProblems(res.items || []);
    } catch (err) {
      setError(err instanceof ApiError ? err : { message: 'Failed to load saved problems.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSavedProblems();
  }, [loadSavedProblems]);

  const toggleStatus = async (problem) => {
    const nextStatus = STATUS_CYCLE[problem.status] || 'SAVED';
    setError(null);
    try {
      const res = await api.patch(`/learners/me/saved-problems/${problem.id}`, {
        status: nextStatus,
      });
      setSavedProblems((prev) =>
        prev.map((p) => (p.id === problem.id ? res.item || { ...p, status: nextStatus } : p))
      );
    } catch (err) {
      setError(err instanceof ApiError ? err : { message: 'Failed to update problem status.' });
    }
  };

  const removeProblem = async (id) => {
    setError(null);
    try {
      await api.delete(`/learners/me/saved-problems/${id}`);
      setSavedProblems((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      setError(err instanceof ApiError ? err : { message: 'Failed to remove saved problem.' });
    }
  };

  const handleAddProblem = async (e) => {
    e.preventDefault();
    const contestIdNum = Number(newProblem.contestId.trim());
    const index = newProblem.index.trim().toUpperCase();
    const name = newProblem.name.trim();
    if (!contestIdNum || !index || !name) return;

    setSaving(true);
    setError(null);
    try {
      const res = await api.post('/learners/me/saved-problems', {
        contestId: contestIdNum,
        problemIndex: index,
        title: `${contestIdNum}${index} - ${name}`,
        url: `https://codeforces.com/problemset/problem/${contestIdNum}/${index}`,
        topicName: newProblem.topic.trim() || 'general',
        difficulty: newProblem.rating ? Number(newProblem.rating) : undefined,
        notes: newProblem.notes.trim() || undefined,
        status: 'SAVED',
      });
      if (res.item) {
        setSavedProblems((prev) => {
          const exists = prev.some((p) => p.id === res.item.id);
          return exists ? prev.map((p) => (p.id === res.item.id ? res.item : p)) : [res.item, ...prev];
        });
      }
      setNewProblem({ contestId: '', index: '', name: '', topic: 'greedy', rating: '1000', notes: '' });
      setShowAddForm(false);
    } catch (err) {
      setError(err instanceof ApiError ? err : { message: 'Failed to save problem.' });
    } finally {
      setSaving(false);
    }
  };

  const buildAskHelpHref = (problem) => {
    const params = new URLSearchParams();
    if (problem.contestId) params.set('contestId', String(problem.contestId));
    if (problem.problemIndex) params.set('index', problem.problemIndex);
    if (problem.title) params.set('name', problem.title);
    if (problem.topicName && problem.topicName !== 'contest') params.set('tags', problem.topicName);
    if (problem.difficulty) params.set('rating', String(problem.difficulty));
    const qs = params.toString();
    return qs ? `/ask-help?${qs}` : '/ask-help';
  };

  const filtered = filter === 'ALL' ? savedProblems : savedProblems.filter((p) => p.status === filter);

  return (
    <RouteGuard allowedRoles={['LEARNER']}>
      <div className="max-w-screen-2xl w-full mx-auto px-gutter-lg py-section">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
              Saved Problems
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Problems and contests you&apos;ve bookmarked to revisit and upsolve later
            </p>
          </div>
          <Button type="button" onClick={() => setShowAddForm((prev) => !prev)}>
            <span className="material-symbols-outlined text-[18px]">bookmark_add</span>
            <span>Save New Problem</span>
          </Button>
        </div>

        <ErrorMessage error={error} onDismiss={() => setError(null)} />

        {showAddForm && (
          <form
            onSubmit={handleAddProblem}
            className="mb-6 p-6 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-primary dark:border-dark-primary space-y-4"
          >
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Bookmark a Codeforces Problem
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <Input
                label="Contest ID"
                type="number"
                value={newProblem.contestId}
                onChange={(e) => setNewProblem({ ...newProblem, contestId: e.target.value })}
                placeholder="1921"
                required
              />
              <Input
                label="Index"
                value={newProblem.index}
                onChange={(e) => setNewProblem({ ...newProblem, index: e.target.value })}
                placeholder="C"
                required
              />
              <div className="lg:col-span-2">
                <Input
                  label="Problem Name"
                  value={newProblem.name}
                  onChange={(e) => setNewProblem({ ...newProblem, name: e.target.value })}
                  placeholder="Sending Messages"
                  required
                />
              </div>
              <Input
                label="Rating"
                type="number"
                value={newProblem.rating}
                onChange={(e) => setNewProblem({ ...newProblem, rating: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Topic"
                value={newProblem.topic}
                onChange={(e) => setNewProblem({ ...newProblem, topic: e.target.value })}
                placeholder="greedy, dp..."
              />
              <Input
                label="Notes (optional)"
                value={newProblem.notes}
                onChange={(e) => setNewProblem({ ...newProblem, notes: e.target.value })}
                placeholder="Idea to try later..."
              />
            </div>
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setShowAddForm(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Problem'}
              </Button>
            </div>
          </form>
        )}

        <div className="mb-6 flex flex-wrap gap-2">
          {['ALL', 'SAVED', 'IN_PROGRESS', 'SOLVED'].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-xl font-label text-label-sm transition-colors cursor-pointer ${
                filter === status
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary'
              }`}
            >
              {status.replace('_', ' ')}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Spinner />
          </div>
        ) : filtered.length > 0 ? (
          <div className="space-y-4">
            {filtered.map((problem) => (
              <div
                key={problem.id}
                className="p-5 bg-light-surface dark:bg-dark-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      {problem.contestId && problem.problemIndex && (
                        <a
                          href={problem.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-code text-code-md text-light-primary dark:text-dark-primary hover:underline"
                        >
                          {problem.contestId}{problem.problemIndex}
                        </a>
                      )}
                      {problem.difficulty && (
                        <span className="px-2 py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant font-code text-[11px]">
                          Rating: {problem.difficulty}
                        </span>
                      )}
                    </div>
                    <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {problem.title}
                    </p>
                    {problem.topicName && (
                      <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                        Topic: {problem.topicName}
                      </p>
                    )}
                    {problem.notes && (
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2">
                        Notes: {problem.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleStatus(problem)}
                      title="Click to cycle status"
                      className={`px-3 py-1 rounded-full font-label text-label-sm cursor-pointer ${
                        problem.status === 'SOLVED'
                          ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                          : problem.status === 'IN_PROGRESS'
                          ? 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container'
                          : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {problem.status.replace('_', ' ')}
                    </button>
                    <div className="flex flex-wrap justify-end gap-2">
                      <a
                        href={problem.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-90 transition-opacity"
                      >
                        Open on Codeforces
                      </a>
                      {problem.topicName !== 'contest' && (
                        helpBlocked ? (
                          <button
                            type="button"
                            disabled
                            title={user?.inContest ? 'Blocked while in contest' : 'Blocked during Contest Mode'}
                            className="px-3 py-1.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm opacity-50 cursor-not-allowed"
                          >
                            Ask for Help
                          </button>
                        ) : (
                          <Link
                            href={buildAskHelpHref(problem)}
                            className="px-3 py-1.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-sm hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors"
                          >
                            Ask for Help
                          </Link>
                        )
                      )}
                      <button
                        type="button"
                        onClick={() => removeProblem(problem.id)}
                        className="px-3 py-1.5 rounded-lg bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-label text-label-sm hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No saved problems found"
            description="Bookmark problems from the Problemset or Contests page, or switch status filter."
            action={
              <Link href="/problemset">
                <Button>Browse Problemset</Button>
              </Link>
            }
          />
        )}
      </div>
    </RouteGuard>
  );
}
