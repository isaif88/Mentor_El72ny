'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';
import { Spinner, PageLoader } from '../../components/Spinner.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';
import { Button } from '../../components/Button.jsx';

export default function MentorDashboardPage() {
  const { user, logout } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toggling, setToggling] = useState(false);
  const [activeCard, setActiveCard] = useState(null);
  const [cardLoading, setCardLoading] = useState(false);
  const [cardError, setCardError] = useState(null);
  const [openQueueItems, setOpenQueueItems] = useState([]);
  const [activeAssignedItems, setActiveAssignedItems] = useState([]);
  const [learnersItems, setLearnersItems] = useState([]);
  const [claimingId, setClaimingId] = useState(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/mentors/me/dashboard');
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err : { message: 'Failed to load mentor dashboard' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleToggleAccepting = async () => {
    if (!data?.profile) return;
    setToggling(true);
    try {
      const updated = await api.patch('/mentors/me/availability', {
        isAcceptingRequests: !data.profile.isAcceptingRequests,
      });
      setData((prev) => ({ ...prev, profile: updated }));
    } catch (err) {
      setError(err instanceof ApiError ? err : { message: 'Failed to update availability' });
    } finally {
      setToggling(false);
    }
  };

  const handleCardClick = async (cardKey) => {
    if (cardKey === 'rating') {
      setActiveCard((prev) => (prev === 'rating' ? null : 'rating'));
      setTimeout(() => {
        document.getElementById('performance')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 50);
      return;
    }

    if (activeCard === cardKey) {
      setActiveCard(null);
      return;
    }

    setActiveCard(cardKey);
    setCardError(null);
    setCardLoading(true);
    try {
      if (cardKey === 'open') {
        const res = await api.get('/help-requests?scope=available');
        setOpenQueueItems(res.items || []);
      } else if (cardKey === 'assigned') {
        const res = await api.get('/help-requests?scope=mine');
        const active = (res.items || []).filter((r) => r.status === 'ASSIGNED' || r.status === 'ANSWERED');
        setActiveAssignedItems(active);
      } else if (cardKey === 'learners') {
        const res = await api.get('/mentors/my-learners');
        setLearnersItems(res.items || []);
      }
    } catch (err) {
      if (err instanceof ApiError && err.code === 'FORBIDDEN' && cardKey === 'open') {
        setCardError({
          message: 'Your mentor account must be approved (and Codeforces handle verified) to view open queue requests.',
        });
      } else {
        setCardError(err instanceof ApiError ? err : { message: 'Failed to load details' });
      }
    } finally {
      setCardLoading(false);
    }
  };

  const handleClaimFromDashboard = async (requestId) => {
    setClaimingId(requestId);
    setCardError(null);
    try {
      await api.post(`/help-requests/${requestId}/claim`);
      await loadDashboard();
      const [openRes, mineRes] = await Promise.allSettled([
        api.get('/help-requests?scope=available'),
        api.get('/help-requests?scope=mine'),
      ]);
      if (openRes.status === 'fulfilled') setOpenQueueItems(openRes.value.items || []);
      if (mineRes.status === 'fulfilled') {
        setActiveAssignedItems(
          (mineRes.value.items || []).filter((r) => r.status === 'ASSIGNED' || r.status === 'ANSWERED')
        );
      }
    } catch (err) {
      setCardError(err instanceof ApiError ? err : { message: 'Failed to claim request' });
    } finally {
      setClaimingId(null);
    }
  };

  const profile = data?.profile;
  const perf = data?.performance;
  const recent = data?.recentRequests || [];
  const cfVerified = Boolean(profile ? profile.cfVerified : user?.cfVerified);
  const cfHandle = profile ? profile.cfHandle : user?.cfHandle;

  return (
    <RouteGuard allowedRoles={['MENTOR']}>
      <div className="max-w-screen-2xl w-full mx-auto px-gutter-lg py-section space-y-8 animate-fade-up">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-label text-label-sm uppercase tracking-wider text-light-primary dark:text-dark-primary">
              Mentor Command Center
            </span>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-1">
              Welcome, {user?.name}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Manage your learner queue, availability, code reviews, and mentorship impact.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {profile?.status === 'APPROVED' && (
              <Button
                variant={profile.isAcceptingRequests ? 'primary' : 'outline'}
                size="sm"
                disabled={toggling}
                onClick={handleToggleAccepting}
              >
                <span className="material-symbols-outlined text-[18px]">
                  {profile.isAcceptingRequests ? 'check_circle' : 'pause_circle'}
                </span>
                <span>
                  {profile.isAcceptingRequests ? 'Accepting Requests' : 'Paused Requests'}
                </span>
              </Button>
            )}
            <Link href="/mentor-requests">
              <Button variant="outline" size="sm">Open Workspace Queue</Button>
            </Link>
            {!loading && (
              cfVerified && cfHandle ? (
                <Link
                  href="/link-handle"
                  title="Codeforces Handle Verified"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-light-success-container dark:bg-dark-success-container border border-light-success/40 dark:border-dark-success/40 text-light-on-success-container dark:text-dark-on-success-container font-label text-label-sm hover:opacity-90 transition-opacity"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    verified
                  </span>
                  <span>Verified</span>
                  <span className="font-code text-code-sm font-semibold">@{cfHandle}</span>
                </Link>
              ) : (
                <Link href="/link-handle">
                  <Button variant="outline" size="sm">
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      link
                    </span>
                    <span>Verify Codeforces Handle</span>
                  </Button>
                </Link>
              )
            )}
            <Button variant="outline" size="sm" onClick={logout}>
              Logout
            </Button>
          </div>
        </div>

        <ErrorMessage error={error} />

        {loading ? (
          <PageLoader label="Loading dashboard..." />
        ) : (
          <>
            {profile?.status !== 'APPROVED' && (
              <div className="p-4 rounded-xl bg-light-warning-container dark:bg-dark-warning-container border border-light-warning dark:border-dark-warning text-light-on-warning-container dark:text-dark-on-warning-container font-label text-label-md">
                Account Status: <strong>{profile?.status || 'PENDING'}</strong> — Verify your Codeforces handle and await Committee approval to claim open help requests.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <button
                type="button"
                onClick={() => handleCardClick('open')}
                aria-expanded={activeCard === 'open'}
                className={`text-left p-5 rounded-2xl bg-light-surface dark:bg-dark-surface border transition-all cursor-pointer hover:border-[#1F8ACB] dark:hover:border-[#3898EC] ${
                  activeCard === 'open'
                    ? 'border-[#1F8ACB] dark:border-[#3898EC] ring-2 ring-[#1F8ACB]/25 dark:ring-[#3898EC]/25'
                    : 'border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Open Queue Available
                  </span>
                  <span className="material-symbols-outlined text-[18px] text-[#1F8ACB] dark:text-[#3898EC]" aria-hidden="true">
                    {activeCard === 'open' ? 'expand_less' : 'open_in_new'}
                  </span>
                </div>
                <p className="font-headline text-3xl font-bold text-[#1F8ACB] dark:text-[#3898EC] mt-2">
                  {data?.openQueueCount ?? 0}
                </p>
                <span className="block font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  Click to view open requests
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleCardClick('assigned')}
                aria-expanded={activeCard === 'assigned'}
                className={`text-left p-5 rounded-2xl bg-light-surface dark:bg-dark-surface border transition-all cursor-pointer hover:border-[#F9B916] ${
                  activeCard === 'assigned'
                    ? 'border-[#F9B916] ring-2 ring-[#F9B916]/25'
                    : 'border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Active Assigned
                  </span>
                  <span className="material-symbols-outlined text-[18px] text-[#F9B916]" aria-hidden="true">
                    {activeCard === 'assigned' ? 'expand_less' : 'open_in_new'}
                  </span>
                </div>
                <p className="font-headline text-3xl font-bold text-[#F9B916] mt-2">
                  {perf?.activeCount ?? 0}
                </p>
                <span className="block font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  Click to view assigned requests
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleCardClick('learners')}
                aria-expanded={activeCard === 'learners'}
                className={`text-left p-5 rounded-2xl bg-light-surface dark:bg-dark-surface border transition-all cursor-pointer hover:border-light-primary dark:hover:border-dark-primary ${
                  activeCard === 'learners'
                    ? 'border-light-primary dark:border-dark-primary ring-2 ring-light-primary/25 dark:ring-dark-primary/25'
                    : 'border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    My Learners
                  </span>
                  <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
                    {activeCard === 'learners' ? 'expand_less' : 'open_in_new'}
                  </span>
                </div>
                <p className="font-headline text-3xl font-bold text-light-on-surface dark:text-dark-on-surface mt-2">
                  {data?.learnersCount ?? 0}
                </p>
                <span className="block font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  Click to view your learners
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleCardClick('rating')}
                aria-expanded={activeCard === 'rating'}
                className={`text-left p-5 rounded-2xl bg-light-surface dark:bg-dark-surface border transition-all cursor-pointer hover:border-emerald-500 ${
                  activeCard === 'rating'
                    ? 'border-emerald-500 ring-2 ring-emerald-500/25'
                    : 'border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Average Rating
                  </span>
                  <span className="material-symbols-outlined text-[18px] text-emerald-500" aria-hidden="true">
                    arrow_downward
                  </span>
                </div>
                <p className="font-headline text-3xl font-bold text-emerald-500 mt-2">
                  {perf?.averageRating ?? 'N/A'}
                </p>
                <span className="block font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  Click to view ratings &amp; feedback
                </span>
              </button>
            </div>

            {activeCard && activeCard !== 'rating' && (
              <div className="p-6 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    {activeCard === 'open'
                      ? 'Open Queue Available'
                      : activeCard === 'assigned'
                      ? 'Active Assigned Requests'
                      : 'My Learners'}
                  </h2>
                  <div className="flex items-center gap-3">
                    <Link
                      href={
                        activeCard === 'open'
                          ? '/mentor-requests?tab=available'
                          : activeCard === 'assigned'
                          ? '/mentor-requests?tab=mine'
                          : '/my-learners'
                      }
                      className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
                    >
                      Open Full Page →
                    </Link>
                    <button
                      type="button"
                      onClick={() => setActiveCard(null)}
                      aria-label="Close details panel"
                      className="p-1 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]">close</span>
                    </button>
                  </div>
                </div>

                <ErrorMessage error={cardError} onDismiss={() => setCardError(null)} />

                {cardLoading ? (
                  <div className="flex justify-center py-8">
                    <Spinner size="md" />
                  </div>
                ) : activeCard === 'open' ? (
                  openQueueItems.length > 0 ? (
                    <div className="space-y-3">
                      {openQueueItems.map((req) => (
                        <div
                          key={req.id}
                          className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                              {req.problem?.contestId}{req.problem?.index} · {req.problem?.name}
                            </p>
                            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              Learner: {req.learner?.name || 'Learner'}
                              {req.learner?.cfHandle ? ` (@${req.learner.cfHandle})` : ''}
                              {req.problem?.tags?.length ? ` · ${req.problem.tags.join(', ')}` : ''}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            disabled={claimingId === req.id}
                            onClick={() => handleClaimFromDashboard(req.id)}
                          >
                            {claimingId === req.id ? <Spinner size="sm" /> : 'Claim Request'}
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant py-4">
                      No open help requests matching your topics right now.
                    </p>
                  )
                ) : activeCard === 'assigned' ? (
                  activeAssignedItems.length > 0 ? (
                    <div className="space-y-3">
                      {activeAssignedItems.map((req) => (
                        <Link
                          key={req.id}
                          href={`/workspace/${req.id}`}
                          className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                              {req.problem?.contestId}{req.problem?.index} · {req.problem?.name}
                            </p>
                            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              Learner: {req.learner?.name || 'Learner'}
                              {req.learner?.cfHandle ? ` (@${req.learner.cfHandle})` : ''}
                            </p>
                          </div>
                          <span className="px-2.5 py-1 rounded-full font-label text-label-sm bg-light-primary/15 text-light-primary dark:text-dark-primary">
                            {req.status}
                          </span>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant py-4">
                      No active assigned requests right now.
                    </p>
                  )
                ) : learnersItems.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {learnersItems.map((learner) => (
                      <div
                        key={learner.id}
                        className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                            {learner.name || 'Learner'}
                          </p>
                          {learner.inContest && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-label text-[10px] font-semibold">
                              In Contest
                            </span>
                          )}
                        </div>
                        <p className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {learner.cfHandle ? `@${learner.cfHandle}` : learner.username ? `@${learner.username}` : 'Unlinked'} · Rating: {learner.cfRating ?? 'N/A'}
                        </p>
                        <div className="flex items-center justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          <span>Active: {learner.activeRequests ?? 0} · Solved: {learner.solvedRequests ?? 0}</span>
                          <Link
                            href={learner.activeRequestId ? `/workspace/${learner.activeRequestId}` : '/mentor-requests?tab=mine'}
                            className="font-label text-light-primary dark:text-dark-primary hover:underline"
                          >
                            Open →
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant py-4">
                    You don&apos;t have any learners assigned yet.
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 p-6 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    Recent Assigned Requests
                  </h2>
                  <Link href="/mentor-inbox" className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline">
                    View Inbox →
                  </Link>
                </div>

                {recent.length > 0 ? (
                  <div className="space-y-3">
                    {recent.map((r) => (
                      <Link
                        key={r.id}
                        href={`/workspace/${r.id}`}
                        className="flex items-center justify-between gap-4 p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors"
                      >
                        <div>
                          <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                            {r.contestId}{r.problemIndex} · {r.problemName}
                          </p>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Learner: {r.learner?.name || 'Learner'} {r.learner?.cfHandle ? `(@${r.learner.cfHandle})` : ''}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-full font-label text-label-sm bg-light-primary/15 text-light-primary dark:text-dark-primary">
                          {r.status}
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    No assigned requests yet. Visit the Workspace Queue to claim an open request.
                  </p>
                )}
              </div>

              <div className="p-6 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant space-y-4">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Quick Navigation
                </h2>
                <div className="flex flex-col gap-2">
                  <Link href="/mentor-requests" className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low hover:border-light-primary border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md">
                    Review Queue &amp; Workspace
                  </Link>
                  <Link href="/mentor-inbox" className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low hover:border-light-primary border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md">
                    Smart Inbox
                  </Link>
                  <Link href="/my-learners" className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low hover:border-light-primary border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md">
                    My Learners ({data?.learnersCount ?? 0})
                  </Link>
                  <Link href="/code-review" className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low hover:border-light-primary border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md">
                    Community Code Reviews
                  </Link>
                  <a href="#performance" className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low hover:border-light-primary border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md">
                    Performance &amp; Ratings
                  </a>
                </div>
              </div>
            </div>

            <section id="performance" className="p-6 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    Performance &amp; Ratings
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Track your mentorship statistics, completion rate, and learner feedback.
                  </p>
                </div>
                {perf?.needsReassessment && (
                  <Link href="/reassessment">
                    <Button size="sm">Start Reassessment</Button>
                  </Link>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                  <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Average Rating
                  </span>
                  <b className="block font-code text-2xl font-semibold text-light-primary dark:text-dark-primary mt-1">
                    {perf?.averageRating ?? 'N/A'}
                  </b>
                </div>
                <div className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                  <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Total Reviews
                  </span>
                  <b className="block font-code text-2xl font-semibold text-light-on-surface dark:text-dark-on-surface mt-1">
                    {perf?.totalReviews ?? 0}
                  </b>
                </div>
                <div className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                  <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Avg Response Time
                  </span>
                  <b className="block font-code text-2xl font-semibold text-light-on-surface dark:text-dark-on-surface mt-1">
                    {perf?.avgResponseTime || 'N/A'}
                  </b>
                </div>
                <div className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                  <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Completion Rate ({perf?.solvedCount ?? 0}/{perf?.totalHandled ?? 0})
                  </span>
                  <b className="block font-code text-2xl font-semibold text-emerald-500 mt-1">
                    {perf?.completionRate ?? 0}%
                  </b>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Recent Learner Feedback
                </h3>
                {Array.isArray(perf?.recentRatings) && perf.recentRatings.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {perf.recentRatings.map((feedback) => (
                      <div
                        key={feedback.id}
                        className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                              {feedback.learnerName || 'Learner'}
                            </p>
                            {feedback.problemName && (
                              <p className="font-code text-code-sm text-light-primary dark:text-dark-primary">
                                {feedback.problemName}
                              </p>
                            )}
                          </div>
                          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                            {new Date(feedback.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        {feedback.comment && (
                          <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                            {feedback.comment}
                          </p>
                        )}
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <span
                              key={star}
                              className={`material-symbols-outlined text-[16px] ${
                                star <= (feedback.stars ?? 0)
                                  ? 'text-light-warning dark:text-dark-warning'
                                  : 'text-light-on-surface-variant/30 dark:text-dark-on-surface-variant/30'
                              }`}
                            >
                              star
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant py-4">
                    No learner feedback yet.
                  </p>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </RouteGuard>
  );
}
