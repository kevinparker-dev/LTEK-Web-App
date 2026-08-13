'use client';

import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Gauge,
  Images,
  Stethoscope,
  Truck,
  Wrench,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import { DiagnosticSessionCard } from '@/components/units/DiagnosticSessionCard';
import { PMProgressBar, UnitStatusBadge } from '@/components/units/UnitBits';
import {
  DetailRow,
  EmptyState,
  PageHeader,
  SectionTitle,
  StatTile,
} from '@/components/shared/Chrome';
import {
  ComplianceBadge,
  JobStatusBadge,
  PhotoGrid,
} from '@/components/shared/Domain';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { TableWrap, Td, Th, Tr } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import {
  COMPLIANCE_TYPES,
  INSPECTION_TYPE_LABELS,
  SERVICE_TYPE_LABELS,
  UNIT_TYPE_LABELS,
} from '@/lib/constants';
import {
  dateTime,
  daysUntil,
  duePhrase,
  engineHours,
  miles,
  money,
  number,
  shortDate,
} from '@/lib/format';
import { byId, delay, indexById, useDemo } from '@/lib/store';
import type {
  Attachment,
  ID,
  InspectionType,
  ServiceType,
} from '@/lib/types';

type TabId = 'service' | 'diagnostics' | 'compliance' | 'pm' | 'photos';

export default function UnitDetailPage() {
  return (
    <Suspense fallback={null}>
      <UnitDetail />
    </Suspense>
  );
}

