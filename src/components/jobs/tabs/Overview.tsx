'use client';

import { Gauge, MapPin, Truck, User } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { Avatar, DetailRow, SectionTitle } from '@/components/shared/Chrome';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import {
  BILLING_TERMS_LABELS,
  CONTACT_ROLE_LABELS,
  SERVICE_TYPE_LABELS,
} from '@/lib/constants';
import {
  dateTime,
  engineHours,
  miles,
  number,
  phone as formatPhone,
  shortDate,
} from '@/lib/format';
import { byId, useDemo } from '@/lib/store';
import type { Job } from '@/lib/types';

export function OverviewTab({ job }: { job: Job }) {
  const units = useDemo((s) => s.units);
  const fleets = useDemo((s) => s.fleets);
  const contacts = useDemo((s) => s.contacts);
  const staff = useDemo((s) => s.staff);
  const bays = useDemo((s) => s.bays);

  const unit = byId(units, job.unitId);
  const fleet = byId(fleets, job.fleetId);
  const contact = byId(contacts, job.contactId);
  const advisor = byId(staff, job.advisorId);
  const bay = byId(bays, job.bayId);

  const techs = useMemo(
    () =>
      job.assignedTechIds
        .map((id) => byId(staff, id))
        .filter((member): member is NonNullable<typeof member> =>
          Boolean(member),
        ),
    [job.assignedTechIds, staff],
  );

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {/* Complaint --------------------------------------------------- */}
      <div className="space-y-5 lg:col-span-2">
        <Card>
          <CardHeader
            title="Reported complaint"
            subtitle="What the driver told us on arrival"
          />
          <CardBody>
            <p className="text-[15px] leading-relaxed text-slate-800">
              “{job.complaint}”
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {job.serviceTypes.map((type) => (
                <Badge key={type} tone="bg-ltek-50 text-ltek-700 ring-ltek-200">
                  {SERVICE_TYPE_LABELS[type]}
                </Badge>
              ))}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Equipment"
            subtitle="Readings captured at check-in"
            icon={<Truck className="size-4" />}
            action={
              unit ? (
                <Link
                  href={`/units/${unit.id}`}
                  className="text-sm font-medium text-ltek-700 hover:text-ltek-800"
                >
                  Full unit record
                </Link>
              ) : null
            }
          />
          <CardBody>
            {unit ? (
              <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                <dl>
                  <DetailRow label="Unit number" value={unit.unitNumber} />
                  <DetailRow
                    label="Vehicle"
                    value={`${unit.year} ${unit.make} ${unit.model}`}
                  />
                  <DetailRow
                    label="VIN"
                    value={<span className="font-mono text-xs">{unit.vin}</span>}
                  />
                  <DetailRow label="Plate" value={`${unit.licensePlate} (${unit.state})`} />
                </dl>
                <dl>
                  <DetailRow
                    label="Engine"
                    value={
                      unit.engine
                        ? `${unit.engine.make} ${unit.engine.model}`
                        : '—'
                    }
                  />
                  <DetailRow
                    label="ECM serial"
                    value={
                      unit.engine?.ecmSerial ? (
                        <span className="font-mono text-xs">
                          {unit.engine.ecmSerial}
                        </span>
                      ) : (
                        '—'
                      )
                    }
                  />
                  <DetailRow
                    label="Odometer in"
                    value={
                      job.odometerIn ? (
                        <span className="tabular">{miles(job.odometerIn)}</span>
                      ) : (
                        '—'
                      )
                    }
                  />
                  <DetailRow
                    label="Engine hours in"
                    value={
                      job.engineHoursIn ? (
                        <span className="tabular">
                          {engineHours(job.engineHoursIn)}
                        </span>
                      ) : (
                        '—'
                      )
                    }
                  />
                </dl>
              </div>
            ) : (
              <p className="text-sm text-slate-500">Unit record unavailable.</p>
            )}
          </CardBody>
        </Card>

        {job.location === 'mobile' && job.mobileAddress ? (
          <Card>
            <CardHeader
              title="Mobile service location"
              subtitle="Roadside / on-site call"
              icon={<MapPin className="size-4" />}
            />
            <CardBody>
              <p className="text-sm text-slate-800">
                {job.mobileAddress.line1}
              </p>
              <p className="text-sm text-slate-500">
                {job.mobileAddress.city}, {job.mobileAddress.state}{' '}
                {job.mobileAddress.zip}
              </p>
            </CardBody>
          </Card>
        ) : null}
      </div>

      {/* Side ------------------------------------------------------- */}
      <div className="space-y-5">
        <Card>
          <CardHeader title="Customer" icon={<User className="size-4" />} />
          <CardBody>
            {fleet ? (
              <>
                <Link
                  href={`/fleets/${fleet.id}`}
                  className="text-sm font-semibold text-slate-900 hover:text-ltek-700"
                >
                  {fleet.name}
                </Link>
                <p className="mt-0.5 text-xs text-slate-500">
                  DOT {fleet.dotNumber} · {BILLING_TERMS_LABELS[fleet.billing.terms]}
                </p>

                {contact ? (
                  <div className="mt-4">
                    <SectionTitle>Primary contact</SectionTitle>
                    <p className="text-sm font-medium text-slate-900">
                      {contact.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {CONTACT_ROLE_LABELS[contact.role]}
                    </p>
                    <p className="tabular mt-1 text-xs text-slate-600">
                      {formatPhone(contact.phone)}
                    </p>
                    <p className="truncate text-xs text-slate-600">
                      {contact.email}
                    </p>
                    {contact.canApprove ? (
                      <Badge
                        className="mt-2"
                        size="sm"
                        tone="bg-emerald-50 text-emerald-700 ring-emerald-200"
                      >
                        Can approve
                        {contact.approvalLimit
                          ? ` up to $${number(contact.approvalLimit)}`
                          : ''}
                      </Badge>
                    ) : (
                      <Badge className="mt-2" size="sm">
                        Cannot approve work
                      </Badge>
                    )}
                  </div>
                ) : null}

                {job.poNumber ? (
                  <div className="mt-4">
                    <SectionTitle>PO number</SectionTitle>
                    <p className="tabular font-mono text-sm text-slate-800">
                      {job.poNumber}
                    </p>
                  </div>
                ) : null}
              </>
            ) : (
              <p className="text-sm text-slate-500">Customer unavailable.</p>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Assignment" icon={<Gauge className="size-4" />} />
          <CardBody>
            <dl>
              <DetailRow
                label="Service advisor"
                value={
                  advisor ? (
                    <span className="inline-flex items-center gap-2">
                      <Avatar initials={advisor.initials} size="xs" />
                      {advisor.name}
                    </span>
                  ) : (
                    '—'
                  )
                }
              />
              <DetailRow
                label="Technician"
                value={
                  techs.length > 0 ? (
                    <span className="inline-flex items-center gap-2">
                      <Avatar initials={techs[0]!.initials} size="xs" />
                      {techs.map((t) => t.name).join(', ')}
                    </span>
                  ) : (
                    <span className="text-slate-400">Unassigned</span>
                  )
                }
              />
              <DetailRow label="Bay" value={bay?.name ?? '—'} />
              <DetailRow
                label="Created"
                value={<span className="text-xs">{dateTime(job.createdAt)}</span>}
              />
              <DetailRow
                label="Checked in"
                value={
                  <span className="text-xs">
                    {job.checkedInAt ? dateTime(job.checkedInAt) : 'Not yet'}
                  </span>
                }
              />
              <DetailRow
                label="Promised by"
                value={
                  <span className="text-xs">
                    {job.promisedAt ? dateTime(job.promisedAt) : '—'}
                  </span>
                }
              />
              {job.readyAt ? (
                <DetailRow
                  label="Ready at"
                  value={<span className="text-xs">{dateTime(job.readyAt)}</span>}
                />
              ) : null}
            </dl>
          </CardBody>
        </Card>

        {fleet ? (
          <Card>
            <CardHeader title="Billing arrangement" />
            <CardBody>
              <dl>
                <DetailRow
                  label="Terms"
                  value={BILLING_TERMS_LABELS[fleet.billing.terms]}
                />
                <DetailRow
                  label="Monthly statement"
                  value={fleet.billing.consolidatedMonthly ? 'Yes' : 'No'}
                />
                <DetailRow
                  label="PO required"
                  value={fleet.billing.requiresPO ? 'Yes' : 'No'}
                />
                <DetailRow
                  label="Auto-approve under"
                  value={
                    fleet.billing.autoApproveLimit
                      ? `$${number(fleet.billing.autoApproveLimit)}`
                      : '—'
                  }
                />
                <DetailRow
                  label="Customer since"
                  value={shortDate(fleet.createdAt)}
                />
              </dl>
            </CardBody>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
