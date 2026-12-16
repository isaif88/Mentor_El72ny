'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button } from '../../components/Button.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

const strengthColors = {
  WEAK: 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container border-light-error dark:border-dark-error',
  MEDIUM: 'bg-warning-container text-on-warning-container border-warning',
  STRONG: 'bg-success-container text-on-success-container border-success',
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [skillProfile, setSkillProfile] = useState(null);
  const [learningPath, setLearningPath] = useState(null);
  const [upsolveList, setUpsolveList] = useState(null);
  const [resources, setResources] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);

    try {
      const [skillRes, pathRes, upsolveRes, activityRes] = await Promise.all([
        api.get('/learners/me/skill-profile'),
        api.get('/learners/me/learning-path'),
        api.get('/upsolve'),
        api.get('/help-requests'),
      ]);

      setSkillProfile(skillRes);
      setLearningPath(pathRes);
      setUpsolveList(upsolveRes);
      setRecentActivity((activityRes?.items || []).slice(0, 5));

      if (skillRes?.topics && skillRes.topics.length > 0) {
        const weakestTopic = skillRes.topics.reduce((min, topic) =>
          topic.score < min.score ? topic : min
        );
        const resourcesRes = await api.get(`/resources?topicId=${weakestTopic.topicId}`);
        setResources(resourcesRes);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to fetch dashboard data' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUpsolveStatus = async (id, status) => {
    try {
      await api.patch(`/upsolve/${id}`, { status });
      setUpsolveList({
        ...upsolveList,
        items: upsolveList.items.map((item) => (item.id === id ? { ...item, status } : item)),
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      }
    }
  };

  if (loading) {
    return (
      <RouteGuard allowedRoles={['LEARNER']}>
        <div className="max-w-[1440px] w-full mx-auto px-gutter-lg py-section flex justify-center">
          <Spinner size="lg" />
        </div>
      </RouteGuard>
    );
  }

  if (error) {
    return (
      <RouteGuard allowedRoles={['LEARNER']}>
        <div className="max-w-[1440px] w-full mx-auto px-gutter-lg py-section">
          <ErrorMessage error={error} />
        </div>
      </RouteGuard>
    );
  }

  const topics = skillProfile?.topics || [];
  const strongestTopic =
    topics.length > 0 ? topics.reduce((max, t) => (t.score > max.score ? t : max)) : null;
  const weakestTopic =
    topics.length > 0 ? topics.reduce((min, t) => (t.score < min.score ? t : min)) : null;
  const totalSolved = topics.reduce((sum, t) => sum + (t.solvedCount || 0), 0);
  const activeRequestsCount = recentActivity.filter(
    (r) => r.status === 'OPEN' || r.status === 'ASSIGNED' || r.status === 'ANSWERED'
  ).length;

  return (
    <RouteGuard allowedRoles={['LEARNER']}>
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        {/* Page Header + Ask for Help */}
        <section className="flex flex-wrap items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              {user?.name ? `${user.name}'s Learning Path` : 'Learner Dashboard'}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {skillProfile?.cfHandle ? (
                <>
                  Synced from Codeforces handle{' '}
                  <span className="font-code text-code-sm text-light-on-surface dark:text-dark-on-surface">
                    {skillProfile.cfHandle}
                  </span>{' '}
                  · {totalSolved} topic solves analyzed · Memgraph dependency graph active
                </>
              ) : (
                'Link your Codeforces handle to sync submissions and build your Memgraph Learning Path.'
              )}
            </p>
          </div>

          <Link href="/ask-help">
            <Button>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                help_outline
              </span>
              <span>Ask for Help</span>
            </Button>
          </Link>
        </section>

        {/* Link Handle Warning Banner */}
        {!skillProfile?.cfHandle && (
          <section className="rounded bg-warning-container border border-warning p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex items-start gap-gutter-sm">
              <span className="material-symbols-outlined text-[20px] text-on-warning-container mt-0.5" aria-hidden="true">
                link
              </span>
              <div className="flex flex-col gap-gutter-xs">
                <p className="font-label text-label-lg text-on-warning-container">
                  Link your Codeforces handle to unlock personalized features
                </p>
                <p className="font-body text-body-sm text-on-warning-container">
                  Sync your public submissions for skill tracking and dependency-ordered learning path recommendations.
                </p>
              </div>
            </div>
            <Link href="/link-handle">
              <Button size="sm">Link Handle</Button>
            </Link>
          </section>
        )}

        {/* Top Metrics */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
          <article className="h-full rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Current CF Rating
            </span>
            <div className="flex items-baseline justify-between">
              <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {skillProfile?.cfRating || 'N/A'}
              </span>
              <span className="font-code text-code-sm text-success tabular-nums">
                {skillProfile?.cfHandle || 'Unlinked'}
              </span>
            </div>
          </article>

          <article className="h-full rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Strongest Topic
            </span>
            <div className="flex items-baseline justify-between gap-gutter-sm">
              <span className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface capitalize">
                {strongestTopic ? strongestTopic.name : '—'}
              </span>
              <span className="font-code text-code-sm text-success tabular-nums">
                {strongestTopic ? `${strongestTopic.score}%` : ''}
              </span>
            </div>
          </article>

          <article className="h-full rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Weakest Topic
            </span>
            <div className="flex items-baseline justify-between gap-gutter-sm">
              <span className="font-title text-title-lg text-light-secondary dark:text-dark-secondary capitalize">
                {weakestTopic ? weakestTopic.name : '—'}
              </span>
              <span className="font-code text-code-sm text-light-secondary dark:text-dark-secondary tabular-nums">
                {weakestTopic ? `${weakestTopic.score}%` : ''}
              </span>
            </div>
          </article>

          <article className="h-full rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Platform Activity
            </span>
            <div className="flex items-baseline justify-between">
              <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {activeRequestsCount} active
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {totalSolved} solved
              </span>
            </div>
          </article>
        </section>

        {/* Memgraph Dependency-Ordered Learning Path */}
        <section className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                Dependency-Ordered Learning Path
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Topic sequence computed from your Memgraph prerequisite graph and Codeforces accuracy.
              </p>
            </div>
            <span className="font-code text-code-sm text-light-primary dark:text-dark-primary tabular-nums">
              {learningPath?.items?.length || 0}-Stage Path
            </span>
          </header>

          {learningPath?.items && learningPath.items.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
              {learningPath.items.map((item, idx) => {
                const isFirst = idx === 0;
                const borderClass = isFirst
                  ? 'border-light-primary dark:border-dark-primary bg-light-surface-container dark:bg-dark-surface-container'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest';

                return (
                  <div
                    key={item.order}
                    className={`h-full rounded border p-gutter-md flex flex-col justify-between gap-gutter-sm ${borderClass}`}
                  >
                    <div className="flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between gap-gutter-xs">
                        <span
                          className={`font-label text-label-sm ${
                            isFirst
                              ? 'text-light-primary dark:text-dark-primary'
                              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                        >
                          {idx + 1}. {isFirst ? 'Active Focus' : 'Next Stage'}
                        </span>
                        <span className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          #{item.order}
                        </span>
                      </div>
                      <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface capitalize">
                        {item.topicName}
                      </h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {item.reason}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-gutter-xs pt-gutter-xs">
                      {item.problems.map((problem) => (
                        <a
                          key={`${problem.contestId}${problem.index}`}
                          href={problem.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary font-code text-code-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-state-change"
                        >
                          <span>
                            {problem.contestId}
                            {problem.index}
                          </span>
                          <span className="text-light-primary dark:text-dark-primary tabular-nums">
                            {problem.rating}
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="No learning path yet"
              description="Link your Codeforces handle to get personalized prerequisite recommendations."
              action={
                <Link href="/link-handle">
                  <Button size="sm">Link Handle</Button>
                </Link>
              }
            />
          )}
        </section>

        {/* Bottom Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Left 7 cols: Upsolve List Table + Recent Help Requests */}
          <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
            <section className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  Upsolve List
                </h2>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {upsolveList?.items?.length || 0} problems tracked
                </span>
              </div>

              {upsolveList?.items && upsolveList.items.length > 0 ? (
                <div className="w-full overflow-x-auto rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-light-surface-container dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant">
                        <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Problem
                        </th>
                        <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Rating
                        </th>
                        <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Status
                        </th>
                        <th scope="col" className="px-gutter-md py-gutter-sm text-right font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                      {upsolveList.items.map((item) => (
                        <tr
                          key={item.id}
                          className="hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors duration-state-change"
                        >
                          <td className="px-gutter-md py-gutter-sm font-body text-body-md">
                            <a
                              href={item.problem.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary font-label"
                            >
                              {item.problem.contestId}
                              {item.problem.index} — {item.problem.name}
                            </a>
                          </td>
                          <td className="px-gutter-md py-gutter-sm font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                            {item.problem.rating}
                          </td>
                          <td className="px-gutter-md py-gutter-sm">
                            <span
                              className={`font-code text-code-sm ${
                                item.status === 'SOLVED'
                                  ? 'text-success'
                                  : 'text-warning'
                              }`}
                            >
                              {item.status === 'SOLVED' ? 'Accepted' : 'Pending'}
                            </span>
                          </td>
                          <td className="px-gutter-md py-gutter-sm text-right">
                            <div className="inline-flex items-center gap-gutter-sm">
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpsolveStatus(item.id, item.status === 'SOLVED' ? 'TODO' : 'SOLVED')
                                }
                                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                              >
                                {item.status === 'SOLVED' ? 'Mark Todo' : 'Mark Solved'}
                              </button>
                              <Link
                                href="/ask-help"
                                className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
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
                <div className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md">
                  <EmptyState
                    title="No upsolve problems"
                    description="Problems you should try to solve again will appear here."
                  />
                </div>
              )}
            </section>

            {/* Recent Help Requests */}
            <section className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  Recent Help Requests
                </h2>
                <Link
                  href="/help-requests"
                  className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
                >
                  View all →
                </Link>
              </div>

              {recentActivity.length > 0 ? (
                <div className="flex flex-col gap-gutter-sm">
                  {recentActivity.map((req) => (
                    <Link
                      key={req.id}
                      href={`/help-requests/${req.id}`}
                      className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary p-gutter-md flex items-center justify-between gap-gutter-md transition-colors duration-state-change"
                    >
                      <div className="flex flex-col gap-gutter-xs">
                        <div className="flex items-center gap-gutter-sm">
                          <span className="font-code text-code-sm text-light-primary dark:text-dark-primary">
                            {req.problem.contestId}
                            {req.problem.index}
                          </span>
                          <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                            {req.problem.name}
                          </span>
                        </div>
                        <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {new Date(req.createdAt).toLocaleDateString()} · {req.status}
                          {req.mentor ? ` · Mentor: ${req.mentor.name}` : ''}
                        </span>
                      </div>
                      <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true">
                        arrow_forward
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md">
                  <EmptyState
                    title="No recent activity"
                    description="Submit a stuck problem to receive a mentor-reviewed Hint Ladder."
                    action={
                      <Link href="/ask-help">
                        <Button size="sm">Ask for Help</Button>
                      </Link>
                    }
                  />
                </div>
              )}
            </section>
          </div>

          {/* Right 5 cols: Skill Profile + Weak Topic Resources */}
          <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
            <section className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  Skill Profile
                </h2>
                <span className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {topics.length} topics
                </span>
              </div>

              {topics.length > 0 ? (
                <div className="flex flex-col gap-gutter-md">
                  {topics.map((topic) => (
                    <div key={topic.topicId} className="flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface capitalize">
                          {topic.name}
                        </span>
                        <div className="flex items-center gap-gutter-sm">
                          <span className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                            {topic.score}%
                          </span>
                          <span
                            className={`px-gutter-xs py-0.5 rounded-sm border font-label text-label-sm ${
                              strengthColors[topic.strength] || ''
                            }`}
                          >
                            {topic.strength}
                          </span>
                        </div>
                      </div>
                      <div className="w-full h-2 bg-light-surface-container dark:bg-dark-surface-container rounded overflow-hidden">
                        <div
                          className="h-full bg-light-primary dark:bg-dark-primary transition-all duration-state-change"
                          style={{ width: `${topic.score}%` }}
                        />
                      </div>
                      <div className="flex items-center gap-gutter-md font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        <span>Solved: {topic.solvedCount}</span>
                        <span>Failed: {topic.failedCount}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No skill data yet"
                  description="Link your Codeforces handle to see your topic strengths."
                />
              )}
            </section>

            <section className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  Resources for Weak Topics
                </h2>
                {weakestTopic && (
                  <span className="font-label text-label-sm text-light-secondary dark:text-dark-secondary capitalize">
                    Matched to {weakestTopic.name}
                  </span>
                )}
              </div>

              {resources?.items && resources.items.length > 0 ? (
                <div className="flex flex-col gap-gutter-sm">
                  {resources.items.map((resource) => (
                    <a
                      key={resource.id}
                      href={resource.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary p-gutter-md flex items-start justify-between gap-gutter-md transition-colors duration-state-change"
                    >
                      <div className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-sm text-light-primary dark:text-dark-primary uppercase">
                          {resource.topicName}
                        </span>
                        <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                          {resource.title}
                        </h3>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Curated guide · Opens externally
                        </p>
                      </div>
                      <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true">
                        arrow_forward
                      </span>
                    </a>
                  ))}
                </div>
              ) : (
                <div className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md">
                  <EmptyState
                    title="No resources available"
                    description="Learning resources for your weak topics will appear here."
                  />
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </RouteGuard>
  );
}
