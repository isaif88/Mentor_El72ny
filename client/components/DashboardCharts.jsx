'use client';

import { useState } from 'react';

const COLORS = ['#0F766E', '#3FA093', '#8FBCAD', '#E5AE6C', '#D9775F', '#8FAAB0'];

export function InteractivePieChart({ topicData = [], verdictData = [] }) {
  const [mode, setMode] = useState('topics');
  const [hoveredIndex, setHoveredIndex] = useState(null);

  // Use real data or fallback to empty arrays
  const topicDistribution = topicData.map((item, idx) => ({
    label: item.name,
    value: item.solvedCount || 0,
    color: COLORS[idx % COLORS.length],
  }));

  const verdictDistribution = verdictData.map((item, idx) => ({
    label: item.verdict || 'Unknown',
    value: item.count || 0,
    color: COLORS[idx % COLORS.length],
  }));

  const dataset = mode === 'topics' ? topicDistribution : verdictDistribution;
  const total = dataset.reduce((sum, item) => sum + item.value, 0);

  // Show empty state if no data
  if (total === 0) {
    return (
      <div className="p-6 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-center items-center gap-4 h-64">
        <span className="material-symbols-outlined text-4xl text-light-on-surface-variant dark:text-dark-on-surface-variant">
          pie_chart
        </span>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-center">
          No data available yet
        </p>
      </div>
    );
  }

  const radius = 72;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;
  const segments = dataset.map((item, idx) => {
    const percent = item.value / total;
    const strokeLength = percent * circumference;
    const offset = -cumulativePercent * circumference;
    cumulativePercent += percent;
    return {
      ...item,
      idx,
      percent: Math.round(percent * 100),
      strokeLength,
      offset,
    };
  });

  const activeItem = hoveredIndex !== null ? segments[hoveredIndex] : null;

  return (
    <div className="p-6 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Problem Distribution
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {mode === 'topics' ? 'Solved problems across CP topics' : 'All submission verdicts breakdown'}
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
          <button
            type="button"
            onClick={() => {
              setMode('topics');
              setHoveredIndex(null);
            }}
            className={`px-3 py-1 rounded-lg font-label text-label-sm transition-colors cursor-pointer ${
              mode === 'topics'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            By Topic
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('verdicts');
              setHoveredIndex(null);
            }}
            className={`px-3 py-1 rounded-lg font-label text-label-sm transition-colors cursor-pointer ${
              mode === 'verdicts'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            By Verdict
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-6">
        {/* SVG Donut / Pie Chart */}
        <div className="sm:col-span-5 flex items-center justify-center">
          <div className="relative w-48 h-48">
            <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="26"
                className="text-light-surface-container dark:text-dark-surface-container"
              />
              {segments.map((seg) => {
                const isHovered = hoveredIndex === seg.idx;
                return (
                  <circle
                    key={seg.label}
                    cx="100"
                    cy="100"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={isHovered ? 32 : 26}
                    strokeDasharray={`${seg.strokeLength} ${circumference}`}
                    strokeDashoffset={seg.offset}
                    className="transition-all duration-200 cursor-pointer"
                    style={{
                      opacity: hoveredIndex === null || isHovered ? 1 : 0.45,
                    }}
                    onMouseEnter={() => setHoveredIndex(seg.idx)}
                    onMouseLeave={() => setHoveredIndex(null)}
                  />
                );
              })}
            </svg>

            {/* Center Label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-6">
              <span className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {activeItem ? activeItem.value : total}
              </span>
              <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-tight">
                {activeItem ? `${activeItem.label} (${activeItem.percent}%)` : mode === 'topics' ? 'Solved Total' : 'Submissions'}
              </span>
            </div>
          </div>
        </div>

        {/* Interactive Legend */}
        <div className="sm:col-span-7 flex flex-col gap-2">
          {segments.map((seg) => {
            const isHovered = hoveredIndex === seg.idx;
            return (
              <div
                key={seg.label}
                onMouseEnter={() => setHoveredIndex(seg.idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className={`flex items-center justify-between px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                  isHovered
                    ? 'bg-light-surface-container dark:bg-dark-surface-container border-light-primary dark:border-dark-primary'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface truncate">
                    {seg.label}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-code text-code-sm text-light-on-surface dark:text-dark-on-surface font-semibold tabular-nums">
                    {seg.value}
                  </span>
                  <span className="font-code text-[11px] px-1.5 py-0.5 rounded bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {seg.percent}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function WeeklyActivityChart({ cfRating = null, weeklyData = [], streak = 0 }) {
  const maxDayTotal = weeklyData.length > 0
    ? Math.max(...weeklyData.map((d) => (d.solved || 0) + (d.upsolved || 0)), 10)
    : 10;
  const totalWeekSolved = weeklyData.reduce((acc, d) => acc + (d.solved || 0), 0);
  const totalWeekUpsolved = weeklyData.reduce((acc, d) => acc + (d.upsolved || 0), 0);

  const numericRating = Number(cfRating) || 0;
  const nextRankTarget = numericRating < 1200 ? 1200 : numericRating < 1400 ? 1400 : 1600;
  const nextRankName = numericRating < 1200 ? 'Pupil' : numericRating < 1400 ? 'Specialist' : 'Expert';
  const prevRankFloor = numericRating < 1200 ? 800 : numericRating < 1400 ? 1200 : 1400;
  const rankProgress = numericRating > 0
    ? Math.min(100, Math.max(8, Math.round(((numericRating - prevRankFloor) / (nextRankTarget - prevRankFloor)) * 100)))
    : 0;

  return (
    <div className="p-6 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Weekly Solving Activity
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {totalWeekSolved} new solved · {totalWeekUpsolved} upsolved this week
          </p>
        </div>
        {streak > 0 && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border font-label text-label-sm" style={{ backgroundColor: 'rgba(229,174,108,0.12)', color: '#E5AE6C', borderColor: 'rgba(229,174,108,0.25)' }}>
            <span className="material-symbols-outlined text-[16px]">local_fire_department</span>
            {streak}-Day Streak
          </span>
        )}
      </div>

      {/* Bar Chart */}
      <div className="grid grid-cols-7 gap-3 items-end h-40 pt-4">
        {weeklyData.length > 0 ? weeklyData.map((d) => {
          const solvedHeight = Math.round(((d.solved || 0) / maxDayTotal) * 100);
          const upsolvedHeight = Math.round(((d.upsolved || 0) / maxDayTotal) * 100);
          return (
            <div key={d.day} className="flex flex-col items-center gap-2 h-full justify-end group">
              <div className="font-code text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity">
                {(d.solved || 0) + (d.upsolved || 0)}
              </div>
              <div className="w-full max-w-[34px] flex-1 flex flex-col justify-end gap-0.5 bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-lg p-1">
                <div
                  className="w-full rounded-t transition-all"
                  style={{ height: `${upsolvedHeight}%`, backgroundColor: '#E5AE6C' }}
                  title={`Upsolved: ${d.upsolved || 0}`}
                />
                <div
                  className="w-full rounded-b transition-all"
                  style={{ height: `${solvedHeight}%`, backgroundColor: '#0F766E' }}
                  title={`Solved: ${d.solved || 0}`}
                />
              </div>
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {d.day}
              </span>
            </div>
          );
        }) : (
          <div className="col-span-7 flex items-center justify-center h-full text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No weekly activity data
          </div>
        )}
      </div>

      {/* Legend + Next Rank Progress */}
      <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
        <div className="flex items-center justify-between text-body-sm">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: '#0F766E' }} />
              Solved
            </span>
            <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: '#E5AE6C' }} />
              Upsolved
            </span>
          </div>
          <span className="font-code text-code-sm text-light-primary dark:text-dark-primary">
            {numericRating} / {nextRankTarget} ({nextRankName})
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${rankProgress}%`, background: 'linear-gradient(90deg, #0F766E, #3FA093)' }}
          />
        </div>
      </div>
    </div>
  );
}
