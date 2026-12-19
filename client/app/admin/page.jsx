'use client';

import { useState, useEffect } from 'react';
import { api, ApiError } from '../../lib/api';
import { useContestMode } from '../../context/ContestModeContext.jsx';
import { Button } from '../../components/Button.jsx';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/Card.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

export default function AdminPage() {
  const { contestMode, refresh: refreshContestMode } = useContestMode();
  const [activeTab, setActiveTab] = useState('mentors');
  const [mentors, setMentors] = useState([]);
  const [learners, setLearners] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [showRejectDialog, setShowRejectDialog] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [toggleLoading, setToggleLoading] = useState(false);

  useEffect(() => {
    const syncTabFromHash = () => {
      const hash = window.location.hash.replace('#', '');
      if (['mentors', 'learners', 'assessments'].includes(hash)) {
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

  const fetchData = async () => {
    setLoading(true);
    setError(null);

    try {
      if (activeTab === 'mentors') {
        const response = await api.get('/admin/mentors?status=PENDING');
        setMentors(response.items || []);
      } else if (activeTab === 'learners') {
        const response = await api.get('/admin/learners');
        setLearners(response.items || []);
      } else if (activeTab === 'assessments') {
        const response = await api.get('/admin/assessments');
        setAssessments(response.items || []);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to fetch data' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    setActionLoading(id);
    try {
      await api.post(`/admin/mentors/${id}/approve`);
      setMentors(mentors.filter(m => m.id !== id));
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      }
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
      setMentors(mentors.filter(m => m.id !== showRejectDialog));
      setShowRejectDialog(null);
      setRejectReason('');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      }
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
      if (err instanceof ApiError) {
        setError(err);
      }
    } finally {
      setToggleLoading(false);
    }
  };

  if (loading) {
    return (
      <RouteGuard allowedRoles={['ADMIN']}>
        <div className="max-w-screen-2xl mx-auto px-gutter-lg py-section">
          <div className="flex justify-center py-12">
            <Spinner size="lg" />
          </div>
        </div>
      </RouteGuard>
    );
  }

  return (
    <RouteGuard allowedRoles={['ADMIN']}>
      <div className="max-w-screen-2xl mx-auto px-gutter-lg py-section">
        <div className="mb-8">
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
            Committee Dashboard
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Manage mentors, learners, and platform settings
          </p>
        </div>

        {error && (
          <div className="mb-6">
            <ErrorMessage error={error} onDismiss={() => setError(null)} />
          </div>
        )}

        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Contest Mode</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-1">
                  {contestMode ? 'Contest Mode is Active' : 'Contest Mode is Off'}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {contestMode ? 'New help requests are disabled' : 'Learners can request help'}
                </p>
              </div>
              <Button
                onClick={handleToggleContestMode}
                disabled={toggleLoading}
                variant={contestMode ? 'outline' : 'primary'}
              >
                {toggleLoading ? 'Toggling...' : contestMode ? 'Disable' : 'Enable'}
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="mb-8 flex gap-4">
          <button
            onClick={() => setActiveTab('mentors')}
            className={`px-4 py-2 rounded-lg font-label text-label-md transition-colors ${
              activeTab === 'mentors'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
            }`}
          >
            Mentors
          </button>
          <button
            onClick={() => setActiveTab('learners')}
            className={`px-4 py-2 rounded-lg font-label text-label-md transition-colors ${
              activeTab === 'learners'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
            }`}
          >
            Learners
          </button>
          <button
            onClick={() => setActiveTab('assessments')}
            className={`px-4 py-2 rounded-lg font-label text-label-md transition-colors ${
              activeTab === 'assessments'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
            }`}
          >
            Assessments
          </button>
        </div>

        {activeTab === 'mentors' && (
          <Card>
            <CardHeader>
              <CardTitle>Pending Mentor Applications</CardTitle>
            </CardHeader>
            <CardContent>
              {mentors.length === 0 ? (
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-center py-8">
                  No pending mentor applications
                </p>
              ) : (
                <div className="space-y-4">
                  {mentors.map((mentor) => (
                    <div key={mentor.id} className="p-4 bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-lg border border-light-outline-variant dark:border-dark-outline-variant">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                            {mentor.name}
                          </p>
                          <p className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {mentor.email}
                          </p>
                        </div>
                        <span className="px-2 py-1 rounded-sm bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container font-label text-label-sm">
                          {mentor.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 mb-4 text-sm">
                        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Handle: {mentor.cfHandle}
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Rating: {mentor.cfRating}
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Verified: {mentor.cfVerified ? 'Yes' : 'No'}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleApprove(mentor.id)}
                          disabled={actionLoading === mentor.id}
                        >
                          {actionLoading === mentor.id ? 'Approving...' : 'Approve'}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setShowRejectDialog(mentor.id)}
                          disabled={actionLoading === mentor.id}
                        >
                          Reject
                        </Button>
                      </div>
                      {showRejectDialog === mentor.id && (
                        <div className="mt-4 p-4 bg-light-surface-container dark:bg-dark-surface-container rounded-lg border border-light-outline-variant dark:border-dark-outline-variant">
                          <input
                            type="text"
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            placeholder="Reason for rejection"
                            className="w-full p-2 rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface mb-2"
                          />
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => handleReject(mentor.id)}
                              disabled={actionLoading === mentor.id}
                            >
                              {actionLoading === mentor.id ? 'Rejecting...' : 'Confirm Reject'}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setShowRejectDialog(null);
                                setRejectReason('');
                              }}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'learners' && (
          <Card>
            <CardHeader>
              <CardTitle>All Learners</CardTitle>
            </CardHeader>
            <CardContent>
              {learners.length === 0 ? (
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-center py-8">
                  No learners found
                </p>
              ) : (
                <div className="space-y-4">
                  {learners.map((learner) => (
                    <div key={learner.id} className="p-4 bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-lg border border-light-outline-variant dark:border-dark-outline-variant">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                            {learner.name}
                          </p>
                          <p className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {learner.email}
                          </p>
                        </div>
                        <span className="px-2 py-1 rounded-sm bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container font-label text-label-sm">
                          {learner.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Handle: {learner.cfHandle || 'Not linked'}
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Rating: {learner.cfRating || 'N/A'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'assessments' && (
          <Card>
            <CardHeader>
              <CardTitle>Assessment Results</CardTitle>
            </CardHeader>
            <CardContent>
              {assessments.length === 0 ? (
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-center py-8">
                  No assessment results found
                </p>
              ) : (
                <div className="space-y-4">
                  {assessments.map((assessment) => {
                    const resultLabel =
                      assessment.result ||
                      (assessment.status === 'IN_PROGRESS'
                        ? 'IN_PROGRESS'
                        : assessment.passed === true
                        ? 'PASSED'
                        : assessment.passed === false
                        ? 'FAILED'
                        : assessment.status || 'PENDING');

                    const badgeStyle =
                      resultLabel === 'PASSED'
                        ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                        : resultLabel === 'IN_PROGRESS'
                        ? 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container'
                        : 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container';

                    return (
                      <div key={assessment.id} className="p-4 bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-lg border border-light-outline-variant dark:border-dark-outline-variant">
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                              {assessment.learnerName}
                            </p>
                            {assessment.assessmentTitle && (
                              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                {assessment.assessmentTitle}
                              </p>
                            )}
                            <p className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {assessment.submittedAt
                                ? `Submitted: ${new Date(assessment.submittedAt).toLocaleDateString()}`
                                : 'In progress (not submitted)'}
                            </p>
                          </div>
                          <span className={`px-2 py-1 rounded-sm font-label text-label-sm ${badgeStyle}`}>
                            {resultLabel}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-sm">
                          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Score: {assessment.score !== null && assessment.score !== undefined ? `${assessment.score}%` : 'Pending'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <ErrorMessage error={error} />
      </div>
    </RouteGuard>
  );
}
