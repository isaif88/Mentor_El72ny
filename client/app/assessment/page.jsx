'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button } from '../../components/Button.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';

export default function AssessmentPage() {
  const { login } = useAuth();
  const [assessments, setAssessments] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [motivation, setMotivation] = useState('');
  const [proctoringConsent, setProctoringConsent] = useState(false);

  const [cameraPermission, setCameraPermission] = useState(false);
  const [screenPermission, setScreenPermission] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState(null);

  const [attempt, setAttempt] = useState(null);
  const [activeAssessment, setActiveAssessment] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(null);

  const cameraStreamRef = useRef(null);
  const screenStreamRef = useRef(null);

  const stopStreams = () => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((t) => t.stop());
      cameraStreamRef.current = null;
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
  };

  useEffect(() => {
    const loadAssessments = async () => {
      try {
        const res = await api.get('/assessments');
        setAssessments(res.items || []);
      } catch (err) {
        setError(err instanceof ApiError ? err : { message: 'Failed to load assessments' });
      } finally {
        setLoadingList(false);
      }
    };
    loadAssessments();
    return () => stopStreams();
  }, []);

  useEffect(() => {
    if (!attempt || result || remainingSeconds === null || remainingSeconds <= 0) return;
    const timer = setInterval(() => {
      setRemainingSeconds((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [attempt, result, remainingSeconds]);

  const formatTimer = (secs) => {
    if (secs === null || secs === undefined) return '';
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const startAssessment = async () => {
    setError(null);

    if (!motivation.trim() || motivation.trim().length < 10) {
      setError({ message: 'Please write a short motivation (at least 10 characters) before starting.' });
      return;
    }

    if (!proctoringConsent) {
      setError({ message: 'You must agree to camera & screen proctoring consent before starting.' });
      return;
    }

    const target = assessments[0];
    if (!target) {
      setError({ message: 'No active mentor assessment is available right now.' });
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || !navigator.mediaDevices?.getDisplayMedia) {
      setError({ message: 'Your browser does not support camera or screen sharing required for this exam.' });
      return;
    }

    setStarting(true);
    try {
      let camStream;
      try {
        camStream = await navigator.mediaDevices.getUserMedia({ video: true });
        cameraStreamRef.current = camStream;
        setCameraPermission(true);
      } catch {
        setCameraPermission(false);
        stopStreams();
        setError({ message: 'Camera access was denied or cancelled. Camera permission is required to take the mentor exam.' });
        return;
      }

      let scrStream;
      try {
        scrStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        screenStreamRef.current = scrStream;
        setScreenPermission(true);
      } catch {
        setScreenPermission(false);
        stopStreams();
        setError({ message: 'Screen sharing was denied or cancelled. Screen permission is required to take the mentor exam.' });
        return;
      }

      try {
        await api.post('/assessments/apply', { motivation: motivation.trim() });
      } catch (applyErr) {
        if (!(applyErr instanceof ApiError && applyErr.code === 'CONFLICT')) {
          stopStreams();
          throw applyErr;
        }
      }

      const startRes = await api.post(`/assessments/${target.id}/start`, {
        proctoringConsent: true,
      });

      setAttempt(startRes.attempt);
      setActiveAssessment(startRes.assessment);
      setRemainingSeconds((startRes.assessment?.timeLimitMinutes || 40) * 60);
      setCurrentIndex(0);
      setAnswers({});
    } catch (err) {
      stopStreams();
      setError(err instanceof ApiError ? err : { message: 'Failed to start assessment.' });
    } finally {
      setStarting(false);
    }
  };

  const handleSelectOption = (questionId, option) => {
    setAnswers((prev) => ({ ...prev, [questionId]: option }));
  };

  const handleSubmit = async () => {
    if (!attempt || !activeAssessment) return;
    setError(null);
    setSubmitting(true);
    try {
      const payload = {
        answers: activeAssessment.questions.map((q) => ({
          questionId: q.id,
          answer: answers[q.id] || '',
        })),
      };
      const res = await api.post(`/assessments/attempts/${attempt.id}/submit`, payload);
      stopStreams();
      if (res.upgradedToMentor && res.token && res.user) {
        login({ user: res.user, profile: res.profile }, res.token);
      }
      setResult({ ...res.attempt, upgradedToMentor: Boolean(res.upgradedToMentor) });
    } catch (err) {
      setError(err instanceof ApiError ? err : { message: 'Failed to submit assessment.' });
    } finally {
      setSubmitting(false);
    }
  };

  const questions = activeAssessment?.questions || [];
  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length;

  return (
    <RouteGuard allowedRoles={result?.upgradedToMentor ? ['LEARNER', 'MENTOR'] : ['LEARNER']}>
      <div className="max-w-4xl w-full mx-auto px-gutter-lg py-section animate-fade-up">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-label text-label-sm uppercase tracking-wider text-light-primary dark:text-dark-primary">
              Become a Verified Mentor
            </span>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-1">
              {activeAssessment?.title || assessments[0]?.title || 'Mentor Qualification Exam'}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              {result
                ? 'Assessment completed and graded'
                : attempt
                ? 'Answer all questions carefully. Proctoring is active.'
                : 'Grant camera & screen permissions and pass the assessment to automatically upgrade your account to an approved Mentor.'}
            </p>
          </div>

          {attempt && !result && (
            <div className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
              <span className="material-symbols-outlined text-[18px]">videocam</span>
              <span className="material-symbols-outlined text-[18px]">screen_share</span>
              <span className="font-label text-label-sm">Proctoring Active</span>
              {remainingSeconds !== null && (
                <span className="ml-1 pl-2 border-l border-current/25 font-code text-code-sm font-semibold">
                  {formatTimer(remainingSeconds)}
                </span>
              )}
            </div>
          )}
        </div>

        <ErrorMessage error={error} onDismiss={() => setError(null)} />

        {result ? (
          <div className="mt-4 p-8 bg-light-surface dark:bg-dark-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-6 animate-fade-up">
            <div className="flex items-center gap-4">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
                  result.passed
                    ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                    : 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                }`}
              >
                <span className="material-symbols-outlined text-[30px]">
                  {result.passed ? 'verified' : 'cancel'}
                </span>
              </div>
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {result.passed ? 'Congratulations! You Passed' : 'Assessment Not Passed'}
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Your Score: <strong className="font-code">{result.score}%</strong> (Passing score: {activeAssessment?.passingScore ?? 70}%)
                </p>
              </div>
            </div>

            <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
              {result.passed
                ? 'Your account has been upgraded to MENTOR! You can now access the Mentor Dashboard, Review Queue, and Code Review.'
                : 'You can keep practicing on Codeforces and apply again once ready.'}
            </p>

            <div className="flex flex-wrap gap-3">
              <Link href={result.passed ? '/mentor-dashboard' : '/dashboard'}>
                <Button>{result.passed ? 'Open Mentor Dashboard' : 'Back to Dashboard'}</Button>
              </Link>
              {!result.passed && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setResult(null);
                    setAttempt(null);
                    setActiveAssessment(null);
                    setCameraPermission(false);
                    setScreenPermission(false);
                  }}
                >
                  Try Again
                </Button>
              )}
            </div>
          </div>
        ) : !attempt ? (
          <div className="mt-4 p-6 bg-light-surface dark:bg-dark-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant space-y-6">
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-3">
                Assessment Requirements
              </h2>
              <ul className="space-y-2 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <li className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary">videocam</span>
                  <span>Camera permission is mandatory for proctoring (cancelling blocks the exam).</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary">screen_share</span>
                  <span>Screen sharing permission is mandatory during the exam.</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary">quiz</span>
                  <span>{assessments[0]?._count?.questions || 15} questions · {assessments[0]?.timeLimitMinutes || 40} min · Passing score {assessments[0]?.passingScore || 70}%</span>
                </li>
              </ul>
            </div>

            <div className="flex items-center gap-6">
              <div className={`flex items-center gap-2 ${cameraPermission ? 'text-light-success dark:text-dark-success' : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'}`}>
                <span className="material-symbols-outlined text-[20px]">
                  {cameraPermission ? 'check_circle' : 'radio_button_unchecked'}
                </span>
                <span className="font-label text-label-sm">Camera {cameraPermission ? 'Granted' : 'Required'}</span>
              </div>
              <div className={`flex items-center gap-2 ${screenPermission ? 'text-light-success dark:text-dark-success' : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'}`}>
                <span className="material-symbols-outlined text-[20px]">
                  {screenPermission ? 'check_circle' : 'radio_button_unchecked'}
                </span>
                <span className="font-label text-label-sm">Screen {screenPermission ? 'Granted' : 'Required'}</span>
              </div>
            </div>

            <div>
              <label className="block font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-2">
                Why do you want to mentor at BATU ICPC?
              </label>
              <textarea
                rows={3}
                value={motivation}
                onChange={(e) => setMotivation(e.target.value)}
                placeholder="Share your competitive programming background and mentoring goals..."
                className="w-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-4 py-3 font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
              />
            </div>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={proctoringConsent}
                onChange={(e) => setProctoringConsent(e.target.checked)}
                className="mt-1 w-4 h-4 accent-light-primary dark:accent-dark-primary"
              />
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                I explicitly consent to camera and screen proctoring during this mentor qualification exam.
              </span>
            </label>

            <Button onClick={startAssessment} disabled={starting || loadingList}>
              {starting ? 'Requesting Permissions & Starting...' : loadingList ? 'Loading...' : 'Start Assessment'}
            </Button>
          </div>
        ) : (
          <div className="mt-4 space-y-6 animate-fade-up">

            <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Question {currentIndex + 1} of {questions.length} · Answered {answeredCount}/{questions.length}
              </span>
              <div className="flex items-center gap-2">
                {questions.map((q, idx) => {
                  const isCurrent = idx === currentIndex;
                  const isAnswered = Boolean(answers[q.id]);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      className={`w-8 h-8 rounded-lg font-code text-code-sm font-semibold transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary scale-105'
                          : isAnswered
                          ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                          : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            {currentQuestion && (
              <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container font-label text-label-sm text-light-primary dark:text-dark-primary">
                    {currentQuestion.category}
                  </span>
                  <span className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {currentQuestion.points} pts
                  </span>
                </div>

                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-5">
                  {currentQuestion.prompt}
                </h2>

                <div className="space-y-2.5">
                  {(Array.isArray(currentQuestion.options) ? currentQuestion.options : []).map((opt) => {
                    const selected = answers[currentQuestion.id] === opt;
                    return (
                      <label
                        key={opt}
                        className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                          selected
                            ? 'bg-light-primary/10 dark:bg-dark-primary/15 border-light-primary dark:border-dark-primary'
                            : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`q-${currentQuestion.id}`}
                          checked={selected}
                          onChange={() => handleSelectOption(currentQuestion.id, opt)}
                          className="w-4 h-4 accent-light-primary dark:accent-dark-primary"
                        />
                        <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                          {opt}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  disabled={currentIndex === 0}
                >
                  Previous
                </Button>
                <Button
                  onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                  disabled={currentIndex >= questions.length - 1}
                >
                  Next Question
                </Button>
              </div>

              <Button
                variant={answeredCount === questions.length ? 'primary' : 'outline'}
                onClick={handleSubmit}
                disabled={submitting || answeredCount === 0}
              >
                {submitting ? 'Submitting...' : 'Submit Assessment'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </RouteGuard>
  );
}
