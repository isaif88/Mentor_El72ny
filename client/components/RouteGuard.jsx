'use client';

import { useAuth } from '../context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export function RouteGuard({ allowedRoles = [], children, skipCodeforcesCheck = false }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push('/login');
        return;
      }
      if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
        if (user.role === 'LEARNER') router.push('/dashboard');
        else if (user.role === 'MENTOR') router.push('/mentor-requests');
        else if (user.role === 'ADMIN') router.push('/admin');
        else router.push('/');
        return;
      }
      // Redirect to link-handle if Codeforces handle not linked (except for certain pages)
      if (!skipCodeforcesCheck && !user.cfHandle && !user.cfVerified) {
        router.push('/link-handle');
        return;
      }
    }
  }, [user, loading, allowedRoles, router, skipCodeforcesCheck]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin rounded-full w-8 h-8 border-2 border-light-outline-variant dark:border-dark-outline-variant border-t-light-primary dark:border-t-dark-primary" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return null;
  }

  return children;
}
