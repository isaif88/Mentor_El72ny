import Link from 'next/link';

export const metadata = {
  title: 'About | Mentor El72ny',
  description: 'About Mentor El72ny - BATU ICPC mentorship platform.',
};

const PILLARS = [
  {
    icon: 'stairs',
    title: 'Progressive Hint Ladder',
    text: 'Get unstuck step by step: a nudge, then the concept, then the approach, and a live session only when you need it. No spoilers, just guidance.',
    color: '#0F766E',
  },
  {
    icon: 'school',
    title: 'Mentor-Guided Learning',
    text: 'Verified mentors review your Codeforces submissions and give feedback tailored to your level, so every hint actually teaches you something.',
    color: '#E5AE6C',
  },
  {
    icon: 'monitoring',
    title: 'Topic Diagnostics',
    text: 'Track your strengths and weak topics, see where you struggle, and focus your upsolving on what moves your rating forward.',
    color: '#3FA093',
  },
  {
    icon: 'flag',
    title: 'Built for ICPC Training',
    text: 'Designed around the BATU ICPC community workflow: practice, contests, upsolving, and mentorship in one place.',
    color: '#D9775F',
  },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-light-background dark:bg-dark-background">
      <section className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface">
        <div className="max-w-screen-xl mx-auto px-gutter-lg py-16 lg:py-20">
          <p className="font-label text-label-lg uppercase tracking-wider text-light-primary dark:text-dark-primary mb-3">
            About Mentor El72ny
          </p>
          <h1 className="font-headline text-4xl lg:text-5xl font-bold text-light-on-surface dark:text-dark-on-surface max-w-3xl leading-tight">
            Structured mentorship for competitive programmers.
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant mt-5 max-w-2xl leading-relaxed">
            Structured competitive programming mentorship built for BATU ICPC trainees. Learn through progressive hints, topic diagnostics, and guided upsolving—without spoilers.
          </p>
        </div>
      </section>

      <section className="max-w-screen-xl mx-auto px-gutter-lg py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PILLARS.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-6"
            >
              <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-4" style={{ backgroundColor: item.color + '1A', color: item.color }}>
                <span className="material-symbols-outlined text-[24px]">{item.icon}</span>
              </div>
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface mb-2">
                {item.title}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-screen-xl mx-auto px-gutter-lg pb-16">
        <div className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <p className="font-label text-label-md uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">
              Community
            </p>
            <h2 className="font-headline text-2xl text-light-on-surface dark:text-dark-on-surface">
              Borg El-Arab Technological University
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              ICPC Training &amp; Mentorship Hub
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/register"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 transition-opacity"
            >
              Join the Community
            </Link>
            <Link
              href="/help"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
            >
              Help Center
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
