'use client';

import { useState } from 'react';
import Link from 'next/link';
import { EmptyState } from '../../components/EmptyState.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

export default function ProblemsetPage() {
  const [selectedTopic, setSelectedTopic] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const topics = [
    { id: 'all', name: 'All Topics' },
    { id: 'dp', name: 'Dynamic Programming' },
    { id: 'graphs', name: 'Graphs' },
    { id: 'binary search', name: 'Binary Search' },
    { id: 'math', name: 'Math' },
    { id: 'greedy', name: 'Greedy' },
  ];

  const [problems, setProblems] = useState([
    {
      id: 1,
      contestId: 1791,
      index: 'C',
      name: 'Prepend and Append',
      rating: 800,
      tags: ['strings', 'two pointers'],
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
      contestId: 1873,
      index: 'E',
      name: 'Building an Aquarium',
      rating: 1100,
      tags: ['binary search', 'sortings'],
      solved: false,
    },
    {
      id: 4,
      contestId: 1921,
      index: 'C',
      name: 'Sending Messages',
      rating: 900,
      tags: ['greedy', 'math'],
      solved: true,
    },
    {
      id: 5,
      contestId: 1790,
      index: 'D',
      name: 'Matryoshkas',
      rating: 1300,
      tags: ['greedy', 'implementation'],
      solved: false,
    },
    {
      id: 6,
      contestId: 1789,
      index: 'C',
      name: 'Serval and Inversion Magic',
      rating: 1500,
      tags: ['dp', 'graphs'],
      solved: false,
    },
  ]);

  const toggleSolved = (id) => {
    setProblems((prev) =>
      prev.map((p) => (p.id === id ? { ...p, solved: !p.solved } : p))
    );
  };

  const filteredProblems = problems.filter((p) => {
    const matchesTopic = selectedTopic === 'all' || p.tags.includes(selectedTopic);
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      p.name.toLowerCase().includes(q) ||
      `${p.contestId}${p.index}`.toLowerCase().includes(q) ||
      p.tags.some((t) => t.toLowerCase().includes(q));
    return matchesTopic && matchesQuery;
  });

  return (
    <RouteGuard allowedRoles={['LEARNER', 'MENTOR', 'ADMIN']}>
      <div className="max-w-screen-2xl w-full mx-auto px-gutter-lg py-section">
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
              Problemset
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Browse curated Codeforces problems filtered by your target topics
            </p>
          </div>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by ID, title, or tag..."
            className="w-full md:w-72 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant px-4 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
          />
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          {topics.map((topic, idx) => {
            const colors = ['#0F766E', '#E5AE6C', '#3FA093', '#D9775F', '#8FAAB0', '#8FBCAD'];
            const c = colors[idx % colors.length];
            const active = selectedTopic === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => setSelectedTopic(topic.id)}
                className="px-4 py-2 rounded-xl font-label text-label-md transition-colors cursor-pointer border"
                style={active
                  ? { backgroundColor: c, color: '#141C1E', borderColor: c }
                  : { backgroundColor: 'transparent', color: c, borderColor: c + '55' }}
              >
                {topic.name}
              </button>
            );
          })}
        </div>

        {filteredProblems.length > 0 ? (
          <div className="overflow-x-auto rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant">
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
                  <th className="px-4 py-3 text-right font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {filteredProblems.map((problem) => (
                  <tr key={problem.id} className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors">
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSolved(problem.id)}
                        title="Toggle solved"
                        className="cursor-pointer"
                      >
                        {problem.solved ? (
                          <span className="material-symbols-outlined text-light-success dark:text-dark-success text-[22px]">
                            check_circle
                          </span>
                        ) : (
                          <span className="material-symbols-outlined text-light-outline dark:text-dark-outline text-[22px]">
                            radio_button_unchecked
                          </span>
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <a
                        href={`https://codeforces.com/problemset/problem/${problem.contestId}/${problem.index}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group"
                      >
                        <p className="font-code text-code-sm text-light-primary dark:text-dark-primary group-hover:underline">
                          {problem.contestId}{problem.index}
                        </p>
                        <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                          {problem.name}
                        </p>
                      </a>
                    </td>
                    <td className="px-4 py-3 font-code text-code-sm text-light-on-surface dark:text-dark-on-surface">
                      {problem.rating}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5 flex-wrap">
                        {problem.tags.map((tag) => (
                          <span key={tag} className="px-2.5 py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-[11px]">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <a
                          href={`https://codeforces.com/problemset/problem/${problem.contestId}/${problem.index}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-sm hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors"
                        >
                          Open CF
                        </a>
                        <Link
                          href="/ask-help"
                          className="px-3 py-1.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-90 transition-opacity"
                        >
                          Ask Help
                        </Link>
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
            description="No problems match your selected topic or search query."
          />
        )}
      </div>
    </RouteGuard>
  );
}
