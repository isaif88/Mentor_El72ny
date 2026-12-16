'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button } from '../../components/Button.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

export default function DashboardPage() {
  const { user } = useAuth();

  // Mock data - Analytics
  const stats = [
    { label: 'Codeforces Rating', value: user?.cfRating || 'N/A', icon: 'emoji_events', change: '+50' },
    { label: 'Handle', value: user?.cfHandle || 'N/A', icon: 'person', change: null },
    { label: 'Total Solved', value: '127', icon: 'check_circle', change: '+12' },
    { label: 'Active Requests', value: '3', icon: 'question_answer', change: null },
    { label: 'Contests Joined', value: '15', icon: 'military_tech', change: '+2' },
    { label: 'Upsolve Rate', value: '68%', icon: 'trending_up', change: '+5%' },
  ];

  const skillProfile = [
    { name: 'Dynamic Programming', score: 85, strength: 'STRONG', solved: 25, failed: 5 },
    { name: 'Graphs', score: 72, strength: 'MEDIUM', solved: 18, failed: 8 },
    { name: 'Binary Search', score: 90, strength: 'STRONG', solved: 30, failed: 3 },
    { name: 'Math', score: 65, strength: 'MEDIUM', solved: 15, failed: 10 },
    { name: 'Greedy', score: 78, strength: 'MEDIUM', solved: 22, failed: 6 },
    { name: 'Number Theory', score: 45, strength: 'WEAK', solved: 8, failed: 12 },
  ];

  const learningPath = [
    { order: 1, topicName: 'Number Theory Basics', reason: 'Weak in this topic', problems: [
      { contestId: 1744, index: 'A', rating: 800, url: 'https://codeforces.com/problemset/problem/1744/A' },
      { contestId: 1744, index: 'B', rating: 900, url: 'https://codeforces.com/problemset/problem/1744/B' },
    ]},
    { order: 2, topicName: 'Number Theory Prime', reason: 'Prerequisite for advanced topics', problems: [
      { contestId: 1742, index: 'C', rating: 1100, url: 'https://codeforces.com/problemset/problem/1742/C' },
    ]},
    { order: 3, topicName: 'Number Theory GCD/LCM', reason: 'Build foundation', problems: [
      { contestId: 1741, index: 'B', rating: 1200, url: 'https://codeforces.com/problemset/problem/1741/B' },
    ]},
  ];

  const upsolveList = [
    { id: 1, problem: { contestId: 1791, index: 'D', name: 'Distinct Split', rating: 1100, url: 'https://codeforces.com/problemset/problem/1791/D' }, status: 'TODO' },
    { id: 2, problem: { contestId: 1790, index: 'C', name: 'Premutation', rating: 1200, url: 'https://codeforces.com/problemset/problem/1790/C' }, status: 'TODO' },
    { id: 3, problem: { contestId: 1789, index: 'C', name: 'Serval and Inversion Magic', rating: 1500, url: 'https://codeforces.com/problemset/problem/1789/C' }, status: 'SOLVED' },
  ];

  const resources = [
    { id: 1, title: 'CP Algorithms - Number Theory', topicName: 'Number Theory', url: 'https://cp-algorithms.com/algebra/extended-euclid-algorithm.html' },
    { id: 2, title: 'USACO Guide - Number Theory', topicName: 'Number Theory', url: 'https://usaco.guide/general/number-theory' },
    { id: 3, title: 'Codeforces EDU - Number Theory', topicName: 'Number Theory', url: 'https://codeforces.com/edu/course/2/lesson/2' },
  ];

  const recentActivity = [
    { id: 1, problem: { contestId: 1791, index: 'C', name: 'Prepend and Append' }, status: 'ANSWERED', createdAt: '2026-12-15', mentor: { name: 'Ahmed' } },
    { id: 2, problem: { contestId: 1790, index: 'D', name: 'Matryoshkas' }, status: 'ASSIGNED', createdAt: '2026-12-14', mentor: { name: 'Sara' } },
    { id: 3, problem: { contestId: 1789, index: 'B', name: 'Serval and MEX' }, status: 'CLOSED', createdAt: '2026-12-13', mentor: { name: 'Mohamed' } },
  ];

  const strengthColors = {
    WEAK: 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container border-light-error dark:border-dark-error',
    MEDIUM: 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container border-light-warning dark:border-dark-warning',
    STRONG: 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container border-light-success dark:border-dark-success',
  };

  return (
    <RouteGuard allowedRoles={['LEARNER']}>
      <div className="p-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
            Welcome back, {user?.name || 'Learner'}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Track your progress and continue learning
          </p>
        </div>

        {!user?.cfHandle && (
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {stats.map((stat) => (
            <div key={stat.label} className="p-[22px] rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-light-primary dark:text-dark-primary text-[20px]">
                    {stat.icon}
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {stat.label}
                  </span>
                </div>
                {stat.change && (
                  <span className="font-label text-label-sm text-light-success dark:text-dark-success">
                    {stat.change}
                  </span>
                )}
              </div>
              <b className="block font-code text-[34px] font-light text-light-on-surface dark:text-dark-on-surface">
                {stat.value}
              </b>
            </div>
          ))}
        </div>

        {/* Skill Profile + Learning Path */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-4">
              Skill Profile
            </h2>
            <div className="space-y-4">
              {skillProfile.map((topic) => (
                <div key={topic.name} className="flex items-center justify-between">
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
                        Solved: {topic.solved}
                      </p>
                      <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Failed: {topic.failed}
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
          </div>

          <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-4">
              Learning Path
            </h2>
            <div className="space-y-4">
              {learningPath.map((item, index) => (
                <div key={item.order} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-8 h-8 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-label text-label-md">
                      {index + 1}
                    </div>
                    {index < learningPath.length - 1 && (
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
          </div>
        </div>

        {/* Upsolve List + Resources */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-4">
              Upsolve List
            </h2>
            <div className="space-y-2">
              {upsolveList.map((item) => (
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
                  <span className={`px-2 py-1 rounded-sm font-label text-label-sm ${
                    item.status === 'SOLVED'
                      ? 'bg-light-success dark:bg-dark-success text-light-on-success dark:text-dark-on-success'
                      : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}>
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-4">
              Resources
            </h2>
            <div className="space-y-2">
              {resources.map((resource) => (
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
          </div>
        </div>

        {/* Recent Activity */}
        <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant mb-8">
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-4">
            Recent Activity
          </h2>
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
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-4">
          <Link href="/ask-help">
            <Button>Ask for Help</Button>
          </Link>
          <Link href="/saved-problems">
            <Button variant="outline">Saved Problems</Button>
          </Link>
        </div>
      </div>
    </RouteGuard>
  );
}
