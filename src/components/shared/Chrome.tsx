import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function PageHeader({
  title,
  subtitle,
  actions,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 pb-5 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>
      ) : null}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {icon ? (
        <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          {icon}
        </div>
      ) : null}
      <p className="text-sm font-medium text-slate-900">{title}</p>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

/** Dashboard metric tile. */
export function StatTile({
  label,
  value,
  hint,
  icon,
  tone = 'default',
  onClick,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: 'default' | 'warning' | 'danger' | 'success';
  onClick?: () => void;
}) {
  const toneRing =
    tone === 'danger'
      ? 'ring-red-200'
      : tone === 'warning'
        ? 'ring-amber-200'
        : tone === 'success'
          ? 'ring-emerald-200'
          : 'ring-slate-200';

  const toneIcon =
    tone === 'danger'
      ? 'bg-red-50 text-red-600'
      : tone === 'warning'
        ? 'bg-amber-50 text-amber-600'
        : tone === 'success'
          ? 'bg-emerald-50 text-emerald-600'
          : 'bg-ltek-50 text-ltek-600';

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      {...(onClick ? { onClick, type: 'button' as const } : {})}
      className={cn(
        'flex w-full items-start gap-3 rounded-xl bg-white p-4 text-left ring-1 shadow-sm transition-shadow',
        toneRing,
        onClick && 'hover:shadow-md',
      )}
    >
      {icon ? (
        <div
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-lg',
            toneIcon,
          )}
        >
          {icon}
        </div>
      ) : null}
      <div className="min-w-0">
        <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
          {label}
        </p>
        <p className="tabular mt-1 text-xl font-semibold text-slate-900">
          {value}
        </p>
        {hint ? (
          <p className="mt-0.5 truncate text-xs text-slate-500">{hint}</p>
        ) : null}
      </div>
    </Wrapper>
  );
}

export function Avatar({
  initials,
  size = 'md',
  className,
}: {
  initials: string;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-ltek-100 font-semibold text-ltek-800',
        size === 'xs' && 'size-5 text-[10px]',
        size === 'sm' && 'size-6 text-[11px]',
        size === 'md' && 'size-8 text-xs',
        className,
      )}
      title={initials}
    >
      {initials}
    </span>
  );
}

/** Label/value row used across detail panels. */
export function DetailRow({
  label,
  value,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex items-baseline justify-between gap-4 py-1.5',
        className,
      )}
    >
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="text-right text-sm font-medium text-slate-900">{value}</dd>
    </div>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h4 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
      {children}
    </h4>
  );
}
