export function ErrorMessage({ error, className = '' }) {
  if (!error) return null;

  return (
    <div
      className={`rounded bg-light-error-container dark:bg-dark-error-container border border-light-error dark:border-dark-error px-gutter-md py-gutter-sm flex items-center gap-gutter-sm ${className}`}
    >
      <span className="material-symbols-outlined text-[18px] text-light-on-error-container dark:text-dark-on-error-container shrink-0" aria-hidden="true">
        error
      </span>
      <p className="font-label text-label-md text-light-on-error-container dark:text-dark-on-error-container">
        {typeof error === 'string' ? error : error.message || 'An error occurred'}
      </p>
    </div>
  );
}
