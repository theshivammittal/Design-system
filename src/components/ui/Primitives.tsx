import React, { useEffect } from 'react';
import { AppIcon } from './AppIcon';

/* =========================================================================
   PageHeader
   ========================================================================= */
export interface PageHeaderProps {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  eyebrow,
  actions,
  className = '',
}) => (
  <div
    className={`flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--shell-border)] ${className}`}
  >
    <div className="min-w-0">
      {eyebrow && (
        <p className="text-xs font-medium text-[var(--shell-text-muted)] mb-1 truncate">
          {eyebrow}
        </p>
      )}
      <h1 className="text-2xl md:text-[28px] font-semibold tracking-tight text-[var(--shell-text)]">
        {title}
      </h1>
      {description && (
        <p className="mt-1.5 text-sm text-[var(--shell-text-secondary)] max-w-2xl leading-relaxed">
          {description}
        </p>
      )}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
  </div>
);

/* =========================================================================
   ModuleNav (Horizontal underline tabs)
   ========================================================================= */
export interface ModuleNavItem {
  id: string;
  label: string;
  icon?: string;
  count?: number;
}

export interface ModuleNavProps {
  items: ModuleNavItem[];
  activeId: string;
  onChange: (id: string) => void;
  ariaLabel: string;
  trailing?: React.ReactNode;
  className?: string;
}

export const ModuleNav: React.FC<ModuleNavProps> = ({
  items,
  activeId,
  onChange,
  ariaLabel,
  trailing,
  className = '',
}) => (
  <div className={`flex flex-wrap items-center justify-between gap-3 border-b border-[var(--shell-border)] ${className}`}>
    <nav aria-label={ariaLabel} role="tablist" className="flex items-center gap-5 overflow-x-auto no-scrollbar">
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`shell-focus pb-2.5 inline-flex items-center gap-1.5 text-[13px] font-medium border-b-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              active
                ? 'border-[var(--shell-accent)] text-[var(--shell-text)]'
                : 'border-transparent text-[var(--shell-text-muted)] hover:text-[var(--shell-text)]'
            }`}
          >
            {item.icon && <AppIcon name={item.icon} size={16} />}
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span className="font-mono-tabular text-[11px] opacity-65">{item.count}</span>
            )}
          </button>
        );
      })}
    </nav>
    {trailing && <div className="flex items-center gap-2 pb-2">{trailing}</div>}
  </div>
);

/* =========================================================================
   SearchField
   ========================================================================= */
export interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

export const SearchField: React.FC<SearchFieldProps> = ({
  value,
  onChange,
  placeholder = 'Search…',
  ariaLabel = 'Search',
  className = '',
}) => (
  <div className={`relative ${className}`}>
    <AppIcon
      name="search"
      size={16}
      className="text-[var(--shell-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
    />
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className="shell-focus w-full h-9 pl-8 pr-8 text-[13px] rounded-lg bg-[var(--shell-surface)] border border-[var(--shell-border)] text-[var(--shell-text)] placeholder:text-[var(--shell-text-muted)]"
    />
    {value && (
      <button
        type="button"
        onClick={() => onChange('')}
        aria-label="Clear search"
        className="shell-focus absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] cursor-pointer"
      >
        <AppIcon name="close" size={16} />
      </button>
    )}
  </div>
);

/* =========================================================================
   ViewSwitcher
   ========================================================================= */
export const ViewSwitcher: React.FC<{
  mode: 'grid' | 'table';
  onChange: (mode: 'grid' | 'table') => void;
}> = ({ mode, onChange }) => (
  <div
    role="group"
    aria-label="View layout"
    className="inline-flex items-center p-0.5 rounded-lg bg-[var(--shell-surface-subtle)] border border-[var(--shell-border)] shrink-0"
  >
    <button
      type="button"
      onClick={() => onChange('table')}
      aria-label="Table view"
      aria-pressed={mode === 'table'}
      title="Table view"
      className={`shell-focus h-7 w-7 inline-flex items-center justify-center rounded-md transition-colors cursor-pointer ${
        mode === 'table'
          ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm'
          : 'text-[var(--shell-text-muted)] hover:text-[var(--shell-text)]'
      }`}
    >
      <AppIcon name="view_list" size={16} />
    </button>
    <button
      type="button"
      onClick={() => onChange('grid')}
      aria-label="Grid view"
      aria-pressed={mode === 'grid'}
      title="Grid view"
      className={`shell-focus h-7 w-7 inline-flex items-center justify-center rounded-md transition-colors cursor-pointer ${
        mode === 'grid'
          ? 'bg-[var(--shell-surface)] text-[var(--shell-text)] shadow-sm'
          : 'text-[var(--shell-text-muted)] hover:text-[var(--shell-text)]'
      }`}
    >
      <AppIcon name="grid_view" size={16} />
    </button>
  </div>
);

