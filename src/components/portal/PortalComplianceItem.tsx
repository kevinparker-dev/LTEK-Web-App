'use client';

import { AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { PortalBookingButton } from '@/components/portal/PortalBookingButton';
import { ComplianceBadge } from '@/components/shared/Domain';
import { cn } from '@/lib/cn';
import { INSPECTION_TYPE_LABELS } from '@/lib/constants';
import { complianceStatus, duePhrase, shortDate } from '@/lib/format';
import type { ComplianceRecord, ID, InspectionType, Unit } from '@/lib/types';

/** Plain-language explanation of each certification, written for a customer. */
export const INSPECTION_EXPLAINER: Record<InspectionType, string> = {
  dot_annual:
    'Federal DOT annual inspection. Valid 12 months — required before the unit runs interstate.',
  bit: 'California Biennial Inspection of Terminals record. Renewed every 12 months.',
  ninety_day:
    'Roadworthiness inspection required every 90 days on commercial equipment.',
  carb_clean_truck_check:
    'CARB Clean Truck Check emissions compliance. Reported to CARB every 12 months.',
  pm_multipoint: 'Preventive maintenance multipoint service inspection.',
  check_in: 'Walkaround completed when the unit arrives at the shop.',
};

export function PortalComplianceItem({
  unit,
  record,
  fleetId,
  contactId,
  showUnit = true,
  linkUnit = true,
}: {
  unit: Unit;
  record: ComplianceRecord;
  fleetId: ID;
  contactId: ID;
  showUnit?: boolean;
  linkUnit?: boolean;
}) {
  const status = complianceStatus(record.expiresAt);

  return (
    <li
      className={cn(
        'flex flex-col gap-4 border-l-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5',
        status === 'overdue'
          ? 'border-l-red-500 bg-red-50/60'
          : status === 'due_soon'
            ? 'border-l-amber-400 bg-amber-50/40'
            : 'border-l-transparent',
      )}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          {status === 'overdue' ? (
            <AlertTriangle className="size-4 shrink-0 text-red-600" aria-hidden />
          ) : null}
          <p className="font-semibold text-slate-900">
            {INSPECTION_TYPE_LABELS[record.type]}
          </p>
          <ComplianceBadge expiresAt={record.expiresAt} size="sm" />
        </div>

        {showUnit ? (
          linkUnit ? (
            <Link
              href={`/portal/units/${unit.id}`}
              className="mt-1 inline-block text-sm font-medium text-ltek-700 hover:text-ltek-800"
            >
              Unit {unit.unitNumber} · {unit.year} {unit.make} {unit.model}
            </Link>
          ) : (
            <p className="mt-1 text-sm text-slate-600">
              Unit {unit.unitNumber} · {unit.year} {unit.make} {unit.model}
            </p>
          )
        ) : null}

        <p
          className={cn(
            'tabular mt-1 text-sm',
            status === 'overdue'
              ? 'font-semibold text-red-700'
              : status === 'due_soon'
                ? 'font-medium text-amber-800'
                : 'text-slate-500',
          )}
        >
          {status === 'overdue' ? 'Expired' : 'Expires'}{' '}
          {shortDate(record.expiresAt)} · {duePhrase(record.expiresAt)}
        </p>

        <p className="mt-1 max-w-prose text-sm text-slate-500">
          {status === 'overdue'
            ? 'This unit can be placed out of service at roadside until the inspection is completed.'
            : INSPECTION_EXPLAINER[record.type]}
        </p>
      </div>

      <div className="shrink-0 sm:w-52 sm:text-right">
        <PortalBookingButton
          unit={unit}
          type={record.type}
          fleetId={fleetId}
          contactId={contactId}
          fullWidth
        />
      </div>
    </li>
  );
}
