'use client';

import { useContestMode } from '../context/ContestModeContext.jsx';

export function ContestBanner() {
  const { contestMode, loading } = useContestMode();

  if (loading || !contestMode) {
    return null;
  }

  return (
    <div className="bg-warning-container border-b border-warning px-gutter-lg py-gutter-sm">
      <div className="max-w-[1440px] mx-auto flex items-center justify-center gap-gutter-sm">
        <span className="material-symbols-outlined text-on-warning-container text-[18px]" aria-hidden="true">
          lock_clock
        </span>
        <p className="font-label text-label-md text-on-warning-container">
          Contest Mode is active. Help requests and hint delivery are paused during live rounds.
        </p>
      </div>
    </div>
  );
}
