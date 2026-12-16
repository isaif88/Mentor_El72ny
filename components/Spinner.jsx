export function Spinner({ size = 'md', className = '' }) {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
  };

  return (
    <div
      className={`animate-spin rounded-full border-2 border-light-outline-variant dark:border-dark-outline-variant border-t-light-primary dark:border-t-dark-primary ${sizes[size]} ${className}`}
    />
  );
}
