'use client';

import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tone = 'default' | 'success' | 'warning' | 'danger';

const TONE_ICON: Record<Tone, string> = {
  default: 'bg-ltek-50 text-ltek-600 ring-ltek-100',
  success: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
  warning: 'bg-amber-50 text-amber-600 ring-amber-100',
  danger: 'bg-red-50 text-red-600 ring-red-100',
};

const TONE_STROKE: Record<Tone, string> = {
  default: 'var(--color-ltek-500)',
  success: 'var(--color-emerald-500)',
  warning: 'var(--color-amber-500)',
  danger: 'var(--color-red-500)',
};

export interface MetricDelta {
  /** Percentage change against the comparison window. */
  value: number | null;
  /** e.g. "vs previous 30 days". */
  label?: string;
  /** False for metrics where a fall is the good outcome, like downtime. */
  goodWhenUp?: boolean;
}

export interface MetricTarget {
  value: number;
  max: number;
  label?: string;
}

export interface MetricCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: Tone;
  delta?: MetricDelta;
  /** Trailing values, oldest first, drawn as a sparkline. */
  series?: number[];
  target?: MetricTarget;
  onClick?: () => void;
}

export function MetricCard({
  label,
  value,
  hint,
  icon,
  tone = 'default',
  delta,
  series,
  target,
  onClick,
}: MetricCardProps) {
  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      {...(onClick ? { onClick, type: 'button' as const } : {})}
      className={cn(
        'group relative flex w-full flex-col overflow-hidden rounded-xl bg-white p-4 text-left ring-1 ring-slate-200 shadow-sm transition-all',
        onClick && 'hover:-translate-y-0.5 hover:shadow-md hover:ring-slate-300',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            {label}
          </p>
          <p className="tabular mt-1.5 text-2xl leading-none font-semibold text-slate-900">
            {value}
          </p>
        </div>

        {icon ? (
          <span
            className={cn(
              'flex size-9 shrink-0 items-center justify-center rounded-lg ring-1',
              TONE_ICON[tone],
            )}
          >
            {icon}
          </span>
        ) : null}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
        {delta ? <DeltaChip {...delta} /> : null}
        {hint ? (
          <span className="truncate text-xs text-slate-500">{hint}</span>
        ) : null}
      </div>

      {target ? (
        <div className="mt-3">
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className={cn(
                'h-full rounded-full transition-[width]',
                tone === 'danger'
                  ? 'bg-red-500'
                  : tone === 'warning'
                    ? 'bg-amber-500'
                    : tone === 'success'
                      ? 'bg-emerald-500'
                      : 'bg-ltek-500',
              )}
              style={{
                width: `${Math.min(100, Math.max(0, (target.value / Math.max(target.max, 1)) * 100))}%`,
              }}
            />
          </div>
          {target.label ? (
            <p className="mt-1 text-[11px] text-slate-400">{target.label}</p>
          ) : null}
        </div>
      ) : null}

      {series && series.length > 1 ? (
        <Sparkline values={series} stroke={TONE_STROKE[tone]} />
      ) : null}
    </Wrapper>
  );
}

/* ------------------------------------------------------------------ */

function DeltaChip({ value, label, goodWhenUp = true }: MetricDelta) {
  if (value === null) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-500">
        <Minus className="size-3" />
        new
      </span>
    );
  }

  const flat = Math.abs(value) < 0.05;
  const rising = value > 0;
  const good = flat ? null : rising === goodWhenUp;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-semibold',
        good === null
          ? 'bg-slate-100 text-slate-600'
          : good
            ? 'bg-emerald-50 text-emerald-700'
            : 'bg-red-50 text-red-700',
      )}
      title={label}
    >
      {flat ? (
        <Minus className="size-3" />
      ) : rising ? (
        <TrendingUp className="size-3" />
      ) : (
        <TrendingDown className="size-3" />
      )}
      {flat ? 'flat' : `${rising ? '+' : ''}${value.toFixed(1)}%`}
    </span>
  );
}

/**
 * Dependency-free sparkline. Recharts is overkill for an 8-point trend and
 * would cost a chart container per tile.
 */
function Sparkline({ values, stroke }: { values: number[]; stroke: string }) {
  const gradientId = useId();
  const width = 100;
  const height = 28;

  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;

  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * width;
    const y = height - ((value - min) / span) * (height - 4) - 2;
    return [x, y] as const;
  });

  const line = points
    .map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`)
    .join(' ');
  const area = `${line} L${width},${height} L0,${height} Z`;
  const last = points[points.length - 1]!;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="mt-3 h-7 w-full"
      aria-hidden
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path
        d={line}
        fill="none"
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={last[0]} cy={last[1]} r="2" fill={stroke} />
    </svg>
  );
}
