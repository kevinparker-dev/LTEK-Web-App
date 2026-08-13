'use client';

import {
  AlertTriangle,
  BadgeCheck,
  CalendarPlus,
  CheckCircle2,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import type { CellSelection } from '@/components/compliance/ComplianceMatrix';
import {
  ReminderPreview,
  nextInspectionSlot,
  reminderMessage,
} from '@/components/compliance/ComplianceReminder';
import { DetailRow, SectionTitle } from '@/components/shared/Chrome';
import { ComplianceBadge } from '@/components/shared/Domain';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import { COMPLIANCE_STATUS_CONFIG, INSPECTION_TYPE_LABELS } from '@/lib/constants';
import { complianceStatus, dateTime, duePhrase, shortDate } from '@/lib/format';
import { daysToExpiry } from '@/lib/metrics';
import { delay, useDemo } from '@/lib/store';
import type { Contact, ID, ISODateTime } from '@/lib/types';

/**
 * Everything a service advisor needs about one inspection on one unit, plus
 * the two actions that resolve it: book the work, or chase the customer.
 */
export function ComplianceDetailModal({
  selection,
  contact,
  threadId,
  onClose,
}: {
  selection: CellSelection;
  contact?: Contact;
  threadId?: ID;
  onClose: () => void;
}) {
  const addAppointment = useDemo((s) => s.addAppointment);
  const sendMessage = useDemo((s) => s.sendMessage);

  const [booking, setBooking] = useState(false);
  const [bookedAt, setBookedAt] = useState<ISODateTime | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<'sms' | 'email' | null>(null);

  const { unit, fleet, record } = selection;
  const status = complianceStatus(record.expiresAt);
  const config = COMPLIANCE_STATUS_CONFIG[status];
  const days = daysToExpiry(record);
  const body = reminderMessage(unit, record);

  async function handleBook() {
    setBooking(true);
    const slot = nextInspectionSlot();
    await delay();
    addAppointment({
      fleetId: fleet.id,
      unitId: unit.id,
      contactId: contact?.id ?? fleet.primaryContactId,
      serviceTypes: ['inspection'],
      location: 'in_shop',
      scheduledStart: slot,
      estimatedDuration: 120,
      status: 'requested',
      source: 'phone',
      notes: `${INSPECTION_TYPE_LABELS[record.type]} — compliance ${
        status === 'overdue' ? 'expired' : 'expiring'
      } ${shortDate(record.expiresAt)}`,
    });
    setBookedAt(slot);
    setBooking(false);
  }

  async function handleRemind() {
    setSending(true);
    await delay();
    if (threadId) {
      sendMessage(threadId, body, 'sms');
      setSent('sms');
    } else {
      setSent('email');
    }
    setSending(false);
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={`Unit ${unit.unitNumber} · ${INSPECTION_TYPE_LABELS[record.type]}`}
      subtitle={`${fleet.name} · ${unit.year} ${unit.make} ${unit.model}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="secondary"
            icon={<Send className="size-4" />}
            loading={sending}
            disabled={sent !== null}
            onClick={handleRemind}
          >
            {sent ? 'Reminder sent' : 'Send reminder'}
          </Button>
          <Button
            variant="primary"
            icon={<CalendarPlus className="size-4" />}
            loading={booking}
            disabled={bookedAt !== null}
            onClick={handleBook}
          >
            {bookedAt ? 'Inspection booked' : 'Book inspection'}
          </Button>
        </>
      }
    >
      {/* Status banner ------------------------------------------------ */}
      <div
        className={cn(
          'flex items-start gap-3 rounded-xl p-4 ring-1 ring-inset',
          status === 'overdue'
            ? 'bg-red-50 ring-red-200'
            : status === 'due_soon'
              ? 'bg-amber-50 ring-amber-200'
              : 'bg-emerald-50 ring-emerald-200',
        )}
      >
        <div
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-lg',
            status === 'overdue'
              ? 'bg-red-100 text-red-600'
              : status === 'due_soon'
                ? 'bg-amber-100 text-amber-700'
                : 'bg-emerald-100 text-emerald-700',
          )}
        >
          {status === 'current' ? (
            <ShieldCheck className="size-5" />
          ) : (
            <AlertTriangle className="size-5" />
          )}
        </div>
        <div className="min-w-0">
          <p
            className={cn(
              'text-sm font-semibold',
              status === 'overdue'
                ? 'text-red-800'
                : status === 'due_soon'
                  ? 'text-amber-900'
                  : 'text-emerald-800',
            )}
          >
            {config.label} · {duePhrase(record.expiresAt)}
          </p>
          <p className="mt-0.5 text-sm text-slate-600">
            {status === 'overdue'
              ? 'This unit can be placed out of service at roadside until the inspection is completed and certified.'
              : status === 'due_soon'
                ? `Certification lapses in ${days} ${days === 1 ? 'day' : 'days'}. Book it before the unit is dispatched again.`
                : `Certified through ${shortDate(record.expiresAt)}. No action needed yet.`}
          </p>
        </div>
      </div>

      {/* Record ------------------------------------------------------- */}
      <div className="mt-5">
        <SectionTitle>Inspection record</SectionTitle>
        <dl className="divide-y divide-slate-100">
          <DetailRow
            label="Inspection"
            value={INSPECTION_TYPE_LABELS[record.type]}
          />
          <DetailRow
            label="Last performed"
            value={
              record.performedAt ? (
                <span className="tabular">{shortDate(record.performedAt)}</span>
              ) : (
                <span className="text-slate-400">No record on file</span>
              )
            }
          />
          <DetailRow
            label="Performed by"
            value={
              record.performedBy === 'ltek' ? (
                <span className="inline-flex items-center gap-1.5 text-ltek-700">
                  <BadgeCheck className="size-4" aria-hidden />
                  LTEK Diagnostics
                </span>
              ) : (
                <span className="text-slate-600">External shop</span>
              )
            }
          />
          <DetailRow
            label="Certificate number"
            value={
              record.certificateNumber ? (
                <span className="tabular font-mono text-xs">
                  {record.certificateNumber}
                </span>
              ) : (
                <span className="text-slate-400">Not recorded</span>
              )
            }
          />
          <DetailRow
            label="Expires"
            value={
              <span className="inline-flex items-center gap-2">
                <span className="tabular">{shortDate(record.expiresAt)}</span>
                <ComplianceBadge expiresAt={record.expiresAt} size="sm" />
              </span>
            }
          />
          <DetailRow
            label="Days remaining"
            value={
              <span
                className={cn(
                  'tabular font-semibold',
                  days < 0
                    ? 'text-red-700'
                    : days <= 30
                      ? 'text-amber-700'
                      : 'text-slate-900',
                )}
              >
                {days < 0 ? `${Math.abs(days)} past due` : days}
              </span>
            }
          />
          <DetailRow label="VIN" value={<span className="tabular font-mono text-xs">{unit.vin}</span>} />
        </dl>
      </div>

      {/* Reminder ----------------------------------------------------- */}
      <div className="mt-5">
        <SectionTitle>Reminder to the customer</SectionTitle>
        <ReminderPreview
          body={body}
          channel={threadId ? 'sms' : 'email'}
          recipient={
            contact
              ? threadId
                ? `${contact.name} · ${contact.phone}`
                : `${contact.name} · ${contact.email}`
              : fleet.email
          }
        />
        {!threadId && sent === null ? (
          <p className="mt-2 text-xs text-slate-500">
            No open message thread with {fleet.name} — sending will start one by
            email to the account contact.
          </p>
        ) : null}
        {sent ? (
          <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-emerald-700">
            <CheckCircle2 className="size-4" aria-hidden />
            {sent === 'sms'
              ? `Sent by SMS to ${contact?.name ?? fleet.name}.`
              : `Composed and queued by email to ${contact?.email ?? fleet.email}.`}
          </p>
        ) : null}
      </div>

      {/* Booking result ----------------------------------------------- */}
      {bookedAt ? (
        <div className="mt-5 flex items-start gap-3 rounded-xl bg-emerald-50 p-4 ring-1 ring-emerald-200 ring-inset">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" />
          <div>
            <p className="text-sm font-semibold text-emerald-800">
              Inspection requested for {dateTime(bookedAt)}
            </p>
            <p className="mt-0.5 text-sm text-slate-600">
              Unit {unit.unitNumber} is on the schedule as a requested
              appointment. Confirm the slot from the Schedule screen once the
              customer replies.
            </p>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
