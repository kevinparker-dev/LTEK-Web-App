'use client';

import {
  ArrowLeft,
  CalendarClock,
  ClipboardCheck,
  Gauge,
  ShieldCheck,
  Truck,
  Wrench,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense } from 'react';
import {
  PortalNoAccount,
  PortalTitle,
  UnitStatusBadge,
} from '@/components/portal/PortalChrome';
import { PortalComplianceItem } from '@/components/portal/PortalComplianceItem';
import { PortalNav } from '@/components/portal/PortalNav';
import { usePortalFleet } from '@/components/portal/usePortalFleet';
import { DetailRow, EmptyState } from '@/components/shared/Chrome';
import { JobStatusBadge } from '@/components/shared/Domain';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { COMPLIANCE_TYPES, UNIT_TYPE_LABELS } from '@/lib/constants';
import {
  engineHours,
  miles,
  money,
  number,
  pluralize,
  shortDate,
} from '@/lib/format';
import type { Invoice, PMSchedule } from '@/lib/types';

export default function PortalUnitDetailPage() {
  return (
    <Suspense fallback={null}>
      <PortalUnitDetail />
    </Suspense>
  );
}

function PortalUnitDetail() {
  const params = useParams<{ id: string }>();
  const portal = usePortalFleet();

  if (!portal) return <PortalNoAccount />;

  const {
    fleet,
    approver,
    unitById,
    complianceByUnit,
    jobsByUnit,
    pmByUnit,
    invoices,
    attention,
  } = portal;

  const unit = unitById.get(params.id);

  if (!unit) {
    return (
      <div>
        <PortalNav attention={attention.length} />
        <Card>
          <EmptyState
            icon={<Truck className="size-5" />}
            title="That unit is not on your account"
            description="It may have been transferred or retired. Check the unit list, or call your service advisor."
            action={
              <Link
                href="/portal/units"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-ltek-600 px-4 text-sm font-semibold text-white hover:bg-ltek-700"
              >
                Back to my units
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  const records = complianceByUnit.get(unit.id) ?? [];
  const recordByType = new Map(records.map((record) => [record.type, record]));
  const history = jobsByUnit.get(unit.id) ?? [];
  const pm = pmByUnit.get(unit.id);
  const invoiceByJob = new Map(
    invoices.map((invoice) => [invoice.jobId, invoice]),
  );
  const contactId = approver?.id ?? fleet.primaryContactId;

  return (
    <div>
      <PortalNav attention={attention.length} />

      <Link
        href="/portal/units"
        className="mb-4 inline-flex h-11 items-center gap-2 text-sm font-semibold text-ltek-700 hover:text-ltek-800"
      >
        <ArrowLeft className="size-4" />
        All units
      </Link>

      <PortalTitle
        title={
          <span className="flex flex-wrap items-center gap-3">
            Unit {unit.unitNumber}
            <UnitStatusBadge status={unit.status} size="md" />
          </span>
        }
        subtitle={`${unit.year} ${unit.make} ${unit.model} · ${UNIT_TYPE_LABELS[unit.type]}`}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Specification -------------------------------------------- */}
        <Card>
          <CardHeader
            title="Equipment details"
            subtitle="What we have on file for this unit"
            icon={<Truck className="size-4" />}
          />
          <CardBody>
            <dl className="divide-y divide-slate-100">
              <DetailRow label="Unit number" value={unit.unitNumber} />
              <DetailRow label="Type" value={UNIT_TYPE_LABELS[unit.type]} />
              <DetailRow
                label="Year / Make / Model"
                value={`${unit.year} ${unit.make} ${unit.model}`}
              />
              <DetailRow
                label="VIN"
                value={<span className="tabular font-mono text-xs">{unit.vin}</span>}
              />
              <DetailRow
                label="Plate"
                value={
                  <span className="tabular">
                    {unit.licensePlate} · {unit.state}
                  </span>
                }
              />
              {unit.dotNumber ? (
                <DetailRow
                  label="DOT number"
                  value={<span className="tabular">{unit.dotNumber}</span>}
                />
              ) : null}
              {unit.type !== 'trailer' ? (
                <DetailRow
                  label="Odometer"
                  value={<span className="tabular">{miles(unit.odometer)}</span>}
                />
              ) : null}
              {unit.engine ? (
                <>
                  <DetailRow
                    label="Engine"
                    value={`${unit.engine.make} ${unit.engine.model}`}
                  />
                  <DetailRow
                    label="Engine hours"
                    value={
                      <span className="tabular">
                        {engineHours(unit.engine.hours)}
                      </span>
                    }
                  />
                </>
              ) : null}
            </dl>
          </CardBody>
        </Card>

        {/* Preventive maintenance ------------------------------------ */}
        <Card>
          <CardHeader
            title="Preventive maintenance"
            subtitle="Keeping this unit out of the breakdown queue"
            icon={<Gauge className="size-4" />}
          />
          {pm ? (
            <CardBody>
              <dl className="divide-y divide-slate-100">
                <DetailRow
                  label="Service interval"
                  value={pmIntervalLabel(pm)}
                />
                <DetailRow
                  label="Last service"
                  value={
                    pm.lastServiceAt ? (
                      <span className="tabular">
                        {shortDate(pm.lastServiceAt)}
                      </span>
                    ) : (
                      <span className="text-slate-400">No record</span>
                    )
                  }
                />
                {pm.lastServiceOdometer !== undefined ? (
                  <DetailRow
                    label="Odometer at last service"
                    value={
                      <span className="tabular">
                        {miles(pm.lastServiceOdometer)}
                      </span>
                    }
                  />
                ) : null}
                {pm.nextDueOdometer !== undefined ? (
                  <DetailRow
                    label="Next service due at"
                    value={
                      <span className="tabular">
                        {miles(pm.nextDueOdometer)}
                        {unit.odometer < pm.nextDueOdometer ? (
                          <span className="ml-2 font-normal text-slate-500">
                            {number(pm.nextDueOdometer - unit.odometer)} mi to go
                          </span>
                        ) : (
                          <span className="ml-2 font-semibold text-amber-700">
                            due now
                          </span>
                        )}
                      </span>
                    }
                  />
                ) : null}
                {pm.nextDueAt ? (
                  <DetailRow
                    label="Next service date"
                    value={<span className="tabular">{shortDate(pm.nextDueAt)}</span>}
                  />
                ) : null}
              </dl>
            </CardBody>
          ) : (
            <EmptyState
              icon={<Gauge className="size-5" />}
              title="No PM schedule set up"
              description="Ask your service advisor to put this unit on a preventive maintenance interval."
            />
          )}
        </Card>
      </div>

      {/* Compliance -------------------------------------------------- */}
      <Card className="mt-6">
        <CardHeader
          title="Compliance"
          subtitle="Certifications this unit must carry to stay in service"
          icon={<ClipboardCheck className="size-4" />}
        />
        {records.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck className="size-5" />}
            title="No certifications tracked yet"
            description="Once LTEK completes an inspection on this unit, its expiry date appears here."
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {COMPLIANCE_TYPES.map((type) => {
              const record = recordByType.get(type);
              if (!record) return null;
              return (
                <PortalComplianceItem
                  key={record.id}
                  unit={unit}
                  record={record}
                  fleetId={fleet.id}
                  contactId={contactId}
                  showUnit={false}
                />
              );
            })}
          </ul>
        )}
      </Card>

      {/* Service history --------------------------------------------- */}
      <Card className="mt-6">
        <CardHeader
          title="Service history"
          subtitle={`${history.length} ${pluralize(history.length, 'visit')} with LTEK Diagnostics`}
          icon={<Wrench className="size-4" />}
        />
        {history.length === 0 ? (
          <EmptyState
            icon={<CalendarClock className="size-5" />}
            title="No visits recorded"
            description="This unit has not been through the shop yet."
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {history.slice(0, 15).map((job) => {
              const invoice = invoiceByJob.get(job.id);
              return (
                <li key={job.id} className="px-4 py-4 sm:px-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="tabular font-semibold text-slate-900">
                        {shortDate(job.checkedInAt ?? job.createdAt)}
                      </p>
                      <JobStatusBadge status={job.status} size="sm" />
                    </div>
                    <p className="tabular text-sm font-semibold text-slate-900">
                      {invoice ? money(invoice.total) : ''}
                    </p>
                  </div>

                  <p className="mt-1 text-sm text-slate-600">{job.complaint}</p>

                  {invoice ? (
                    <WorkPerformed invoice={invoice} />
                  ) : (
                    <p className="mt-2 text-xs text-slate-500">
                      {job.jobNumber} · work in progress
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}

/** What was actually done, without re-litigating the pricing line by line. */
function WorkPerformed({ invoice }: { invoice: Invoice }) {
  const done = invoice.lines.filter((line) => line.kind !== 'supplies');
  return (
    <div className="mt-2">
      <ul className="flex flex-wrap gap-1.5">
        {done.slice(0, 5).map((line) => (
          <li
            key={line.id}
            className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
          >
            {line.description}
          </li>
        ))}
        {done.length > 5 ? (
          <li className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
            +{done.length - 5} more
          </li>
        ) : null}
      </ul>
      <p className="tabular mt-1.5 text-xs text-slate-500">
        Invoice {invoice.invoiceNumber}
        {invoice.poNumber ? ` · PO ${invoice.poNumber}` : ''}
        {invoice.balance > 0 ? ` · ${money(invoice.balance)} outstanding` : ' · paid'}
      </p>
    </div>
  );
}

function pmIntervalLabel(pm: PMSchedule): string {
  if (pm.intervalType === 'mileage') return `Every ${miles(pm.intervalValue)}`;
  if (pm.intervalType === 'engine_hours')
    return `Every ${engineHours(pm.intervalValue)}`;
  return `Every ${pm.intervalValue} days`;
}
