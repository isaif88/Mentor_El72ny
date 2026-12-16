export function Button({ children, variant = 'primary', size = 'md', disabled = false, className = '', ...props }) {
  const baseStyles =
    'inline-flex items-center justify-center gap-gutter-sm rounded font-label transition-colors duration-state-change cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary:
      'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container',
    secondary:
      'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary',
    success:
      'bg-success-container text-on-success-container border border-success hover:opacity-90',
    error:
      'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container border border-light-error dark:border-dark-error hover:opacity-90',
    outline:
      'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary',
    ghost:
      'bg-transparent text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container',
  };

  const sizes = {
    sm: 'px-gutter-sm py-gutter-xs text-label-md',
    md: 'px-gutter-md py-gutter-sm text-label-lg',
    lg: 'px-gutter-lg py-gutter-sm text-label-lg',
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
