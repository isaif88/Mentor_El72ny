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

export default function DashboardPage() {
  const { user } = useAuth();
  const [skillProfile, setSkillProfile] = useState(null);
  const [learningPath, setLearningPath] = useState(null);
  const [upsolveList, setUpsolveList] = useState(null);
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

  if (loading) {
    return (
      <RouteGuard allowedRoles={['LEARNER']}>
        <div className="min-h-[100dvh] pt-[calc(64px+40px)] px-gutter-lg pb-7 animate-[fi_1s_ease]">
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
        <div className="min-h-[100dvh] pt-[calc(64px+40px)] px-gutter-lg pb-7 animate-[fi_1s_ease]">
          <ErrorMessage error={error} />
        </div>
      </RouteGuard>
    );
  }

  return (
    <RouteGuard allowedRoles={['LEARNER']}>
      <main className="min-h-[100dvh] pt-[calc(64px+40px)] px-gutter-lg pb-7 animate-[fi_1s_ease]">
        <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
          Welcome back, {user?.name || 'Learner'}
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-8">
          Track your progress and continue learning
        </p>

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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-4">
              Learning Path
            </h2>
            {learningPath?.items && learningPath.items.length > 0 ? (
              <div className="space-y-3">
                {learningPath.items.slice(0, 5).map((item, index) => (
                  <div key={item.order} className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-label text-label-sm">
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                        {item.topicName}
                      </p>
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

          <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-4">
              Recent Activity
            </h2>
            {recentActivity && recentActivity.length > 0 ? (
              <div className="space-y-3">
                {recentActivity.map((request) => (
                  <Link
                    key={request.id}
                    href={`/help-requests/${request.id}`}
                    className="block p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="font-code text-code-sm text-light-primary dark:text-dark-primary">
                          {request.problem.contestId}{request.problem.index}
                        </p>
                        <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {request.status}
                        </p>
                      </div>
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
        </div>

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
