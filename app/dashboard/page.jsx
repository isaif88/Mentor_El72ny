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
  MEDIUM: 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container border-light-warning dark:border-dark-warning',
  STRONG: 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container border-light-success dark:border-dark-success',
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
        items: upsolveList.items.map(item => 
          item.id === id ? { ...item, status } : item
        )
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
        <div className="min-h-[100dvh] pt-[calc(64px+40px)] px-gutter-lg pb-7 animate-fi">
          <div className="flex justify-center py-12">
            <Spinner size="lg" />
          </div>
        </div>
      </RouteGuard>
    );
  }

  if (error) {
    return (
      <RouteGuard allowedRoles={['LEARNER']}>
        <div className="min-h-[100dvh] pt-[calc(64px+40px)] px-gutter-lg pb-7 animate-fi">
          <ErrorMessage error={error} />
        </div>
      </RouteGuard>
    );
  }

  return (
    <RouteGuard allowedRoles={['LEARNER']}>
      <main className="min-h-[100dvh] pt-[calc(64px+40px)] px-gutter-lg pb-7 animate-fi">
        <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
          Welcome back, {user?.name || 'Learner'}
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-8">
          Track your progress and continue learning
        </p>

        {!skillProfile?.cfHandle && (
          <div className="mb-8 p-4 bg-light-warning-container dark:bg-dark-warning-container border border-light-warning dark:border-dark-warning rounded-xl">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-label text-label-md text-light-on-warning-container dark:text-dark-on-warning-container mb-1">
                  Link your Codeforces handle
                </p>
                <p className="font-body text-body-sm text-light-on-warning-container dark:text-dark-on-warning-container">
                  Sync your submissions to track your progress
                </p>
              </div>
              <Link href="/link-handle">
                <Button size="sm">Link Handle</Button>
              </Link>
            </div>
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="p-[22px] rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant">
            <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Codeforces Rating
            </span>
            <b className="block font-code text-[34px] font-light text-light-primary dark:text-dark-primary">
              {skillProfile?.cfRating || 'N/A'}
            </b>
          </div>
          <div className="p-[22px] rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant">
            <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Handle
            </span>
            <b className="block font-code text-[34px] font-light text-light-on-surface dark:text-dark-on-surface">
              {skillProfile?.cfHandle || 'N/A'}
            </b>
          </div>
          <div className="p-[22px] rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant">
            <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Total Solved
            </span>
            <b className="block font-code text-[34px] font-light text-light-on-surface dark:text-dark-on-surface">
              {skillProfile?.topics?.reduce((sum, t) => sum + t.solvedCount, 0) || 0}
            </b>
          </div>
          <div className="p-[22px] rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant">
            <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Active Requests
            </span>
            <b className="block font-code text-[34px] font-light text-light-on-surface dark:text-dark-on-surface">
              {recentActivity?.filter(r => r.status === 'OPEN' || r.status === 'ASSIGNED').length || 0}
            </b>
          </div>
        </div>

        {/* Skill Profile + Learning Path */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-4">
              Skill Profile
            </h2>
            {skillProfile?.topics && skillProfile.topics.length > 0 ? (
              <div className="space-y-4">
                {skillProfile.topics.map((topic) => (
                  <div key={topic.topicId} className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">{topic.name}</p>
                        <p className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{topic.score}</p>
                      </div>
                      <div className="w-full h-2 bg-light-surface-container dark:bg-dark-surface-container rounded overflow-hidden">
                        <div
                          className="h-full bg-light-primary dark:bg-dark-primary transition-all duration-state-change"
                          style={{ width: `${topic.score}%` }}
                        />
                      </div>
                      <div className="flex items-center gap-4 mt-1">
                        <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Solved: {topic.solvedCount}
                        </p>
                        <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Failed: {topic.failedCount}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-sm border font-label text-label-sm ${strengthColors[topic.strength]}`}
                    >
                      {topic.strength}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No skill data yet"
                description="Link your Codeforces handle to see your topic strengths."
                action={
                  <Link href="/link-handle">
                    <Button size="sm">Link Handle</Button>
                  </Link>
                }
              />
            )}
          </div>

          <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-4">
              Learning Path
            </h2>
            {learningPath?.items && learningPath.items.length > 0 ? (
              <div className="space-y-4">
                {learningPath.items.map((item, index) => (
                  <div key={item.order} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-label text-label-md">
                        {index + 1}
                      </div>
                      {index < learningPath.items.length - 1 && (
                        <div className="w-0.5 h-full bg-light-surface-container dark:bg-dark-surface-container mt-2" />
                      )}
                    </div>
                    <div className="flex-1 pb-4">
                      <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface mb-1">{item.topicName}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">{item.reason}</p>
                      <div className="flex flex-wrap gap-2">
                        {item.problems.map((problem) => (
                          <a
                            key={`${problem.contestId}${problem.index}`}
                            href={problem.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant font-code text-code-sm hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors"
                          >
                            {problem.contestId}{problem.index}
                            <span className="text-light-primary dark:text-dark-primary">{problem.rating}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No learning path yet"
                description="Link your Codeforces handle to get personalized recommendations."
                action={
                  <Link href="/link-handle">
                    <Button size="sm">Link Handle</Button>
                  </Link>
                }
              />
            )}
          </div>
        </div>

        {/* Upsolve List + Resources */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-4">
              Upsolve List
            </h2>
            {upsolveList?.items && upsolveList.items.length > 0 ? (
              <div className="space-y-2">
                {upsolveList.items.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between p-3 rounded-lg border ${
                      item.status === 'SOLVED'
                        ? 'bg-light-success-container dark:bg-dark-success-container border-light-success dark:border-dark-success'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant'
                    }`}
                  >
                    <div className="flex-1">
                      <a
                        href={item.problem.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-code text-code-sm text-light-primary dark:text-dark-primary hover:underline"
                      >
                        {item.problem.contestId}{item.problem.index} - {item.problem.name}
                      </a>
                      <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Rating: {item.problem.rating}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant={item.status === 'SOLVED' ? 'primary' : 'outline'}
                        size="sm"
                        onClick={() => handleUpsolveStatus(item.id, 'SOLVED')}
                      >
                        {item.status === 'SOLVED' ? 'Solved' : 'Mark Solved'}
                      </Button>
                      <Button
                        variant={item.status === 'TODO' ? 'primary' : 'outline'}
                        size="sm"
                        onClick={() => handleUpsolveStatus(item.id, 'TODO')}
                      >
                        {item.status === 'TODO' ? 'Todo' : 'Mark Todo'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No upsolve problems"
                description="Problems you should try to solve again will appear here."
              />
            )}
          </div>

          <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-4">
              Resources
            </h2>
            {resources?.items && resources.items.length > 0 ? (
              <div className="space-y-2">
                {resources.items.map((resource) => (
                  <a
                    key={resource.id}
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors"
                  >
                    <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">{resource.title}</p>
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{resource.topicName}</p>
                  </a>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No resources available"
                description="Learning resources for your weak topics will appear here."
              />
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant mb-8">
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-4">
            Recent Activity
          </h2>
          {recentActivity && recentActivity.length > 0 ? (
            <div className="space-y-2">
              {recentActivity.map((request) => (
                <Link
                  key={request.id}
                  href={`/help-requests/${request.id}`}
                  className="block p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-code text-code-sm text-light-primary dark:text-dark-primary">
                          {request.problem.contestId}{request.problem.index}
                        </span>
                        <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                          {request.problem.name}
                        </span>
                      </div>
                      <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {new Date(request.createdAt).toLocaleDateString()} · {request.status}
                      </p>
                    </div>
                    {request.mentor && (
                      <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Mentor: {request.mentor.name}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No recent activity"
              description="Your help request history will appear here."
              action={
                <Link href="/ask-help">
                  <Button>Ask for Help</Button>
                </Link>
              }
            />
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-4">
          <Link href="/ask-help">
            <Button>Ask for Help</Button>
          </Link>
          <Link href="/help-requests">
            <Button variant="outline">My Requests</Button>
          </Link>
          <Link href="/link-handle">
            <Button variant="outline">Verify Handle</Button>
          </Link>
        </div>

        <ErrorMessage error={error} />
      </main>
    </RouteGuard>
  );
}
