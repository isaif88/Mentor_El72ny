'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext.jsx';
import { Input } from '../../components/Input.jsx';
import { Button } from '../../components/Button.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { GoogleSignInButton } from '../../components/GoogleSignInButton.jsx';
import { EmailVerificationCard } from '../../components/EmailVerificationCard.jsx';

const DEMO_ACCOUNTS = [
  { label: 'Learner', email: 'learner@test.com', password: 'password123', icon: 'school' },
  { label: 'Mentor', email: 'mentor@test.com', password: 'password123', icon: 'psychology' },
  { label: 'Committee', email: 'admin@test.com', password: 'password123', icon: 'shield_person' },
];

export default function LoginPage() {
  const router = useRouter();
  const { user, loading: authLoading, login } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const redirectAfterLogin = (response) => {
    if (response.user.role === 'LEARNER') {
      router.replace('/dashboard');
    } else if (response.user.role === 'MENTOR') {
      router.replace('/mentor-requests');
    } else if (response.user.role === 'ADMIN') {
      router.replace('/admin');
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      if (user.role === 'LEARNER') router.replace('/dashboard');
      else if (user.role === 'MENTOR') router.replace('/mentor-requests');
      else if (user.role === 'ADMIN') router.replace('/admin');
      else router.replace('/');
    }
  }, [authLoading, user, router]);

  if (!authLoading && user) {
    return null;
  }

  const performLogin = async (credentials) => {
    setError(null);
    setLoading(true);

    try {
      const response = await api.post('/auth/login', credentials);
      login(response, response.token);
      redirectAfterLogin(response);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'EMAIL_NOT_VERIFIED') {
          setPendingVerificationEmail(err.details?.email || credentials.email);
          return;
        }
        setError(err);
      } else {
        setError({ message: 'Login failed' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await performLogin(formData);
  };

  return (
    <div className="flex-1 max-w-md w-full mx-auto px-gutter-lg py-section flex flex-col justify-center gap-gutter-lg">
      <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
        {pendingVerificationEmail ? (
          <EmailVerificationCard
            email={pendingVerificationEmail}
            onVerified={(response) => {
              login(response, response.token);
              redirectAfterLogin(response);
            }}
            onBack={() => setPendingVerificationEmail(null)}
          />
        ) : (
          <>
            <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
            BATU ICPC · Welcome back
          </span>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Sign in to Mentor El72ny
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Access your Learning Path, Mentor Workspace, or Committee Oversight console.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <Input
            label="Email"
            type="email"
            placeholder="you@batu.edu.eg"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            required
          />

          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            required
            showPasswordToggle
          />

          <ErrorMessage error={error} />

          <Button type="submit" disabled={loading} className="mt-gutter-xs w-full">
            {loading ? <Spinner size="sm" /> : 'Sign In'}
          </Button>
        </form>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-light-outline-variant dark:border-dark-outline-variant" />
          <span className="mx-3 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            OR
          </span>
          <div className="flex-grow border-t border-light-outline-variant dark:border-dark-outline-variant" />
        </div>

        <GoogleSignInButton
          onError={setError}
          onVerificationRequired={(email) => setPendingVerificationEmail(email)}
        />

        <div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Quick Demo Sign-In
          </span>
          <div className="grid grid-cols-3 gap-gutter-sm">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.label}
                type="button"
                disabled={loading}
                onClick={() => {
                  setFormData({ email: acc.email, password: acc.password });
                  performLogin({ email: acc.email, password: acc.password });
                }}
                className="flex flex-col items-center gap-gutter-xs p-gutter-sm rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary text-light-on-surface dark:text-dark-on-surface transition-colors duration-state-change cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                  {acc.icon}
                </span>
                <span className="font-label text-label-sm">{acc.label}</span>
              </button>
            ))}
          </div>
        </div>
          </>
        )}
      </div>

      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-center">
        Don&apos;t have an account?{' '}
        <Link href="/register" className="font-label text-light-primary dark:text-dark-primary hover:underline">
          Create account
        </Link>
      </p>
    </div>
  );
}
