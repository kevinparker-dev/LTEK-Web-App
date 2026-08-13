'use client';

import { format, isSameDay, parseISO } from 'date-fns';
import { useMemo } from 'react';
import { cn } from '@/lib/cn';
import type { Appointment } from '@/lib/types';
import { isBusinessDay, minutesOpenPerDay, type BusinessHours } from './scheduleUtils';

interface DayCapacity {
  day: Date;
  shopBooked: number;
  shopAvailable: number;
  mobileBooked: number;
  mobileAvailable: number;
  open: boolean;
}

/**
 * Booked hours against available bay hours, per day. Overbooking is the thing
 * a service manager needs to see before it becomes a broken promise.
 */
export function CapacityStrip({
  days,
  appointments,
  hours,
  shopBayCount,
}: {
  days: Date[];
  appointments: Appointment[];
  hours: BusinessHours;
  shopBayCount: number;
}) {
  const capacity = useMemo<DayCapacity[]>(() => {
    const openMinutes = minutesOpenPerDay(hours);

    return days.map((day) => {
      const forDay = appointments.filter(
        (appointment) =>
          isSameDay(parseISO(appointment.scheduledStart), day) &&
          appointment.status !== 'cancelled',
      );
      const open = isBusinessDay(day);

      return {
        day,
        shopBooked: forDay
          .filter((a) => a.location === 'in_shop')
          .reduce((sum, a) => sum + a.estimatedDuration, 0),
        shopAvailable: open ? openMinutes * shopBayCount : 0,
        mobileBooked: forDay
          .filter((a) => a.location === 'mobile')
          .reduce((sum, a) => sum + a.estimatedDuration, 0),
        mobileAvailable: open ? openMinutes : 0,
        open,
      };
    });
  }, [appointments, days, hours, shopBayCount]);

  return (
    <div
      className={cn(
        'grid gap-2',
        days.length === 1
          ? 'grid-cols-1'
          : 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-7',
      )}
    >
      {capacity.map((entry) => {
        const percent =
          entry.shopAvailable === 0
            ? entry.shopBooked > 0
              ? 100
              : 0
            : Math.round((entry.shopBooked / entry.shopAvailable) * 100);
        const over = entry.shopAvailable > 0 && entry.shopBooked > entry.shopAvailable;
        const tight = !over && percent >= 80;

        return (
          <div
            key={entry.day.toISOString()}
            className={cn(
              'rounded-lg px-3 py-2 ring-1',
              !entry.open
                ? 'bg-slate-50 ring-slate-200'
                : over
                  ? 'bg-red-50 ring-red-200'
                  : tight
                    ? 'bg-amber-50 ring-amber-200'
                    : 'bg-white ring-slate-200',
            )}
          >
            <div className="flex items-baseline justify-between gap-2">
              <p className="truncate text-xs font-semibold text-slate-700">
                {format(entry.day, days.length === 1 ? 'EEEE, MMM d' : 'EEE d')}
              </p>
              <p
                className={cn(
                  'tabular text-xs font-semibold',
                  over
                    ? 'text-red-700'
                    : tight
                      ? 'text-amber-700'
                      : 'text-slate-500',
                )}
              >
                {entry.open ? `${percent}%` : 'Closed'}
              </p>
            </div>

            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200">
              <div
                className={cn(
                  'h-full rounded-full',
                  over ? 'bg-red-500' : tight ? 'bg-amber-500' : 'bg-ltek-500',
                )}
                style={{ width: `${Math.min(100, percent)}%` }}
              />
            </div>

            <p className="tabular mt-1.5 text-[11px] text-slate-500">
              {entry.open
                ? `${(entry.shopBooked / 60).toFixed(1)} of ${(
                    entry.shopAvailable / 60
                  ).toFixed(0)} bay hrs`
                : entry.shopBooked + entry.mobileBooked > 0
                  ? 'Booked outside business hours'
                  : 'No work scheduled'}
            </p>
            {entry.mobileBooked > 0 ? (
              <p className="tabular mt-0.5 text-[11px] font-medium text-violet-700">
                Mobile {(entry.mobileBooked / 60).toFixed(1)} of{' '}
                {(entry.mobileAvailable / 60).toFixed(0)} hrs
              </p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
