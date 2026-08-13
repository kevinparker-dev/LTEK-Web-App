'use client';

/**
 * Layout maths and local vocabulary for the shop schedule.
 *
 * Bay lanes run down the page and time runs across it, so every helper here
 * converts an appointment into an offset in minutes from the start of the
 * business day and back again.
 */

import type {
  Appointment,
  AppointmentStatus,
  ServiceType,
} from '@/lib/types';

/* ------------------------------------------------------------------ */
/* Business hours                                                      */
/* ------------------------------------------------------------------ */

export interface BusinessHours {
  /** Decimal hour the shop opens, e.g. 8 for 8:00am. */
  startHour: number;
  /** Decimal hour the shop closes, e.g. 17 for 5:00pm. */
  endHour: number;
}

export const DEFAULT_HOURS: BusinessHours = { startHour: 8, endHour: 17 };

/** Reads "Mon–Fri 8:00am – 5:00pm" off `settings.hours`. */
export function parseBusinessHours(hours: string): BusinessHours {
  const matches = [...hours.matchAll(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/gi)];
  if (matches.length < 2) return DEFAULT_HOURS;

  const toDecimal = (match: RegExpMatchArray): number => {
    let hour = Number(match[1]);
    const minutes = match[2] ? Number(match[2]) : 0;
    const meridiem = match[3].toLowerCase();
    if (meridiem === 'pm' && hour !== 12) hour += 12;
    if (meridiem === 'am' && hour === 12) hour = 0;
    return hour + minutes / 60;
  };

  const startHour = toDecimal(matches[0]);
  const endHour = toDecimal(matches[1]);
  if (!Number.isFinite(startHour) || !Number.isFinite(endHour)) {
    return DEFAULT_HOURS;
  }
  return endHour > startHour ? { startHour, endHour } : DEFAULT_HOURS;
}

/** Whole hours along the axis: 8, 9, 10 … up to the last one before close. */
export function hourSlots(hours: BusinessHours): number[] {
  const slots: number[] = [];
  for (let h = Math.floor(hours.startHour); h < Math.ceil(hours.endHour); h += 1) {
    slots.push(h);
  }
  return slots;
}

/** Half-hour starts inside the business day, as "HH:mm" strings. */
export function halfHourSlots(hours: BusinessHours): string[] {
  const slots: string[] = [];
  for (
    let minutes = Math.round(hours.startHour * 60);
    minutes < Math.round(hours.endHour * 60);
    minutes += 30
  ) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    slots.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
  }
  return slots;
}

export function minutesOpenPerDay(hours: BusinessHours): number {
  return Math.round((hours.endHour - hours.startHour) * 60);
}

/** 8 → "8a", 12 → "12p", 13 → "1p". */
export function formatHourShort(hour: number): string {
  const h = Math.floor(hour);
  const suffix = h >= 12 ? 'p' : 'a';
  const display = h % 12 === 0 ? 12 : h % 12;
  return `${display}${suffix}`;
}

