'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../context/AuthContext.jsx';
import { Button } from '../components/Button.jsx';

const HINT_LEVELS = [
  {
    level: 1,
    tag: 'Nudge',
    title: 'Check Input Constraints',
    text: 'Your greedy decision between keeping the phone on or turning it off is right. Take another look at the maximum bounds of m[i], a, and f in the problem statement.',
    badge: 'No spoilers',
  },
  {
    level: 2,
    tag: 'Concept',
    title: '32-bit Integer Overflow',
    text: 'When (m[i] - prev) and a are both around 10^9, their product reaches 10^18 before min(..., b) even runs—overflowing a signed 32-bit int.',
    badge: 'Root cause',
  },
  {
    level: 3,
    tag: 'Approach',
    title: 'Promote to 64-bit Arithmetic',
    text: 'Change f, a, b, prev, and m[i] to long long (64-bit), and compute 1LL * (m[i] - prev) * a before taking min() with b.',
    badge: 'Actionable fix',
  },
  {
    level: 4,
    tag: 'Live Session',
    title: '1-on-1 Mentor Walkthrough',
    text: 'Still stuck? Book a 15-minute screen-share walkthrough with a verified BATU ICPC mentor to trace your edge cases step-by-step.',
    badge: 'Human support',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    icon: 'verified_user',
    title: 'Verify Your Handle',
    description: 'Prove Codeforces ownership with a zero-password submission check and sync your submission history in seconds.',
    color: '#2E7D74',
  },
  {
    step: '02',
    icon: 'hub',
    title: 'Map Skill Strengths',
    description: 'See your accuracy across DP, Graphs, Greedy, Binary Search, and Number Theory with a personalized Learning Path.',
    color: '#D99F5C',
  },
  {
    step: '03',
    icon: 'psychology',
    title: 'Request Guided Hints',
    description: 'Stuck on WA or TLE? Submit your code and get routed directly to a verified mentor who specializes in that topic.',
    color: '#7EA99B',
  },
  {
    step: '04',
    icon: 'trending_up',
    title: 'Upsolve & Level Up',
    description: 'Unlock progressive Hint Ladder steps without spoiling the fun, mark problems upsolved, and watch your rating climb.',
    color: '#C46551',
  },
];

const ROLE_TABS = {
  LEARNER: {
    title: 'Built for Learners Climbing to Specialist & Expert',
    subtitle: 'Stop reading full editorials too early. Get just enough guidance to crack the problem yourself.',
    ctaLabel: 'Open Learner Dashboard',
    ctaHref: '/dashboard',
    highlights: [
      { icon: 'pie_chart', title: 'Visual Skill & Verdict Analytics', desc: 'Interactive topic mastery breakdown, pie charts, and weekly solving streaks.' },
      { icon: 'route', title: 'Adaptive Learning Path', desc: 'Step-by-step problem ladders ordered around your weakest tags and current rating.' },
      { icon: 'checklist', title: 'Smart Upsolve Queue', desc: 'Automatically track unsolved contest problems until you turn every WA into Accepted.' },
      { icon: 'play_circle', title: 'Algorithm Visualizer', desc: 'Step through Binary Search and core algorithms line-by-line with live state inspection.' },
    ],
  },
  MENTOR: {
    title: 'Empowering Senior ICPC Competitors to Teach Smarter',
    subtitle: 'AI drafts the initial 4-level Hint Ladder from sanitized code—you refine, approve, and track impact.',
    ctaLabel: 'Explore Mentor Workspace',
    ctaHref: '/mentor-requests',
    highlights: [
      { icon: 'inbox', title: 'Topic-Matched Smart Inbox', desc: 'Claim open requests aligned with your strongest Codeforces topics and ratings.' },
      { icon: 'auto_awesome', title: 'AI-Drafted Hint Ladders', desc: 'Save review time with structured 4-level drafts you edit and approve before delivery.' },
      { icon: 'groups', title: 'Assigned Learner Roster', desc: 'Monitor your mentees, active requests, and rating growth from one place.' },
      { icon: 'analytics', title: 'Performance & Feedback', desc: 'Track average response times, completion rate, and learner helpfulness scores.' },
    ],
  },
  ADMIN: {
    title: 'Committee Oversight & Fair Contest Integrity',
    subtitle: 'Run live BATU ICPC contests cleanly with one-click Contest Mode and transparent mentor vetting.',
    ctaLabel: 'Open Committee Console',
    ctaHref: '/admin',
    highlights: [
      { icon: 'lock_clock', title: 'Global Contest Mode Lock', desc: 'Pause help requests and hint delivery across the entire platform during live rounds.' },
      { icon: 'how_to_reg', title: 'Mentor Application Review', desc: 'Inspect Codeforces ratings, verification status, and approve or reject new mentors.' },
      { icon: 'fact_check', title: 'Assessment Tracking', desc: 'Review mentor qualification exam scores and ensure consistently high guidance quality.' },
      { icon: 'monitoring', title: 'Community Health', desc: 'Oversee active learners, response SLAs, and seasonal training milestones.' },
    ],
  },
};

