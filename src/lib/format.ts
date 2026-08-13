/**
 * Display formatting and derived-value helpers.
 *
 * Derived values (downtime, SLA, compliance status) are always computed here
 * rather than stored, so they can never drift out of sync with their source.
 */

import {
  differenceInCalendarDays,
  differenceInMinutes,
  format,
  formatDistanceToNowStrict,
  parseISO,
} from 'date-fns';
import { COMPLIANCE_DUE_SOON_DAYS } from './constants';
import type { ComplianceStatus, ISODate, ISODateTime } from './types';

/* ------------------------------------------------------------------ */
/* Numbers & money                                                     */
/* ------------------------------------------------------------------ */

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const usdCompact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function money(value: number): string {
  return usd.format(value);
}

/** Whole-dollar formatting for dashboard tiles and charts. */
export function moneyCompact(value: number): string {
  return usdCompact.format(value);
}

export function number(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

export function miles(value: number): string {
  return `${number(value)} mi`;
}

export function engineHours(value: number): string {
  return `${number(value)} hrs`;
}

export function percent(value: number, digits = 0): string {
  return `${value.toFixed(digits)}%`;
}

/* ------------------------------------------------------------------ */
/* Dates                                                               */
/* ------------------------------------------------------------------ */

export function shortDate(value: ISODate | ISODateTime): string {
  return format(parseISO(value), 'MMM d, yyyy');
}

export function tinyDate(value: ISODate | ISODateTime): string {
  return format(parseISO(value), 'MMM d');
}

export function dateTime(value: ISODateTime): string {
  return format(parseISO(value), 'MMM d, yyyy · h:mm a');
}

export function timeOnly(value: ISODateTime): string {
  return format(parseISO(value), 'h:mm a');
}

export function weekdayDate(value: ISODate | ISODateTime): string {
  return format(parseISO(value), 'EEE, MMM d');
}

/**
 * "3 hours ago", "in 2 days". The suffix comes from date-fns so a future
 * timestamp never renders as though it were in the past.
 */
export function relativeTime(value: ISODateTime): string {
  return formatDistanceToNowStrict(parseISO(value), { addSuffix: true });
}

/** Signed day count against today — negative means in the past. */
export function daysUntil(value: ISODate): number {
  return differenceInCalendarDays(parseISO(value), new Date());
}

/** "in 12 days", "3 days overdue", "today". */
export function duePhrase(value: ISODate): string {
  const days = daysUntil(value);
  if (days === 0) return 'due today';
  if (days > 0) return `in ${days} ${days === 1 ? 'day' : 'days'}`;
  const overdue = Math.abs(days);
  return `${overdue} ${overdue === 1 ? 'day' : 'days'} overdue`;
}

/* ------------------------------------------------------------------ */
/* Durations                                                           */
/* ------------------------------------------------------------------ */

/** Minutes → "1h 24m" / "48m". */
export function duration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/** Minutes → "2d 4h" for long downtime spans. */
export function longDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const days = Math.floor(safe / 1440);
  if (days === 0) return duration(safe);
  const hours = Math.floor((safe % 1440) / 60);
  return hours === 0 ? `${days}d` : `${days}d ${hours}h`;
}

/**
 * Minutes a unit has been down: from check-in until ready, or until now if
 * the job is still open. Returns null when the job hasn't been checked in.
 */
export function downtimeMinutes(
  checkedInAt?: ISODateTime,
  readyAt?: ISODateTime,
  now: Date = new Date(),
): number | null {
  if (!checkedInAt) return null;
  const end = readyAt ? parseISO(readyAt) : now;
  return Math.max(0, differenceInMinutes(end, parseISO(checkedInAt)));
}

/** Elapsed minutes of a diagnostic session, live if not yet completed. */
export function diagnosticMinutes(
  startedAt: ISODateTime,
  completedAt?: ISODateTime,
  now: Date = new Date(),
): number {
  const end = completedAt ? parseISO(completedAt) : now;
  return Math.max(0, differenceInMinutes(end, parseISO(startedAt)));
}

/* ------------------------------------------------------------------ */
/* Derived status                                                      */
/* ------------------------------------------------------------------ */

export function complianceStatus(expiresAt: ISODate): ComplianceStatus {
  const days = daysUntil(expiresAt);
  if (days < 0) return 'overdue';
  if (days <= COMPLIANCE_DUE_SOON_DAYS) return 'due_soon';
  return 'current';
}

/* ------------------------------------------------------------------ */
/* Text                                                                */
/* ------------------------------------------------------------------ */

export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

/** "SPN 3251 · FMI 0" */
export function faultCode(spn: number, fmi: number): string {
  return `SPN ${spn} · FMI ${fmi}`;
}

export function phone(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.length !== 10) return value;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export function vinShort(vin: string): string {
  return vin.length <= 8 ? vin : `…${vin.slice(-8)}`;
}

export function pluralize(count: number, singular: string, plural?: string) {
  return count === 1 ? singular : (plural ?? `${singular}s`);
}
