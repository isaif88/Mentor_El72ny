export function Input({ label, error, className = '', ...props }) {
  return (
    <div className="flex flex-col gap-gutter-xs">
      {label && (
        <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {label}
        </label>
      )}
      <input
        className={`rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:border-light-primary dark:focus:border-dark-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary transition-colors duration-state-change ${
          error ? 'border-light-error dark:border-dark-error' : ''
        } ${className}`}
        {...props}
      />
      {error && (
        <span className="font-label text-label-sm text-light-error dark:text-dark-error">{error}</span>
      )}
    </div>
  );
}

export function Textarea({ label, error, className = '', ...props }) {
  return (
    <div className="flex flex-col gap-gutter-xs">
      {label && (
        <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {label}
        </label>
      )}
      <textarea
        className={`rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:border-light-primary dark:focus:border-dark-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary resize-y transition-colors duration-state-change disabled:opacity-60 disabled:cursor-not-allowed ${
          error ? 'border-light-error dark:border-dark-error' : ''
        } ${className}`}
        {...props}
      />
      {error && (
        <span className="font-label text-label-sm text-light-error dark:text-dark-error">{error}</span>
      )}
    </div>
  );
}