function UnitDetail() {
  const params = useParams<{ id: string }>();
  const unitId: ID = params.id;

  const units = useDemo((s) => s.units);
  const fleets = useDemo((s) => s.fleets);
  const contacts = useDemo((s) => s.contacts);
  const jobs = useDemo((s) => s.jobs);
  const sessions = useDemo((s) => s.diagnosticSessions);
  const inspections = useDemo((s) => s.inspections);
  const invoices = useDemo((s) => s.invoices);
  const compliance = useDemo((s) => s.compliance);
  const pmSchedules = useDemo((s) => s.pmSchedules);
  const staff = useDemo((s) => s.staff);
  const settings = useDemo((s) => s.settings);
  const addAppointment = useDemo((s) => s.addAppointment);

  const [tab, setTab] = useState<TabId>('service');
  const [booking, setBooking] = useState<InspectionType | null>(null);
  const [booked, setBooked] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<Attachment | null>(null);

  const unit = useMemo(() => byId(units, unitId), [units, unitId]);
  const fleet = useMemo(
    () => (unit ? byId(fleets, unit.fleetId) : undefined),
    [fleets, unit],
  );
  const staffIndex = useMemo(() => indexById(staff), [staff]);

  const unitJobs = useMemo(
    () =>
      jobs
        .filter((job) => job.unitId === unitId)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        ),
    [jobs, unitId],
  );

  const jobIds = useMemo(
    () => new Set(unitJobs.map((job) => job.id)),
    [unitJobs],
  );

  const jobIndex = useMemo(() => indexById(unitJobs), [unitJobs]);

  const invoiceByJob = useMemo(
    () => new Map(invoices.map((invoice) => [invoice.jobId, invoice])),
    [invoices],
  );

  const unitSessions = useMemo(
    () =>
      sessions
        .filter((session) => jobIds.has(session.jobId))
        .sort(
          (a, b) =>
            new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
        ),
    [sessions, jobIds],
  );

  const unitInspections = useMemo(
    () => inspections.filter((inspection) => inspection.unitId === unitId),
    [inspections, unitId],
  );

  const complianceByType = useMemo(() => {
    const map = new Map<InspectionType, (typeof compliance)[number]>();
    compliance
      .filter((record) => record.unitId === unitId)
      .forEach((record) => {
        const existing = map.get(record.type);
        if (
          !existing ||
          new Date(record.expiresAt).getTime() >
            new Date(existing.expiresAt).getTime()
        ) {
          map.set(record.type, record);
        }
      });
    return map;
  }, [compliance, unitId]);

  const pm = useMemo(
    () => pmSchedules.find((schedule) => schedule.unitId === unitId),
    [pmSchedules, unitId],
  );

  const photos = useMemo(() => {
    const seen = new Set<string>();
    const list: Attachment[] = [];
    const push = (attachment: Attachment) => {
      const key = `${attachment.id}-${attachment.url}-${attachment.caption ?? ''}`;
      if (seen.has(key)) return;
      seen.add(key);
      list.push(attachment);
    };
    unitSessions.forEach((session) => session.attachments.forEach(push));
    unitInspections.forEach((inspection) =>
      inspection.results.forEach((result) => result.attachments.forEach(push)),
    );
    return list;
  }, [unitSessions, unitInspections]);

  const lifetimeSpend = useMemo(
    () =>
      Math.round(
        unitJobs
          .map((job) => invoiceByJob.get(job.id))
          .filter(
            (invoice): invoice is NonNullable<typeof invoice> =>
              Boolean(invoice) && invoice!.status !== 'void',
          )
          .reduce((sum, invoice) => sum + invoice.total, 0) * 100,
      ) / 100,
    [unitJobs, invoiceByJob],
  );

  if (!unit) {
    return (
      <div>
        <PageHeader title="Unit not found" />
        <Card>
          <EmptyState
            icon={<Truck className="size-5" />}
            title="This unit is no longer on file"
            description="It may have been removed from the fleet since this link was created."
            action={
              <Link
                href="/units"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-ltek-600 px-4 text-sm font-medium text-white hover:bg-ltek-700"
              >
                <ArrowLeft className="size-4" />
                Back to equipment
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  const isTrailer = unit.type === 'trailer';

  async function bookInspection(type: InspectionType) {
    if (!unit || !fleet) return;
    setBooking(type);
    await delay();

    const start = new Date();
    start.setDate(start.getDate() + 3);
    start.setHours(9, 0, 0, 0);

    const contact =
      contacts.find((c) => c.id === fleet.primaryContactId) ??
      contacts.find((c) => c.fleetId === fleet.id);

    addAppointment({
      fleetId: fleet.id,
      unitId: unit.id,
      contactId: contact?.id ?? fleet.primaryContactId,
      serviceTypes: ['inspection'] as ServiceType[],
      location: 'in_shop',
      scheduledStart: start.toISOString(),
      estimatedDuration: 120,
      status: 'requested',
      source: 'phone',
      notes: `${INSPECTION_TYPE_LABELS[type]} — booked from Unit ${unit.unitNumber} record`,
    });

    setBooked((previous) => ({ ...previous, [type]: start.toISOString() }));
    setBooking(null);
  }

  return (
    <div>
      <Link
        href="/units"
        className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-ltek-700"
      >
        <ArrowLeft className="size-4" />
        All equipment
      </Link>

      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            Unit {unit.unitNumber}
            <UnitStatusBadge status={unit.status} size="md" />
          </span>
        }
        subtitle={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              {unit.year} {unit.make} {unit.model} ·{' '}
              {UNIT_TYPE_LABELS[unit.type]}
            </span>
            {fleet ? (
              <Link
                href={`/fleets/${fleet.id}`}
                className="font-medium text-ltek-700 hover:text-ltek-800"
              >
                {fleet.name}
              </Link>
            ) : (
              <span className="text-slate-400">Unassigned account</span>
            )}
            <span className="tabular">
              Plate {unit.licensePlate} ({unit.state})
            </span>
            <span className="tabular">DOT {unit.dotNumber ?? '—'}</span>
          </span>
        }
        actions={
          <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200">
            <p className="text-xs text-slate-500">VIN</p>
            <p className="font-mono text-sm font-medium tracking-tight text-slate-900">
              {unit.vin}
            </p>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Odometer"
          value={unit.odometer > 0 ? miles(unit.odometer) : '—'}
          hint={isTrailer ? 'Trailers are not metered' : 'Last reported reading'}
          icon={<Gauge className="size-4" />}
        />
        <StatTile
          label="Engine hours"
          value={unit.engine ? engineHours(unit.engine.hours) : '—'}
          hint={unit.engine ? `${unit.engine.make} ${unit.engine.model}` : 'No engine on this unit'}
          icon={<Wrench className="size-4" />}
        />
        <StatTile
          label="Visits"
          value={unitJobs.length}
          hint={`${unitSessions.length} diagnostic ${unitSessions.length === 1 ? 'session' : 'sessions'}`}
          icon={<Truck className="size-4" />}
        />
        <StatTile
          label="Lifetime spend"
          value={money(lifetimeSpend)}
          hint="Invoiced repairs on this unit"
          icon={<ClipboardCheck className="size-4" />}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-4">
        {/* Spec card ------------------------------------------------- */}
        <Card className="xl:col-span-1">
          <CardHeader
            title="Specification"
            subtitle="As recorded on the unit file"
            icon={<Truck className="size-4" />}
          />
          <CardBody>
            <dl className="divide-y divide-slate-100">
              <DetailRow
                label="Equipment type"
                value={UNIT_TYPE_LABELS[unit.type]}
              />
              <DetailRow
                label="Engine"
                value={
                  unit.engine ? `${unit.engine.make} ${unit.engine.model}` : '—'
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
                label="Odometer"
                value={
                  <span className="tabular">
                    {unit.odometer > 0 ? miles(unit.odometer) : '—'}
                  </span>
                }
              />
              <DetailRow
                label="Engine hours"
                value={
                  <span className="tabular">
                    {unit.engine ? engineHours(unit.engine.hours) : '—'}
                  </span>
                }
              />
              <DetailRow
                label="In service since"
                value={<span className="tabular">{unit.year}</span>}
              />
              <DetailRow
                label="VIN"
                value={<span className="font-mono text-xs">{unit.vin}</span>}
              />
            </dl>
            {unit.notes ? (
              <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                {unit.notes}
              </p>
            ) : null}
          </CardBody>
        </Card>

        {/* Tabs ------------------------------------------------------ */}
        <div className="xl:col-span-3">
          <Tabs
            active={tab}
            onChange={(id) => setTab(id as TabId)}
            tabs={[
              { id: 'service', label: 'Service History', count: unitJobs.length },
              {
                id: 'diagnostics',
                label: 'Diagnostic History',
                count: unitSessions.length,
              },
              {
                id: 'compliance',
                label: 'Compliance',
                count: complianceByType.size,
              },
              { id: 'pm', label: 'PM Schedule' },
              { id: 'photos', label: 'Photos', count: photos.length },
            ]}
          />

          <div className="mt-5">
            {/* Service history --------------------------------------- */}
            {tab === 'service' ? (
              <Card>
                {unitJobs.length === 0 ? (
                  <EmptyState
                    icon={<Wrench className="size-5" />}
                    title="No service history"
                    description="This unit has not been through the shop yet."
                  />
                ) : (
                  <TableWrap>
                    <thead>
                      <tr>
                        <Th>Date</Th>
                        <Th>RO</Th>
                        <Th>Complaint</Th>
                        <Th>Service</Th>
                        <Th>Status</Th>
                        <Th align="right">Invoiced</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {unitJobs.map((job) => {
                        const invoice = invoiceByJob.get(job.id);
                        return (
                          <Tr key={job.id}>
                            <Td className="whitespace-nowrap text-slate-500">
                              {shortDate(job.checkedInAt ?? job.createdAt)}
                            </Td>
                            <Td>
                              <Link
                                href={`/jobs/${job.id}`}
                                className="tabular font-semibold text-slate-900 hover:text-ltek-700"
                              >
                                {job.jobNumber}
                              </Link>
                              {job.odometerIn ? (
                                <p className="tabular text-xs text-slate-400">
                                  {number(job.odometerIn)} mi in
                                </p>
                              ) : null}
                            </Td>
                            <Td>
                              <p className="line-clamp-2 max-w-sm text-slate-600">
                                {job.complaint}
                              </p>
                            </Td>
                            <Td>
                              <div className="flex flex-wrap gap-1">
                                {job.serviceTypes.map((type) => (
                                  <Badge key={type} size="sm">
                                    {SERVICE_TYPE_LABELS[type]}
                                  </Badge>
                                ))}
                              </div>
                            </Td>
                            <Td>
                              <JobStatusBadge status={job.status} size="sm" />
                            </Td>
                            <Td align="right" className="tabular">
                              {invoice ? (
                                <Link
                                  href={`/invoices/${invoice.id}`}
                                  className="font-medium text-slate-900 hover:text-ltek-700"
                                >
                                  {money(invoice.total)}
                                </Link>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </Td>
                          </Tr>
                        );
                      })}
                    </tbody>
                  </TableWrap>
                )}
              </Card>
            ) : null}

            {/* Diagnostic history ------------------------------------ */}
            {tab === 'diagnostics' ? (
              unitSessions.length === 0 ? (
                <Card>
                  <EmptyState
                    icon={<Stethoscope className="size-5" />}
                    title="No diagnostic sessions"
                    description="Fault codes, live data and root cause findings appear here once this unit has been through diagnosis."
                  />
                </Card>
              ) : (
                <div className="space-y-4">
                  {unitSessions.map((session) => (
                    <DiagnosticSessionCard
                      key={session.id}
                      session={session}
                      job={jobIndex.get(session.jobId)}
                      tech={staffIndex.get(session.techId)}
                      targetMinutes={settings.diagnosticSLAMinutes}
                    />
                  ))}
                </div>
              )
            ) : null}

            {/* Compliance -------------------------------------------- */}
            {tab === 'compliance' ? (
              <Card>
                <CardHeader
                  title="Inspection compliance"
                  subtitle="Every inspection type LTEK tracks for this unit"
                  icon={<ClipboardCheck className="size-4" />}
                />
                <TableWrap>
                  <thead>
                    <tr>
                      <Th>Inspection</Th>
                      <Th>Last performed</Th>
                      <Th>Expires</Th>
                      <Th>Status</Th>
                      <Th>Certificate</Th>
                      <Th>Performed by</Th>
                      <Th align="right">Action</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {COMPLIANCE_TYPES.map((type) => {
                      const record = complianceByType.get(type);
                      const notApplicable =
                        isTrailer &&
                        (type === 'bit' || type === 'carb_clean_truck_check');
                      const bookedAt = booked[type];

                      return (
                        <Tr key={type}>
                          <Td className="font-medium text-slate-800">
                            {INSPECTION_TYPE_LABELS[type]}
                          </Td>
                          <Td className="text-slate-500">
                            {record?.performedAt
                              ? shortDate(record.performedAt)
                              : '—'}
                          </Td>
                          <Td className="text-slate-600">
                            {record ? (
                              <>
                                {shortDate(record.expiresAt)}
                                <span className="ml-2 text-xs text-slate-400">
                                  {duePhrase(record.expiresAt)}
                                </span>
                              </>
                            ) : (
                              '—'
                            )}
                          </Td>
                          <Td>
                            {record ? (
                              <ComplianceBadge
                                expiresAt={record.expiresAt}
                                size="sm"
                              />
                            ) : notApplicable ? (
                              <Badge size="sm">Not applicable</Badge>
                            ) : (
                              <Badge
                                tone="bg-amber-50 text-amber-800 ring-amber-200"
                                dot="bg-amber-500"
                                size="sm"
                              >
                                No record
                              </Badge>
                            )}
                          </Td>
                          <Td className="font-mono text-xs text-slate-500">
                            {record?.certificateNumber ?? '—'}
                          </Td>
                          <Td className="text-slate-600">
                            {record
                              ? record.performedBy === 'ltek'
                                ? 'LTEK Diagnostics'
                                : 'External shop'
                              : '—'}
                          </Td>
                          <Td align="right">
                            {notApplicable ? (
                              <span className="text-xs text-slate-400">
                                Trailers exempt
                              </span>
                            ) : bookedAt ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                                <CheckCircle2 className="size-4" />
                                Booked {dateTime(bookedAt)}
                              </span>
                            ) : (
                              <Button
                                size="sm"
                                variant="secondary"
                                loading={booking === type}
                                disabled={booking !== null}
                                icon={<CalendarClock className="size-4" />}
                                onClick={() => bookInspection(type)}
                              >
                                Book inspection
                              </Button>
                            )}
                          </Td>
                        </Tr>
                      );
                    })}
                  </tbody>
                </TableWrap>

                {Object.keys(booked).length > 0 ? (
                  <CardBody className="border-t border-slate-100">
                    <p className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
                      <CheckCircle2 className="size-4 shrink-0" />
                      <span>
                        {Object.keys(booked).length}{' '}
                        {Object.keys(booked).length === 1
                          ? 'inspection'
                          : 'inspections'}{' '}
                        requested for Unit {unit.unitNumber}.{' '}
                        <Link
                          href="/schedule"
                          className="font-medium underline underline-offset-2"
                        >
                          Open the schedule
                        </Link>{' '}
                        to confirm the slot.
                      </span>
                    </p>
                  </CardBody>
                ) : null}
              </Card>
            ) : null}

            {/* PM schedule ------------------------------------------- */}
            {tab === 'pm' ? (
              <Card>
                <CardHeader
                  title="Preventive maintenance"
                  subtitle="Interval, last service and how much of it has been used"
                  icon={<CalendarClock className="size-4" />}
                />
                {!pm ? (
                  <EmptyState
                    icon={<CalendarClock className="size-5" />}
                    title="No PM schedule set"
                    description="Add a maintenance interval so this unit gets called in before it fails on the road."
                  />
                ) : (
                  <CardBody>
                    <PMSchedulePanel
                      intervalType={pm.intervalType}
                      intervalValue={pm.intervalValue}
                      lastServiceAt={pm.lastServiceAt}
                      lastServiceOdometer={pm.lastServiceOdometer}
                      lastServiceHours={pm.lastServiceHours}
                      nextDueAt={pm.nextDueAt}
                      nextDueOdometer={pm.nextDueOdometer}
                      nextDueHours={pm.nextDueHours}
                      currentOdometer={unit.odometer}
                      currentHours={unit.engine?.hours}
                    />
                  </CardBody>
                )}
              </Card>
            ) : null}

            {/* Photos ------------------------------------------------ */}
            {tab === 'photos' ? (
              <Card>
                <CardHeader
                  title="Photo evidence"
                  subtitle="Captured during diagnosis and inspections on this unit"
                  icon={<Images className="size-4" />}
                />
                {photos.length === 0 ? (
                  <EmptyState
                    icon={<Images className="size-5" />}
                    title="No photos on file"
                    description="Technicians attach photos to failed inspection items and diagnostic findings — none have been captured for this unit yet."
                  />
                ) : (
                  <CardBody>
                    <PhotoGrid
                      attachments={photos}
                      onSelect={setPreview}
                      size="md"
                    />
                  </CardBody>
                )}
              </Card>
            ) : null}
          </div>
        </div>
      </div>

      <Modal
        open={preview !== null}
        onClose={() => setPreview(null)}
        title={preview?.caption ?? 'Photo'}
        subtitle={preview ? dateTime(preview.capturedAt) : undefined}
        size="lg"
      >
        {preview ? (
          <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-slate-100">
            <Image
              src={preview.url}
              alt={preview.caption ?? 'Unit photo'}
              fill
              sizes="768px"
              className="object-contain"
            />
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function PMSchedulePanel({
  intervalType,
  intervalValue,
  lastServiceAt,
  lastServiceOdometer,
  lastServiceHours,
  nextDueAt,
  nextDueOdometer,
  nextDueHours,
  currentOdometer,
  currentHours,
}: {
  intervalType: 'mileage' | 'engine_hours' | 'calendar';
  intervalValue: number;
  lastServiceAt?: string;
  lastServiceOdometer?: number;
  lastServiceHours?: number;
  nextDueAt?: string;
  nextDueOdometer?: number;
  nextDueHours?: number;
  currentOdometer: number;
  currentHours?: number;
}) {
  const intervalLabel =
    intervalType === 'mileage'
      ? `Every ${miles(intervalValue)}`
      : intervalType === 'engine_hours'
        ? `Every ${engineHours(intervalValue)}`
        : `Every ${intervalValue} days`;

  let used = 0;
  let usedLabel = '—';
  let remainingLabel = '—';

  if (intervalType === 'mileage' && lastServiceOdometer !== undefined) {
    used = currentOdometer - lastServiceOdometer;
    usedLabel = `${miles(Math.max(0, used))} since last service`;
    const remaining = (nextDueOdometer ?? lastServiceOdometer + intervalValue) -
      currentOdometer;
    remainingLabel =
      remaining >= 0
        ? `${miles(remaining)} remaining`
        : `${miles(Math.abs(remaining))} past due`;
  } else if (intervalType === 'engine_hours' && lastServiceHours !== undefined) {
    used = (currentHours ?? lastServiceHours) - lastServiceHours;
    usedLabel = `${engineHours(Math.max(0, used))} since last service`;
    const remaining =
      (nextDueHours ?? lastServiceHours + intervalValue) -
      (currentHours ?? lastServiceHours);
    remainingLabel =
      remaining >= 0
        ? `${engineHours(remaining)} remaining`
        : `${engineHours(Math.abs(remaining))} past due`;
  } else if (intervalType === 'calendar' && lastServiceAt) {
    used = Math.max(0, -daysUntil(lastServiceAt));
    usedLabel = `${used} ${used === 1 ? 'day' : 'days'} since last service`;
    if (nextDueAt) {
      remainingLabel = duePhrase(nextDueAt);
    }
  }

  const progress = intervalValue > 0 ? used / intervalValue : 0;
  const overdue =
    progress >= 1 || (nextDueAt !== undefined && daysUntil(nextDueAt) < 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg bg-slate-50 px-3 py-2.5">
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
            Interval
          </p>
          <p className="tabular mt-1 text-sm font-semibold text-slate-900">
            {intervalLabel}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {intervalType === 'mileage'
              ? 'Mileage based'
              : intervalType === 'engine_hours'
                ? 'Engine-hour based'
                : 'Calendar based'}
          </p>
        </div>
        <div className="rounded-lg bg-slate-50 px-3 py-2.5">
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
            Last service
          </p>
          <p className="tabular mt-1 text-sm font-semibold text-slate-900">
            {lastServiceAt ? shortDate(lastServiceAt) : '—'}
          </p>
          <p className="tabular mt-0.5 text-xs text-slate-500">
            {lastServiceOdometer !== undefined
              ? miles(lastServiceOdometer)
              : lastServiceHours !== undefined
                ? engineHours(lastServiceHours)
                : 'No reading recorded'}
          </p>
        </div>
        <div
          className={`rounded-lg px-3 py-2.5 ${
            overdue ? 'bg-red-50' : 'bg-slate-50'
          }`}
        >
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
            Next due
          </p>
          <p
            className={`tabular mt-1 text-sm font-semibold ${
              overdue ? 'text-red-700' : 'text-slate-900'
            }`}
          >
            {intervalType === 'mileage' && nextDueOdometer !== undefined
              ? miles(nextDueOdometer)
              : intervalType === 'engine_hours' && nextDueHours !== undefined
                ? engineHours(nextDueHours)
                : nextDueAt
                  ? shortDate(nextDueAt)
                  : '—'}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {nextDueAt && intervalType !== 'calendar'
              ? `or ${shortDate(nextDueAt)} · ${duePhrase(nextDueAt)}`
              : remainingLabel}
          </p>
        </div>
      </div>

      <div>
        <SectionTitle>Interval used</SectionTitle>
        <PMProgressBar value={progress} />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-slate-500">{usedLabel}</span>
          <span
            className={`tabular font-medium ${
              overdue ? 'text-red-700' : 'text-slate-700'
            }`}
          >
            {Math.round(Math.max(0, progress) * 100)}% of interval ·{' '}
            {remainingLabel}
          </span>
        </div>
      </div>

      {overdue ? (
        <p className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-800">
          <AlertTriangle className="size-4 shrink-0" />
          This unit is past its PM interval — schedule the service before it is
          dispatched again.
        </p>
      ) : null}
    </div>
  );
}
