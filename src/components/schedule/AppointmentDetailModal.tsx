'use client';

import { format, parseISO } from 'date-fns';
import {
  CalendarClock,
  CheckCircle2,
  Info,
  MapPin,
  Phone,
} from 'lucide-react';
import { useState } from 'react';
import { DetailRow, SectionTitle } from '@/components/shared/Chrome';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import {
  CONTACT_ROLE_LABELS,
  SERVICE_TYPE_LABELS,
  UNIT_TYPE_LABELS,
} from '@/lib/constants';
import { duration, phone as formatPhone } from '@/lib/format';
import { delay } from '@/lib/store';
import type {
  Appointment,
  Bay,
  Contact,
  Fleet,
  StaffMember,
  Unit,
} from '@/lib/types';
import {
  APPOINTMENT_SOURCE_LABELS,
  APPOINTMENT_STATUS_CONFIG,
  SERVICE_TONE,
} from './scheduleUtils';

/** Read-only appointment card with the two prototype floor actions. */
export function AppointmentDetailModal({
  appointment,
  unit,
  fleet,
  contact,
  bay,
  tech,
  onClose,
}: {
  appointment: Appointment;
  unit?: Unit;
  fleet?: Fleet;
  contact?: Contact;
  bay?: Bay;
  tech?: StaffMember;
  onClose: () => void;
}) {
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkedInAt, setCheckedInAt] = useState<string | null>(null);
  const [rescheduleNote, setRescheduleNote] = useState(false);

  // Reset the panel when a different appointment is opened. Adjusting state
  // during render is React's documented alternative to a resetting effect.
  const [shownId, setShownId] = useState(appointment.id);
  if (shownId !== appointment.id) {
    setShownId(appointment.id);
    setCheckingIn(false);
    setCheckedInAt(null);
    setRescheduleNote(false);
  }

  const start = parseISO(appointment.scheduledStart);
  const end = new Date(start.getTime() + appointment.estimatedDuration * 60_000);
  const status = APPOINTMENT_STATUS_CONFIG[appointment.status];

  async function handleCheckIn() {
    setCheckingIn(true);
    setRescheduleNote(false);
    await delay();
    setCheckedInAt(format(new Date(), 'h:mm a'));
    setCheckingIn(false);
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={`Unit ${unit?.unitNumber ?? '—'} · ${format(start, 'EEE, MMM d')}`}
      subtitle={`${format(start, 'h:mm a')} – ${format(end, 'h:mm a')} · ${duration(
        appointment.estimatedDuration,
      )}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="secondary"
            icon={<CalendarClock className="size-4" />}
            onClick={() => {
              setRescheduleNote(true);
              setCheckedInAt(null);
            }}
          >
            Reschedule
          </Button>
          <Button
            variant="primary"
            loading={checkingIn}
            icon={<CheckCircle2 className="size-4" />}
            onClick={handleCheckIn}
          >
            Check in
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={status.badge} dot={status.dot}>
            {status.label}
          </Badge>
          <Badge
            tone={
              appointment.location === 'mobile'
                ? 'bg-violet-50 text-violet-800 ring-violet-200'
                : 'bg-slate-100 text-slate-700 ring-slate-200'
            }
          >
            {appointment.location === 'mobile' ? (
              <MapPin className="size-3" aria-hidden />
            ) : null}
            {appointment.location === 'mobile' ? 'Mobile / roadside' : 'In shop'}
          </Badge>
          <Badge tone="bg-slate-100 text-slate-600 ring-slate-200">
            {APPOINTMENT_SOURCE_LABELS[appointment.source]}
          </Badge>
        </div>

        {checkedInAt ? (
          <div className="flex gap-2.5 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 ring-1 ring-emerald-200">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p>
              Unit {unit?.unitNumber ?? '—'} checked in at {checkedInAt}. In the
              live system this opens a repair order and drops the truck onto the
              job board — nothing was created in the prototype.
            </p>
          </div>
        ) : null}

        {rescheduleNote ? (
          <div className="flex gap-2.5 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p>
              Rescheduling is a prototype action. In the live system you would
              drag the block to a new bay or time and the customer would get an
              automatic SMS confirming the change.
            </p>
          </div>
        ) : null}

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <SectionTitle>Equipment</SectionTitle>
            <dl className="divide-y divide-slate-100">
              <DetailRow
                label="Unit"
                value={unit ? `Unit ${unit.unitNumber}` : '—'}
              />
              <DetailRow
                label="Vehicle"
                value={
                  unit ? `${unit.year} ${unit.make} ${unit.model}` : '—'
                }
              />
              <DetailRow
                label="Type"
                value={unit ? UNIT_TYPE_LABELS[unit.type] : '—'}
              />
              <DetailRow
                label="Engine"
                value={
                  unit?.engine
                    ? `${unit.engine.make} ${unit.engine.model}`
                    : '—'
                }
              />
            </dl>
          </div>

          <div>
            <SectionTitle>Customer</SectionTitle>
            <dl className="divide-y divide-slate-100">
              <DetailRow label="Fleet" value={fleet?.name ?? '—'} />
              <DetailRow label="Contact" value={contact?.name ?? '—'} />
              <DetailRow
                label="Role"
                value={contact ? CONTACT_ROLE_LABELS[contact.role] : '—'}
              />
              <DetailRow
                label="Phone"
                value={
                  contact ? (
                    <a
                      href={`tel:${contact.phone}`}
                      className="inline-flex items-center gap-1.5 text-ltek-700 hover:text-ltek-800"
                    >
                      <Phone className="size-3.5" aria-hidden />
                      {formatPhone(contact.phone)}
                    </a>
                  ) : (
                    '—'
                  )
                }
              />
            </dl>
          </div>
        </div>

        <div>
          <SectionTitle>Service</SectionTitle>
          <div className="flex flex-wrap gap-1.5">
            {appointment.serviceTypes.length === 0 ? (
              <span className="text-sm text-slate-400">—</span>
            ) : (
              appointment.serviceTypes.map((type) => (
                <Badge key={type} tone={SERVICE_TONE[type].block} size="sm">
                  {SERVICE_TYPE_LABELS[type]}
                </Badge>
              ))
            )}
          </div>
          <dl className="mt-2 divide-y divide-slate-100">
            <DetailRow
              label="Bay"
              value={bay?.name ?? 'Not assigned yet'}
            />
            <DetailRow
              label="Technician"
              value={tech?.name ?? 'Not assigned yet'}
            />
            <DetailRow
              label="Estimated duration"
              value={
                <span className="tabular">
                  {duration(appointment.estimatedDuration)}
                </span>
              }
            />
          </dl>
        </div>

        <div>
          <SectionTitle>Notes from the customer</SectionTitle>
          <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700 ring-1 ring-slate-200">
            {appointment.notes?.trim()
              ? appointment.notes
              : 'No notes were left with this booking.'}
          </p>
        </div>
      </div>
    </Modal>
  );
}
