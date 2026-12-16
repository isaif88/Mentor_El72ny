'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button } from '../../components/Button.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

export default function LearnerProfilePage() {
  const router = useRouter();
  const { user, updateUser } = useAuth();
  const [formData, setFormData] = useState({
    preferredLanguage: 'CPP',
    goal: 'IMPROVE_RATING',
    level: 'INTERMEDIATE',
  });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await api.patch('/learners/me/profile', formData);
      updateUser({ ...user, profile: response });
      router.push('/link-handle');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to update profile' });
      }
    } finally {
      setLoading(false);
    }
  };

  const selectClass =
    'rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary';

  return (
    <RouteGuard allowedRoles={['LEARNER']}>
      <div className="flex-1 max-w-lg w-full mx-auto px-gutter-lg py-section flex flex-col justify-center">
        <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
              Step 1 of 2 · Learning Preferences
            </span>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Complete your profile
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Tell us about your competitive programming background so we can tailor your Memgraph Learning Path.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Preferred Language
              </label>
              <select
                value={formData.preferredLanguage}
                onChange={(e) => setFormData({ ...formData, preferredLanguage: e.target.value })}
                className={selectClass}
              >
                <option value="CPP">GNU C++20</option>
                <option value="JAVA">Java</option>
                <option value="PYTHON">Python 3</option>
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Your Goal
              </label>
              <select
                value={formData.goal}
                onChange={(e) => setFormData({ ...formData, goal: e.target.value })}
                className={selectClass}
              >
                <option value="LEARN_FROM_ZERO">Learn from Zero</option>
                <option value="PREPARE_ICPC">Prepare for BATU ICPC</option>
                <option value="IMPROVE_RATING">Improve Codeforces Rating</option>
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Current Level
              </label>
              <select
                value={formData.level}
                onChange={(e) => setFormData({ ...formData, level: e.target.value })}
                className={selectClass}
              >
                <option value="BEGINNER">Beginner (Newbie)</option>
                <option value="INTERMEDIATE">Intermediate (Pupil / Specialist)</option>
                <option value="ADVANCED">Advanced (Expert+)</option>
              </select>
            </div>

            <ErrorMessage error={error} />

            <Button type="submit" disabled={loading} className="mt-gutter-xs w-full">
              {loading ? <Spinner size="sm" /> : 'Continue to Handle Verification'}
            </Button>
            <Link
              href="/profile"
              className="text-center font-label text-label-md text-light-primary dark:text-dark-primary hover:underline mt-1"
            >
              Open Full Profile &amp; Photo Settings →
            </Link>
          </form>
        </div>
      </div>
    </RouteGuard>
  );
}
