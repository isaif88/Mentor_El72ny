'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '../../components/Button.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

export default function SavedProblemsPage() {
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
    setSavedProblems(problems =>
      problems.map(p => {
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
    setSavedProblems(problems => problems.filter(p => p.id !== id));
  };

  return (
    <RouteGuard allowedRoles={['LEARNER']}>
      <div className="max-w-screen-2xl mx-auto px-gutter-lg py-section">
        <div className="mb-8">
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
            Saved Problems
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Problems you've saved to revisit later
          </p>
        </div>

        {savedProblems.length > 0 ? (
          <div className="space-y-4">
            {savedProblems.map((problem) => (
              <div
                key={problem.id}
                className="p-4 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <a
                        href={problem.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-code text-code-md text-light-primary dark:text-dark-primary hover:underline"
                      >
                        {problem.contestId}{problem.index}
                      </a>
                      <span className="px-2 py-1 rounded-sm bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm">
                        {problem.rating}
                      </span>
                    </div>
                    <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {problem.name}
                    </p>
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                      Topic: {problem.topic}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-1 rounded-sm font-label text-label-sm cursor-pointer ${
                      problem.status === 'SOLVED'
                        ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                        : problem.status === 'IN_PROGRESS'
                        ? 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                    onClick={() => toggleStatus(problem.id)}
                    title="Click to change status"
                  >
                    {problem.status}
                  </span>
                </div>
                {problem.notes && (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2 mb-3">
                    Notes: {problem.notes}
                  </p>
                )}
                <div className="flex gap-2">
                  <a
                    href={problem.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:bg-light-primary-container dark:hover:bg-dark-primary-container transition-colors"
                  >
                    Open on Codeforces
                  </a>
                  <Link
                    href="/ask-help"
                    className="px-3 py-1 rounded bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-sm hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors"
                  >
                    Ask for Help
                  </Link>
                  <button
                    onClick={() => removeProblem(problem.id)}
                    className="px-3 py-1 rounded bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-label text-label-sm hover:bg-light-error dark:hover:bg-dark-error transition-colors"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No saved problems yet"
            description="Save difficult problems to revisit them later."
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