const TOPICS = [
  { name: 'Dynamic Programming', count: '420+ problems', icon: 'grid_on', color: '#2E7D74' },
  { name: 'Graphs & Trees', count: '310+ problems', icon: 'account_tree', color: '#D99F5C' },
  { name: 'Binary Search', count: '260+ problems', icon: 'search', color: '#7EA99B' },
  { name: 'Number Theory', count: '190+ problems', icon: 'calculate', color: '#C46551' },
  { name: 'Greedy & Constructive', count: '510+ problems', icon: 'bolt', color: '#D99F5C' },
  { name: 'Two Pointers', count: '180+ problems', icon: 'compare_arrows', color: '#2E7D74' },
  { name: 'Segment Trees', count: '140+ problems', icon: 'park', color: '#C46551' },
  { name: 'Bitmasks & Math', count: '220+ problems', icon: 'memory', color: '#7EA99B' },
];

const TESTIMONIALS = [
  {
    name: 'Youssef Tarek',
    role: 'BATU ICPC Trainee · 980 -> 1340 CF',
    quote: 'Reading editorials always spoiled the whole idea. Level 1 & 2 hints showed me I just had a 32-bit overflow—I solved it myself and actually remembered it in the next round.',
    color: '#2E7D74',
  },
  {
    name: 'Omar El-Sayed',
    role: 'Verified Mentor · 1742 CF',
    quote: 'The sanitized 2-pane workspace and AI hint drafts cut my mentoring time in half while keeping every hint constructive and spoiler-free.',
    color: '#D99F5C',
  },
  {
    name: 'Salma Adel',
    role: 'BATU ICPC Committee Lead',
    quote: 'Contest Mode gives us peace of mind during official practice contests, and topic diagnostics help us spot where freshmen struggle most.',
    color: '#C46551',
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const [selectedHint, setSelectedHint] = useState(0);
  const [activeRole, setActiveRole] = useState('LEARNER');

  const dashboardHref =
    user?.role === 'MENTOR'
      ? '/mentor-requests'
      : user?.role === 'ADMIN'
      ? '/admin'
      : '/dashboard';

  const currentHint = HINT_LEVELS[selectedHint];
  const currentRole = ROLE_TABS[activeRole];

  return (
    <div className="flex-1 flex flex-col">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-background dark:bg-dark-background min-h-screen">
        {/* Subtle decorative background gradients */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -left-32 w-[480px] h-[480px] rounded-full bg-[#2E7D74]/10 dark:bg-[#3FA093]/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -right-32 w-[460px] h-[460px] rounded-full bg-[#D99F5C]/10 dark:bg-[#E5AE6C]/10 blur-3xl"
        />

        <div className="relative max-w-screen-2xl mx-auto px-gutter-lg py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center min-h-screen">
          {/* Left Copy */}
          <div className="lg:col-span-6 flex flex-col gap-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-[#E5AE6C]/30 w-fit">
              <span className="w-2 h-2 rounded-full bg-[#E5AE6C] animate-pulse" />
              <span className="font-label text-label-sm text-[#C48A3A] dark:text-[#E5AE6C]">
                BATU ICPC · Competitive Programming Mentorship
              </span>
            </div>

            <h1 className="font-headline text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.1] text-light-on-surface dark:text-dark-on-surface">
              Master Algorithms with{' '}
              <span className="text-[#D99F5C] dark:text-[#E5AE6C]">
                Progressive Hints
              </span>
              , Not Spoilers.
            </h1>

            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xl leading-relaxed">
              Mentor El72ny connects BATU ICPC learners with verified mentors through a structured 4-level Hint Ladder, live Codeforces skill diagnostics, and personalized upsolve roadmaps.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              {user ? (
                <>
                  <Link href={dashboardHref}>
                    <Button size="lg" className="px-6 py-3 shadow-sm">
                      <span className="material-symbols-outlined text-[20px]">dashboard</span>
                      <span>Go to My Dashboard</span>
                    </Button>
                  </Link>
                  <Link href="/problemset">
                    <Button variant="outline" size="lg" className="px-6 py-3">
                      <span>Browse Problemset</span>
                    </Button>
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/register">
                    <Button size="lg" className="px-6 py-3 shadow-sm">
                      <span>Start Training Free</span>
                      <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                    </Button>
                  </Link>
                  <Link href="/login">
                    <Button variant="outline" size="lg" className="px-6 py-3">
                      <span className="material-symbols-outlined text-[18px]">bolt</span>
                      <span>Try Instant Demo</span>
                    </Button>
                  </Link>
                </>
              )}
            </div>

            {/* Trust / Quick Stats */}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-light-outline-variant dark:border-dark-outline-variant max-w-lg">
              <div>
                <p className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
                  4 Levels
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Spoiler-free Hint Ladder
                </p>
              </div>
              <div>
                <p className="font-headline text-2xl font-bold text-[#D99F5C] dark:text-[#E5AE6C]">
                  &lt; 15 min
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Avg Mentor Response
                </p>
              </div>
              <div>
                <p className="font-headline text-2xl font-bold text-[#C46551] dark:text-[#D9775F]">
                  100%
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Codeforces Synced
                </p>
              </div>
            </div>
          </div>

          {/* Right Interactive Preview Card */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl bg-light-background dark:bg-dark-background border border-light-outline-variant dark:border-dark-outline-variant shadow-xl overflow-hidden">
              {/* Mock Window Header */}
              <div className="px-4 py-3 bg-light-surface-container dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-rose-400" />
                  <span className="w-3 h-3 rounded-full bg-amber-400" />
                  <span className="w-3 h-3 rounded-full bg-emerald-400" />
                  <span className="ml-2 font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    1921C · Sending Messages (900)
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-code text-[11px] font-semibold">
                  WA on test 7
                </span>
              </div>

              {/* Mock Code Snippet */}
              <div className="p-4 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
                <pre className="font-code text-[12px] leading-relaxed text-light-on-surface dark:text-dark-on-surface overflow-x-auto">
                  <code>
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">38 </span>
                    {'int prev = 0;\n'}
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">39 </span>
                    {'for (int i = 0; i < n; i++) {\n'}
                    <span className="bg-amber-500/15 block px-1 -mx-1 rounded">
                      <span className="text-amber-600 dark:text-amber-400">40 </span>
                      {'    f -= min((m[i] - prev) * a, b); // overflow?'}
                    </span>
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">41 </span>
                    {'    prev = m[i];\n'}
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">42 </span>
                    {'}'}
                  </code>
                </pre>
              </div>

              {/* Interactive Hint Ladder Switcher */}
              <div className="p-5 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm uppercase tracking-wider text-[#C48A3A] dark:text-[#E5AE6C] flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px]">stairs</span>
                    Interactive Hint Ladder Preview
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Click a level
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {HINT_LEVELS.map((item, idx) => {
                    const active = selectedHint === idx;
                    return (
                      <button
                        key={item.level}
                        type="button"
                        onClick={() => setSelectedHint(idx)}
                        className={`px-2.5 py-2 rounded-lg border text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary shadow-sm'
                            : 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary'
                        }`}
                      >
                        <div className="font-code text-[11px] opacity-80">Lvl {item.level}</div>
                        <div className="font-label text-label-sm truncate">{item.tag}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="p-4 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                      Level {currentHint.level}: {currentHint.title}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container font-label text-[11px]">
                      {currentHint.badge}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {currentHint.text}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STATS BANNER */}
      <section className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-screen-2xl mx-auto px-gutter-lg py-10 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { value: '1,400+', label: 'Problems Upsolved', icon: 'task_alt', color: '#2E7D74' },
            { value: '35+', label: 'Verified BATU Mentors', icon: 'psychology', color: '#D99F5C' },
            { value: '94%', label: 'Hints Rated Helpful', icon: 'thumb_up', color: '#7EA99B' },
            { value: '24/7', label: 'Skill & Path Tracking', icon: 'insights', color: '#C46551' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="relative flex items-center gap-4 p-4 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden"
            >
              <div className="absolute top-0 left-0 right-0 h-0.5" style={{ backgroundColor: stat.color }} aria-hidden="true" />
              <div
                className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: `${stat.color}1A`, color: stat.color }}
              >
                <span className="material-symbols-outlined text-[24px]">{stat.icon}</span>
              </div>
              <div>
                <p className="font-headline text-2xl font-bold" style={{ color: stat.color }}>
                  {stat.value}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {stat.label}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="max-w-screen-2xl w-full mx-auto px-gutter-lg py-16 lg:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="font-label text-label-md uppercase tracking-wider text-light-secondary dark:text-dark-secondary">
            Workflow
          </span>
          <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-2 mb-3">
            From Stuck Submission to Accepted in 4 Steps
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Every part of Mentor El72ny is engineered to build independent problem-solving intuition for ICPC regionals.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {WORKFLOW_STEPS.map((item) => (
            <div
              key={item.step}
              className="relative p-6 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant transition-colors flex flex-col gap-4 overflow-hidden"
              style={{ '--step-color': item.color }}
            >
              <div className="absolute top-0 left-0 right-0 h-1" style={{ backgroundColor: item.color }} aria-hidden="true" />
              <div className="flex items-center justify-between">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: item.color + '1A', color: item.color }}
                >
                  <span className="material-symbols-outlined text-[22px]">{item.icon}</span>
                </div>
                <span className="font-code text-2xl font-bold opacity-60" style={{ color: item.color }}>
                  {item.step}
                </span>
              </div>
              <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {item.title}
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* INTERACTIVE ROLE SHOWCASE */}
      <section className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-y border-light-outline-variant dark:border-dark-outline-variant py-16 lg:py-20">
        <div className="max-w-screen-2xl mx-auto px-gutter-lg">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <span className="font-label text-label-md uppercase tracking-wider text-light-secondary dark:text-dark-secondary">
                Tailored Workspaces
              </span>
              <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-2">
                One Platform, Three Dedicated Experiences
              </h2>
            </div>

            <div className="inline-flex p-1 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant w-fit">
              {[
                { key: 'LEARNER', label: 'For Learners', icon: 'school', color: '#3FA093' },
                { key: 'MENTOR', label: 'For Mentors', icon: 'psychology', color: '#E5AE6C' },
                { key: 'ADMIN', label: 'For Committee', icon: 'shield_person', color: '#D9775F' },
              ].map((tab) => {
                const active = activeRole === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveRole(tab.key)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg font-label text-label-md transition-colors cursor-pointer"
                    style={active
                      ? { backgroundColor: tab.color, color: '#0B211E' }
                      : { color: 'inherit' }}
                  >
                    <span className={`material-symbols-outlined text-[18px] ${active ? '' : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'}`} style={active ? { color: '#0B211E' } : { color: tab.color }}>{tab.icon}</span>
                    <span className={active ? '' : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'}>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant p-6 lg:p-10">
            <div className="absolute top-0 left-0 right-0 h-1" style={{ backgroundColor: ({ LEARNER: '#3FA093', MENTOR: '#E5AE6C', ADMIN: '#D9775F' })[activeRole] }} aria-hidden="true" />
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-8 mb-8 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <div>
                <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mb-2">
                  {currentRole.title}
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {currentRole.subtitle}
                </p>
              </div>
              <Link href={user ? currentRole.ctaHref : '/login'} className="shrink-0">
                <button className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-label text-label-lg transition-colors cursor-pointer bg-[#E5AE6C] text-[#1A1A1A] hover:bg-[#D99A52]">
                  <span>{currentRole.ctaLabel}</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {currentRole.highlights.map((h, idx) => {
                const colors = ['#E5AE6C', '#3FA093', '#D9775F', '#8FAAB0'];
                const c = colors[idx % colors.length];
                return (
                <div
                  key={h.title}
                  className="relative flex items-start gap-4 p-5 pl-6 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden"
                >
                  <div className="absolute left-0 top-0 bottom-0 w-1" style={{ backgroundColor: c }} aria-hidden="true" />
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: c + '1A', color: c }}>
                    <span className="material-symbols-outlined text-[22px]">{h.icon}</span>
                  </div>
                  <div>
                    <h4 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface mb-1">
                      {h.title}
                    </h4>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                      {h.desc}
                    </p>
                  </div>
                </div>
              );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* CORE TOPICS */}
      <section className="max-w-screen-2xl w-full mx-auto px-gutter-lg py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="font-label text-label-md uppercase tracking-wider text-light-secondary dark:text-dark-secondary">
              Curriculum Coverage
            </span>
            <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-2">
              Practice Across Every Core ICPC Topic
            </h2>
          </div>
          <Link href="/problemset" className="font-label text-label-md text-[#C48A3A] dark:text-[#E5AE6C] hover:underline inline-flex items-center gap-1">
            <span>Explore Full Problemset</span>
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {TOPICS.map((topic) => (
            <Link
              key={topic.name}
              href="/problemset"
              className="group relative p-5 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant transition-all flex items-center gap-4 overflow-hidden hover:-translate-y-0.5"
            >
              <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl" style={{ backgroundColor: topic.color }} aria-hidden="true" />
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center transition-transform group-hover:scale-110"
                style={{ backgroundColor: topic.color + '1A', color: topic.color }}
              >
                <span className="material-symbols-outlined text-[20px]">{topic.icon}</span>
              </div>
              <div>
                <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  {topic.name}
                </p>
                <p className="font-code text-code-sm" style={{ color: topic.color }}>
                  {topic.count}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-t border-light-outline-variant dark:border-dark-outline-variant py-16 lg:py-20">
        <div className="max-w-screen-2xl mx-auto px-gutter-lg">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="font-label text-label-md uppercase tracking-wider text-light-secondary dark:text-dark-secondary">
              Community Voices
            </span>
            <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-2">
              Trusted Across BATU ICPC Teams
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="relative p-6 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-6 overflow-hidden"
              >
                <div className="absolute top-0 left-0 right-0 h-1" style={{ backgroundColor: t.color }} aria-hidden="true" />
                <div>
                  <span className="font-headline text-4xl leading-none block mb-3" style={{ color: t.color }} aria-hidden="true">&ldquo;</span>
                  <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                    {t.quote}
                  </p>
                </div>
                <div className="flex items-center gap-3 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center font-label text-label-md text-white" style={{ backgroundColor: t.color }}>
                    {t.name.split(' ').map((p) => p[0]).join('')}
                  </div>
                  <div>
                    <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                      {t.name}
                    </p>
                    <p className="font-code text-code-sm" style={{ color: t.color }}>
                      {t.role}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="max-w-screen-2xl w-full mx-auto px-gutter-lg py-16">
        <div className="relative overflow-hidden rounded-3xl border border-[#E5AE6C]/30 bg-[#0B211E] p-8 lg:p-12">
          {/* decorative glows */}
          <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-16 w-72 h-72 rounded-full blur-3xl" style={{ backgroundColor: 'rgba(229,174,108,0.28)' }} />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 left-1/3 w-72 h-72 rounded-full blur-3xl" style={{ backgroundColor: 'rgba(217,119,95,0.22)' }} />
          <div aria-hidden="true" className="pointer-events-none absolute top-10 left-10 w-40 h-40 rounded-full blur-2xl" style={{ backgroundColor: 'rgba(63,160,147,0.18)' }} />

          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#E5AE6C]/30 bg-[#E5AE6C]/10 mb-5">
                <span className="w-2 h-2 rounded-full bg-[#E5AE6C] animate-pulse" />
                <span className="font-label text-label-sm text-[#E5AE6C] tracking-wide">Your next Accepted is one hint away</span>
              </div>

              <h2 className="font-headline text-3xl lg:text-5xl font-bold leading-tight text-[#E7F0F0] mb-4">
                Turn{' '}
                <span className="relative inline-block">
                  <span className="relative z-10 text-[#D9775F]">Wrong Answer</span>
                  <span className="absolute left-0 right-0 bottom-1 h-2 bg-[#D9775F]/20 rounded-full -z-0" aria-hidden="true" />
                </span>
                {' '}into{' '}
                <span className="text-[#3FA093]">Accepted.</span>
              </h2>

              <p className="font-body text-body-lg text-[#8FAAB0] max-w-xl leading-relaxed mb-8">
                Join BATU ICPC learners and mentors today—or jump straight into our instant demo accounts to explore the full dashboard and analytics.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <Link href={user ? dashboardHref : '/register'}>
                  <button className="group px-7 py-3.5 rounded-xl bg-[#E5AE6C] text-[#1A1A1A] font-label text-label-lg hover:bg-[#F0C182] transition-all cursor-pointer shadow-[0_8px_24px_rgba(229,174,108,0.25)] inline-flex items-center gap-2">
                    <span>{user ? 'Open Dashboard' : 'Create Free Account'}</span>
                    <span className="material-symbols-outlined text-[18px] transition-transform group-hover:translate-x-1">arrow_forward</span>
                  </button>
                </Link>
                <Link href="/login">
                  <button className="px-7 py-3.5 rounded-xl bg-transparent border border-[#8FAAB0]/40 text-[#E7F0F0] font-label text-label-lg hover:border-[#E5AE6C]/60 hover:bg-[#E5AE6C]/5 transition-colors cursor-pointer">
                    Demo Sign-In
                  </button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[#1F4A43] bg-[#081A17]/80 backdrop-blur-sm p-5 shadow-lg">
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#1F4A43]">
                  <span className="font-code text-code-sm text-[#8FAAB0]">submission.cpp</span>
                  <span className="px-2.5 py-1 rounded-full font-code text-[11px] font-semibold bg-[#D9775F]/15 text-[#D9775F] border border-[#D9775F]/30">WA on test 7</span>
                </div>

                <div className="space-y-3 font-code text-[12px]">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-bold bg-[#D9775F]/20 text-[#D9775F]">1</span>
                    <span className="text-[#8FAAB0] line-through decoration-[#D9775F]/60">Wrong Answer on test 7</span>
                  </div>
                  <div className="flex items-center gap-3 pl-3 border-l border-dashed border-[#1F4A43] ml-3">
                    <span className="w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-bold bg-[#E5AE6C]/20 text-[#E5AE6C]">2</span>
                    <span className="text-[#E7F0F0]">Hint: check integer overflow</span>
                  </div>
                  <div className="flex items-center gap-3 pl-3 border-l border-dashed border-[#1F4A43] ml-3">
                    <span className="w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-bold bg-[#3FA093]/20 text-[#3FA093]">3</span>
                    <span className="text-[#E7F0F0]">Fix: use 64-bit arithmetic</span>
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-bold bg-[#3FA093]/20 text-[#3FA093]">
                      <span className="material-symbols-outlined text-[14px]">check</span>
                    </span>
                    <span className="text-[#3FA093] font-semibold">Accepted</span>
                    <span className="ml-auto font-label text-[11px] text-[#8FAAB0]">solved by you ✦</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
