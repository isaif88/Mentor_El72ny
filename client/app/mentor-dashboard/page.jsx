'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';
import { Button } from '../../components/Button.jsx';

export default function MentorDashboardPage() {
  const { user, logout } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toggling, setToggling] = useState(false);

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

  const profile = data?.profile;
  const perf = data?.performance;
  const recent = data?.recentRequests || [];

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
            <Button variant="outline" size="sm" onClick={logout}>
              Logout
            </Button>
          </div>
        </div>

        <ErrorMessage error={error} />

        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner size="lg" />
          </div>
        ) : (
          <>
            {profile?.status !== 'APPROVED' && (
              <div className="p-4 rounded-xl bg-light-warning-container dark:bg-dark-warning-container border border-light-warning dark:border-dark-warning text-light-on-warning-container dark:text-dark-on-warning-container font-label text-label-md">
                Account Status: <strong>{profile?.status || 'PENDING'}</strong> — Verify your Codeforces handle and await Committee approval to claim open help requests.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Open Queue Available
                </span>
                <p className="font-headline text-3xl font-bold text-[#1F8ACB] dark:text-[#3898EC] mt-2">
                  {data?.openQueueCount ?? 0}
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Active Assigned
                </span>
                <p className="font-headline text-3xl font-bold text-[#F9B916] mt-2">
                  {perf?.activeCount ?? 0}
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  My Learners
                </span>
                <p className="font-headline text-3xl font-bold text-light-on-surface dark:text-dark-on-surface mt-2">
                  {data?.learnersCount ?? 0}
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Average Rating
                </span>
                <p className="font-headline text-3xl font-bold text-emerald-500 mt-2">
                  {perf?.averageRating ?? 'N/A'}
                </p>
              </div>
            </div>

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
