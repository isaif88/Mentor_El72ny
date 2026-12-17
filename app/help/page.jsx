'use client';

import { useState } from 'react';
import { Spinner } from '../../components/Spinner.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

export default function HelpPage() {
  const [activeCategory, setActiveCategory] = useState('getting-started');

  // Mock data - will be replaced by backend when ready
  const categories = [
    { id: 'getting-started', name: 'Getting Started' },
    { id: 'account', name: 'Account' },
    { id: 'mentoring', name: 'Mentoring' },
    { id: 'codeforces', name: 'Codeforces' },
  ];

  const helpContent = {
    'getting-started': [
      {
        question: 'How do I link my Codeforces account?',
        answer: 'Go to your profile page and click "Link Handle". Enter your Codeforces handle and solve a verification problem to confirm ownership.',
      },
      {
        question: 'What is the dashboard?',
        answer: 'The dashboard shows your skill profile, learning path, upsolve list, resources, and recent activity. It helps you track your progress.',
      },
    ],
    'account': [
      {
        question: 'How do I become a mentor?',
        answer: 'Complete the assessment from the "Become Mentor" link in the navbar. The assessment tests your algorithm knowledge and mentoring skills.',
      },
      {
        question: 'How do I change my password?',
        answer: 'Go to your profile page and click "Change Password". Enter your current password and new password to update.',
      },
    ],
    'mentoring': [
      {
        question: 'How do I ask for help?',
        answer: 'Click "Ask for Help" in the navbar. Select the problem you need help with, paste your code, and describe your issue.',
      },
      {
        question: 'How does the hint system work?',
        answer: 'Mentors provide progressive hints (1 nudge, 2 concept, 3 approach, 4 live session). You only see hints after the mentor approves them.',
      },
    ],
    'codeforces': [
      {
        question: 'What is an upsolve list?',
        answer: 'The upsolve list contains problems you failed to solve during contests. You can mark them as solved after you solve them later.',
      },
      {
        question: 'How does the skill analysis work?',
        answer: 'We analyze your Codeforces submissions and problem performance to determine your strength in each topic (DP, graphs, math, etc.).',
      },
    ],
  };

  return (
    <RouteGuard allowedRoles={['LEARNER', 'MENTOR', 'ADMIN']}>
      <div className="max-w-screen-2xl mx-auto px-gutter-lg py-section">
        <div className="mb-8">
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
            Help
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Get help with using the platform
          </p>
        </div>

        {categories.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <div className="lg:col-span-1">
              <div className="flex flex-col gap-2">
                {categories.map((category, idx) => {
                  const colors = ['#0F766E', '#E5AE6C', '#3FA093', '#D9775F'];
                  const c = colors[idx % colors.length];
                  const active = activeCategory === category.id;
                  return (
                    <button
                      key={category.id}
                      onClick={() => setActiveCategory(category.id)}
                      className="px-4 py-3 rounded-lg font-label text-label-md text-left transition-colors cursor-pointer border"
                      style={active
                        ? { backgroundColor: c, color: '#141C1E', borderColor: c }
                        : { backgroundColor: 'transparent', color: c, borderColor: c + '55' }}
                    >
                      {category.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-3">
              <div className="space-y-4">
                {helpContent[activeCategory]?.map((item, index) => {
                  const colors = ['#0F766E', '#E5AE6C', '#3FA093', '#D9775F'];
                  const c = colors[index % colors.length];
                  return (
                  <div key={index} className="relative p-6 pl-7 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
                    <div className="absolute left-0 top-0 bottom-0 w-1" style={{ backgroundColor: c }} aria-hidden="true" />
                    <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-3">
                      {item.question}
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {item.answer}
                    </p>
                  </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <EmptyState
            title="Help content not available"
            description="Help documentation is coming soon."
          />
        )}
      </div>
    </RouteGuard>
  );
}
