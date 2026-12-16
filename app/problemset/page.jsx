'use client';

import { useState, useEffect } from 'react';
import { api, ApiError } from '../../lib/api';
import { Spinner } from '../../components/Spinner.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

export default function ProblemsetPage() {
  const [selectedTopic, setSelectedTopic] = useState('all');
  const [topics, setTopics] = useState([]);
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchTopics();
    fetchProblems();
  }, [selectedTopic]);

  const fetchTopics = async () => {
    try {
      const response = await api.get('/topics');
      setTopics([{ id: 'all', name: 'All Topics' }, ...(response.items || [])]);
    } catch (err) {
      console.error('Failed to fetch topics:', err);
    }
  };

  const fetchProblems = async () => {
    setLoading(true);
    setError(null);

    try {
      const topicParam = selectedTopic === 'all' ? '' : `?topic=${selectedTopic}`;
      const response = await api.get(`/problemset${topicParam}`);
      setProblems(response.items || []);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to fetch problems' });
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <RouteGuard allowedRoles={['LEARNER', 'MENTOR', 'ADMIN']}>
        <div className="max-w-7xl mx-auto px-gutter-lg py-section">
          <div className="flex justify-center py-12">
            <Spinner size="lg" />
          </div>
        </div>
      </RouteGuard>
    );
  }

  if (error) {
    return (
      <RouteGuard allowedRoles={['LEARNER', 'MENTOR', 'ADMIN']}>
        <div className="max-w-7xl mx-auto px-gutter-lg py-section">
          <ErrorMessage error={error} />
        </div>
      </RouteGuard>
    );
  }

  return (
    <RouteGuard allowedRoles={['LEARNER', 'MENTOR', 'ADMIN']}>
      <div className="max-w-7xl mx-auto px-gutter-lg py-section">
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

        {problems.length > 0 ? (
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
                {problems.map((problem) => (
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
                        {problem.tags?.map((tag) => (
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
