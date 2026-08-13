'use client';

import { AlertTriangle, ChevronDown, ChevronRight } from 'lucide-react';
import { ComplianceBadge } from '@/components/shared/Domain';
import { Td, Th } from '@/components/ui/Table';
import { cn } from '@/lib/cn';
import {
  COMPLIANCE_STATUS_CONFIG,
  INSPECTION_TYPE_LABELS,
  INSPECTION_TYPE_SHORT,
  UNIT_TYPE_LABELS,
} from '@/lib/constants';
import { duePhrase, percent, shortDate } from '@/lib/format';
import type {
  ComplianceRecord,
  ComplianceStatus,
  Fleet,
  ID,
  InspectionType,
  Unit,
} from '@/lib/types';

/* ------------------------------------------------------------------ */
/* Shapes                                                              */
/* ------------------------------------------------------------------ */

export interface MatrixCell {
  type: InspectionType;
  /** Absent when the inspection does not apply — trailers have no BIT or CARB. */
  record?: ComplianceRecord;
  status?: ComplianceStatus;
  /** Days until expiry; negative once overdue. */
  days?: number;
}

export interface MatrixRow {
  unit: Unit;
  cells: MatrixCell[];
  /** Lowest day count across the visible cells — drives urgency sorting. */
  worstDays: number;
  overdue: number;
  dueSoon: number;
}

export interface MatrixGroup {
  fleet: Fleet;
  rows: MatrixRow[];
  overdue: number;
  dueSoon: number;
  /** Health across every tracked record for this fleet, not just visible ones. */
  health: number;
}

export interface CellSelection {
  unit: Unit;
  fleet: Fleet;
  record: ComplianceRecord;
}

/* ------------------------------------------------------------------ */
/* Matrix                                                              */
/* ------------------------------------------------------------------ */

