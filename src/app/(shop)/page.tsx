'use client';

import {
  AlertTriangle,
  ArrowRight,
  ClipboardCheck,
  Clock,
  DollarSign,
  Stethoscope,
  ThumbsUp,
  Truck,
  Wrench,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { EmptyState, PageHeader } from '@/components/shared/Chrome';
import { MetricCard } from '@/components/shared/MetricCard';
import {
  ComplianceBadge,
  DowntimeClock,
  JobStatusBadge,
  PriorityBadge,
} from '@/components/shared/Domain';
import { JOB_BOARD_COLUMNS, JOB_STATUS_CONFIG, INSPECTION_TYPE_SHORT } from '@/lib/constants';
import { duePhrase, longDuration, money, moneyCompact, percent, relativeTime } from '@/lib/format';
import {
  approvalRate,
  averageDiagnosticTime,
  averageDowntime,
  closedJobs,
  complianceBuckets,
  complianceHealth,
  diagnosticsWithinTarget,
  downtimeWindow,
  percentChange,
  revenueSince,
  revenueWindow,
  trucksInShop,
  weeklyDiagnosticMinutes,
  weeklyDowntime,
  weeklyRevenue,
} from '@/lib/metrics';
import { indexById, useDemo } from '@/lib/store';

/** Kept outside the component so reading the clock stays out of render. */
function cutoffDaysAgo(days: number): number {
  return Date.now() - days * 24 * 60 * 60 * 1000;
}

export default function DashboardPage() {
  const router = useRouter();
  const jobs = useDemo((s) => s.jobs);
  const units = useDemo((s) => s.units);
  const fleets = useDemo((s) => s.fleets);
  const invoices = useDemo((s) => s.invoices);
  const estimates = useDemo((s) => s.estimates);
  const sessions = useDemo((s) => s.diagnosticSessions);
  const compliance = useDemo((s) => s.compliance);
  const settings = useDemo((s) => s.settings);

  const unitIndex = useMemo(() => indexById(units), [units]);
  const fleetIndex = useMemo(() => indexById(fleets), [fleets]);

  const inShop = useMemo(() => trucksInShop(jobs), [jobs]);
  const closed = useMemo(() => closedJobs(jobs), [jobs]);

  const awaitingApproval = useMemo(
    () =>
      jobs
        .filter((job) => job.status === 'awaiting_approval')
        .sort(
          (a, b) =>
            new Date(a.checkedInAt ?? a.createdAt).getTime() -
            new Date(b.checkedInAt ?? b.createdAt).getTime(),
        ),
    [jobs],
  );

  const buckets = useMemo(() => complianceBuckets(compliance), [compliance]);
  const revenue30 = useMemo(() => revenueSince(invoices, 30), [invoices]);
  const invoicesLast30 = useMemo(() => {
    const cutoff = cutoffDaysAgo(30);
    return invoices.filter(
      (inv) => inv.status !== 'void' && new Date(inv.issuedAt).getTime() >= cutoff,
    ).length;
  }, [invoices]);
  const avgDowntime = useMemo(() => averageDowntime(closed), [closed]);
  const avgDiagnostic = useMemo(
    () => averageDiagnosticTime(sessions),
    [sessions],
  );
  const approval = useMemo(() => approvalRate(estimates), [estimates]);

  /* Trend context — every headline number is compared with the window before it. */
  const revenuePrev30 = useMemo(
    () => revenueWindow(invoices, 30, 30),
    [invoices],
  );
  const revenueSeries = useMemo(() => weeklyRevenue(invoices, 8), [invoices]);

  const downtime30 = useMemo(() => downtimeWindow(jobs, 0, 30), [jobs]);
  const downtimePrev30 = useMemo(() => downtimeWindow(jobs, 30, 30), [jobs]);
  const downtimeSeries = useMemo(() => weeklyDowntime(jobs, 8), [jobs]);

  const diagnosticSeries = useMemo(
    () => weeklyDiagnosticMinutes(sessions, 8),
    [sessions],
  );
  const onPromise = useMemo(
    () => diagnosticsWithinTarget(sessions, settings.diagnosticSLAMinutes),
    [sessions, settings.diagnosticSLAMinutes],
  );

  const health = useMemo(() => complianceHealth(compliance), [compliance]);

  const awaitingValue = useMemo(
    () =>
      awaitingApproval.reduce((sum, job) => {
        const estimate = estimates.find((item) => item.jobId === job.id);
        return sum + (estimate?.total ?? 0);
      }, 0),
    [awaitingApproval, estimates],
  );

  const columnCounts = useMemo(
    () =>
      JOB_BOARD_COLUMNS.map((status) => ({
        status,
        count: jobs.filter((job) => job.status === status).length,
      })),
    [jobs],
  );

  const recentActivity = useMemo(
    () =>
      jobs
        .flatMap((job) =>
          job.statusHistory.slice(-1).map((event) => ({ job, event })),
        )
        .filter(({ job }) => job.status !== 'paid')
        .sort(
          (a, b) =>
            new Date(b.event.at).getTime() - new Date(a.event.at).getTime(),
        )
        .slice(0, 8),
    [jobs],
  );

  return (
    <div>
      <PageHeader
        title="Today at LTEK"
        subtitle={`${settings.hours} · ${inShop.length} trucks on site · ${settings.tagline}`}
        actions={
          <Link
            href="/jobs"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-ltek-600 px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-ltek-700"
          >
            Open job board
            <ArrowRight className="size-4" />
          </Link>
        }
      />

      {/* Metrics ---------------------------------------------------- */}
      {/* Six metrics in three columns, each with its own trend. */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard
          label="Trucks in shop"
          value={inShop.length}
          hint={`${jobs.filter((j) => j.status === 'scheduled').length} more scheduled`}
          icon={<Truck className="size-4" />}
          onClick={() => router.push('/jobs')}
        />
        <MetricCard
          label="Awaiting approval"
          value={awaitingApproval.length}
          hint={
            awaitingApproval.length > 0
              ? `${moneyCompact(awaitingValue)} of work on hold`
              : 'Nothing pending'
          }
          icon={<ThumbsUp className="size-4" />}
          tone={awaitingApproval.length > 3 ? 'warning' : 'default'}
          onClick={() => router.push('/jobs')}
        />
        <MetricCard
          label="Compliance overdue"
          value={buckets.overdue.length}
          hint={`${buckets.dueSoon.length} due within 30 days`}
          icon={<AlertTriangle className="size-4" />}
          tone={buckets.overdue.length > 0 ? 'danger' : 'success'}
          target={{
            value: health,
            max: 100,
            label: `Fleet compliance health ${percent(health)}`,
          }}
          onClick={() => router.push('/compliance')}
        />
        <MetricCard
          label="Revenue · 30 days"
          value={moneyCompact(revenue30)}
          hint={`${invoicesLast30} invoices issued`}
          icon={<DollarSign className="size-4" />}
          delta={{
            value: percentChange(revenue30, revenuePrev30),
            label: 'vs previous 30 days',
          }}
          series={revenueSeries}
        />
        <MetricCard
          label="Avg downtime"
          value={avgDowntime === null ? '—' : longDuration(avgDowntime)}
          hint={`Target ${settings.turnaroundSLAHours}h turnaround`}
          icon={<Clock className="size-4" />}
          tone="warning"
          delta={{
            value: percentChange(downtime30 ?? 0, downtimePrev30 ?? 0),
            label: 'vs previous 30 days',
            goodWhenUp: false,
          }}
          series={downtimeSeries}
        />
        <MetricCard
          label="Avg diagnostic"
          value={avgDiagnostic === null ? '—' : `${avgDiagnostic} min`}
          hint={`${onPromise}% inside the ${settings.diagnosticSLAMinutes}-minute promise`}
          icon={<Stethoscope className="size-4" />}
          tone={
            avgDiagnostic !== null && avgDiagnostic <= settings.diagnosticSLAMinutes
              ? 'success'
              : 'warning'
          }
          target={{
            value: onPromise,
            max: 100,
            label: `Target: every diagnosis inside ${settings.diagnosticSLAMinutes} minutes`,
          }}
          series={diagnosticSeries}
        />
      </div>

      {/* Board summary ---------------------------------------------- */}
      <Card className="mt-6">
        <CardHeader
          title="Shop floor"
          subtitle="Where every open job stands right now"
          icon={<Wrench className="size-4" />}
          action={
            <Link
              href="/jobs"
              className="text-sm font-medium text-ltek-700 hover:text-ltek-800"
            >
              View board
            </Link>
          }
        />
        <CardBody className="px-3 py-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9">
            {columnCounts.map(({ status, count }) => (
              <Link
                key={status}
                href={`/jobs?status=${status}`}
                className="rounded-lg border border-slate-200 px-3 py-2.5 transition-colors hover:border-ltek-300 hover:bg-ltek-50/40"
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className={`size-1.5 rounded-full ${JOB_STATUS_CONFIG[status].dot}`}
                  />
                  <span className="truncate text-xs font-medium text-slate-600">
                    {JOB_STATUS_CONFIG[status].label}
                  </span>
                </div>
                <p className="tabular mt-1 text-lg font-semibold text-slate-900">
                  {count}
                </p>
              </Link>
            ))}
          </div>
        </CardBody>
      </Card>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Awaiting approval ---------------------------------------- */}
        <Card className="xl:col-span-2">
          <CardHeader
            title="Waiting on the customer"
            subtitle="Estimates sent, no decision yet — these are the trucks losing time"
            icon={<ThumbsUp className="size-4" />}
          />
          {awaitingApproval.length === 0 ? (
            <EmptyState
              icon={<ThumbsUp className="size-5" />}
              title="Nothing waiting on approval"
              description="Every estimate sent has had a decision."
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {awaitingApproval.slice(0, 6).map((job) => {
                const unit = unitIndex.get(job.unitId);
                const fleet = fleetIndex.get(job.fleetId);
                const estimate = estimates.find((e) => e.jobId === job.id);
                return (
                  <li key={job.id}>
                    <Link
                      href={`/jobs/${job.id}`}
                      className="flex items-center gap-4 px-5 py-3 transition-colors hover:bg-slate-50"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900">
                            Unit {unit?.unitNumber ?? '—'}
                          </span>
                          <span className="text-sm text-slate-500">
                            {unit?.year} {unit?.make} {unit?.model}
                          </span>
                          <PriorityBadge priority={job.priority} />
                        </div>
                        <p className="mt-0.5 truncate text-sm text-slate-500">
                          {fleet?.name} · {job.jobNumber}
                        </p>
                      </div>
                      <div className="hidden text-right sm:block">
                        <p className="tabular text-sm font-semibold text-slate-900">
                          {estimate ? money(estimate.total) : '—'}
                        </p>
                        <DowntimeClock
                          checkedInAt={job.checkedInAt}
                          readyAt={job.readyAt}
                          promisedAt={job.promisedAt}
                          className="justify-end"
                        />
                      </div>
                      <ArrowRight className="size-4 shrink-0 text-slate-300" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* Compliance ------------------------------------------------ */}
        <Card>
          <CardHeader
            title="Compliance attention"
            subtitle="Overdue first, then due within 30 days"
            icon={<ClipboardCheck className="size-4" />}
            action={
              <Link
                href="/compliance"
                className="text-sm font-medium text-ltek-700 hover:text-ltek-800"
              >
                All
              </Link>
            }
          />
          {buckets.overdue.length === 0 && buckets.dueSoon.length === 0 ? (
            <EmptyState
              icon={<ClipboardCheck className="size-5" />}
              title="Every unit is current"
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {[...buckets.overdue, ...buckets.dueSoon]
                .slice(0, 7)
                .map((record) => {
                  const unit = unitIndex.get(record.unitId);
                  const fleet = unit ? fleetIndex.get(unit.fleetId) : undefined;
                  return (
                    <li key={record.id}>
                      <Link
                        href={`/units/${record.unitId}`}
                        className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-slate-50"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-slate-900">
                            Unit {unit?.unitNumber ?? '—'}
                            <Badge className="ml-2" size="sm">
                              {INSPECTION_TYPE_SHORT[record.type]}
                            </Badge>
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            {fleet?.name} · {duePhrase(record.expiresAt)}
                          </p>
                        </div>
                        <ComplianceBadge expiresAt={record.expiresAt} size="sm" />
                      </Link>
                    </li>
                  );
                })}
            </ul>
          )}
        </Card>
      </div>

      {/* Activity --------------------------------------------------- */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Recent activity"
            subtitle="Latest status change on each open job"
          />
          <ul className="divide-y divide-slate-100">
            {recentActivity.map(({ job, event }) => {
              const unit = unitIndex.get(job.unitId);
              return (
                <li key={`${job.id}-${event.at}`}>
                  <Link
                    href={`/jobs/${job.id}`}
                    className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-slate-50"
                  >
                    <JobStatusBadge status={event.status} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-sm text-slate-700">
                      Unit {unit?.unitNumber} · {job.jobNumber}
                    </span>
                    <span className="shrink-0 text-xs text-slate-400">
                      {relativeTime(event.at)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Quality" subtitle="How the shop is performing" />
          <CardBody className="space-y-4">
            <Metric
              label="Estimate approval rate"
              value={percent(approval)}
              detail="Share of quoted value customers approve"
              good={approval >= 70}
            />
            <Metric
              label="Diagnostics within 60 min"
              value={
                avgDiagnostic === null
                  ? '—'
                  : `${avgDiagnostic} min avg`
              }
              detail="LTEK's published promise"
              good={
                avgDiagnostic !== null &&
                avgDiagnostic <= settings.diagnosticSLAMinutes
              }
            />
            <Metric
              label="Open balance"
              value={money(
                invoices
                  .filter((i) => i.status !== 'paid' && i.status !== 'void')
                  .reduce((sum, i) => sum + i.balance, 0),
              )}
              detail={`${invoices.filter((i) => i.status === 'overdue').length} invoices overdue`}
              good={invoices.filter((i) => i.status === 'overdue').length === 0}
            />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  detail,
  good,
}: {
  label: string;
  value: string;
  detail: string;
  good: boolean;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-slate-700">{label}</p>
        <p
          className={`tabular text-sm font-semibold ${
            good ? 'text-emerald-700' : 'text-amber-700'
          }`}
        >
          {value}
        </p>
      </div>
      <p className="mt-0.5 text-xs text-slate-500">{detail}</p>
    </div>
  );
}
