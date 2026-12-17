'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '../../components/Button.jsx';
import { Input } from '../../components/Input.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

export default function SavedProblemsPage() {
  const [filter, setFilter] = useState('ALL');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newProblem, setNewProblem] = useState({
    contestId: '',
    index: '',
    name: '',
    topic: 'greedy',
    rating: '1000',
    notes: '',
  });

  const [savedProblems, setSavedProblems] = useState([
    {
      id: 1,
      contestId: 1791,
      index: 'C',
      name: 'Prepend and Append',
      url: 'https://codeforces.com/problemset/problem/1791/C',
      topic: 'strings',
      rating: 800,
      status: 'SAVED',
      notes: 'Try simulation approach',
    },
    {
      id: 2,
      contestId: 1791,
      index: 'D',
      name: 'Distinct Split',
      url: 'https://codeforces.com/problemset/problem/1791/D',
      topic: 'dp',
      rating: 1100,
      status: 'IN_PROGRESS',
      notes: 'Need to think about prefix sums',
    },
    {
      id: 3,
      contestId: 1790,
      index: 'C',
      name: 'Premutation',
      url: 'https://codeforces.com/problemset/problem/1790/C',
      topic: 'constructive',
      rating: 1200,
      status: 'SOLVED',
      notes: 'Permutation cycle idea worked',
    },
  ]);

  const toggleStatus = (id) => {
    setSavedProblems((problems) =>
      problems.map((p) => {
        if (p.id === id) {
          if (p.status === 'SAVED') return { ...p, status: 'IN_PROGRESS' };
          if (p.status === 'IN_PROGRESS') return { ...p, status: 'SOLVED' };
          return { ...p, status: 'SAVED' };
        }
        return p;
      })
    );
  };

  const removeProblem = (id) => {
    setSavedProblems((problems) => problems.filter((p) => p.id !== id));
  };

  const handleAddProblem = (e) => {
    e.preventDefault();
    const contestId = newProblem.contestId.trim();
    const index = newProblem.index.trim().toUpperCase();
    if (!contestId || !index || !newProblem.name.trim()) return;

    setSavedProblems((prev) => [
      {
        id: Date.now(),
        contestId,
        index,
        name: newProblem.name.trim(),
        url: `https://codeforces.com/problemset/problem/${contestId}/${index}`,
        topic: newProblem.topic.trim() || 'general',
        rating: Number(newProblem.rating) || 1000,
        status: 'SAVED',
        notes: newProblem.notes.trim(),
      },
      ...prev,
    ]);
    setNewProblem({ contestId: '', index: '', name: '', topic: 'greedy', rating: '1000', notes: '' });
    setShowAddForm(false);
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
              Problems you&apos;ve bookmarked to revisit and upsolve later
            </p>
          </div>
          <Button type="button" onClick={() => setShowAddForm((prev) => !prev)}>
            <span className="material-symbols-outlined text-[18px]">bookmark_add</span>
            <span>Save New Problem</span>
          </Button>
        </div>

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
              <Button type="submit">Save Problem</Button>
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

        {filtered.length > 0 ? (
          <div className="space-y-4">
            {filtered.map((problem) => (
              <div
                key={problem.id}
                className="p-5 bg-light-surface dark:bg-dark-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <a
                        href={problem.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-code text-code-md text-light-primary dark:text-dark-primary hover:underline"
                      >
                        {problem.contestId}{problem.index}
                      </a>
                      <span className="px-2 py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant font-code text-[11px]">
                        Rating: {problem.rating}
                      </span>
                    </div>
                    <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {problem.name}
                    </p>
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                      Topic: {problem.topic}
                    </p>
                    {problem.notes && (
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2">
                        Notes: {problem.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleStatus(problem.id)}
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
                      <Link
                        href="/ask-help"
                        className="px-3 py-1.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-sm hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors"
                      >
                        Ask for Help
                      </Link>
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
            description="Bookmark problems or switch status filter to see your list."
            action={
              <Link href="/ask-help">
                <Button>Ask for Help</Button>
              </Link>
            }
          />
        )}
      </div>
    </RouteGuard>
  );
}
