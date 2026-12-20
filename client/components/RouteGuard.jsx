'use client';

import { useAuth } from '../context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { PageLoader } from './Spinner.jsx';

export function RouteGuard({ allowedRoles = [], children }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace('/login');
        return;
      }
      if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
        if (user.role === 'LEARNER') router.replace('/dashboard');
        else if (user.role === 'MENTOR') router.replace('/mentor-dashboard');
        else if (user.role === 'ADMIN') router.replace('/admin');
        else router.replace('/');
        return;
      }
    }
  }, [user, loading, allowedRoles, router]);

  if (loading) {
    return <PageLoader />;
  }

  if (!user) {
    return null;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return null;
  }

  return children;
}
