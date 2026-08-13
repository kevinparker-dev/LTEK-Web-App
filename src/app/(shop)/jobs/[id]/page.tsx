'use client';

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Truck,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ApprovalTab } from '@/components/jobs/tabs/Approval';
import { DiagnosisTab } from '@/components/jobs/tabs/Diagnosis';
import { EstimateTab } from '@/components/jobs/tabs/Estimate';
import { HistoryTab } from '@/components/jobs/tabs/History';
import { InspectionTab } from '@/components/jobs/tabs/Inspection';
import { InvoiceTab } from '@/components/jobs/tabs/Invoice';
import { MessagesTab } from '@/components/jobs/tabs/Messages';
import { OverviewTab } from '@/components/jobs/tabs/Overview';
import { WorkOrderTab } from '@/components/jobs/tabs/WorkOrder';
import { EmptyState } from '@/components/shared/Chrome';
import {
  DowntimeClock,
  JobStatusBadge,
  PriorityBadge,
} from '@/components/shared/Domain';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Tabs, type TabItem } from '@/components/ui/Tabs';
import { cn } from '@/lib/cn';
import { JOB_PIPELINE, JOB_STATUS_CONFIG } from '@/lib/constants';
import { dateTime } from '@/lib/format';
import { byId, delay, useDemo } from '@/lib/store';
import type { JobStatus } from '@/lib/types';

export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  const jobId = params.id;

  const jobs = useDemo((s) => s.jobs);
  const units = useDemo((s) => s.units);
  const fleets = useDemo((s) => s.fleets);
  const estimates = useDemo((s) => s.estimates);
  const inspections = useDemo((s) => s.inspections);
  const workOrderItems = useDemo((s) => s.workOrderItems);
  const threads = useDemo((s) => s.threads);
  const setJobStatus = useDemo((s) => s.setJobStatus);

  const [tab, setTab] = useState('overview');
  const [advancing, setAdvancing] = useState(false);

  const job = jobs.find((item) => item.id === jobId);

  const tabs = useMemo<TabItem[]>(() => {
    if (!job) return [];
    const estimate = estimates.find((e) => e.jobId === job.id);
    return [
      { id: 'overview', label: 'Overview' },
      { id: 'diagnosis', label: 'Diagnosis' },
      {
        id: 'inspection',
        label: 'Inspection',
        count: inspections.filter((i) => i.jobId === job.id).length,
      },
      {
        id: 'estimate',
        label: 'Estimate',
        count: estimate?.lines.length,
      },
      { id: 'approval', label: 'Approval' },
      {
        id: 'workorder',
        label: 'Work Order',
        count: workOrderItems.filter((w) => w.jobId === job.id).length,
      },
      {
        id: 'messages',
        label: 'Messages',
        count: threads.find((t) => t.jobId === job.id)?.messages.length,
      },
      { id: 'invoice', label: 'Invoice' },
      { id: 'history', label: 'History' },
    ];
  }, [job, estimates, inspections, workOrderItems, threads]);

  if (!job) {
    return (
      <Card>
        <EmptyState
          icon={<Truck className="size-5" />}
          title="Job not found"
          description="This repair order does not exist in the demo dataset."
          action={
            <Link
              href="/jobs"
              className="inline-flex h-10 items-center rounded-lg bg-ltek-600 px-4 text-sm font-medium text-white hover:bg-ltek-700"
            >
              Back to the job board
            </Link>
          }
        />
      </Card>
    );
  }

  const unit = byId(units, job.unitId);
  const fleet = byId(fleets, job.fleetId);

  const pipelineIndex = JOB_PIPELINE.indexOf(job.status);
  const nextStatus: JobStatus | undefined =
    pipelineIndex >= 0 && pipelineIndex < JOB_PIPELINE.length - 1
      ? JOB_PIPELINE[pipelineIndex + 1]
      : undefined;

  async function handleAdvance() {
    if (!nextStatus || !job) return;
    setAdvancing(true);
    await delay();
    setJobStatus(job.id, nextStatus, 'Advanced from the job detail screen');
    setAdvancing(false);
  }

  return (
    <div>
      <Link
        href="/jobs"
        className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-700"
      >
        <ArrowLeft className="size-4" />
        Job board
      </Link>

      {/* Header ----------------------------------------------------- */}
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
              Unit {unit?.unitNumber ?? '—'}
            </h1>
            <JobStatusBadge status={job.status} />
            <PriorityBadge priority={job.priority} />
            {job.location === 'mobile' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700 ring-1 ring-violet-200 ring-inset">
                <MapPin className="size-3" />
                Mobile
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {unit ? `${unit.year} ${unit.make} ${unit.model}` : ''} ·{' '}
            {fleet ? (
              <Link
                href={`/fleets/${fleet.id}`}
                className="font-medium text-slate-600 hover:text-ltek-700"
              >
                {fleet.name}
              </Link>
            ) : (
              '—'
            )}{' '}
            · <span className="font-mono">{job.jobNumber}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200">
            <p className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">
              Downtime
            </p>
            <DowntimeClock
              checkedInAt={job.checkedInAt}
              readyAt={job.readyAt}
              promisedAt={job.promisedAt}
              className="mt-0.5 text-sm"
            />
          </div>

          {job.promisedAt ? (
            <div className="hidden rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200 sm:block">
              <p className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">
                Promised
              </p>
              <p className="mt-0.5 text-sm text-slate-700">
                {dateTime(job.promisedAt)}
              </p>
            </div>
          ) : null}

          {nextStatus ? (
            <Button
              variant="primary"
              loading={advancing}
              onClick={handleAdvance}
              icon={<ArrowRight className="size-4" />}
            >
              Move to {JOB_STATUS_CONFIG[nextStatus].label}
            </Button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 ring-1 ring-emerald-200">
              <CheckCircle2 className="size-4" />
              Job closed
            </span>
          )}
        </div>
      </div>

      {/* Pipeline trail --------------------------------------------- */}
      <div className="scroll-thin mb-5 -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="flex min-w-max items-center gap-1">
          {JOB_PIPELINE.map((status, index) => {
            const done = pipelineIndex >= 0 && index < pipelineIndex;
            const current = status === job.status;
            return (
              <div key={status} className="flex items-center gap-1">
                <div
                  className={cn(
                    'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors',
                    current
                      ? 'bg-ltek-600 text-white'
                      : done
                        ? 'bg-ltek-50 text-ltek-700'
                        : 'bg-slate-100 text-slate-400',
                  )}
                >
                  {done ? <CheckCircle2 className="size-3" /> : null}
                  {JOB_STATUS_CONFIG[status].label}
                </div>
                {index < JOB_PIPELINE.length - 1 ? (
                  <span
                    className={cn(
                      'h-px w-3',
                      done ? 'bg-ltek-300' : 'bg-slate-200',
                    )}
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <Tabs tabs={tabs} active={tab} onChange={setTab} className="mb-5" />

      {tab === 'overview' ? <OverviewTab job={job} /> : null}
      {tab === 'diagnosis' ? <DiagnosisTab job={job} /> : null}
      {tab === 'inspection' ? <InspectionTab job={job} /> : null}
      {tab === 'estimate' ? <EstimateTab job={job} /> : null}
      {tab === 'approval' ? <ApprovalTab job={job} /> : null}
      {tab === 'workorder' ? <WorkOrderTab job={job} /> : null}
      {tab === 'messages' ? <MessagesTab job={job} /> : null}
      {tab === 'invoice' ? <InvoiceTab job={job} /> : null}
      {tab === 'history' ? <HistoryTab job={job} /> : null}
    </div>
  );
}
