'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext.jsx';
import { useContestMode } from '../../context/ContestModeContext.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

const TOPICS = [
  { id: 'all', name: 'All Topics' },
  { id: 'dp', name: 'Dynamic Programming' },
  { id: 'graphs', name: 'Graphs' },
  { id: 'binary search', name: 'Binary Search' },
  { id: 'math', name: 'Math' },
  { id: 'greedy', name: 'Greedy' },
  { id: 'implementation', name: 'Implementation' },
  { id: 'data structures', name: 'Data Structures' },
];

export default function ProblemsetPage() {
  const { user, loading: authLoading } = useAuth();
  const { contestMode } = useContestMode();
  const helpBlocked = contestMode || Boolean(user?.inContest);
  const [selectedTopic, setSelectedTopic] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [problems, setProblems] = useState([]);
  const [savedKeys, setSavedKeys] = useState({});
  const [saveNotice, setSaveNotice] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading || user?.role !== 'LEARNER') return;
    api.get('/learners/me/saved-problems')
      .then((res) => {
        const keys = {};
        (res.items || []).forEach((item) => {
          if (item.contestId && item.problemIndex) {
            keys[`${item.contestId}${item.problemIndex.toUpperCase()}`] = true;
          }
        });
        setSavedKeys(keys);
      })
      .catch(() => {});
  }, [authLoading, user]);

  const handleSaveProblem = async (p) => {
    const key = `${p.contestId}${String(p.index || '').toUpperCase()}`;
    setSaveNotice(null);
    if (user?.role === 'LEARNER') {
      try {
        const url = p.url || `https://codeforces.com/problemset/problem/${p.contestId}/${p.index}`;
        await api.post('/learners/me/saved-problems', {
          contestId: p.contestId ? Number(p.contestId) : undefined,
          problemIndex: p.index || undefined,
          title: `${p.contestId}${p.index} - ${p.name}`,
          url,
          topicName: p.tags?.[0] || 'implementation',
          difficulty: p.rating ? Number(p.rating) : undefined,
          status: 'SAVED',
        });
        setSavedKeys((prev) => ({ ...prev, [key]: true }));
        setSaveNotice({ type: 'success', message: `Bookmarked ${p.contestId}${p.index} to Dashboard → Saved Problems.` });
      } catch (err) {
        setSaveNotice({ type: 'error', message: err?.message || 'Failed to bookmark problem.' });
      }
    }
  };

  useEffect(() => {
    if (authLoading || !user) return;

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (selectedTopic !== 'all') params.set('tag', selectedTopic);
        if (searchQuery.trim()) params.set('search', searchQuery.trim());
        params.set('limit', '60');
        const res = await api.get(`/codeforces/problems?${params.toString()}`);
        setProblems(res.items || []);
      } catch (err) {
        if (!(err instanceof ApiError && err.code === 'UNAUTHENTICATED')) {
          console.error('Failed to fetch problemset:', err);
        }
        setProblems([]);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [authLoading, user, selectedTopic, searchQuery]);

  return (
    <RouteGuard allowedRoles={['LEARNER', 'MENTOR']}>
      <div className="max-w-screen-2xl w-full mx-auto px-gutter-lg py-section animate-fade-up">
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
              Problemset
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Browse live Codeforces problems filtered by topic or keyword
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

        {saveNotice && (
          <div
            className={`mb-4 px-4 py-2.5 rounded-xl text-sm flex items-center justify-between ${
              saveNotice.type === 'error'
                ? 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
            }`}
          >
            <span>{saveNotice.message}</span>
            <button type="button" onClick={() => setSaveNotice(null)} className="ml-3 text-xs underline cursor-pointer">
              Dismiss
            </button>
          </div>
        )}

        <div className="mb-6 flex flex-wrap gap-2">
          {TOPICS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedTopic(t.id)}
              className={`px-3.5 py-1.5 rounded-xl font-label text-label-md transition-all cursor-pointer border ${
                selectedTopic === t.id
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
                  : 'bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary'
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Spinner />
          </div>
        ) : problems.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 auto-rows-fr">
            {problems.map((p) => (
              <div
                key={`${p.contestId}${p.index}`}
                className="h-full flex flex-col justify-between p-5 bg-light-surface dark:bg-dark-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary card-interactive"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-code text-code-sm font-bold px-2.5 py-0.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface">
                      {p.contestId}{p.index}
                    </span>
                    {p.rating && (
                      <span className="font-code text-code-sm px-2.5 py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container">
                        {p.rating}
                      </span>
                    )}
                  </div>
                  <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface mb-3 line-clamp-2">
                    {p.name}
                  </h3>
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {(p.tags || []).slice(0, 4).map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 text-center px-3 py-2 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-90 transition-opacity"
                  >
                    Solve on CF
                  </a>
                  {user?.role === 'LEARNER' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleSaveProblem(p)}
                        className={`px-3 py-2 rounded-xl font-label text-label-sm transition-colors cursor-pointer ${
                          savedKeys[`${p.contestId}${String(p.index || '').toUpperCase()}`]
                            ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                            : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary border border-transparent'
                        }`}
                      >
                        {savedKeys[`${p.contestId}${String(p.index || '').toUpperCase()}`] ? 'Bookmarked ✓' : 'Bookmark Locally'}
                      </button>
                      {helpBlocked ? (
                        <button
                          type="button"
                          disabled
                          title={user?.inContest ? `Blocked while in contest${user?.inContestName ? `: ${user.inContestName}` : ''}` : 'Blocked during Contest Mode'}
                          className="px-3 py-2 rounded-xl bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm opacity-50 cursor-not-allowed border border-transparent"
                        >
                          Ask Help
                        </button>
                      ) : (
                        <Link
                          href={`/ask-help?contestId=${p.contestId}&index=${encodeURIComponent(p.index || '')}&name=${encodeURIComponent(p.name || '')}&tags=${encodeURIComponent((p.tags || []).join(','))}&rating=${p.rating || ''}`}
                          className="px-3 py-2 rounded-xl bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-sm hover:border-light-primary border border-transparent transition-colors"
                        >
                          Ask Help
                        </Link>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No problems found"
            description="Try a different topic filter or search query."
          />
        )}
      </div>
    </RouteGuard>
  );
}
