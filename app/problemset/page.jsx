'use client';

import { useState } from 'react';
import { Spinner } from '../../components/Spinner.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

export default function ProblemsetPage() {
  const [selectedTopic, setSelectedTopic] = useState('all');

  // Mock data - will be replaced by backend when ready
  const topics = [
    { id: 'all', name: 'All Topics' },
    { id: 'dp', name: 'Dynamic Programming' },
    { id: 'graphs', name: 'Graphs' },
    { id: 'binary-search', name: 'Binary Search' },
    { id: 'math', name: 'Math' },
    { id: 'greedy', name: 'Greedy' },
  ];

  const problems = [
    {
      id: 1,
      contestId: 1791,
      index: 'C',
      name: 'Prepend and Append',
      rating: 800,
      tags: ['strings', 'simulation'],
      solved: true,
    },
    {
      id: 2,
      contestId: 1791,
      index: 'D',
      name: 'Distinct Split',
      rating: 1100,
      tags: ['strings', 'dp'],
      solved: false,
    },
    {
      id: 3,
      contestId: 1790,
      index: 'C',
      name: 'Premutation',
      rating: 1200,
      tags: ['constructive'],
      solved: false,
    },
    {
      id: 4,
      contestId: 1790,
      index: 'D',
      name: 'Matryoshkas',
      rating: 1300,
      tags: ['greedy', 'implementation'],
      solved: false,
    },
    {
      id: 5,
      contestId: 1789,
      index: 'C',
      name: 'Serval and Inversion Magic',
      rating: 1500,
      tags: ['dp', 'graphs'],
      solved: false,
    },
  ];

  const filteredProblems = selectedTopic === 'all'
    ? problems
    : problems.filter(p => p.tags.includes(selectedTopic));

  return (
    <RouteGuard allowedRoles={['LEARNER', 'MENTOR', 'ADMIN']}>
      <div className="max-w-screen-2xl mx-auto px-gutter-lg py-section">
        <div className="mb-8">
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
            Problemset
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Browse problems by your weak topics
          </p>
        </div>

        <div className="mb-6 flex gap-4">
          {topics.map((topic) => (
            <button
              key={topic.id}
              onClick={() => setSelectedTopic(topic.id)}
              className={`px-4 py-2 rounded-lg font-label text-label-md transition-colors ${
                selectedTopic === topic.id
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
              }`}
            >
              {topic.name}
            </button>
          ))}
        </div>

        {filteredProblems.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-light-surface-container dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Status
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Problem
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Rating
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Tags
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {filteredProblems.map((problem) => (
                  <tr key={problem.id} className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors">
                    <td className="px-4 py-3">
                      {problem.solved ? (
                        <span className="material-symbols-outlined text-light-success dark:text-dark-success text-[20px]">
                          check_circle
                        </span>
                      ) : (
                        <span className="material-symbols-outlined text-light-surface-variant dark:text-dark-surface-variant text-[20px]">
                          circle
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-code text-code-sm text-light-primary dark:text-dark-primary">
                        {problem.contestId}{problem.index}
                      </p>
                      <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {problem.name}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-code text-code-sm text-light-on-surface dark:text-dark-on-surface">
                      {problem.rating}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1 flex-wrap">
                        {problem.tags.map((tag) => (
                          <span key={tag} className="px-2 py-1 rounded-sm bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No problems found"
            description="No problems match your criteria."
          />
        )}
      </div>
    </RouteGuard>
  );
}
