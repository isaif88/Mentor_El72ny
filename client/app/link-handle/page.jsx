'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button } from '../../components/Button.jsx';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/Card.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

export default function LinkHandlePage() {
  const { user, updateUser } = useAuth();
  const router = useRouter();
  const [handle, setHandle] = useState(user?.cfHandle || '');
  const [challenge, setChallenge] = useState(null);
  const [expiresAt, setExpiresAt] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);
  const [copied, setCopied] = useState(false);
  const [verifiedInfo, setVerifiedInfo] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    let interval;
    if (expiresAt) {
      const updateTimer = () => {
        const now = new Date();
        const expiry = new Date(expiresAt);
        const diff = expiry - now;

        if (diff <= 0) {
          setTimeLeft('Expired');
          clearInterval(interval);
        } else {
          const minutes = Math.floor(diff / 60000);
          const seconds = Math.floor((diff % 60000) / 1000);
          setTimeLeft(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')} remaining`);
        }
      };
      updateTimer();
      interval = setInterval(updateTimer, 1000);
    }
    return () => clearInterval(interval);
  }, [expiresAt]);

  const handleStartVerification = async (e) => {
    e.preventDefault();
    if (!handle.trim()) return;
    setError(null);
    setVerifiedInfo(null);
    setLoading(true);

    try {
      const response = await api.post('/codeforces/verify/start', { handle: handle.trim() });
      setChallenge(response.challenge);
      setExpiresAt(response.expiresAt);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to generate challenge' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCheckVerification = async () => {
    setError(null);
    setVerifying(true);

    try {
      const response = await api.post('/codeforces/verify/check');
      if (response.verified) {
        updateUser({ ...user, cfHandle: handle.trim(), cfVerified: true, cfRating: response.cfRating });
        setVerifiedInfo(response);

        // Redirect based on role after verification
        if (user.role === 'LEARNER') {
          router.replace('/learner-profile');
        } else if (user.role === 'MENTOR') {
          router.replace('/mentor-requests');
        } else if (user.role === 'ADMIN') {
          router.replace('/admin');
        }
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'SUBMISSION_NOT_FOUND') {
          setError({ message: 'Submission not found. Please submit a solution to the challenge problem.' });
        } else if (err.code === 'EXPIRED') {
          setError({ message: 'Verification expired. Please generate a new challenge.' });
          setChallenge(null);
          setExpiresAt(null);
        } else {
          setError(err);
        }
      } else {
        setError({ message: 'Verification failed' });
      }
    } finally {
      setVerifying(false);
    }
  };

  const verificationToken = `// BATU-VERIFY-${(handle || 'EL72NY').toUpperCase().slice(0, 6)}-EL72NY`;

  const handleCopyToken = () => {
    try {
      navigator.clipboard?.writeText(verificationToken);
    } catch (e) {}
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <RouteGuard allowedRoles={['LEARNER', 'MENTOR', 'ADMIN']} skipCodeforcesCheck>
      <div className="flex-1 max-w-2xl w-full mx-auto px-gutter-lg py-section flex flex-col gap-gutter-lg">
        <div className="flex items-center justify-between gap-gutter-md">
          <Link
            href={user?.role === 'LEARNER' ? '/dashboard' : user?.role === 'MENTOR' ? '/mentor-requests' : '/admin'}
            className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary font-label text-label-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_back</span>
            <span>Back</span>
          </Link>
          <span className="px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm">
            BATU ICPC · Handle Verification
          </span>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
            Step 2 of 2 · Ownership Proof
          </span>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            Link &amp; verify your Codeforces handle
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
            We never ask for your Codeforces password. Prove ownership by making one deliberate submission within the
            10-minute window so we can read your public history and build your Memgraph Learning Path.
          </p>
        </div>

        {/* Handle Input Card */}
        <form
          onSubmit={handleStartVerification}
          className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
        >
          <label htmlFor="cf-handle" className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
            Codeforces Handle
          </label>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <input
              id="cf-handle"
              type="text"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="e.g., youssef_batu"
              required
              className="flex-1 min-w-[220px] rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest px-gutter-md py-gutter-sm font-code text-code-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            />
            <Button type="submit" variant="secondary" disabled={loading}>
              {loading ? <Spinner size="sm" /> : 'Generate Challenge'}
            </Button>
          </div>
        </form>

        {/* Challenge Card */}
        {challenge && (
          <section className="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-primary dark:border-dark-primary p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                  timer
                </span>
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Deliberate Submission Window
                </h2>
              </div>
              {verifiedInfo ? (
                <span className="px-gutter-sm py-gutter-xs rounded-sm bg-success-container text-on-success-container border border-success font-label text-label-sm">
                  Verified
                </span>
              ) : (
                <span
                  className={`px-gutter-sm py-gutter-xs rounded-sm border font-code text-code-sm tabular-nums ${
                    timeLeft === 'Expired'
                      ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container border-light-error dark:border-dark-error'
                      : 'bg-warning-container text-on-warning-container border-warning'
                  }`}
                >
                  {timeLeft || '10:00 remaining'}
                </span>
              )}
            </header>

            <ol className="flex flex-col gap-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
              <li className="flex items-start gap-gutter-sm">
                <span className="font-code text-code-sm text-light-primary dark:text-dark-primary tabular-nums mt-0.5">
                  1.
                </span>
                <span>
                  Open Codeforces problem{' '}
                  <a
                    href={challenge.problemUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-code text-code-sm bg-light-surface-container dark:bg-dark-surface-container px-1.5 py-0.5 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant text-light-primary dark:text-dark-primary hover:underline"
                  >
                    {challenge.contestId}
                    {challenge.index} — {challenge.problemName}
                  </a>
                  .
                </span>
              </li>
              <li className="flex items-start gap-gutter-sm">
                <span className="font-code text-code-sm text-light-primary dark:text-dark-primary tabular-nums mt-0.5">
                  2.
                </span>
                <span>
                  {challenge.instruction || 'Submit a deliberate Compilation Error containing this exact token in a comment:'}
                </span>
              </li>
            </ol>

            <div className="rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex items-center justify-between gap-gutter-md">
              <code className="font-code text-code-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {verificationToken}
              </code>
              <button
                type="button"
                onClick={handleCopyToken}
                className="px-gutter-sm py-gutter-xs rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary cursor-pointer transition-colors duration-state-change"
              >
                {copied ? 'Copied' : 'Copy Token'}
              </button>
            </div>

            <footer className="pt-gutter-sm flex flex-wrap items-center justify-between gap-gutter-md">
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {verifiedInfo ? (
                  <>
                    Verified handle{' '}
                    <span className="font-code text-code-sm text-success">{handle}</span> (Rating:{' '}
                    <span className="font-code text-code-sm tabular-nums">{verifiedInfo.cfRating}</span>).
                  </>
                ) : (
                  <>
                    Waiting for submission from{' '}
                    <span className="font-code text-code-sm text-light-on-surface dark:text-dark-on-surface">{handle}</span>...
                  </>
                )}
              </span>
              <div className="flex items-center gap-gutter-sm">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setChallenge(null);
                    setExpiresAt(null);
                    setVerifiedInfo(null);
                    setError(null);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleCheckVerification}
                  disabled={verifying || timeLeft === 'Expired' || Boolean(verifiedInfo)}
                >
                  {verifying ? <Spinner size="sm" /> : 'Verify Submission'}
                </Button>
              </div>
            </footer>
          </section>
        )}

        <ErrorMessage error={error} />

        {verifiedInfo && (
          <section className="rounded bg-success-container border border-success p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h3 className="font-title text-title-md text-on-success-container">
                Handle Verified &amp; History Synced
              </h3>
              <p className="font-body text-body-sm text-on-success-container">
                CF Rating: {verifiedInfo.cfRating} ({verifiedInfo.cfRank}). Your Memgraph Learning Path is ready.
              </p>
            </div>
            <Link
              href="/dashboard"
              className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg shrink-0"
            >
              Open Learning Path
            </Link>
          </section>
        )}
      </div>
    </RouteGuard>
  );
}
