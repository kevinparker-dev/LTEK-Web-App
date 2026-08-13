'use client';

import { CalendarPlus, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { nextInspectionSlot } from '@/components/compliance/ComplianceReminder';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { INSPECTION_TYPE_LABELS } from '@/lib/constants';
import { dateTime } from '@/lib/format';
import { delay, useDemo } from '@/lib/store';
import type { ID, InspectionType, ISODateTime, Unit } from '@/lib/types';

/**
 * Customer-side "get this booked" button. Creates a real requested appointment
 * on the shop's schedule, then confirms in plain language.
 */
export function PortalBookingButton({
  unit,
  type,
  fleetId,
  contactId,
  className,
  fullWidth,
}: {
  unit: Unit;
  type: InspectionType;
  fleetId: ID;
  contactId: ID;
  className?: string;
  fullWidth?: boolean;
}) {
  const addAppointment = useDemo((s) => s.addAppointment);
  const [loading, setLoading] = useState(false);
  const [requestedFor, setRequestedFor] = useState<ISODateTime | null>(null);

  async function handleRequest() {
    setLoading(true);
    const slot = nextInspectionSlot();
    await delay();
    addAppointment({
      fleetId,
      unitId: unit.id,
      contactId,
      serviceTypes: ['inspection'],
      location: 'in_shop',
      scheduledStart: slot,
      estimatedDuration: 120,
      status: 'requested',
      source: 'online',
      notes: `${INSPECTION_TYPE_LABELS[type]} requested from the fleet portal for Unit ${unit.unitNumber}`,
    });
    setRequestedFor(slot);
    setLoading(false);
  }

  if (requestedFor) {
    return (
      <p
        className={cn(
          'flex items-start gap-2 text-sm font-medium text-emerald-700',
          fullWidth && 'w-full',
          className,
        )}
      >
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>
          Requested for {dateTime(requestedFor)}. LTEK will confirm the slot with
          you.
        </span>
      </p>
    );
  }

  return (
    <Button
      variant="primary"
      size="md"
      className={cn('h-11', className)}
      fullWidth={fullWidth}
      loading={loading}
      icon={<CalendarPlus className="size-4" />}
      onClick={handleRequest}
    >
      Request booking
    </Button>
  );
}
