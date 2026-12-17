import { useState } from 'react';

export function Input({ label, error, className = '', showPasswordToggle = false, ...props }) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="flex flex-col gap-gutter-xs">
      {label && (
        <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          className={`w-full rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:border-light-primary dark:focus:border-dark-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary transition-colors duration-state-change ${
            error ? 'border-light-error dark:border-dark-error' : ''
          } ${showPasswordToggle ? 'pr-gutter-xl' : ''} ${className}`}
          {...props}
          type={showPasswordToggle && showPassword ? 'text' : props.type}
        />
        {showPasswordToggle && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-gutter-sm top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary cursor-pointer"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            <span className="material-symbols-outlined text-[20px]">
              {showPassword ? 'visibility_off' : 'visibility'}
            </span>
          </button>
        )}
      </div>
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
