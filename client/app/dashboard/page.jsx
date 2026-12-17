'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext.jsx';
import { api, ApiError } from '../../lib/api';
import { Button } from '../../components/Button.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { InteractivePieChart, WeeklyActivityChart } from '../../components/DashboardCharts.jsx';

export default function DashboardPage() {
  const { user } = useAuth();

  const [skillProfile, setSkillProfile] = useState([]);
  const [learningPath, setLearningPath] = useState([]);
  const [resources, setResources] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [upsolveList, setUpsolveList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);

        // Fetch skill profile
        const skillRes = await api.get('/learners/me/skill-profile');
        setSkillProfile(skillRes.topics || []);

        // Fetch learning path
        const pathRes = await api.get('/learners/me/learning-path');
        setLearningPath(pathRes.path || []);

        // Fetch resources
        const resourcesRes = await api.get('/resources');
        setResources(resourcesRes.items || []);

        // Fetch recent help requests
        const activityRes = await api.get('/help-requests?scope=mine&limit=5');
        setRecentActivity(activityRes.items || []);

        // Fetch upsolve list
        const upsolveRes = await api.get('/upsolve');
        setUpsolveList(upsolveRes.items || []);

        // Skip analytics for now - use skill profile data instead
        // const analyticsRes = await api.get('/learners/me/analytics');
        // setAnalytics(analyticsRes);
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
        // Keep empty arrays on error
        setSkillProfile([]);
        setLearningPath([]);
        setResources([]);
        setRecentActivity([]);
        setUpsolveList([]);
        setAnalytics(null);
      } finally {
        setLoading(false);
      }
    };

    if (user && user.role === 'LEARNER') {
      fetchDashboardData();
    }
  }, [user]);

  const handleSyncCodeforces = async () => {
    try {
      setSyncing(true);
      await api.post('/learners/me/sync-topics');
      // Refresh dashboard data
      const skillRes = await api.get('/learners/me/skill-profile');
      setSkillProfile(skillRes.topics || []);
      const pathRes = await api.get('/learners/me/learning-path');
      setLearningPath(pathRes.path || []);
    } catch (err) {
      console.error('Failed to sync Codeforces data:', err);
    } finally {
      setSyncing(false);
    }
  };

  const toggleUpsolveStatus = (id) => {
    setUpsolveList((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: item.status === 'SOLVED' ? 'TODO' : 'SOLVED' }
          : item
      )
    );
  };

  const solvedUpsolveCount = upsolveList.filter((u) => u.status === 'SOLVED').length;
  const upsolveRate = upsolveList.length > 0 ? Math.round((solvedUpsolveCount / upsolveList.length) * 100) : 0;

  const stats = [
    {
      label: 'Codeforces Rating',
      value: user?.cfRating || 'N/A',
      icon: 'emoji_events',
      change: 'Not tracked',
      accent: 'text-[#0F766E] dark:text-[#3FA093] bg-[#0F766E]/10',
    },
    {
      label: 'Topics Analyzed',
      value: String(skillProfile.length),
      icon: 'check_circle',
      change: `${skillProfile.filter(t => t.score >= 75).length} strong`,
      accent: 'text-[#3FA093] dark:text-[#8FBCAD] bg-[#3FA093]/10',
    },
    {
      label: 'Weak Topics',
      value: String(skillProfile.filter(t => t.score < 60).length),
      icon: 'target',
      change: 'Need practice',
      accent: 'text-[#0F766E] dark:text-[#8FAAB0] bg-[#0F766E]/10',
    },
    {
      label: 'Active Requests',
      value: String(recentActivity.filter(r => r.status === 'OPEN' || r.status === 'ASSIGNED').length),
      icon: 'question_answer',
      change: `${recentActivity.filter(r => r.status === 'ANSWERED').length} answered`,
      accent: 'text-[#E5AE6C] dark:text-[#E5AE6C] bg-[#E5AE6C]/10',
    },
    {
      label: 'Resources Available',
      value: String(resources.length),
      icon: 'military_tech',
      change: 'Curated content',
      accent: 'text-[#3FA093] dark:text-[#8FBCAD] bg-[#3FA093]/10',
    },
    {
      label: 'Upsolve Rate',
      value: `${upsolveRate}%`,
      icon: 'trending_up',
      change: `${solvedUpsolveCount}/${upsolveList.length} cleared`,
      accent: 'text-[#8FAAB0] dark:text-[#8FAAB0] bg-[#8FAAB0]/10',
    },
  ];

  const strengthColors = {
    WEAK: 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container',
    MEDIUM: 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container',
    STRONG: 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container',
  };

  const activityBadgeColors = {
    ANSWERED: 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container',
    OPEN: 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container',
    ASSIGNED: 'bg-[#3FA093]/15 text-[#0F766E] dark:text-[#8FBCAD]',
    CLOSED: 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant',
  };

  if (loading) {
    return (
      <RouteGuard allowedRoles={['LEARNER']}>
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full w-8 h-8 border-2 border-light-outline-variant dark:border-dark-outline-variant border-t-light-primary dark:border-t-dark-primary" />
        </div>
      </RouteGuard>
    );
  }

  return (
    <RouteGuard allowedRoles={['LEARNER']} skipCodeforcesCheck>
      <div id="overview" className="max-w-screen-2xl mx-auto p-6 lg:p-8 space-y-8">
        {/* Unlinked Handle Callout - TOP */}
        {!user?.cfHandle && (
          <div className="p-4 rounded-2xl bg-light-warning-container dark:bg-dark-warning-container border border-[#E5AE6C]/40 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-light-on-warning-container dark:text-dark-on-warning-container text-[24px]">
                link
              </span>
              <div>
                <p className="font-label text-label-md text-light-on-warning-container dark:text-dark-on-warning-container">
                  Link your Codeforces handle
                </p>
                <p className="font-body text-body-sm text-light-on-warning-container dark:text-dark-on-warning-container opacity-90">
                  Sync your submissions to unlock automated rating &amp; topic diagnostics.
                </p>
              </div>
            </div>
            <Link href="/link-handle">
              <Button size="sm">Link Handle</Button>
            </Link>
          </div>
        )}

        {/* Header Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-2xl overflow-hidden bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-headline text-xl shrink-0">
              {user?.avatar ? (
                <img src={user.avatar} alt={user.name || 'User'} className="w-full h-full object-cover" />
              ) : (
                (user?.name || 'L').slice(0, 2).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <h1 className="font-headline text-headline-md sm:text-headline-lg text-light-on-surface dark:text-dark-on-surface truncate">
                Welcome back, {user?.name || 'Learner'}
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Handle:{' '}
                <span className="font-code text-light-primary dark:text-dark-primary">
                  {user?.cfHandle || 'Not linked'}
                </span>{' '}
                · Track your diagnostics, charts, and daily upsolve queue
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link href="/ask-help">
              <Button size="sm">
                <span className="material-symbols-outlined text-[18px]">add</span>
                <span>Ask for Help</span>
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSyncCodeforces}
              disabled={syncing}
            >
              <span className="material-symbols-outlined text-[18px]">{syncing ? 'sync' : 'refresh'}</span>
              <span>{syncing ? 'Syncing...' : 'Sync Codeforces'}</span>
            </Button>
            <Link href="/profile">
              <Button variant="outline" size="sm">
                <span className="material-symbols-outlined text-[18px]">settings</span>
                <span>Edit Profile</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Quick Stats KPI Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {stats.length > 0 ? stats.map((stat) => (
            <div
              key={stat.label}
              className="p-5 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${stat.accent}`}>
                    <span className="material-symbols-outlined text-[20px]">
                      {stat.icon}
                    </span>
                  </div>
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {stat.label}
                  </span>
                </div>
                {stat.change && (
                  <span className="font-code text-[11px] px-2 py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {stat.change}
                  </span>
                )}
              </div>
              <b className="font-headline text-3xl font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {stat.value}
              </b>
            </div>
          )) : (
            <EmptyState
              title="No stats available"
              description="Connect your Codeforces account to see your statistics."
            />
          )}
        </section>

        {/* Analytics & Pie Chart Section */}
        <section id="analytics" className="scroll-mt-20 grid grid-cols-1 xl:grid-cols-2 gap-6">
          <InteractivePieChart
            topicData={skillProfile}
            verdictData={[]}
          />
          <WeeklyActivityChart
            cfRating={user?.cfRating}
            weeklyData={[]}
            streak={0}
          />
        </section>

        {/* Skill Profile + Learning Path */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div
            id="skills"
            className="scroll-mt-20 p-6 bg-light-surface dark:bg-dark-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant"
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Skill Profile
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Accuracy &amp; problem volume per algorithm tag
                </p>
              </div>
              <Link
                href="/problemset"
                className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
              >
                Practice Weak Topics →
              </Link>
            </div>
            <div className="space-y-4">
              {skillProfile.length > 0 ? skillProfile.map((topic) => (
                <div key={topic.name} className="flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                        {topic.name}
                      </p>
                      <p className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {topic.score}%
                      </p>
                    </div>
                    <div className="w-full h-2.5 bg-light-surface-container dark:bg-dark-surface-container rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${topic.bar} transition-all duration-300`}
                        style={{ width: `${topic.score}%` }}
                      />
                    </div>
                    <div className="flex items-center gap-4 mt-1.5 font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span>Solved: {topic.solved}</span>
                      <span>Failed: {topic.failed}</span>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full font-label text-[11px] shrink-0 ${strengthColors[topic.strength]}`}
                  >
                    {topic.strength}
                  </span>
                </div>
              )) : (
                <EmptyState
                  title="No skill data yet"
                  description={user?.cfVerified ? "Your skill profile will appear here after analysis." : "Complete Codeforces verification to see your skill profile."}
                />
              )}
            </div>
          </div>

          <div
            id="learning-path"
            className="scroll-mt-20 p-6 bg-light-surface dark:bg-dark-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant"
          >
            <div className="mb-5">
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Learning Path
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Recommended next milestones ordered by dependency
              </p>
            </div>
            <div className="space-y-4">
              {learningPath.length > 0 ? learningPath.map((item, index) => (
                <div key={item.order} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-8 h-8 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-code text-code-sm font-bold shrink-0">
                      {index + 1}
                    </div>
                    {index < learningPath.length - 1 && (
                      <div className="w-0.5 flex-1 bg-light-outline-variant dark:bg-dark-outline-variant my-1.5" />
                    )}
                  </div>
                  <div className="flex-1 pb-4">
                    <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface mb-0.5">
                      {item.topicName}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2.5">
                      {item.reason}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {item.problems.map((problem) => (
                        <a
                          key={`${problem.contestId}${problem.index}`}
                          href={problem.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-code text-code-sm hover:border-light-primary dark:hover:border-dark-primary transition-colors"
                        >
                          <span>{problem.contestId}{problem.index}</span>
                          <span className="text-light-primary dark:text-dark-primary font-semibold">
                            {problem.rating}
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              )) : (
                <EmptyState
                  title="No learning path yet"
                  description={user?.cfVerified ? "Your learning path will appear here after analysis." : "Complete Codeforces verification to get personalized recommendations."}
                />
              )}
            </div>
          </div>
        </section>

        {/* Upsolve List + Resources */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div
            id="upsolve"
            className="scroll-mt-20 p-6 bg-light-surface dark:bg-dark-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Upsolve List
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Click a status badge to mark solved
                </p>
              </div>
              <span className="font-code text-code-sm text-light-primary dark:text-dark-primary">
                {solvedUpsolveCount}/{upsolveList.length} Done
              </span>
            </div>
            <div className="space-y-2.5">
              {upsolveList.length > 0 ? upsolveList.map((item) => {
                const isSolved = item.status === 'SOLVED';
                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-colors ${
                      isSolved
                        ? 'bg-[#3FA093]/10 border-[#3FA093]/30'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <a
                        href={item.problem.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-code text-code-sm text-light-primary dark:text-dark-primary hover:underline block truncate"
                      >
                        {item.problem.contestId}{item.problem.index} - {item.problem.name}
                      </a>
                      <p className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                        Rating: {item.problem.rating}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleUpsolveStatus(item.id)}
                      className={`px-3 py-1 rounded-full font-label text-label-sm cursor-pointer transition-colors shrink-0 ${
                        isSolved
                          ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                          : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-primary hover:text-light-on-primary dark:hover:bg-dark-primary dark:hover:text-dark-on-primary'
                      }`}
                    >
                      {item.status}
                    </button>
                  </div>
                );
              }) : (
                <EmptyState
                  title="No upsolve items yet"
                  description="Failed contest problems will appear here for practice."
                />
              )}
            </div>
          </div>

          <div
            id="resources"
            className="scroll-mt-20 p-6 bg-light-surface dark:bg-dark-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant"
          >
            <div className="mb-4">
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Curated Resources
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Handpicked articles matching your weak topics
              </p>
            </div>
            <div className="space-y-2.5">
              {resources.length > 0 ? resources.map((resource) => (
                <a
                  key={resource.id}
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors group"
                >
                  <div className="min-w-0">
                    <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface group-hover:text-light-primary dark:group-hover:text-dark-primary transition-colors truncate">
                      {resource.title}
                    </p>
                    <p className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                      {resource.topicName}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                    open_in_new
                  </span>
                </a>
              )) : (
                <EmptyState
                  title="No resources yet"
                  description="Resources matching your weak topics will appear here."
                />
              )}
            </div>
          </div>
        </section>

        {/* Recent Activity */}
        <section className="p-6 bg-light-surface dark:bg-dark-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Recent Hint Requests
            </h2>
            <Link
              href="/help-requests"
              className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
            >
              View All →
            </Link>
          </div>
          <div className="space-y-2.5">
            {recentActivity.length > 0 ? recentActivity.map((request) => (
              <Link
                key={request.id}
                href={`/help-requests/${request.id}`}
                className="block p-3.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-code text-code-sm text-light-primary dark:text-dark-primary font-semibold">
                        {request.problem.contestId}{request.problem.index}
                      </span>
                      <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {request.problem.name}
                      </span>
                    </div>
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {new Date(request.createdAt).toLocaleDateString()} · {request.mentor ? `Mentor: ${request.mentor.name}` : 'Waiting for mentor'}
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full font-label text-[11px] ${activityBadgeColors[request.status] || activityBadgeColors.CLOSED}`}>
                    {request.status}
                  </span>
                </div>
              </Link>
            )) : (
              <EmptyState
                title="No recent activity"
                description="Your hint request history will appear here."
              />
            )}
          </div>
        </section>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-3">
          <Link href="/ask-help">
            <Button>Ask for Help</Button>
          </Link>
          <Link href="/code-visualization">
            <Button variant="outline">Algorithm Visualizer</Button>
          </Link>
        </div>
      </div>
    </RouteGuard>
  );
}
