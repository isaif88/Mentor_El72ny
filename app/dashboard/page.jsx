'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button } from '../../components/Button.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';
import { InteractivePieChart, WeeklyActivityChart } from '../../components/DashboardCharts.jsx';

export default function DashboardPage() {
  const { user } = useAuth();

  const [upsolveList, setUpsolveList] = useState([
    { id: 1, problem: { contestId: 1791, index: 'D', name: 'Distinct Split', rating: 1100, url: 'https://codeforces.com/problemset/problem/1791/D' }, status: 'TODO' },
    { id: 2, problem: { contestId: 1790, index: 'C', name: 'Premutation', rating: 1200, url: 'https://codeforces.com/problemset/problem/1790/C' }, status: 'TODO' },
    { id: 3, problem: { contestId: 1789, index: 'C', name: 'Serval and Inversion Magic', rating: 1500, url: 'https://codeforces.com/problemset/problem/1789/C' }, status: 'SOLVED' },
    { id: 4, problem: { contestId: 1921, index: 'C', name: 'Sending Messages', rating: 900, url: 'https://codeforces.com/problemset/problem/1921/C' }, status: 'TODO' },
  ]);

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
  const upsolveRate = Math.round((solvedUpsolveCount / upsolveList.length) * 100);

  const stats = [
    {
      label: 'Codeforces Rating',
      value: user?.cfRating || 980,
      icon: 'emoji_events',
      change: '+50 this month',
      accent: 'text-[#0F766E] dark:text-[#3FA093] bg-[#0F766E]/10',
    },
    {
      label: 'Total Solved',
      value: String(126 + solvedUpsolveCount),
      icon: 'check_circle',
      change: '+12 this week',
      accent: 'text-[#3FA093] dark:text-[#8FBCAD] bg-[#3FA093]/10',
    },
    {
      label: 'Acceptance Rate',
      value: '68.3%',
      icon: 'target',
      change: '127 / 186 AC',
      accent: 'text-[#0F766E] dark:text-[#8FAAB0] bg-[#0F766E]/10',
    },
    {
      label: 'Active Requests',
      value: '3',
      icon: 'question_answer',
      change: '1 answered',
      accent: 'text-[#E5AE6C] dark:text-[#E5AE6C] bg-[#E5AE6C]/10',
    },
    {
      label: 'Contests Joined',
      value: '15',
      icon: 'military_tech',
      change: '+2 this month',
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

  const skillProfile = [
    { name: 'Binary Search', score: 90, strength: 'STRONG', solved: 30, failed: 3, bar: 'bg-[#3FA093]' },
    { name: 'Dynamic Programming', score: 85, strength: 'STRONG', solved: 25, failed: 5, bar: 'bg-[#0F766E]' },
    { name: 'Greedy', score: 78, strength: 'MEDIUM', solved: 22, failed: 6, bar: 'bg-[#8FBCAD]' },
    { name: 'Graphs', score: 72, strength: 'MEDIUM', solved: 18, failed: 8, bar: 'bg-[#8FAAB0]' },
    { name: 'Math', score: 65, strength: 'MEDIUM', solved: 15, failed: 10, bar: 'bg-[#E5AE6C]' },
    { name: 'Number Theory', score: 45, strength: 'WEAK', solved: 8, failed: 12, bar: 'bg-[#D9775F]' },
  ];

  const learningPath = [
    {
      order: 1,
      topicName: 'Number Theory Basics',
      reason: 'Focus area · Weakest topic (45%)',
      problems: [
        { contestId: 1744, index: 'A', rating: 800, url: 'https://codeforces.com/problemset/problem/1744/A' },
        { contestId: 1744, index: 'B', rating: 900, url: 'https://codeforces.com/problemset/problem/1744/B' },
      ],
    },
    {
      order: 2,
      topicName: 'Number Theory: Primes & Sieve',
      reason: 'Prerequisite for advanced math rounds',
      problems: [
        { contestId: 1742, index: 'C', rating: 1100, url: 'https://codeforces.com/problemset/problem/1742/C' },
      ],
    },
    {
      order: 3,
      topicName: 'GCD / LCM & Modular Arithmetic',
      reason: 'Build Div. 2 C confidence',
      problems: [
        { contestId: 1741, index: 'B', rating: 1200, url: 'https://codeforces.com/problemset/problem/1741/B' },
      ],
    },
  ];

  const resources = [
    { id: 1, title: 'CP Algorithms - Extended Euclidean & Number Theory', topicName: 'Number Theory', url: 'https://cp-algorithms.com/algebra/extended-euclid-algorithm.html' },
    { id: 2, title: 'USACO Guide - Modular Arithmetic & Primes', topicName: 'Number Theory', url: 'https://usaco.guide/general/number-theory' },
    { id: 3, title: 'Codeforces EDU - Binary Search Step 1', topicName: 'Binary Search', url: 'https://codeforces.com/edu/course/2/lesson/2' },
  ];

  const recentActivity = [
    { id: 1, problem: { contestId: 1921, index: 'C', name: 'Sending Messages' }, status: 'ANSWERED', createdAt: '2026-12-15', mentor: { name: 'Omar El-Sayed' } },
    { id: 2, problem: { contestId: 1873, index: 'E', name: 'Building an Aquarium' }, status: 'OPEN', createdAt: '2026-12-14', mentor: null },
    { id: 3, problem: { contestId: 1789, index: 'B', name: 'Serval and MEX' }, status: 'CLOSED', createdAt: '2026-12-13', mentor: { name: 'Mohamed Adel' } },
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

  return (
    <RouteGuard allowedRoles={['LEARNER']}>
      <div id="overview" className="max-w-screen-2xl mx-auto p-6 lg:p-8 space-y-8">
        {/* Header Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl overflow-hidden bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-headline text-xl shrink-0">
              {user?.avatar ? (
                <img src={user.avatar} alt={user.name || 'User'} className="w-full h-full object-cover" />
              ) : (
                (user?.name || 'L').slice(0, 2).toUpperCase()
              )}
            </div>
            <div>
              <h1 className="font-headline text-headline-md sm:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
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

          <div className="flex flex-wrap gap-3">
            <Link href="/ask-help">
              <Button size="sm">
                <span className="material-symbols-outlined text-[18px]">add</span>
                <span>Ask for Help</span>
              </Button>
            </Link>
            <Link href="/profile">
              <Button variant="outline" size="sm">
                <span className="material-symbols-outlined text-[18px]">settings</span>
                <span>Edit Profile</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Unlinked Handle Callout */}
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

        {/* Quick Stats KPI Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {stats.map((stat) => (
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
          ))}
        </section>

        {/* Analytics & Pie Chart Section */}
        <section id="analytics" className="scroll-mt-20 grid grid-cols-1 xl:grid-cols-2 gap-6">
          <InteractivePieChart />
          <WeeklyActivityChart cfRating={user?.cfRating || 980} />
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
              {skillProfile.map((topic) => (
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
              ))}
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
              {learningPath.map((item, index) => (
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
              ))}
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
              {upsolveList.map((item) => {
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
              })}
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
              {resources.map((resource) => (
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
              ))}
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
            {recentActivity.map((request) => (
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
            ))}
          </div>
        </section>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-3">
          <Link href="/ask-help">
            <Button>Ask for Help</Button>
          </Link>
          <Link href="/saved-problems">
            <Button variant="outline">Saved Problems</Button>
          </Link>
          <Link href="/code-visualization">
            <Button variant="outline">Algorithm Visualizer</Button>
          </Link>
        </div>
      </div>
    </RouteGuard>
  );
}
