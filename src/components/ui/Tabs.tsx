'use client';

import { cn } from '@/lib/cn';

export interface TabItem {
  id: string;
  label: string;
  /** Optional count shown as a trailing pill. */
  count?: number;
}

export function Tabs({
  tabs,
  active,
  onChange,
  className,
}: {
  tabs: TabItem[];
  active: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  return (
    <div
      className={cn('border-b border-slate-200', className)}
      role="tablist"
      aria-orientation="horizontal"
    >
      <div className="scroll-thin flex gap-1 overflow-x-auto">
        {tabs.map((tab) => {
          const isActive = tab.id === active;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(tab.id)}
              className={cn(
                'flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'border-ltek-600 text-ltek-700'
                  : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700',
              )}
            >
              {tab.label}
              {tab.count !== undefined && tab.count > 0 ? (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-xs tabular',
                    isActive
                      ? 'bg-ltek-50 text-ltek-700'
                      : 'bg-slate-100 text-slate-600',
                  )}
                >
                  {tab.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
