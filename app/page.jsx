import Link from 'next/link';

export default function LandingPage() {
  return (
    <div className="flex-1 max-w-[1440px] w-full mx-auto px-gutter-lg py-section flex flex-col gap-section">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
        <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
          <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
            <span className="w-2 h-2 rounded-full bg-success" aria-hidden="true" />
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Built for BATU ICPC · Complements Codeforces
            </span>
          </div>

          <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            Codeforces says{' '}
            <span className="font-code text-light-secondary dark:text-dark-secondary">WA on test 7</span>. We tell you
            why—without spoiling the solve.
          </h1>

          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty max-w-prose">
            Mentor El72ny adds the human guidance layer on top of Codeforces. Sync your public submissions, follow a
            Memgraph dependency-ordered Learning Path, and receive mentor-approved Hint Ladders when you get stuck.
          </p>

          <div className="flex flex-wrap items-center gap-gutter-md">
            <Link
              href="/register"
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container transition-colors duration-state-change font-label text-label-lg"
            >
              <span>Verify Handle &amp; Start</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-state-change font-label text-label-lg"
            >
              <span>Sign In / Demo Access</span>
            </Link>
          </div>
        </div>

        {/* Hero Preview Card */}
        <div className="lg:col-span-6 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span className="font-code text-code-sm text-light-primary dark:text-dark-primary">1921C</span>
              <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Sending Messages
              </span>
            </div>
            <span className="px-gutter-sm py-gutter-xs rounded-sm bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container border border-light-error dark:border-dark-error font-code text-code-sm tabular-nums">
              WA on test 7
            </span>
          </header>

          <div className="rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md font-code text-code-md text-light-on-surface dark:text-dark-on-surface overflow-x-auto">
            <code>
              int n, f, a, b;{' '}
              <span className="text-light-secondary dark:text-dark-secondary">
                // 32-bit overflow when (m[i] - prev) * a &gt; 2e9
              </span>
            </code>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <div className="rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-primary dark:border-dark-primary p-gutter-md flex items-start justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                  Level 1 · Gentle Nudge (Approved by Omar El-Sayed)
                </span>
                <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                  Your greedy choice is right. Check the maximum product of (m[i] - prev) and a under 10^9 constraints.
                </p>
              </div>
              <span className="material-symbols-outlined text-[18px] text-success shrink-0" aria-hidden="true">
                check_circle
              </span>
            </div>

            <div className="rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex items-center justify-between gap-gutter-md opacity-80">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Level 2 · Concept &amp; Level 3 · Approach
              </span>
              <span className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Unlocked progressively if still stuck
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            How Mentor El72ny works
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No separate judge—everything syncs directly with your Codeforces handle.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-stretch">
          <article className="h-full rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
            <span className="material-symbols-outlined text-[24px] text-light-primary dark:text-dark-primary" aria-hidden="true">
              verified_user
            </span>
            <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              1. Deliberate Handle Verification
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Link your Codeforces handle by submitting a one-time verification token within a 10-minute window. Zero
              passwords shared.
            </p>
          </article>

          <article className="h-full rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
            <span className="material-symbols-outlined text-[24px] text-light-primary dark:text-dark-primary" aria-hidden="true">
              hub
            </span>
            <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              2. Memgraph Learning Path
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              We analyze your strong and weak topics and order prerequisites in a graph database so you always know what
              to upsolve next.
            </p>
          </article>

          <article className="h-full rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
            <span className="material-symbols-outlined text-[24px] text-light-primary dark:text-dark-primary" aria-hidden="true">
              stairs
            </span>
            <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              3. Human-Reviewed Hint Ladder
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Stuck code goes to a topic-strong mentor with an AI-drafted 4-level Hint Ladder. Mentors edit and approve
              every hint—never full solutions.
            </p>
          </article>
        </div>
      </section>

      {/* Security & BATU ICPC Value */}
      <section id="security" className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md items-stretch">
        <article className="h-full rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[22px] text-warning" aria-hidden="true">
              lock_clock
            </span>
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Security &amp; Fair Play by Design
            </h2>
          </header>
          <ul className="flex flex-col gap-gutter-sm font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <li>
              •{' '}
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Contest Mode:
              </span>{' '}
              Automatically locks help requests during live Codeforces or ICPC rounds.
            </li>
            <li>
              •{' '}
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Prompt-Injection Defense:
              </span>{' '}
              Learner code is treated as untrusted input and sanitized before AI drafting.
            </li>
            <li>
              •{' '}
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                AI Output Filter + RBAC:
              </span>{' '}
              Blocks full-code leaks and enforces role-based access &amp; rate limits.
            </li>
          </ul>
        </article>

        <article className="h-full rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-sm">
            <header className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-[22px] text-success" aria-hidden="true">
                groups
              </span>
              <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                Built for BATU ICPC
              </h2>
            </header>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Turn experienced seniors into verified topic mentors, cut beginner dropout from 38% to 14%, and give the
              ICPC committee full visibility into hint quality and team readiness.
            </p>
          </div>
          <div className="flex items-center gap-gutter-md">
            <Link href="/login" className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline">
              Explore Role Dashboards →
            </Link>
          </div>
        </article>
      </section>
    </div>
  );
}
