'use client';

import { MessageSquare } from 'lucide-react';
import { cn } from '@/lib/cn';
import { INSPECTION_TYPE_LABELS } from '@/lib/constants';
import { duePhrase, phone, shortDate } from '@/lib/format';
import type { ComplianceRecord, ISODateTime, Unit } from '@/lib/types';

/** LTEK's published number, used in every customer-facing message. */
export const LTEK_PHONE = '6198480459';

/** The next weekday slot LTEK would offer, at 8:00am. */
export function nextInspectionSlot(daysOut = 2): ISODateTime {
  const date = new Date();
  date.setDate(date.getDate() + daysOut);
  while (date.getDay() === 0 || date.getDay() === 6) {
    date.setDate(date.getDate() + 1);
  }
  date.setHours(8, 0, 0, 0);
  return date.toISOString();
}

/** Reminder for a single expiring inspection. */
export function reminderMessage(unit: Unit, record: ComplianceRecord): string {
  const label = INSPECTION_TYPE_LABELS[record.type];
  const phrase = duePhrase(record.expiresAt);
  const expired = phrase.includes('overdue');

  return expired
    ? `LTEK Diagnostics: Unit ${unit.unitNumber} (${unit.year} ${unit.make}) — ${label} expired ${shortDate(
        record.expiresAt,
      )}, ${phrase}. Running this unit risks an out-of-service order at roadside. Reply BOOK or call ${phone(
        LTEK_PHONE,
      )} and we will get it inspected.`
    : `LTEK Diagnostics: Unit ${unit.unitNumber} (${unit.year} ${unit.make}) — ${label} expires ${shortDate(
        record.expiresAt,
      )}, ${phrase}. Reply BOOK or call ${phone(LTEK_PHONE)} to reserve a slot before it lapses.`;
}

/** One consolidated reminder covering every overdue item on a fleet. */
export function bulkReminderMessage(
  fleetName: string,
  items: { unit: Unit; record: ComplianceRecord }[],
): string {
  const list = items
    .slice(0, 4)
    .map(
      (item) =>
        `Unit ${item.unit.unitNumber} ${INSPECTION_TYPE_LABELS[item.record.type]} (${duePhrase(
          item.record.expiresAt,
        )})`,
    )
    .join('; ');
  const more = items.length > 4 ? ` and ${items.length - 4} more` : '';

  return `LTEK Diagnostics: ${fleetName} has ${items.length} ${
    items.length === 1 ? 'inspection' : 'inspections'
  } out of compliance — ${list}${more}. These units are at risk of an out-of-service order. Reply BOOK or call ${phone(
    LTEK_PHONE,
  )} and we will schedule them together.`;
}

/** Read-only preview of the message that would leave the shop. */
export function ReminderPreview({
  body,
  channel,
  recipient,
  className,
}: {
  body: string;
  channel: 'sms' | 'email';
  recipient?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200 ring-inset',
        className,
      )}
    >
      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-500">
        <MessageSquare className="size-3.5" aria-hidden />
        {channel === 'sms' ? 'SMS' : 'Email'}
        {recipient ? <span className="truncate">· {recipient}</span> : null}
      </div>
      <p className="text-sm leading-relaxed text-slate-700">{body}</p>
    </div>
  );
}
