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

export default function RegisterPage() {
  const router = useRouter();
  const { user, loading: authLoading, login } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    role: 'LEARNER',
  });
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const payload = {
        ...formData,
        ...(formData.username.trim() ? { username: formData.username.trim().toLowerCase() } : {}),
      };
      if (!formData.username.trim()) delete payload.username;
      const response = await api.post('/auth/register', payload);
      if (response?.requiresVerification) {
        setPendingVerificationEmail(response.email || formData.email);
        return;
      }
      login(response.user, response.token);

      router.replace('/link-handle');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Registration failed' });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 max-w-md w-full mx-auto px-gutter-lg py-section flex flex-col justify-center gap-gutter-lg">
      <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
        {pendingVerificationEmail ? (
          <EmailVerificationCard
            email={pendingVerificationEmail}
            onVerified={(response) => {
              login(response, response.token);
              router.replace('/link-handle');
            }}
            onBack={() => setPendingVerificationEmail(null)}
          />
        ) : (
          <>
            <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
            BATU ICPC · Join the Community
          </span>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Create your account
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Start as a learner building your Learning Path or apply as a verified topic mentor.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <Input
            label="Full Name"
            type="text"
            placeholder="Youssef Tarek"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />

          <Input
            label="Username (unique)"
            type="text"
            placeholder="youssef_batu"
            value={formData.username}
            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
            minLength={3}
            maxLength={30}
            pattern="[a-zA-Z0-9_.]+"
            title="3–30 characters: letters, numbers, underscores, and dots only"
            required
          />

          <Input
            label="Email"
            type="email"
            placeholder="youssef@batu.edu.eg"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            required
          />

          <Input
            label="Password (min 10 characters)"
            type="password"
            placeholder="••••••••••"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            required
            minLength={10}
            showPasswordToggle
          />

          <div className="flex flex-col gap-gutter-xs">
            <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              I want to join as a
            </label>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, role: 'LEARNER' })}
                className={`flex items-center justify-center gap-gutter-sm rounded border px-gutter-md py-gutter-sm font-label text-label-lg transition-colors duration-state-change cursor-pointer ${
                  formData.role === 'LEARNER'
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">school</span>
                <span>Learner</span>
              </button>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, role: 'MENTOR' })}
                className={`flex items-center justify-center gap-gutter-sm rounded border px-gutter-md py-gutter-sm font-label text-label-lg transition-colors duration-state-change cursor-pointer ${
                  formData.role === 'MENTOR'
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">psychology</span>
                <span>Mentor</span>
              </button>
            </div>
          </div>

          <ErrorMessage error={error} />

          <Button type="submit" disabled={loading} className="mt-gutter-xs w-full">
            {loading ? <Spinner size="sm" /> : 'Create Account'}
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
          role={formData.role}
          onError={setError}
          onVerificationRequired={(email) => setPendingVerificationEmail(email)}
        />
          </>
        )}
      </div>

      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-center">
        Already have an account?{' '}
        <Link href="/login" className="font-label text-light-primary dark:text-dark-primary hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
