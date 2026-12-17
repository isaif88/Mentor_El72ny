export function EmptyState({ icon, title, description, action, className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-gutter-md py-gutter-xl text-center ${className}`}>
      {icon && (
        <div className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {icon}
        </div>
      )}
      {title && (
        <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
          {title}
        </h3>
      )}
      {description && (
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
          {description}
        </p>
      )}
      {action}
    </div>
  );
}
