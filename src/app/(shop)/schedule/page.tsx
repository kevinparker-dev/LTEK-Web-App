'use client';

import {
  addDays,
  eachDayOfInterval,
  format,
  isSameDay,
  parseISO,
  startOfWeek,
} from 'date-fns';
import {
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AppointmentDetailModal } from '@/components/schedule/AppointmentDetailModal';
import { CapacityStrip } from '@/components/schedule/CapacityStrip';
import { NewAppointmentModal } from '@/components/schedule/NewAppointmentModal';
import { RequestedPanel } from '@/components/schedule/RequestedPanel';
import {
  ScheduleGrid,
  type ScheduleLane,
} from '@/components/schedule/ScheduleGrid';
import {
  parseBusinessHours,
  primaryService,
  SERVICE_TONE,
} from '@/components/schedule/scheduleUtils';
import { EmptyState, PageHeader } from '@/components/shared/Chrome';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import { SERVICE_TYPE_LABELS } from '@/lib/constants';
import { pluralize } from '@/lib/format';
import { indexById, useDemo } from '@/lib/store';
import type { ID, ServiceType } from '@/lib/types';

const DAY_HOUR_WIDTH = 96;
const WEEK_HOUR_WIDTH = 26;

export default function SchedulePage() {
  const appointments = useDemo((s) => s.appointments);
  const bays = useDemo((s) => s.bays);
  const units = useDemo((s) => s.units);
  const fleets = useDemo((s) => s.fleets);
  const contacts = useDemo((s) => s.contacts);
  const staff = useDemo((s) => s.staff);
  const settings = useDemo((s) => s.settings);

  const [view, setView] = useState<'day' | 'week'>('day');
  const [anchor, setAnchor] = useState<Date>(() => new Date());
  const [selectedId, setSelectedId] = useState<ID | null>(null);
  const [newSlot, setNewSlot] = useState<{ laneId: ID; start: Date } | null>(
    null,
  );
  const [notice, setNotice] = useState<string | null>(null);

  const hours = useMemo(
    () => parseBusinessHours(settings.hours),
    [settings.hours],
  );

  const unitIndex = useMemo(() => indexById(units), [units]);
  const fleetIndex = useMemo(() => indexById(fleets), [fleets]);
  const contactIndex = useMemo(() => indexById(contacts), [contacts]);
  const bayIndex = useMemo(() => indexById(bays), [bays]);
  const staffIndex = useMemo(() => indexById(staff), [staff]);

  const days = useMemo(() => {
    if (view === 'day') return [anchor];
    const start = startOfWeek(anchor, { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end: addDays(start, 6) });
  }, [anchor, view]);

  const visible = useMemo(
    () =>
      appointments.filter((appointment) =>
        days.some((day) => isSameDay(parseISO(appointment.scheduledStart), day)),
      ),
    [appointments, days],
  );

  const lanes = useMemo<ScheduleLane[]>(() => {
    const shopLanes: ScheduleLane[] = bays
      .filter((bay) => bay.type !== 'mobile')
      .map((bay) => ({ id: bay.id, name: bay.name, kind: 'shop' }));

    const mobileBay = bays.find((bay) => bay.type === 'mobile');
    const mobileLane: ScheduleLane[] = mobileBay
      ? [{ id: mobileBay.id, name: mobileBay.name, kind: 'mobile' }]
      : [];

    const needsUnassigned = visible.some(
      (appointment) =>
        appointment.location === 'in_shop' &&
        (!appointment.bayId ||
          !bays.some((bay) => bay.id === appointment.bayId)),
    );

    return [
      ...shopLanes,
      ...mobileLane,
      ...(needsUnassigned
        ? [
            {
              id: 'unassigned',
              name: 'No bay yet',
              kind: 'unassigned' as const,
            },
          ]
        : []),
    ];
  }, [bays, visible]);

  const requested = useMemo(
    () =>
      appointments
        .filter((appointment) => appointment.status === 'requested')
        .sort(
          (a, b) =>
            new Date(a.scheduledStart).getTime() -
            new Date(b.scheduledStart).getTime(),
        ),
    [appointments],
  );

  const legend = useMemo(() => {
    const seen = new Map<ServiceType | 'mobile', string>();
    visible.forEach((appointment) => {
      if (appointment.location === 'mobile') {
        seen.set('mobile', 'Mobile / roadside');
        return;
      }
      const type = primaryService(appointment.serviceTypes);
      seen.set(type, SERVICE_TYPE_LABELS[type]);
    });
    return [...seen.entries()];
  }, [visible]);

  const selected = useMemo(
    () => appointments.find((appointment) => appointment.id === selectedId),
    [appointments, selectedId],
  );

  const shopBayCount = bays.filter((bay) => bay.type !== 'mobile').length;

  function step(direction: 1 | -1) {
    setAnchor((current) => addDays(current, view === 'day' ? direction : direction * 7));
  }

  return (
    <div>
      <PageHeader
        title="Schedule"
        subtitle={`${settings.hours} · ${shopBayCount} bays plus the mobile unit`}
        actions={
          <>
            <div className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5">
              {(['day', 'week'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setView(option)}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-colors',
                    view === option
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700',
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
            <Button
              variant="primary"
              icon={<CalendarPlus className="size-4" />}
              onClick={() => {
                const start = new Date(days[0]);
                start.setHours(Math.floor(hours.startHour), 0, 0, 0);
                setNewSlot({
                  laneId: lanes[0]?.id ?? 'bay-1',
                  start,
                });
              }}
            >
              New appointment
            </Button>
          </>
        }
      />

      {notice ? (
        <div className="mb-4 flex items-start gap-2.5 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p className="flex-1">{notice}</p>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss"
            className="text-emerald-600 hover:text-emerald-800"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : null}

      {/* Date navigation ------------------------------------------- */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-0.5 rounded-lg bg-white p-0.5 ring-1 ring-slate-300">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label={view === 'day' ? 'Previous day' : 'Previous week'}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setAnchor(new Date())}
            className="px-2.5 py-1 text-sm font-medium text-slate-700 hover:text-ltek-700"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label={view === 'day' ? 'Next day' : 'Next week'}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        <p className="text-sm font-semibold text-slate-900">
          {view === 'day'
            ? format(anchor, 'EEEE, MMMM d, yyyy')
            : `${format(days[0], 'MMM d')} – ${format(
                days[days.length - 1],
                'MMM d, yyyy',
              )}`}
        </p>

        <p className="tabular text-sm text-slate-500">
          {visible.length} {pluralize(visible.length, 'appointment')} in view
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          {/* Capacity ------------------------------------------------ */}
          <Card>
            <CardHeader
              title="Bay capacity"
              subtitle={`Booked hours against ${shopBayCount} bays × ${(
                hours.endHour - hours.startHour
              ).toFixed(0)} hours`}
              icon={<CalendarDays className="size-4" />}
            />
            <CardBody className="px-4 py-3">
              <CapacityStrip
                days={days}
                appointments={appointments}
                hours={hours}
                shopBayCount={shopBayCount}
              />
            </CardBody>
          </Card>

          {/* Board --------------------------------------------------- */}
          <Card className="overflow-hidden">
            {visible.length === 0 ? (
              <EmptyState
                icon={<CalendarDays className="size-5" />}
                title="Nothing on the schedule"
                description={
                  view === 'day'
                    ? 'No trucks are booked for this day. Use New appointment to put one in.'
                    : 'No trucks are booked this week. Use New appointment to put one in.'
                }
                action={
                  <Button
                    variant="secondary"
                    icon={<CalendarPlus className="size-4" />}
                    onClick={() => {
                      const start = new Date(days[0]);
                      start.setHours(Math.floor(hours.startHour), 0, 0, 0);
                      setNewSlot({ laneId: lanes[0]?.id ?? 'bay-1', start });
                    }}
                  >
                    New appointment
                  </Button>
                }
              />
            ) : (
              <ScheduleGrid
                days={days}
                lanes={lanes}
                appointments={visible}
                hours={hours}
                hourWidth={view === 'day' ? DAY_HOUR_WIDTH : WEEK_HOUR_WIDTH}
                rowHeight={view === 'day' ? 58 : 40}
                units={unitIndex}
                fleets={fleetIndex}
                onSelectAppointment={(appointment) =>
                  setSelectedId(appointment.id)
                }
                onSelectSlot={(laneId, start) => setNewSlot({ laneId, start })}
              />
            )}
          </Card>

          {/* Legend -------------------------------------------------- */}
          {legend.length > 0 ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-1">
              {legend.map(([key, label]) => (
                <span
                  key={key}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-500"
                >
                  <span
                    className={cn(
                      'size-2.5 rounded-sm',
                      key === 'mobile'
                        ? SERVICE_TONE.mobile_repair.accent
                        : SERVICE_TONE[key as ServiceType].accent,
                    )}
                  />
                  {label}
                </span>
              ))}
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <MapPin className="size-3 text-violet-600" />
                Mobile work runs in the Mobile Unit lane
              </span>
            </div>
          ) : null}
        </div>

        <RequestedPanel
          appointments={requested}
          units={unitIndex}
          fleets={fleetIndex}
          onSelect={(appointment) => setSelectedId(appointment.id)}
          onGoToDay={(day) => {
            setAnchor(day);
            setView('day');
          }}
        />
      </div>

      {selected ? (
        <AppointmentDetailModal
          appointment={selected}
          unit={unitIndex.get(selected.unitId)}
          fleet={fleetIndex.get(selected.fleetId)}
          contact={contactIndex.get(selected.contactId)}
          bay={selected.bayId ? bayIndex.get(selected.bayId) : undefined}
          tech={selected.techId ? staffIndex.get(selected.techId) : undefined}
          onClose={() => setSelectedId(null)}
        />
      ) : null}

      {newSlot ? (
        <NewAppointmentModal
          start={newSlot.start}
          laneId={newSlot.laneId}
          hours={hours}
          bays={bays}
          fleets={fleets}
          contacts={contacts}
          units={units}
          staff={staff}
          onClose={() => setNewSlot(null)}
          onCreated={(summary, scheduledStart) => {
            setNewSlot(null);
            setAnchor(scheduledStart);
            setNotice(summary);
          }}
        />
      ) : null}
    </div>
  );
}
