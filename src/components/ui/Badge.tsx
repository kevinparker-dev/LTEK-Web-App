import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Generic pill. Callers pass the `badge` string from a *_CONFIG map in
 * lib/constants so status colours stay defined in exactly one place.
 */
export function Badge({
  children,
  tone,
  className,
  dot,
  size = 'md',
}: {
  children: ReactNode;
  /** Full Tailwind class string, e.g. `bg-amber-50 text-amber-800 ring-amber-200`. */
  tone?: string;
  className?: string;
  /** Solid colour class for a leading dot, e.g. `bg-amber-500`. */
  dot?: string;
  size?: 'sm' | 'md';
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full font-medium ring-1 ring-inset whitespace-nowrap',
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs',
        tone ?? 'bg-slate-100 text-slate-700 ring-slate-200',
        className,
      )}
    >
      {dot ? (
        <span className={cn('size-1.5 rounded-full', dot)} aria-hidden />
      ) : null}
      {children}
    </span>
  );
}
