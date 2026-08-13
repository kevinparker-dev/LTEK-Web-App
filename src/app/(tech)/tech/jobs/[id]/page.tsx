'use client';

import {
  ClipboardCheck,
  Loader2,
  Minus,
  Phone,
  Plus,
  Stethoscope,
  Truck,
  Wrench,
} from 'lucide-react';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/shared/Chrome';
import {
  DiagnosticSLA,
  DowntimeClock,
  JobStatusBadge,
  PriorityBadge,
} from '@/components/shared/Domain';
import { BigLink, TechPageHeader, TechSectionTitle } from '@/components/tech/Bits';
import { cn } from '@/lib/cn';
import {
  SERVICE_TYPE_LABELS,
  WORK_ITEM_STATUS_CONFIG,
} from '@/lib/constants';
import {
  diagnosticMinutes,
  engineHours,
  miles,
  phone as formatPhone,
  pluralize,
  vinShort,
} from '@/lib/format';
import { indexById, useDemo, delay } from '@/lib/store';
import type { WorkItemStatus } from '@/lib/types';

const STATUS_ORDER: WorkItemStatus[] = [
  'not_started',
  'in_progress',
  'blocked_parts',
  'complete',
];

const HOUR_STEPS = [-0.5, 0.25, 0.5, 1] as const;

