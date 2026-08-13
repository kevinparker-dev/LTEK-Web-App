'use client';

import { ArrowRight, MapPin, Phone, Truck } from 'lucide-react';
import Link from 'next/link';
import { DetailRow, SectionTitle } from '@/components/shared/Chrome';
import { DowntimeClock, JobStatusBadge } from '@/components/shared/Domain';
import { Badge } from '@/components/ui/Badge';
import {
  BILLING_TERMS_LABELS,
  CONTACT_ROLE_LABELS,
  SERVICE_TYPE_LABELS,
} from '@/lib/constants';
import { phone as formatPhone } from '@/lib/format';
import type { Contact, Fleet, Job, Unit } from '@/lib/types';

const CHANNEL_LABEL: Record<Contact['preferredChannel'], string> = {
  sms: 'Prefers SMS',
  email: 'Prefers email',
  call: 'Prefers a phone call',
};

/** Who you are talking to, and about which truck. */
export function JobContextPanel({
  fleet,
  contact,
  job,
  unit,
}: {
  fleet?: Fleet;
  contact?: Contact;
  job?: Job;
  unit?: Unit;
}) {
  return (
    <div className="scroll-thin h-full space-y-5 overflow-y-auto p-4">
      <div>
        <SectionTitle>Customer</SectionTitle>
        <p className="text-sm font-semibold text-slate-900">
          {fleet?.name ?? '—'}
        </p>
        <p className="mt-0.5 text-sm text-slate-600">{contact?.name ?? '—'}</p>
        {contact ? (
          <>
            <p className="text-xs text-slate-500">
              {CONTACT_ROLE_LABELS[contact.role]} ·{' '}
              {CHANNEL_LABEL[contact.preferredChannel]}
            </p>
            <a
              href={`tel:${contact.phone}`}
              className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-ltek-700 hover:text-ltek-800"
            >
              <Phone className="size-3.5" aria-hidden />
              {formatPhone(contact.phone)}
            </a>
          </>
        ) : null}
        {fleet ? (
          <p className="mt-2 text-xs text-slate-500">
            Terms: {BILLING_TERMS_LABELS[fleet.billing.terms]}
            {fleet.billing.consolidatedMonthly
              ? ' · monthly statement'
              : ' · per invoice'}
          </p>
        ) : null}
      </div>

      <div>
        <SectionTitle>Linked job</SectionTitle>
        {!job ? (
          <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500 ring-1 ring-slate-200">
            This conversation is not attached to a repair order.
          </p>
        ) : (
          <div className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <Truck className="size-4 shrink-0 text-slate-400" aria-hidden />
                  Unit {unit?.unitNumber ?? '—'}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {unit ? `${unit.year} ${unit.make} ${unit.model}` : '—'}
                </p>
              </div>
              {job.location === 'mobile' ? (
                <Badge
                  tone="bg-violet-50 text-violet-800 ring-violet-200"
                  size="sm"
                >
                  <MapPin className="size-3" aria-hidden />
                  Mobile
                </Badge>
              ) : null}
            </div>

            <div className="mt-2">
              <JobStatusBadge status={job.status} size="sm" />
            </div>

            <p className="mt-2 line-clamp-3 text-xs text-slate-600">
              {job.complaint}
            </p>

            <dl className="mt-2 divide-y divide-slate-200">
              <DetailRow label="RO" value={job.jobNumber} />
              <DetailRow
                label="Service"
                value={job.serviceTypes
                  .map((type) => SERVICE_TYPE_LABELS[type])
                  .join(', ')}
              />
              <DetailRow
                label="Downtime"
                value={
                  <DowntimeClock
                    checkedInAt={job.checkedInAt}
                    readyAt={job.readyAt}
                    promisedAt={job.promisedAt}
                    className="justify-end"
                  />
                }
              />
            </dl>

            <Link
              href={`/jobs/${job.id}`}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-ltek-700 hover:text-ltek-800"
            >
              Open repair order
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
