'use client';

import { format, isSameDay, parseISO } from 'date-fns';
import { MapPin, Plus } from 'lucide-react';
import { useMemo } from 'react';
import { cn } from '@/lib/cn';
import { SERVICE_TYPE_LABELS } from '@/lib/constants';
import type { Appointment, Fleet, ID, Unit } from '@/lib/types';
import {
  formatHourShort,
  hourSlots,
  isBusinessDay,
  minutesOpenPerDay,
  offsetMinutes,
  packRows,
  primaryService,
  toneFor,
  type BusinessHours,
} from './scheduleUtils';

export interface ScheduleLane {
  id: ID;
  name: string;
  kind: 'shop' | 'mobile' | 'unassigned';
}

const LABEL_WIDTH = 152;

interface PlacedBlock {
  appointment: Appointment;
  left: number;
  width: number;
  row: number;
}

/**
 * Bay-by-time board. Lanes are resources, the horizontal axis is the business
 * day, and every empty hour is a button that starts a new appointment.
 */
export function ScheduleGrid({
  days,
  lanes,
  appointments,
  hours,
  hourWidth,
  rowHeight,
  units,
  fleets,
  onSelectAppointment,
  onSelectSlot,
}: {
  days: Date[];
  lanes: ScheduleLane[];
  appointments: Appointment[];
  hours: BusinessHours;
  hourWidth: number;
  rowHeight: number;
  units: Map<ID, Unit>;
  fleets: Map<ID, Fleet>;
  onSelectAppointment: (appointment: Appointment) => void;
  onSelectSlot: (laneId: ID, start: Date) => void;
}) {
  const slots = useMemo(() => hourSlots(hours), [hours]);
  const windowMinutes = minutesOpenPerDay(hours);
  const dayWidth = slots.length * hourWidth;
  const compact = days.length > 1;

  const byLane = useMemo(() => {
    const map = new Map<ID, PlacedBlock[]>();
    lanes.forEach((lane) => map.set(lane.id, []));

    appointments.forEach((appointment) => {
      const start = parseISO(appointment.scheduledStart);
      const dayIndex = days.findIndex((day) => isSameDay(day, start));
      if (dayIndex === -1) return;

      const laneId =
        appointment.location === 'mobile'
          ? 'bay-mobile'
          : (appointment.bayId ?? 'unassigned');
      const bucket = map.get(laneId);
      if (!bucket) return;

      const rawOffset = offsetMinutes(start, hours);
      const clampedOffset = Math.max(0, Math.min(rawOffset, windowMinutes - 15));
      const overflowBefore = clampedOffset - rawOffset;
      const visibleMinutes = Math.max(
        20,
        Math.min(
          appointment.estimatedDuration - overflowBefore,
          windowMinutes - clampedOffset,
        ),
      );

      bucket.push({
        appointment,
        left: dayIndex * dayWidth + (clampedOffset / 60) * hourWidth,
        width: Math.max(28, (visibleMinutes / 60) * hourWidth - 3),
        row: 0,
      });
    });

    map.forEach((blocks) => {
      const { rows } = packRows(
        blocks,
        (block) => block.left,
        (block) => block.left + block.width,
      );
      blocks.forEach((block, index) => {
        block.row = rows[index];
      });
    });

    return map;
  }, [appointments, days, dayWidth, hourWidth, hours, lanes, windowMinutes]);

  return (
    <div className="scroll-thin overflow-x-auto">
      <div style={{ width: LABEL_WIDTH + days.length * dayWidth }}>
        {/* Axis ---------------------------------------------------- */}
        <div className="flex border-b border-slate-200 bg-white">
          <div
            className="sticky left-0 z-20 shrink-0 border-r border-slate-200 bg-white px-3 py-2 text-xs font-semibold tracking-wide text-slate-500 uppercase"
            style={{ width: LABEL_WIDTH }}
          >
            Bay
          </div>
          {days.map((day) => (
            <div
              key={day.toISOString()}
              className="shrink-0 border-l border-slate-200"
              style={{ width: dayWidth }}
            >
              {compact ? (
                <div
                  className={cn(
                    'truncate px-2 pt-1.5 text-xs font-semibold',
                    isBusinessDay(day) ? 'text-slate-700' : 'text-slate-400',
                  )}
                >
                  {format(day, 'EEE d')}
                  {isBusinessDay(day) ? '' : ' · closed'}
                </div>
              ) : null}
              <div className="flex">
                {slots.map((hour) => (
                  <div
                    key={hour}
                    className="shrink-0 border-l border-slate-100 px-1.5 py-1 text-[11px] text-slate-400 first:border-l-0"
                    style={{ width: hourWidth }}
                  >
                    {formatHourShort(hour)}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Lanes --------------------------------------------------- */}
        {lanes.map((lane) => {
          const blocks = byLane.get(lane.id) ?? [];
          const rowCount = Math.max(
            1,
            ...blocks.map((block) => block.row + 1),
          );
          const laneHeight = rowCount * rowHeight + 8;

          return (
            <div
              key={lane.id}
              className="flex border-b border-slate-200 last:border-b-0"
            >
              <div
                className={cn(
                  'sticky left-0 z-20 shrink-0 border-r border-slate-200 px-3 py-2',
                  lane.kind === 'mobile' ? 'bg-violet-50/70' : 'bg-white',
                )}
                style={{ width: LABEL_WIDTH }}
              >
                <p
                  className={cn(
                    'truncate text-sm font-medium',
                    lane.kind === 'mobile'
                      ? 'text-violet-800'
                      : lane.kind === 'unassigned'
                        ? 'text-slate-500'
                        : 'text-slate-800',
                  )}
                >
                  {lane.kind === 'mobile' ? (
                    <MapPin className="mr-1 inline size-3.5 align-[-2px]" />
                  ) : null}
                  {lane.name}
                </p>
                <p className="tabular mt-0.5 text-xs text-slate-400">
                  {blocks.length === 0
                    ? 'Open'
                    : `${blocks.length} booked`}
                </p>
              </div>

              <div
                className="relative shrink-0"
                style={{
                  width: days.length * dayWidth,
                  height: laneHeight,
                }}
              >
                {/* Clickable empty slots, behind the blocks. */}
                <div className="absolute inset-0 flex">
                  {days.map((day) =>
                    slots.map((hour) => {
                      const open = isBusinessDay(day);
                      const start = new Date(day);
                      start.setHours(hour, 0, 0, 0);
                      return open && lane.kind !== 'unassigned' ? (
                        <button
                          key={`${day.toISOString()}-${hour}`}
                          type="button"
                          onClick={() => onSelectSlot(lane.id, start)}
                          title={`Book ${lane.name} at ${formatHourShort(hour)}`}
                          className="group shrink-0 border-l border-slate-100 first:border-l-0 hover:bg-ltek-50/60"
                          style={{ width: hourWidth }}
                        >
                          <Plus className="mx-auto size-4 text-ltek-400 opacity-0 transition-opacity group-hover:opacity-100" />
                        </button>
                      ) : (
                        <div
                          key={`${day.toISOString()}-${hour}`}
                          className={cn(
                            'shrink-0 border-l border-slate-100 first:border-l-0',
                            open ? 'bg-transparent' : 'bg-slate-50',
                          )}
                          style={{ width: hourWidth }}
                        />
                      );
                    }),
                  )}
                </div>

                {/* Appointment blocks. */}
                {blocks.map(({ appointment, left, width, row }) => {
                  const unit = units.get(appointment.unitId);
                  const fleet = fleets.get(appointment.fleetId);
                  const tone = toneFor(appointment);
                  const service =
                    SERVICE_TYPE_LABELS[primaryService(appointment.serviceTypes)];
                  const label = `Unit ${unit?.unitNumber ?? '—'} · ${
                    fleet?.name ?? 'Unknown fleet'
                  } · ${service} · ${format(
                    parseISO(appointment.scheduledStart),
                    'h:mm a',
                  )}`;

                  return (
                    <button
                      key={appointment.id}
                      type="button"
                      title={label}
                      aria-label={label}
                      onClick={() => onSelectAppointment(appointment)}
                      className={cn(
                        'absolute flex overflow-hidden rounded-md text-left ring-1 ring-inset transition-colors',
                        tone.block,
                        appointment.status === 'requested' &&
                          'border border-dashed border-amber-400',
                        appointment.status === 'cancelled' && 'opacity-50',
                      )}
                      style={{
                        left,
                        width,
                        top: row * rowHeight + 4,
                        height: rowHeight - 6,
                      }}
                    >
                      <span
                        className={cn('w-1 shrink-0 rounded-l', tone.accent)}
                        aria-hidden
                      />
                      <span className="min-w-0 flex-1 px-1.5 py-1 leading-tight">
                        <span className="block truncate text-xs font-semibold">
                          {appointment.location === 'mobile' ? (
                            <MapPin className="mr-0.5 inline size-3 align-[-1px]" />
                          ) : null}
                          Unit {unit?.unitNumber ?? '—'}
                        </span>
                        {compact ? (
                          <span className="block truncate text-[10px] opacity-80">
                            {service}
                          </span>
                        ) : (
                          <>
                            <span className="block truncate text-[11px] opacity-90">
                              {fleet?.name ?? '—'}
                            </span>
                            <span className="block truncate text-[11px] opacity-75">
                              {service}
                            </span>
                          </>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
