export function Button({
  children,
  variant = 'primary',
  size = 'md',
  disabled = false,
  className = '',
  ...props
}) {
  const baseStyles =
    'inline-flex items-center justify-center gap-2 rounded-xl font-label font-semibold tracking-tight transition-all duration-200 ease-out cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F8ACB] dark:focus-visible:ring-[#3898EC] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:translate-y-0 active:scale-[0.98]';

  const variants = {
    primary:
      'bg-[#1F8ACB] text-white border border-[#166FA8] hover:bg-[#166FA8] dark:bg-[#3898EC] dark:border-[#1F8ACB] dark:hover:bg-[#1F8ACB] hover:-translate-y-0.5 hover:shadow-[0_8px_20px_-6px_rgba(31,138,203,0.55)]',
    secondary:
      'bg-[#F9B916] text-[#0F172A] border border-[#D99B00] hover:bg-[#E5A70B] dark:bg-[#FACC15] dark:text-[#0F172A] hover:-translate-y-0.5 hover:shadow-[0_8px_20px_-6px_rgba(249,185,22,0.5)]',
    success:
      'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container border border-light-success dark:border-dark-success hover:brightness-95 hover:-translate-y-0.5',
    error:
      'bg-[#CA2129] text-white border border-[#A6181F] hover:bg-[#A6181F] dark:bg-[#EF4444] dark:border-[#DC2626] dark:hover:bg-[#DC2626] hover:-translate-y-0.5 hover:shadow-[0_8px_20px_-6px_rgba(202,33,41,0.5)]',
    outline:
      'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-[#1F8ACB] dark:hover:border-[#3898EC] hover:bg-[#1F8ACB]/5 dark:hover:bg-[#3898EC]/10 hover:-translate-y-0.5 hover:shadow-sm',
    ghost:
      'bg-transparent text-light-on-surface dark:text-dark-on-surface border border-transparent hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:border-light-outline-variant dark:hover:border-dark-outline-variant',
  };

  const sizes = {
    sm: 'px-3.5 py-1.5 text-label-md',
    md: 'px-4 py-2 text-label-lg',
    lg: 'px-6 py-3 text-label-lg',
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}
