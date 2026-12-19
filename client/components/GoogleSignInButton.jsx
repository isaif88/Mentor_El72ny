'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext.jsx';

export function GoogleSignInButton({ role = 'LEARNER', onError, onVerificationRequired }) {
  const router = useRouter();
  const { login } = useAuth();
  const buttonContainerRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const roleRef = useRef(role);
  const loginRef = useRef(login);
  const routerRef = useRef(router);
  const onErrorRef = useRef(onError);
  const onVerificationRequiredRef = useRef(onVerificationRequired);

  useEffect(() => {
    roleRef.current = role;
  }, [role]);

  useEffect(() => {
    loginRef.current = login;
    routerRef.current = router;
    onErrorRef.current = onError;
    onVerificationRequiredRef.current = onVerificationRequired;
  }, [login, router, onError, onVerificationRequired]);

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId) return;

    const initGoogle = () => {
      if (!window.google?.accounts?.id || !buttonContainerRef.current) return;

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (googleResponse) => {
          if (!googleResponse?.credential) {
            onErrorRef.current?.({ message: 'Google did not return a credential' });
            return;
          }
          setBusy(true);
          try {
            const response = await api.post('/auth/google', {
              idToken: googleResponse.credential,
              role: roleRef.current,
            });
            if (response?.requiresVerification) {
              onVerificationRequiredRef.current?.(response.email);
              return;
            }
            loginRef.current(response, response.token);

            if (response.user.role === 'MENTOR') {
              routerRef.current.replace('/mentor-requests');
            } else if (response.user.role === 'ADMIN') {
              routerRef.current.replace('/admin');
            } else {
              routerRef.current.replace('/dashboard');
            }
          } catch (err) {
            onErrorRef.current?.(
              err instanceof ApiError
                ? err
                : { message: err?.message || 'Google sign-in failed (unable to reach server)' }
            );
          } finally {
            setBusy(false);
          }
        },
      });

      buttonContainerRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(buttonContainerRef.current, {
        theme: 'outline',
        size: 'large',
        width: '100%',
        text: 'continue_with',
      });
    };

    if (window.google?.accounts?.id) {
      initGoogle();
      return;
    }

    const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existingScript) {
      existingScript.addEventListener('load', initGoogle);
      return () => existingScript.removeEventListener('load', initGoogle);
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGoogle;
    script.onerror = () =>
      onErrorRef.current?.({ message: 'Failed to load Google Sign-In script' });
    document.head.appendChild(script);
  }, [clientId]);

  if (!clientId) {
    return (
      <button
        type="button"
        disabled={busy}
        onClick={() =>
          onError?.({
            message:
              'Google Sign-In needs NEXT_PUBLIC_GOOGLE_CLIENT_ID in client/.env.local and GOOGLE_CLIENT_ID in server/.env.',
          })
        }
        className="w-full flex items-center justify-center gap-2.5 rounded-xl px-4 py-2.5 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border-2 border-light-outline-variant dark:border-dark-outline-variant hover:border-[#111111] dark:hover:border-[#FFE135] hover:bg-[#FFE135]/10 hover:-translate-y-0.5 transition-all duration-200 font-label text-label-lg cursor-pointer"
      >
        <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
        <span>Continue with Google</span>
      </button>
    );
  }

  return <div ref={buttonContainerRef} className="w-full min-h-[42px] flex justify-center" />;
}