/** "8:00 AM" — used on the day view axis and in time pickers. */
export function formatClock(value: string): string {
  const [rawHour, rawMinute] = value.split(':');
  const hour = Number(rawHour);
  const minute = Number(rawMinute);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display}:${String(minute).padStart(2, '0')} ${suffix}`;
}

/** Mon–Fri. The shop is closed at the weekend, so capacity there is zero. */
export function isBusinessDay(date: Date): boolean {
  const day = date.getDay();
  return day >= 1 && day <= 5;
}

/** Minutes from the start of the business day, clamped into the window. */
export function offsetMinutes(start: Date, hours: BusinessHours): number {
  return start.getHours() * 60 + start.getMinutes() - hours.startHour * 60;
}

/* ------------------------------------------------------------------ */
/* Overlap packing                                                     */
/* ------------------------------------------------------------------ */

/**
 * Assigns each item to the first sub-row of its lane where it does not
 * overlap what is already there, so double-booked bays stack rather than
 * hide each other.
 */
export function packRows<T>(
  items: T[],
  startOf: (item: T) => number,
  endOf: (item: T) => number,
): { rows: number[]; rowCount: number } {
  const rows = new Array<number>(items.length).fill(0);
  const rowEnds: number[] = [];

  items
    .map((_, index) => index)
    .sort((a, b) => startOf(items[a]) - startOf(items[b]))
    .forEach((index) => {
      const item = items[index];
      const free = rowEnds.findIndex((end) => end <= startOf(item));
      if (free === -1) {
        rowEnds.push(endOf(item));
        rows[index] = rowEnds.length - 1;
      } else {
        rowEnds[free] = endOf(item);
        rows[index] = free;
      }
    });

  return { rows, rowCount: Math.max(1, rowEnds.length) };
}

/* ------------------------------------------------------------------ */
/* Colour                                                              */
/* ------------------------------------------------------------------ */

export interface ServiceTone {
  /** Full Tailwind class string for the appointment block. */
  block: string;
  /** Solid colour for the leading accent bar and legend dot. */
  accent: string;
}

export const SERVICE_TONE: Record<ServiceType, ServiceTone> = {
  diagnostics: {
    block: 'bg-ltek-50 text-ltek-900 ring-ltek-200 hover:bg-ltek-100',
    accent: 'bg-ltek-500',
  },
  engine: {
    block: 'bg-orange-50 text-orange-900 ring-orange-200 hover:bg-orange-100',
    accent: 'bg-orange-500',
  },
  aftertreatment: {
    block: 'bg-amber-50 text-amber-900 ring-amber-200 hover:bg-amber-100',
    accent: 'bg-amber-500',
  },
  brakes: {
    block: 'bg-red-50 text-red-900 ring-red-200 hover:bg-red-100',
    accent: 'bg-red-500',
  },
  electrical: {
    block: 'bg-blue-50 text-blue-900 ring-blue-200 hover:bg-blue-100',
    accent: 'bg-blue-500',
  },
  hvac: {
    block: 'bg-cyan-50 text-cyan-900 ring-cyan-200 hover:bg-cyan-100',
    accent: 'bg-cyan-500',
  },
  transmission: {
    block: 'bg-indigo-50 text-indigo-900 ring-indigo-200 hover:bg-indigo-100',
    accent: 'bg-indigo-500',
  },
  suspension: {
    block: 'bg-stone-100 text-stone-800 ring-stone-300 hover:bg-stone-200',
    accent: 'bg-stone-500',
  },
  inspection: {
    block: 'bg-emerald-50 text-emerald-900 ring-emerald-200 hover:bg-emerald-100',
    accent: 'bg-emerald-500',
  },
  pm_service: {
    block: 'bg-green-50 text-green-900 ring-green-200 hover:bg-green-100',
    accent: 'bg-green-600',
  },
  def_system: {
    block: 'bg-sky-50 text-sky-900 ring-sky-200 hover:bg-sky-100',
    accent: 'bg-sky-500',
  },
  mobile_repair: {
    block: 'bg-violet-50 text-violet-900 ring-violet-300 hover:bg-violet-100',
    accent: 'bg-violet-500',
  },
};

/** Mobile work always reads violet, whatever the underlying service is. */
export const MOBILE_TONE: ServiceTone = SERVICE_TONE.mobile_repair;

/**
 * The service that best describes the visit. Almost every job carries
 * "diagnostics", so the more specific type wins when there is one.
 */
export function primaryService(types: ServiceType[]): ServiceType {
  if (types.length === 0) return 'diagnostics';
  return types.find((type) => type !== 'diagnostics') ?? types[0];
}

export function toneFor(appointment: Appointment): ServiceTone {
  if (appointment.location === 'mobile') return MOBILE_TONE;
  return SERVICE_TONE[primaryService(appointment.serviceTypes)];
}

/* ------------------------------------------------------------------ */
/* Appointment vocabulary                                              */
/* ------------------------------------------------------------------ */

export const APPOINTMENT_STATUS_CONFIG: Record<
  AppointmentStatus,
  { label: string; badge: string; dot: string }
> = {
  requested: {
    label: 'Requested',
    badge: 'bg-amber-50 text-amber-800 ring-amber-200',
    dot: 'bg-amber-500',
  },
  confirmed: {
    label: 'Confirmed',
    badge: 'bg-ltek-50 text-ltek-700 ring-ltek-200',
    dot: 'bg-ltek-500',
  },
  checked_in: {
    label: 'Checked In',
    badge: 'bg-blue-50 text-blue-700 ring-blue-200',
    dot: 'bg-blue-500',
  },
  no_show: {
    label: 'No Show',
    badge: 'bg-red-50 text-red-700 ring-red-200',
    dot: 'bg-red-500',
  },
  cancelled: {
    label: 'Cancelled',
    badge: 'bg-slate-100 text-slate-500 ring-slate-200',
    dot: 'bg-slate-300',
  },
};

export const APPOINTMENT_SOURCE_LABELS: Record<Appointment['source'], string> = {
  online: 'Booked online',
  phone: 'Booked by phone',
  walk_in: 'Walk-in',
};