export default function TechJobPage() {
  const params = useParams<{ id: string }>();
  const jobId = params.id;

  const jobs = useDemo((s) => s.jobs);
  const units = useDemo((s) => s.units);
  const fleets = useDemo((s) => s.fleets);
  const contacts = useDemo((s) => s.contacts);
  const bays = useDemo((s) => s.bays);
  const sessions = useDemo((s) => s.diagnosticSessions);
  const inspections = useDemo((s) => s.inspections);
  const workOrderItems = useDemo((s) => s.workOrderItems);
  const settings = useDemo((s) => s.settings);
  const setWorkItemStatus = useDemo((s) => s.setWorkItemStatus);
  const logWorkItemHours = useDemo((s) => s.logWorkItemHours);

  const [pendingItem, setPendingItem] = useState<string | null>(null);

  const job = useMemo(() => jobs.find((item) => item.id === jobId), [jobs, jobId]);
  const unitIndex = useMemo(() => indexById(units), [units]);
  const fleetIndex = useMemo(() => indexById(fleets), [fleets]);
  const contactIndex = useMemo(() => indexById(contacts), [contacts]);
  const bayIndex = useMemo(() => indexById(bays), [bays]);

  const session = useMemo(
    () => sessions.find((item) => item.jobId === jobId),
    [sessions, jobId],
  );
  const inspection = useMemo(
    () =>
      inspections.find((item) => item.jobId === jobId && !item.completedAt) ??
      inspections.find((item) => item.jobId === jobId),
    [inspections, jobId],
  );
  const items = useMemo(
    () => workOrderItems.filter((item) => item.jobId === jobId),
    [workOrderItems, jobId],
  );

  if (!job) {
    return (
      <div className="rounded-xl bg-white ring-1 ring-slate-200">
        <EmptyState
          icon={<Truck className="size-5" />}
          title="Job not found"
          description="This repair order is not in the system. Head back to your job list."
        />
      </div>
    );
  }

  const unit = unitIndex.get(job.unitId);
  const fleet = fleetIndex.get(job.fleetId);
  const contact = contactIndex.get(job.contactId);
  const bay = job.bayId ? bayIndex.get(job.bayId) : undefined;
  const completeItems = items.filter((item) => item.status === 'complete').length;
  const totalHours = items.reduce((sum, item) => sum + item.hoursLogged, 0);

  async function changeStatus(itemId: string, status: WorkItemStatus) {
    setPendingItem(itemId);
    await delay(300);
    setWorkItemStatus(itemId, status);
    setPendingItem(null);
  }

  return (
    <div>
      <TechPageHeader
        backHref="/tech"
        backLabel="My Jobs"
        title={`Unit ${unit?.unitNumber ?? '—'}`}
        subtitle={`${job.jobNumber} · ${fleet?.name ?? 'Customer on file'}`}
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <JobStatusBadge status={job.status} />
        <PriorityBadge priority={job.priority} />
        {job.location === 'mobile' ? (
          <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700 ring-1 ring-violet-200 ring-inset">
            Mobile call
          </span>
        ) : null}
        <DowntimeClock
          checkedInAt={job.checkedInAt}
          readyAt={job.readyAt}
          promisedAt={job.promisedAt}
        />
      </div>

      {/* Complaint --------------------------------------------------- */}
      <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <TechSectionTitle>Driver complaint</TechSectionTitle>
        <p className="text-base leading-relaxed text-slate-900">
          {job.complaint}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {job.serviceTypes.map((type) => (
            <span
              key={type}
              className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
            >
              {SERVICE_TYPE_LABELS[type]}
            </span>
          ))}
        </div>
      </section>

      {/* Unit spec --------------------------------------------------- */}
      <section className="mt-4 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <TechSectionTitle>Unit</TechSectionTitle>
        {unit ? (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <SpecRow label="Truck" value={`${unit.year} ${unit.make} ${unit.model}`} />
            <SpecRow
              label="Engine"
              value={
                unit.engine
                  ? `${unit.engine.make} ${unit.engine.model}`
                  : 'No engine on file'
              }
            />
            <SpecRow label="VIN" value={vinShort(unit.vin)} />
            <SpecRow label="Plate" value={`${unit.licensePlate} (${unit.state})`} />
            <SpecRow label="Odometer" value={miles(job.odometerIn ?? unit.odometer)} />
            <SpecRow
              label="Engine hours"
              value={
                job.engineHoursIn
                  ? engineHours(job.engineHoursIn)
                  : unit.engine
                    ? engineHours(unit.engine.hours)
                    : '—'
              }
            />
            <SpecRow label="ECM serial" value={unit.engine?.ecmSerial ?? '—'} />
            <SpecRow label="Bay" value={bay?.name ?? 'Not assigned'} />
          </dl>
        ) : (
          <p className="text-sm text-slate-500">Unit record unavailable.</p>
        )}
      </section>

      {/* Customer ---------------------------------------------------- */}
      <section className="mt-4 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <TechSectionTitle>Customer</TechSectionTitle>
        <p className="text-base font-semibold text-slate-900">
          {fleet?.name ?? 'Customer on file'}
        </p>
        {contact ? (
          <>
            <p className="mt-0.5 text-sm text-slate-600">{contact.name}</p>
            <a
              href={`tel:${contact.phone}`}
              className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-white text-base font-semibold text-slate-900 ring-1 ring-slate-300 active:bg-slate-100"
            >
              <Phone className="size-5" />
              {formatPhone(contact.phone)}
            </a>
          </>
        ) : null}
        {job.poNumber ? (
          <p className="mt-3 text-sm text-slate-600">
            PO on file: <span className="tabular font-medium">{job.poNumber}</span>
          </p>
        ) : null}
        {job.location === 'mobile' && job.mobileAddress ? (
          <p className="mt-3 text-sm text-slate-600">
            On site: {job.mobileAddress.line1}, {job.mobileAddress.city}
          </p>
        ) : null}
      </section>

      {/* Actions ----------------------------------------------------- */}
      <section className="mt-6 space-y-3">
        <TechSectionTitle>What are you doing next?</TechSectionTitle>

        {session ? (
          <BigLink
            href={`/tech/jobs/${job.id}/diagnosis`}
            icon={<Stethoscope className="size-6" />}
            label={session.completedAt ? 'Review diagnosis' : 'Start diagnosis'}
            hint={
              session.completedAt
                ? `Completed in ${diagnosticMinutes(session.startedAt, session.completedAt)} min`
                : `Running against the ${settings.diagnosticSLAMinutes}-minute promise`
            }
          />
        ) : (
          <p className="rounded-xl bg-white px-4 py-3 text-sm text-slate-500 ring-1 ring-slate-200">
            No diagnostic session has been opened on this repair order. The
            advisor opens one at check-in when the job needs diagnosis.
          </p>
        )}

        {inspection ? (
          <BigLink
            href={`/tech/jobs/${job.id}/inspection`}
            icon={<ClipboardCheck className="size-6" />}
            label={inspection.completedAt ? 'Review inspection' : 'Run inspection'}
            hint={
              inspection.completedAt
                ? `Completed · result ${inspection.overallResult ?? 'pending'}`
                : `${inspection.results.length} ${pluralize(inspection.results.length, 'item')} on the sheet`
            }
            tone="dark"
          />
        ) : (
          <p className="rounded-xl bg-white px-4 py-3 text-sm text-slate-500 ring-1 ring-slate-200">
            No inspection sheet is attached to this repair order.
          </p>
        )}

        {session && !session.completedAt ? (
          <div className="flex items-center justify-between rounded-xl bg-white px-4 py-3 ring-1 ring-slate-200">
            <span className="text-sm font-medium text-slate-600">
              Diagnostic clock
            </span>
            <DiagnosticSLA
              minutes={diagnosticMinutes(session.startedAt)}
              targetMinutes={settings.diagnosticSLAMinutes}
            />
          </div>
        ) : null}
      </section>

      {/* Work order -------------------------------------------------- */}
      <section className="mt-6">
        <TechSectionTitle count={items.length}>Work order</TechSectionTitle>

        {items.length === 0 ? (
          <div className="rounded-xl bg-white ring-1 ring-slate-200">
            <EmptyState
              icon={<Wrench className="size-5" />}
              title="No approved work yet"
              description="Work items appear here once the customer approves the estimate."
            />
          </div>
        ) : (
          <>
            <p className="mb-2 text-sm text-slate-500">
              {completeItems} of {items.length} complete ·{' '}
              <span className="tabular">{totalHours.toFixed(2)}</span> hrs logged
            </p>
            <ul className="space-y-3">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
                >
                  <p className="text-base font-semibold text-slate-900">
                    {item.description}
                  </p>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {STATUS_ORDER.map((status) => {
                      const config = WORK_ITEM_STATUS_CONFIG[status];
                      const active = item.status === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() => changeStatus(item.id, status)}
                          disabled={pendingItem === item.id}
                          className={cn(
                            'flex min-h-12 items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-semibold transition-colors',
                            active
                              ? 'bg-slate-900 text-white'
                              : 'bg-slate-100 text-slate-700 active:bg-slate-200',
                            pendingItem === item.id && 'opacity-60',
                          )}
                        >
                          {pendingItem === item.id && active ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <span
                              className={cn(
                                'size-2 rounded-full',
                                active ? 'bg-white' : config.dot,
                              )}
                            />
                          )}
                          {config.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-3 border-t border-slate-100 pt-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-600">
                        Hours logged
                      </span>
                      <span className="tabular text-lg font-bold text-slate-900">
                        {item.hoursLogged.toFixed(2)}
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-4 gap-2">
                      {HOUR_STEPS.map((step) => (
                        <button
                          key={step}
                          type="button"
                          onClick={() => logWorkItemHours(item.id, step)}
                          disabled={step < 0 && item.hoursLogged === 0}
                          className="flex min-h-12 items-center justify-center gap-1 rounded-lg bg-ltek-50 text-sm font-bold text-ltek-800 ring-1 ring-ltek-200 active:bg-ltek-100 disabled:opacity-40"
                        >
                          {step < 0 ? (
                            <Minus className="size-3.5" />
                          ) : (
                            <Plus className="size-3.5" />
                          )}
                          {Math.abs(step)}
                        </button>
                      ))}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}

function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">
        {label}
      </dt>
      <dd className="mt-0.5 font-medium text-slate-900">{value}</dd>
    </div>
  );
}