/* =========================================================================
   EmptyState
   ========================================================================= */
export interface EmptyStateProps {
  icon: string;
  title: string;
  description: string;
  meta?: string;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  meta,
  action,
  secondaryAction,
  className = '',
}) => (
  <div
    className={`rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] px-6 py-14 text-center flex flex-col items-center ${className}`}
  >
    <div className="w-11 h-11 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface-subtle)] flex items-center justify-center text-[var(--shell-text-secondary)] mb-4">
      <AppIcon name={icon} size={20} />
    </div>
    <h2 className="text-base font-semibold text-[var(--shell-text)]">{title}</h2>
    <p className="mt-1.5 text-sm text-[var(--shell-text-secondary)] max-w-md leading-relaxed">
      {description}
    </p>
    {meta && (
      <p className="mt-2.5 text-xs text-[var(--shell-text-muted)] font-medium">{meta}</p>
    )}
    {(action || secondaryAction) && (
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        {secondaryAction}
        {action}
      </div>
    )}
  </div>
);

/* =========================================================================
   StatusNotice
   ========================================================================= */
export const StatusNotice: React.FC<{
  tone: 'info' | 'warning' | 'error' | 'success';
  title?: string;
  children: React.ReactNode;
  className?: string;
}> = ({ tone, title, children, className = '' }) => {
  const iconName =
    tone === 'success'
      ? 'check_circle'
      : tone === 'warning'
      ? 'warning'
      : tone === 'error'
      ? 'error'
      : 'info';

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-lg p-3.5 flex items-start gap-2.5 text-xs leading-relaxed border ${className}`}
      style={{
        backgroundColor: `var(--os-status-${tone}-bg)`,
        color: `var(--os-status-${tone}-text)`,
        borderColor: `var(--os-status-${tone}-border)`,
      }}
    >
      <AppIcon name={iconName} size={16} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold mb-0.5">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
};

/* =========================================================================
   ConfirmDialog (Accessible modal with Escape support)
   ========================================================================= */
export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = false,
  onCancel,
  onConfirm,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="os-confirm-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md rounded-xl border border-[var(--shell-border)] bg-[var(--shell-surface)] p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="os-confirm-title" className="text-base font-semibold text-[var(--shell-text)]">
          {title}
        </h2>
        <p className="mt-2 text-sm text-[var(--shell-text-secondary)] leading-relaxed">
          {description}
        </p>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="shell-focus h-9 px-4 text-xs font-medium rounded-md border border-[var(--shell-border-strong)] text-[var(--shell-text)] hover:bg-[var(--shell-surface-subtle)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`shell-focus h-9 px-4 text-xs font-medium rounded-md cursor-pointer ${
              destructive
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-[var(--shell-accent)] text-[var(--shell-accent-fg)] hover:opacity-90'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

/* =========================================================================
   ToastBar
   ========================================================================= */
export interface ToastMessage {
  id: number;
  tone: 'success' | 'error' | 'info';
  text: string;
}

export const ToastBar: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div
      data-export-ignore="true"
      className="fixed bottom-5 right-5 z-[70] flex flex-col gap-2 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.tone === 'error' ? 'alert' : 'status'}
          className="pointer-events-auto rounded-lg border px-3.5 py-2.5 shadow-lg flex items-start gap-2.5 text-xs leading-snug"
          style={{
            backgroundColor:
              t.tone === 'error'
                ? 'var(--os-status-error-bg)'
                : t.tone === 'success'
                ? 'var(--os-status-success-bg)'
                : 'var(--shell-surface-raised)',
            color:
              t.tone === 'error'
                ? 'var(--os-status-error-text)'
                : t.tone === 'success'
                ? 'var(--os-status-success-text)'
                : 'var(--shell-text)',
            borderColor:
              t.tone === 'error'
                ? 'var(--os-status-error-border)'
                : t.tone === 'success'
                ? 'var(--os-status-success-border)'
                : 'var(--shell-border-strong)',
          }}
        >
          <AppIcon
            name={t.tone === 'error' ? 'error' : t.tone === 'success' ? 'check_circle' : 'info'}
            size={16}
            className="mt-0.5"
          />
          <span className="flex-1 min-w-0">{t.text}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => onDismiss(t.id)}
            className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <AppIcon name="close" size={16} />
          </button>
        </div>
      ))}
    </div>
  );
};
