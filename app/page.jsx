import Link from 'next/link';
import { Button } from '../components/Button.jsx';

export default function LandingPage() {
  const contests = [
    {
      id: '1',
      name: 'Codeforces Round 900',
      date: '2026-12-20',
      time: '18:00',
      status: 'upcoming',
    },
    {
      id: '2',
      name: 'ICPC 2026 Regional',
      date: '2026-12-25',
      time: '10:00',
      status: 'upcoming',
    },
    {
      id: '3',
      name: 'Educational Round 150',
      date: '2026-12-18',
      time: '14:00',
      status: 'live',
    },
  ];

  return (
    <div className="flex-1 max-w-[1440px] w-full mx-auto px-gutter-lg py-section flex flex-col gap-section">
      {/* Hero */}
      <section className="text-center py-8">
        <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface mb-4">
          Mentor El72ny
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant mb-8 max-w-2xl mx-auto">
          Competitive programming mentorship for BATU ICPC
        </p>
        <div className="flex gap-4 justify-center">
          <Link href="/register">
            <Button size="lg">Get Started</Button>
          </Link>
          <Link href="/login">
            <Button variant="outline" size="lg">Login</Button>
          </Link>
        </div>
      </section>

      {/* Active Contests */}
      <section>
        <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-4">
          Active Contests
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {contests.map((contest) => (
            <div
              key={contest.id}
              className="p-4 bg-light-surface-container dark:bg-dark-surface-container rounded border border-light-outline-variant dark:border-dark-outline-variant"
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {contest.name}
                </h3>
                <span
                  className={`px-2 py-1 rounded-sm font-label text-label-sm ${
                    contest.status === 'live'
                      ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                      : 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                  }`}
                >
                  {contest.status === 'live' ? 'Live' : 'Upcoming'}
                </span>
              </div>
              <div className="space-y-1">
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Date: {contest.date}
                </p>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Time: {contest.time}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-light-surface-container dark:bg-dark-surface-container rounded border border-light-outline-variant dark:border-dark-outline-variant">
          <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-2">
            For Learners
          </h3>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Get personalized hints from verified mentors when you're stuck on problems.
          </p>
        </div>
        <div className="p-6 bg-light-surface-container dark:bg-dark-surface-container rounded border border-light-outline-variant dark:border-dark-outline-variant">
          <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-2">
            For Mentors
          </h3>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Help beginners improve their competitive programming skills through structured guidance.
          </p>
        </div>
        <div className="p-6 bg-light-surface-container dark:bg-dark-surface-container rounded border border-light-outline-variant dark:border-dark-outline-variant">
          <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-2">
            Built for BATU ICPC
          </h3>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Designed specifically for competitive programming teams preparing for ICPC.
          </p>
        </div>
      </section>
    </div>
  );
}