export function ComplianceMatrix({
  groups,
  types,
  collapsed,
  onToggleFleet,
  onSelectCell,
}: {
  groups: MatrixGroup[];
  types: InspectionType[];
  collapsed: ReadonlySet<ID>;
  onToggleFleet: (fleetId: ID) => void;
  onSelectCell: (selection: CellSelection) => void;
}) {
  return (
    <div className="scroll-thin w-full overflow-x-auto">
      <table className="w-full min-w-[860px] border-collapse text-sm">
        <thead>
          <tr>
            <Th className="w-64">Unit</Th>
            {types.map((type) => (
              <Th key={type} align="center" className="w-40">
                <span title={INSPECTION_TYPE_LABELS[type]}>
                  {INSPECTION_TYPE_SHORT[type]}
                </span>
              </Th>
            ))}
          </tr>
        </thead>

        {groups.map((group) => {
          const open = !collapsed.has(group.fleet.id);
          return (
            <tbody key={group.fleet.id}>
              <tr className="bg-slate-50/80">
                <td colSpan={types.length + 1} className="border-b border-slate-200 p-0">
                  <button
                    type="button"
                    onClick={() => onToggleFleet(group.fleet.id)}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-slate-100"
                    aria-expanded={open}
                  >
                    {open ? (
                      <ChevronDown className="size-4 shrink-0 text-slate-400" />
                    ) : (
                      <ChevronRight className="size-4 shrink-0 text-slate-400" />
                    )}
                    <span className="min-w-0 flex-1 truncate font-semibold text-slate-900">
                      {group.fleet.name}
                    </span>

                    <span className="hidden shrink-0 items-center gap-2 text-xs sm:flex">
                      {group.overdue > 0 ? (
                        <span className="tabular inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 font-semibold text-red-700">
                          <AlertTriangle className="size-3" aria-hidden />
                          {group.overdue} overdue
                        </span>
                      ) : null}
                      {group.dueSoon > 0 ? (
                        <span className="tabular rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                          {group.dueSoon} due soon
                        </span>
                      ) : null}
                    </span>

                    <span className="flex shrink-0 items-center gap-2">
                      <HealthBar value={group.health} />
                      <span
                        className={cn(
                          'tabular w-11 text-right text-xs font-semibold',
                          healthText(group.health),
                        )}
                      >
                        {percent(group.health)}
                      </span>
                    </span>

                    <span className="tabular hidden w-16 shrink-0 text-right text-xs text-slate-500 md:block">
                      {group.rows.length} shown
                    </span>
                  </button>
                </td>
              </tr>

              {open
                ? group.rows.map((row) => (
                    <tr
                      key={row.unit.id}
                      className={cn(
                        'transition-colors',
                        row.overdue > 0
                          ? 'bg-red-50/70 hover:bg-red-50'
                          : row.dueSoon > 0
                            ? 'bg-amber-50/40 hover:bg-amber-50/70'
                            : 'hover:bg-slate-50',
                      )}
                    >
                      <Td
                        className={cn(
                          'px-4 py-2',
                          row.overdue > 0 && 'border-l-4 border-l-red-500',
                          row.overdue === 0 &&
                            row.dueSoon > 0 &&
                            'border-l-4 border-l-amber-400',
                          row.overdue === 0 &&
                            row.dueSoon === 0 &&
                            'border-l-4 border-l-transparent',
                        )}
                      >
                        <div className="flex items-center gap-2">
                          {row.overdue > 0 ? (
                            <AlertTriangle
                              className="size-4 shrink-0 text-red-600"
                              aria-hidden
                            />
                          ) : null}
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900">
                              Unit {row.unit.unitNumber}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {row.unit.year} {row.unit.make} {row.unit.model} ·{' '}
                              {UNIT_TYPE_LABELS[row.unit.type]}
                            </p>
                          </div>
                        </div>
                        {row.overdue > 0 ? (
                          <p className="mt-0.5 text-xs font-semibold text-red-700">
                            {row.overdue === 1
                              ? '1 inspection expired'
                              : `${row.overdue} inspections expired`}
                            {' · out-of-service risk'}
                          </p>
                        ) : null}
                      </Td>

                      {row.cells.map((cell) => (
                        <Td key={cell.type} align="center" className="px-2 py-2">
                          <MatrixCellButton
                            cell={cell}
                            onClick={
                              cell.record
                                ? () =>
                                    onSelectCell({
                                      unit: row.unit,
                                      fleet: group.fleet,
                                      record: cell.record!,
                                    })
                                : undefined
                            }
                          />
                        </Td>
                      ))}
                    </tr>
                  ))
                : null}
            </tbody>
          );
        })}
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function MatrixCellButton({
  cell,
  onClick,
}: {
  cell: MatrixCell;
  onClick?: () => void;
}) {
  if (!cell.record || !cell.status) {
    return (
      <span
        className="block text-sm text-slate-300"
        title={`${INSPECTION_TYPE_LABELS[cell.type]} does not apply to this unit`}
      >
        —
      </span>
    );
  }

  const config = COMPLIANCE_STATUS_CONFIG[cell.status];

  return (
    <button
      type="button"
      onClick={onClick}
      title={`${INSPECTION_TYPE_LABELS[cell.type]} — ${config.label}`}
      className={cn(
        'w-full rounded-lg px-2 py-1.5 ring-1 ring-inset transition-colors',
        cell.status === 'overdue' &&
          'bg-red-100/80 ring-red-300 hover:bg-red-200/70',
        cell.status === 'due_soon' &&
          'bg-amber-50 ring-amber-200 hover:bg-amber-100',
        cell.status === 'current' &&
          'bg-white ring-slate-200 hover:bg-slate-50',
      )}
    >
      <span
        className={cn(
          'tabular block text-xs font-semibold',
          cell.status === 'overdue'
            ? 'text-red-800'
            : cell.status === 'due_soon'
              ? 'text-amber-900'
              : 'text-slate-700',
        )}
      >
        {shortDate(cell.record.expiresAt)}
      </span>
      <span className="mt-1 flex justify-center">
        <ComplianceBadge expiresAt={cell.record.expiresAt} size="sm" />
      </span>
      <span
        className={cn(
          'mt-0.5 block text-[11px]',
          cell.status === 'overdue'
            ? 'font-semibold text-red-700'
            : 'text-slate-500',
        )}
      >
        {duePhrase(cell.record.expiresAt)}
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ */

export function HealthBar({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'block h-1.5 w-16 overflow-hidden rounded-full bg-slate-200',
        className,
      )}
      role="img"
      aria-label={`Compliance health ${percent(value)}`}
    >
      <span
        className={cn(
          'block h-full rounded-full',
          value >= 95
            ? 'bg-emerald-500'
            : value >= 80
              ? 'bg-amber-500'
              : 'bg-red-500',
        )}
        style={{ width: `${Math.max(2, Math.min(100, value))}%` }}
      />
    </span>
  );
}

export function healthText(value: number): string {
  if (value >= 95) return 'text-emerald-700';
  if (value >= 80) return 'text-amber-700';
  return 'text-red-700';
}
