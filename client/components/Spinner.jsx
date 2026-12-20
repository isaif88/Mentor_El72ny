export function Spinner({ size = 'md', className = '' }) {
  const sizes = {
    sm: 'w-4 h-4 border-2',
    md: 'w-7 h-7 border-2',
    lg: 'w-12 h-12 border-[3px]',
  };

  if (size === 'sm') {
    return (
      <div
        className={`animate-spin rounded-full border-light-outline-variant/40 dark:border-dark-outline-variant/40 border-t-current ${sizes.sm} ${className}`}
      />
    );
  }

  return (
    <div className={`relative inline-flex items-center justify-center ${className}`}>
      <div
        className={`animate-spin rounded-full border-[#1F8ACB]/20 dark:border-[#3898EC]/20 border-t-[#1F8ACB] dark:border-t-[#3898EC] border-r-[#F9B916]/80 ${sizes[size]}`}
      />
    </div>
  );
}

export function PageLoader({ label = 'Loading...' }) {
  return (
    <div className="min-h-[60vh] w-full flex flex-col items-center justify-center gap-4 px-4">
      <div className="relative flex items-center justify-center w-16 h-16">
        <div className="absolute inset-0 rounded-full bg-[#1F8ACB]/10 dark:bg-[#3898EC]/15 animate-ping" />
        <div className="relative w-12 h-12 rounded-full border-[3px] border-[#1F8ACB]/20 dark:border-[#3898EC]/25 border-t-[#1F8ACB] dark:border-t-[#3898EC] border-r-[#F9B916] animate-spin" />
        <div className="absolute w-3 h-3 rounded-full bg-[#1F8ACB] dark:bg-[#3898EC] animate-pulse" />
      </div>
      <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tracking-wide animate-pulse">
        {label}
      </p>
    </div>
  );
}
