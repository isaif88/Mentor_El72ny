'use client';

import Link from 'next/link';
import { Button } from '../components/Button.jsx';

export default function HomeCreativePage() {
  return (
    <div className="flex-1 max-w-screen-2xl w-full mx-auto px-gutter-lg py-section flex flex-col gap-section">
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
