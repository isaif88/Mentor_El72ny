'use client';

import { useState, useEffect } from 'react';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext.jsx';
import { useContestMode } from '../../context/ContestModeContext.jsx';
import { Button } from '../../components/Button.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

const SIDEBAR_ITEMS = [
  { id: 'mentors', label: 'All Mentors', icon: 'psychology' },
  { id: 'learners', label: 'All Learners', icon: 'school' },
  { id: 'assessments', label: 'Assessments', icon: 'quiz' },
  { id: 'problemset', label: 'Problemset & Reviews', icon: 'code' },
];

export default function AdminPage() {
  const { logout } = useAuth();
  const { contestMode, refresh: refreshContestMode } = useContestMode();
  const [activeTab, setActiveTab] = useState('mentors');
  const [mentors, setMentors] = useState([]);
  const [learners, setLearners] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [assessmentCatalog, setAssessmentCatalog] = useState([]);
  const [passingScoreDrafts, setPassingScoreDrafts] = useState({});
  const [codeReviews, setCodeReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [showRejectDialog, setShowRejectDialog] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [toggleLoading, setToggleLoading] = useState(false);

  useEffect(() => {
    const syncTabFromHash = () => {
      const hash = window.location.hash.replace('#', '');
      if (['mentors', 'learners', 'assessments', 'problemset'].includes(hash)) {
        setActiveTab(hash);
      }
    };
    syncTabFromHash();
    window.addEventListener('hashchange', syncTabFromHash);
    return () => window.removeEventListener('hashchange', syncTabFromHash);
  }, []);

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const notifySuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  const fetchData = async () => {
    setLoading(true);
    setError(null);

    try {
      if (activeTab === 'mentors') {
        const response = await api.get('/admin/mentors?limit=50');
        setMentors(response.items || []);
      } else if (activeTab === 'learners') {
        const response = await api.get('/admin/learners');
        setLearners(response.items || []);
      } else if (activeTab === 'assessments') {
        const response = await api.get('/admin/assessments');
        setAssessments(response.items || []);
        const catalog = response.assessments || [];
        setAssessmentCatalog(catalog);
        const drafts = {};
        catalog.forEach((a) => {
          drafts[a.id] = String(a.passingScore);
        });
        setPassingScoreDrafts(drafts);
      } else if (activeTab === 'problemset') {
        const response = await api.get('/code-reviews');
        setCodeReviews(response.items || []);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err : { message: 'Failed to fetch data' });
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    setActionLoading(id);
    try {
      await api.post(`/admin/mentors/${id}/approve`);
      setMentors((prev) => prev.map((m) => (m.id === id ? { ...m, status: 'APPROVED' } : m)));
      notifySuccess('Mentor approved.');
    } catch (err) {
      if (err instanceof ApiError) setError(err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      setError({ message: 'Please provide a reason for rejection' });
      return;
    }
    setActionLoading(showRejectDialog);
    try {
      await api.post(`/admin/mentors/${showRejectDialog}/reject`, { reason: rejectReason });
      setMentors((prev) =>
        prev.map((m) => (m.id === showRejectDialog ? { ...m, status: 'REJECTED' } : m))
      );
      setShowRejectDialog(null);
      setRejectReason('');
      notifySuccess('Mentor rejected.');
    } catch (err) {
      if (err instanceof ApiError) setError(err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleSuspendUser = async (targetUser, listType) => {
    const nextSuspended = !targetUser.isSuspended;
    setActionLoading(`suspend-${targetUser.id}`);
    setError(null);
    try {
      await api.patch(`/admin/users/${targetUser.id}/status`, {
        isSuspended: nextSuspended,
        reason: nextSuspended ? 'Deactivated by Admin' : 'Reactivated by Admin',
      });
      if (listType === 'mentors') {
        setMentors((prev) =>
          prev.map((m) => (m.id === targetUser.id ? { ...m, isSuspended: nextSuspended } : m))
        );
      } else {
        setLearners((prev) =>
          prev.map((l) =>
            l.id === targetUser.id
              ? {
                  ...l,
                  isSuspended: nextSuspended,
                  status: nextSuspended ? 'SUSPENDED' : 'ACTIVE',
                }
              : l
          )
        );
      }
      notifySuccess(nextSuspended ? 'Account deactivated.' : 'Account reactivated.');
    } catch (err) {
      setError(err instanceof ApiError ? err : { message: 'Failed to update account status' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteUser = async (targetUser, listType) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Are you sure you want to permanently delete "${targetUser.name}" (${targetUser.email})?`)
    ) {
      return;
    }
    setActionLoading(`delete-${targetUser.id}`);
    setError(null);
    try {
      await api.delete(`/admin/users/${targetUser.id}`);
      if (listType === 'mentors') {
        setMentors((prev) => prev.filter((m) => m.id !== targetUser.id));
      } else {
        setLearners((prev) => prev.filter((l) => l.id !== targetUser.id));
      }
      notifySuccess(`Deleted user ${targetUser.name}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err : { message: 'Failed to delete user' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleUpdatePassingScore = async (assessmentId) => {
    const val = Number(passingScoreDrafts[assessmentId]);
    if (!Number.isInteger(val) || val < 1 || val > 100) {
      setError({ message: 'Passing score must be an integer between 1 and 100.' });
      return;
    }
    setActionLoading(`score-${assessmentId}`);
    setError(null);
    try {
      const res = await api.patch(`/admin/assessments/${assessmentId}/passing-score`, {
        passingScore: val,
      });
      setAssessmentCatalog((prev) =>
        prev.map((a) => (a.id === assessmentId ? { ...a, passingScore: res.assessment.passingScore } : a))
      );
      notifySuccess(`Updated passing score to ${val}%.`);
    } catch (err) {
      setError(err instanceof ApiError ? err : { message: 'Failed to update passing score' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteCodeReview = async (reviewId) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm('Are you sure you want to delete this submission and all its review comments?')
    ) {
      return;
    }
    setActionLoading(`del-rev-${reviewId}`);
    setError(null);
    try {
      await api.delete(`/code-reviews/${reviewId}`);
      setCodeReviews((prev) => prev.filter((r) => r.id !== reviewId));
      notifySuccess('Deleted problemset/code review submission.');
    } catch (err) {
      setError(err instanceof ApiError ? err : { message: 'Failed to delete submission' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteComment = async (reviewId, commentId) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm('Are you sure you want to delete this mentor review comment?')
    ) {
      return;
    }
    setActionLoading(`del-cmt-${commentId}`);
    setError(null);
    try {
      await api.delete(`/code-reviews/${reviewId}/comments/${commentId}`);
      setCodeReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId
            ? {
                ...r,
                comments: (r.comments || []).filter((c) => c.id !== commentId),
                status: (r.comments || []).length <= 1 ? 'OPEN' : r.status,
              }
            : r
        )
      );
      notifySuccess('Deleted review comment.');
    } catch (err) {
      setError(err instanceof ApiError ? err : { message: 'Failed to delete comment' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleContestMode = async () => {
    setToggleLoading(true);
    try {
      await api.put('/admin/settings/contest-mode', { enabled: !contestMode });
      await refreshContestMode();
    } catch (err) {
      if (err instanceof ApiError) setError(err);
    } finally {
      setToggleLoading(false);
    }
  };

  return (
    <RouteGuard allowedRoles={['ADMIN']}>
      <div className="min-h-[calc(100vh-64px)] flex flex-col lg:flex-row">

        <aside className="w-full lg:w-64 shrink-0 bg-light-surface-container-low dark:bg-dark-surface-container-low border-b lg:border-b-0 lg:border-r border-light-outline-variant dark:border-dark-outline-variant p-4 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="px-3 py-2 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant">
              <span className="font-label text-[11px] uppercase tracking-wider text-light-primary dark:text-dark-primary">
                System Manager
              </span>
              <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                Admin Console
              </h2>
            </div>

            <nav className="flex lg:flex-col gap-1.5 overflow-x-auto">
              {SIDEBAR_ITEMS.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      if (typeof window !== 'undefined') {
                        window.location.hash = item.id;
                      }
                    }}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl font-label text-label-md transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface dark:hover:bg-dark-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex lg:flex-col gap-2">
            <Button
              type="button"
              variant={contestMode ? 'danger' : 'outline'}
              size="sm"
              disabled={toggleLoading}
              onClick={handleToggleContestMode}
              className="w-full"
            >
              {contestMode ? 'Disable Contest Mode' : 'Enable Contest Mode'}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={logout} className="w-full">
              Logout
            </Button>
          </div>
        </aside>

        <div className="flex-1 p-gutter-lg max-w-6xl w-full mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                {SIDEBAR_ITEMS.find((i) => i.id === activeTab)?.label}
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Full administrative oversight for users, assessments, and problemset reviews.
              </p>
            </div>
            <span
              className={`px-3 py-1.5 rounded-full font-label text-label-sm ${
                contestMode
                  ? 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container'
                  : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              Contest Mode: {contestMode ? 'ACTIVE' : 'OFF'}
            </span>
          </div>

          <ErrorMessage error={error} />
          {successMsg && (
            <div className="p-3 rounded-xl bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container font-label text-label-md">
              {successMsg}
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : (
            <>

              {activeTab === 'mentors' && (
                <div className="space-y-4">
                  {mentors.length === 0 ? (
                    <div className="p-8 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      No mentors registered yet.
                    </div>
                  ) : (
                    mentors.map((mentor) => (
                      <div
                        key={mentor.id}
                        className="p-5 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                              {mentor.name}
                            </h3>
                            <span className="px-2.5 py-0.5 rounded-full font-label text-label-sm bg-light-primary/15 text-light-primary dark:text-dark-primary">
                              {mentor.status}
                            </span>
                            {mentor.inContest && (
                              <span
                                title={mentor.inContestName || 'Currently in a live Codeforces contest'}
                                className="px-2.5 py-0.5 rounded-full font-label text-label-sm bg-amber-500/15 text-amber-600 dark:text-amber-400"
                              >
                                In Contest{mentor.inContestName ? `: ${mentor.inContestName}` : ''}
                              </span>
                            )}
                            {mentor.isSuspended && (
                              <span className="px-2.5 py-0.5 rounded-full font-label text-label-sm bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container">
                                DEACTIVATED
                              </span>
                            )}
                          </div>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {mentor.email} {mentor.username ? `· @${mentor.username}` : ''}
                          </p>
                          <p className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            CF: {mentor.cfHandle || 'Not linked'} ({mentor.cfVerified ? 'Verified' : 'Unverified'}) · Rating: {mentor.cfRating ?? 'N/A'}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {mentor.status === 'PENDING' && (
                            <>
                              <Button
                                size="sm"
                                disabled={actionLoading === mentor.id}
                                onClick={() => handleApprove(mentor.id)}
                              >
                                Approve
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                disabled={actionLoading === mentor.id}
                                onClick={() => setShowRejectDialog(mentor.id)}
                              >
                                Reject
                              </Button>
                            </>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={actionLoading === `suspend-${mentor.id}`}
                            onClick={() => handleToggleSuspendUser(mentor, 'mentors')}
                          >
                            {mentor.isSuspended ? 'Reactivate' : 'Deactivate'}
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={actionLoading === `delete-${mentor.id}`}
                            onClick={() => handleDeleteUser(mentor, 'mentors')}
                          >
                            Delete User
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'learners' && (
                <div className="space-y-4">
                  {learners.length === 0 ? (
                    <div className="p-8 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      No learners registered yet.
                    </div>
                  ) : (
                    learners.map((learner) => (
                      <div
                        key={learner.id}
                        className="p-5 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                              {learner.name}
                            </h3>
                            <span
                              className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                                learner.isSuspended
                                  ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                                  : 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                              }`}
                            >
                              {learner.status}
                            </span>
                            {learner.inContest && (
                              <span
                                title={learner.inContestName || 'Currently in a live Codeforces contest'}
                                className="px-2.5 py-0.5 rounded-full font-label text-label-sm bg-amber-500/15 text-amber-600 dark:text-amber-400"
                              >
                                In Contest{learner.inContestName ? `: ${learner.inContestName}` : ''}
                              </span>
                            )}
                          </div>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {learner.email} {learner.username ? `· @${learner.username}` : ''}
                          </p>
                          <p className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            CF: {learner.cfHandle || 'Not linked'} · Rating: {learner.cfRating ?? 'N/A'}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={actionLoading === `suspend-${learner.id}`}
                            onClick={() => handleToggleSuspendUser(learner, 'learners')}
                          >
                            {learner.isSuspended ? 'Reactivate' : 'Deactivate'}
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={actionLoading === `delete-${learner.id}`}
                            onClick={() => handleDeleteUser(learner, 'learners')}
                          >
                            Delete User
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'assessments' && (
                <div className="space-y-6">
                  {assessmentCatalog.length > 0 && (
                    <div className="p-5 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant space-y-4">
                      <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                        Assessment Passing Score Settings
                      </h2>
                      <div className="space-y-3">
                        {assessmentCatalog.map((a) => (
                          <div
                            key={a.id}
                            className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
                          >
                            <div>
                              <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                                {a.title}
                              </p>
                              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                {a._count?.questions || 0} questions · Current passing score: <strong>{a.passingScore}%</strong>
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min={1}
                                max={100}
                                value={passingScoreDrafts[a.id] ?? a.passingScore}
                                onChange={(e) =>
                                  setPassingScoreDrafts((prev) => ({ ...prev, [a.id]: e.target.value }))
                                }
                                className="w-24 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant px-3 py-1.5 font-code text-code-md"
                              />
                              <Button
                                size="sm"
                                disabled={actionLoading === `score-${a.id}`}
                                onClick={() => handleUpdatePassingScore(a.id)}
                              >
                                Save Score
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-3">
                    <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                      Learner Assessment Attempts
                    </h2>
                    {assessments.length === 0 ? (
                      <div className="p-8 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        No assessment attempts submitted yet.
                      </div>
                    ) : (
                      assessments.map((attempt) => (
                        <div
                          key={attempt.id}
                          className="p-5 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-4"
                        >
                          <div>
                            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                              {attempt.learnerName} ({attempt.learnerEmail})
                            </h3>
                            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {attempt.assessmentTitle} · Score: <strong>{attempt.score != null ? `${attempt.score}%` : 'Pending'}</strong> (Passing: {attempt.passingScore ?? 70}%)
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span
                              className={`px-3 py-1 rounded-full font-label text-label-sm ${
                                attempt.result === 'PASSED'
                                  ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                                  : attempt.result === 'FAILED'
                                  ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                                  : 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container'
                              }`}
                            >
                              {attempt.result}
                            </span>
                            <span className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {attempt.submittedAt ? new Date(attempt.submittedAt).toLocaleDateString() : 'In progress'}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'problemset' && (
                <div className="space-y-4">
                  {codeReviews.length === 0 ? (
                    <div className="p-8 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      No problemset submissions or code reviews posted yet.
                    </div>
                  ) : (
                    codeReviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="p-6 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                              {rev.contestId}{rev.problemIndex} · {rev.problemName || 'Codeforces Problem'}
                            </h3>
                            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              Posted by: <strong>{rev.author?.name}</strong> {rev.author?.username ? `(@${rev.author.username})` : ''} · {new Date(rev.createdAt).toLocaleString()}
                            </p>
                          </div>
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={actionLoading === `del-rev-${rev.id}`}
                            onClick={() => handleDeleteCodeReview(rev.id)}
                          >
                            Delete Submission
                          </Button>
                        </div>

                        <pre className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-code text-code-sm overflow-x-auto max-h-48">
                          {rev.code}
                        </pre>

                        {rev.comments && rev.comments.length > 0 && (
                          <div className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant space-y-2">
                            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              Mentor Reviews ({rev.comments.length})
                            </p>
                            {rev.comments.map((c) => (
                              <div
                                key={c.id}
                                className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-start justify-between gap-3"
                              >
                                <div>
                                  <p className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                                    Reviewed by: {c.mentor?.name || 'Mentor'} {c.mentor?.username ? `(@${c.mentor.username})` : ''}
                                  </p>
                                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                    {c.comment}
                                  </p>
                                </div>
                                <Button
                                  variant="danger"
                                  size="sm"
                                  disabled={actionLoading === `del-cmt-${c.id}`}
                                  onClick={() => handleDeleteComment(rev.id, c.id)}
                                >
                                  Delete Review
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}

          {showRejectDialog && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-light-surface dark:bg-dark-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant p-6 max-w-md w-full space-y-4">
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Reject Mentor Application
                </h2>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Enter rejection reason..."
                  rows={3}
                  className="w-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-3 font-body text-body-md"
                />
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setShowRejectDialog(null);
                      setRejectReason('');
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    disabled={actionLoading === showRejectDialog}
                    onClick={handleReject}
                  >
                    Confirm Reject
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </RouteGuard>
  );
}
