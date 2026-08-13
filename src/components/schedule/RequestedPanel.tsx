'use client';

import { format, parseISO } from 'date-fns';
import { CalendarCheck, MapPin } from 'lucide-react';
import { EmptyState } from '@/components/shared/Chrome';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { SERVICE_TYPE_LABELS } from '@/lib/constants';
import { duration } from '@/lib/format';
import type { Appointment, Fleet, ID, Unit } from '@/lib/types';
import { APPOINTMENT_SOURCE_LABELS, primaryService } from './scheduleUtils';

/** Online and phone requests that nobody has confirmed a bay for yet. */
export function RequestedPanel({
  appointments,
  units,
  fleets,
  onSelect,
  onGoToDay,
}: {
  appointments: Appointment[];
  units: Map<ID, Unit>;
  fleets: Map<ID, Fleet>;
  onSelect: (appointment: Appointment) => void;
  onGoToDay: (day: Date) => void;
}) {
  return (
    <Card>
      <CardHeader
        title="Requested — needs confirmation"
        subtitle="Nobody has committed a bay or a tech to these yet"
        icon={<CalendarCheck className="size-4" />}
        action={
          appointments.length > 0 ? (
            <span className="tabular rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
              {appointments.length}
            </span>
          ) : null
        }
      />
      {appointments.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck className="size-5" />}
          title="Every request is confirmed"
          description="New online bookings land here until someone assigns a bay."
        />
      ) : (
        <ul className="divide-y divide-slate-100">
          {appointments.map((appointment) => {
            const unit = units.get(appointment.unitId);
            const fleet = fleets.get(appointment.fleetId);
            const start = parseISO(appointment.scheduledStart);
            return (
              <li key={appointment.id} className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => onSelect(appointment)}
                  className="w-full text-left"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      Unit {unit?.unitNumber ?? '—'}
                      {appointment.location === 'mobile' ? (
                        <MapPin
                          className="ml-1 inline size-3.5 align-[-2px] text-violet-600"
                          aria-hidden
                        />
                      ) : null}
                    </p>
                    <p className="tabular shrink-0 text-xs text-slate-500">
                      {format(start, 'MMM d · h:mm a')}
                    </p>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {fleet?.name ?? '—'}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <Badge tone="bg-amber-50 text-amber-800 ring-amber-200" size="sm">
                      {SERVICE_TYPE_LABELS[primaryService(appointment.serviceTypes)]}
                    </Badge>
                    <span className="tabular text-xs text-slate-400">
                      {duration(appointment.estimatedDuration)} ·{' '}
                      {APPOINTMENT_SOURCE_LABELS[appointment.source]}
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onGoToDay(start)}
                  className="mt-1.5 text-xs font-medium text-ltek-700 hover:text-ltek-800"
                >
                  Show on the calendar
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
