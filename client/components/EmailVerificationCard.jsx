'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '../lib/api';
import { Input } from './Input.jsx';
import { Button } from './Button.jsx';
import { ErrorMessage } from './ErrorMessage.jsx';
import { Spinner } from './Spinner.jsx';

export function EmailVerificationCard({ email, onVerified, onBack }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(60);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const response = await api.post('/auth/verify-email', {
        email,
        code: code.trim(),
      });
      onVerified?.(response);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to verify code' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setInfo(null);
    try {
      const res = await api.post('/auth/resend-verification', { email });
      setInfo(res.message || 'A new verification code has been sent.');
      setCooldown(60);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Could not resend verification code' });
      }
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
          Email Verification Required
        </span>
        <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
          Check your inbox
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          We sent a 6-digit verification code to{' '}
          <strong className="text-light-on-surface dark:text-dark-on-surface">{email}</strong>.
          Enter it below to activate your account.
        </p>
      </div>

      <form onSubmit={handleVerify} className="flex flex-col gap-gutter-md">
        <Input
          label="6-Digit Verification Code"
          type="text"
          inputMode="numeric"
          pattern="\d{6}"
          maxLength={6}
          placeholder="123456"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          required
        />

        <ErrorMessage error={error} />

        {info && (
          <div className="rounded bg-light-secondary-container dark:bg-dark-secondary-container border border-light-secondary dark:border-dark-secondary px-gutter-md py-gutter-sm font-label text-label-md text-light-on-secondary-container dark:text-dark-on-secondary-container">
            {info}
          </div>
        )}

        <Button type="submit" disabled={loading || code.length !== 6} className="w-full">
          {loading ? <Spinner size="sm" /> : 'Verify & Activate Account'}
        </Button>
      </form>

      <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
        <button
          type="button"
          onClick={handleResend}
          disabled={cooldown > 0}
          className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline disabled:opacity-50 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
        >
          {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend verification code'}
        </button>

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:underline cursor-pointer"
          >
            Back
          </button>
        )}
      </div>
    </div>
  );
}
