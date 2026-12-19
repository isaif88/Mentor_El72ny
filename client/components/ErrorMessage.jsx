export function ErrorMessage({ error, className = '' }) {
  if (!error) return null;

  const detailMessages = Array.isArray(error?.details)
    ? error.details.map((d) => d?.message).filter(Boolean)
    : [];

  return (
    <div
      className={`rounded bg-light-error-container dark:bg-dark-error-container border border-light-error dark:border-dark-error px-gutter-md py-gutter-sm flex items-start gap-gutter-sm ${className}`}
    >
      <span className="material-symbols-outlined text-[18px] text-light-on-error-container dark:text-dark-on-error-container shrink-0 mt-0.5" aria-hidden="true">
        error
      </span>
      <div className="flex flex-col gap-0.5">
        <p className="font-label text-label-md text-light-on-error-container dark:text-dark-on-error-container">
          {typeof error === 'string' ? error : error.message || 'An error occurred'}
        </p>
        {detailMessages.length > 0 && (
          <ul className="list-disc list-inside font-body text-body-sm text-light-on-error-container dark:text-dark-on-error-container">
            {detailMessages.map((msg, idx) => (
              <li key={idx}>{msg}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
