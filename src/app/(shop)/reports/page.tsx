'use client';

import {
  AlertTriangle,
  BarChart3,
  ClipboardCheck,
  Clock,
  DollarSign,
  Gauge,
  PieChart as PieChartIcon,
  Stethoscope,
  ThumbsUp,
  Timer,
  TrendingUp,
  Truck,
  Wrench,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  MeterBar,
  RevenueByMonthChart,
  ServiceRevenueChart,
  ThroughputChart,
  type MonthPoint,
  type ServiceRevenuePoint,
  type ThroughputPoint,
} from '@/components/reports/Charts';
import {
  ApprovalOutcomeChart,
  DowntimeTrendChart,
  RevenueThroughputChart,
  SLAGauge,
  ServiceMixDonut,
  type ApprovalOutcomePoint,
  type DowntimePoint,
  type ServiceMixSlice,
} from '@/components/reports/AdvancedCharts';
import { Avatar, EmptyState, PageHeader } from '@/components/shared/Chrome';
import { MetricCard } from '@/components/shared/MetricCard';
import { FaultCodeChip } from '@/components/shared/Domain';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { TableWrap, Td, Th, Tr } from '@/components/ui/Table';
import { cn } from '@/lib/cn';
import {
  JOB_BOARD_COLUMNS,
  JOB_STATUS_CONFIG,
  SERVICE_TYPE_LABELS,
} from '@/lib/constants';
import {
  complianceStatus,
  longDuration,
  money,
  moneyCompact,
  percent,
  pluralize,
} from '@/lib/format';
import {
  approvalRate,
  averageDiagnosticTime,
  averageDowntime,
  closedJobs,
  complianceHealth,
  diagnosticsWithinTarget,
  downtimeWindow,
  faultFrequency,
  jobsClosedWindow,
  percentChange,
  revenueByMonth,
  revenueWindow,
  technicianPerformance,
  weeklyDiagnosticMinutes,
  weeklyDowntime,
  weeklyJobsClosed,
  weeklyRevenue,
} from '@/lib/metrics';
import { indexById, useDemo } from '@/lib/store';
import type { Job, ServiceType } from '@/lib/types';

const RANGES = [30, 90, 180] as const;
type Range = (typeof RANGES)[number];

interface FleetDowntimeRow {
  fleetId: string;
  name: string;
  jobs: number;
  minutes: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Kept outside the component so reading the clock stays out of render. */
function cutoffFor(rangeDays: number): number {
  return Date.now() - rangeDays * DAY_MS;
}

export default function ReportsPage() {
  const jobs = useDemo((s) => s.jobs);
  const units = useDemo((s) => s.units);
  const fleets = useDemo((s) => s.fleets);
  const staff = useDemo((s) => s.staff);
  const invoices = useDemo((s) => s.invoices);
  const estimates = useDemo((s) => s.estimates);
  const sessions = useDemo((s) => s.diagnosticSessions);
  const workOrderItems = useDemo((s) => s.workOrderItems);
  const compliance = useDemo((s) => s.compliance);
  const settings = useDemo((s) => s.settings);

  const [range, setRange] = useState<Range>(90);

  const cutoff = useMemo(() => cutoffFor(range), [range]);

  const unitIndex = useMemo(() => indexById(units), [units]);
  const jobIndex = useMemo(() => indexById(jobs), [jobs]);
  const fleetIndex = useMemo(() => indexById(fleets), [fleets]);

  /* ---------------- Range slices ---------------- */

  const invoicesInRange = useMemo(
    () =>
      invoices.filter(
        (invoice) =>
          invoice.status !== 'void' &&
          new Date(invoice.issuedAt).getTime() >= cutoff,
      ),
    [invoices, cutoff],
  );

  const closedInRange = useMemo(
    () =>
      closedJobs(jobs).filter(
        (job) => new Date(job.createdAt).getTime() >= cutoff,
      ),
    [jobs, cutoff],
  );

  const sessionsInRange = useMemo(
    () =>
      sessions.filter(
        (session) => new Date(session.startedAt).getTime() >= cutoff,
      ),
    [sessions, cutoff],
  );

  const estimatesInRange = useMemo(
    () =>
      estimates.filter(
        (estimate) => new Date(estimate.createdAt).getTime() >= cutoff,
      ),
    [estimates, cutoff],
  );

  /* ---------------- Headline metrics ---------------- */

  const revenue = useMemo(
    () =>
      Math.round(
        invoicesInRange.reduce((sum, invoice) => sum + invoice.total, 0) * 100,
      ) / 100,
    [invoicesInRange],
  );
  const avgDowntime = useMemo(
    () => averageDowntime(closedInRange),
    [closedInRange],
  );
  const avgDiagnostic = useMemo(
    () => averageDiagnosticTime(sessionsInRange),
    [sessionsInRange],
  );
  const withinTarget = useMemo(
    () => diagnosticsWithinTarget(sessionsInRange, settings.diagnosticSLAMinutes),
    [sessionsInRange, settings.diagnosticSLAMinutes],
  );
  const approval = useMemo(
    () => approvalRate(estimatesInRange),
    [estimatesInRange],
  );

  /* ---------------- Trend comparisons ---------------- */

  const revenuePrevious = useMemo(
    () => revenueWindow(invoices, range, range),
    [invoices, range],
  );
  const closedPrevious = useMemo(
    () => jobsClosedWindow(jobs, range, range),
    [jobs, range],
  );
  const downtimePrevious = useMemo(
    () => downtimeWindow(jobs, range, range),
    [jobs, range],
  );

  const revenueSeries = useMemo(() => weeklyRevenue(invoices, 8), [invoices]);
  const jobsSeries = useMemo(() => weeklyJobsClosed(jobs, 8), [jobs]);
  const downtimeSeries = useMemo(() => weeklyDowntime(jobs, 8), [jobs]);
  const diagnosticSeries = useMemo(
    () => weeklyDiagnosticMinutes(sessions, 8),
    [sessions],
  );

  /* ---------------- Charts ---------------- */

  const monthly = useMemo<MonthPoint[]>(
    () => revenueByMonth(invoices, Math.max(2, Math.round(range / 30))),
    [invoices, range],
  );

  const throughput = useMemo<ThroughputPoint[]>(
    () =>
      JOB_BOARD_COLUMNS.map((status) => ({
        label: JOB_STATUS_CONFIG[status].label,
        short: JOB_STATUS_CONFIG[status].label.split(' ')[0] ?? status,
        count: jobs.filter((job) => job.status === status).length,
      })),
    [jobs],
  );

  const serviceRevenue = useMemo<ServiceRevenuePoint[]>(() => {
    const totals = new Map<ServiceType, { revenue: number; jobs: number }>();
    invoicesInRange.forEach((invoice) => {
      const job = jobIndex.get(invoice.jobId);
      const primary: ServiceType = job?.serviceTypes[0] ?? 'diagnostics';
      const bucket = totals.get(primary) ?? { revenue: 0, jobs: 0 };
      bucket.revenue = Math.round((bucket.revenue + invoice.total) * 100) / 100;
      bucket.jobs += 1;
      totals.set(primary, bucket);
    });
    return [...totals.entries()]
      .map(([type, bucket]) => ({
        label: SERVICE_TYPE_LABELS[type],
        revenue: bucket.revenue,
        jobs: bucket.jobs,
      }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [invoicesInRange, jobIndex]);

  /** Donut slices — top service lines, with the tail folded into "Other". */
  const serviceMix = useMemo<ServiceMixSlice[]>(() => {
    if (serviceRevenue.length === 0) return [];
    const top = serviceRevenue.slice(0, 6).map((point) => ({
      name: point.label,
      value: point.revenue,
    }));
    const rest = serviceRevenue.slice(6);
    if (rest.length > 0) {
      top.push({
        name: 'Other',
        value:
          Math.round(rest.reduce((sum, point) => sum + point.revenue, 0) * 100) /
          100,
      });
    }
    return top;
  }, [serviceRevenue]);

  /** Approved against declined quoted value, bucketed by the estimate's month. */
  const approvalOutcomes = useMemo<ApprovalOutcomePoint[]>(() => {
    const buckets = new Map<string, ApprovalOutcomePoint>();
    monthly.forEach((point) => {
      buckets.set(point.month, {
        month: point.month,
        approved: 0,
        declined: 0,
      });
    });

    estimates.forEach((estimate) => {
      const key = format(parseISO(estimate.createdAt), 'MMM');
      const bucket = buckets.get(key);
      if (!bucket) return;
      estimate.lines.forEach((line) => {
        if (line.decision === 'approved') bucket.approved += line.total;
        else if (line.decision === 'declined') bucket.declined += line.total;
      });
    });

    return [...buckets.values()].map((point) => ({
      month: point.month,
      approved: Math.round(point.approved * 100) / 100,
      declined: Math.round(point.declined * 100) / 100,
    }));
  }, [estimates, monthly]);

  /** Average downtime per week, in hours, over the last eight weeks. */
  const downtimeTrend = useMemo<DowntimePoint[]>(() => {
    const weeks = weeklyDowntime(jobs, 8);
    return weeks.map((minutes, index) => ({
      label: index === weeks.length - 1 ? 'This wk' : `wk ${index + 1}`,
      hours: Math.round((minutes / 60) * 10) / 10,
    }));
  }, [jobs]);

  /* ---------------- Technician performance ---------------- */

  const hoursByTech = useMemo(() => {
    const map = new Map<string, number>();
    workOrderItems.forEach((item) => {
      if (!item.assignedTechId) return;
      map.set(
        item.assignedTechId,
        (map.get(item.assignedTechId) ?? 0) + item.hoursLogged,
      );
    });
    return map;
  }, [workOrderItems]);

  const techRows = useMemo(
    () =>
      technicianPerformance(staff, closedInRange, sessionsInRange, hoursByTech),
    [staff, closedInRange, sessionsInRange, hoursByTech],
  );
  const maxTechJobs = Math.max(1, ...techRows.map((row) => row.jobs));

  /* ---------------- Fault codes ---------------- */

  const topFaults = useMemo(
    () => faultFrequency(sessionsInRange).slice(0, 10),
    [sessionsInRange],
  );
  const maxFaultCount = Math.max(1, ...topFaults.map((fault) => fault.count));

  /* ---------------- Downtime by fleet ---------------- */

  const downtimeByFleet = useMemo<FleetDowntimeRow[]>(() => {
    const grouped = new Map<string, Job[]>();
    closedInRange.forEach((job) => {
      const list = grouped.get(job.fleetId) ?? [];
      list.push(job);
      grouped.set(job.fleetId, list);
    });

    const rows: FleetDowntimeRow[] = [];
    grouped.forEach((fleetJobs, fleetId) => {
      const minutes = averageDowntime(fleetJobs);
      if (minutes === null) return;
      rows.push({
        fleetId,
        name: fleetIndex.get(fleetId)?.name ?? 'Unknown account',
        jobs: fleetJobs.length,
        minutes,
      });
    });
    return rows.sort((a, b) => b.minutes - a.minutes);
  }, [closedInRange, fleetIndex]);
  const worstDowntime = Math.max(1, ...downtimeByFleet.map((r) => r.minutes));

  /* ---------------- Compliance health by fleet ---------------- */

  const complianceByFleet = useMemo(
    () =>
      fleets
        .map((fleet) => {
          const records = compliance.filter(
            (record) => unitIndex.get(record.unitId)?.fleetId === fleet.id,
          );
          return {
            fleetId: fleet.id,
            name: fleet.name,
            total: records.length,
            health: complianceHealth(records),
            overdue: records.filter(
              (record) => complianceStatus(record.expiresAt) === 'overdue',
            ).length,
          };
        })
        .filter((row) => row.total > 0)
        .sort((a, b) => a.health - b.health),
    [fleets, compliance, unitIndex],
  );

  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle={`Shop performance over the last ${range} days · ${settings.tagline}`}
        actions={
          <div className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5">
            {RANGES.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setRange(option)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                  range === option
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700',
                )}
              >
                {option} days
              </button>
            ))}
          </div>
        }
      />

      {/* Headline metrics — three columns, each with its own trend ---- */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard
          label={`Revenue · ${range} days`}
          value={moneyCompact(revenue)}
          hint={`${invoicesInRange.length} ${pluralize(invoicesInRange.length, 'invoice')} issued`}
          icon={<DollarSign className="size-4" />}
          delta={{
            value: percentChange(revenue, revenuePrevious),
            label: `vs previous ${range} days`,
          }}
          series={revenueSeries}
        />
        <MetricCard
          label="Jobs completed"
          value={closedInRange.length}
          hint="Invoiced or paid in range"
          icon={<Truck className="size-4" />}
          delta={{
            value: percentChange(closedInRange.length, closedPrevious),
            label: `vs previous ${range} days`,
          }}
          series={jobsSeries}
        />
        <MetricCard
          label="Avg downtime"
          value={avgDowntime === null ? '—' : longDuration(avgDowntime)}
          hint={`Goal ${settings.turnaroundSLAHours}h turnaround`}
          icon={<Clock className="size-4" />}
          tone={
            avgDowntime !== null &&
            avgDowntime <= settings.turnaroundSLAHours * 60
              ? 'success'
              : 'warning'
          }
          delta={{
            value: percentChange(avgDowntime ?? 0, downtimePrevious ?? 0),
            label: `vs previous ${range} days`,
            goodWhenUp: false,
          }}
          series={downtimeSeries}
        />
        <MetricCard
          label="Avg diagnostic"
          value={avgDiagnostic === null ? '—' : `${avgDiagnostic} min`}
          hint={`Promise: ${settings.diagnosticSLAMinutes} minutes`}
          icon={<Stethoscope className="size-4" />}
          tone={
            avgDiagnostic !== null &&
            avgDiagnostic <= settings.diagnosticSLAMinutes
              ? 'success'
              : 'warning'
          }
          target={{
            value: avgDiagnostic ?? 0,
            max: settings.diagnosticSLAMinutes,
            label: `${settings.diagnosticSLAMinutes}-minute published promise`,
          }}
          series={diagnosticSeries}
        />
        <MetricCard
          label="Approval rate"
          value={percent(approval)}
          hint="Share of quoted value approved"
          icon={<ThumbsUp className="size-4" />}
          tone={approval >= 70 ? 'success' : 'warning'}
          target={{
            value: approval,
            max: 100,
            label: 'Of everything presented to customers',
          }}
        />
        <MetricCard
          label="Diagnostics on promise"
          value={percent(withinTarget)}
          hint={`Within ${settings.diagnosticSLAMinutes} minutes`}
          icon={<Timer className="size-4" />}
          tone={withinTarget >= 80 ? 'success' : 'warning'}
          target={{
            value: withinTarget,
            max: 100,
            label: 'Share of diagnoses inside the promise',
          }}
        />
      </div>

      {/* Advanced views ---------------------------------------------- */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Revenue against throughput"
            subtitle="Invoiced value as bars, completed job count as the line"
            icon={<TrendingUp className="size-4" />}
          />
          <CardBody>
            <RevenueThroughputChart data={monthly} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Diagnostics on promise"
            subtitle={`Share completed inside ${settings.diagnosticSLAMinutes} minutes`}
            icon={<Timer className="size-4" />}
          />
          <CardBody>
            <SLAGauge
              percentValue={withinTarget}
              caption="of diagnoses inside the promise"
            />
          </CardBody>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Where the revenue comes from"
            subtitle="Share of invoiced value by primary service line"
            icon={<PieChartIcon className="size-4" />}
          />
          <CardBody>
            {serviceMix.length === 0 ? (
              <EmptyState
                icon={<PieChartIcon className="size-5" />}
                title="No invoiced work in this range"
              />
            ) : (
              <ServiceMixDonut data={serviceMix} total={revenue} />
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Approved against declined"
            subtitle="Quoted value customers said yes and no to, by month"
            icon={<ThumbsUp className="size-4" />}
          />
          <CardBody>
            <ApprovalOutcomeChart data={approvalOutcomes} />
          </CardBody>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader
          title="Downtime trend"
          subtitle={`Average hours a truck is off the road · goal ${settings.turnaroundSLAHours}h`}
          icon={<Clock className="size-4" />}
        />
        <CardBody>
          <DowntimeTrendChart
            data={downtimeTrend}
            goalHours={settings.turnaroundSLAHours}
          />
        </CardBody>
      </Card>

      {/* Revenue + throughput --------------------------------------- */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Revenue by month"
            subtitle="Invoiced value and invoice count, month by month"
            icon={<BarChart3 className="size-4" />}
          />
          <CardBody>
            {monthly.every((point) => point.revenue === 0) ? (
              <EmptyState
                icon={<BarChart3 className="size-5" />}
                title="No invoiced revenue in this range"
                description="Widen the date range to see earlier months."
              />
            ) : (
              <RevenueByMonthChart data={monthly} />
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Work in the shop right now"
            subtitle="Open jobs by stage — a live snapshot, not range-filtered"
            icon={<Wrench className="size-4" />}
          />
          <CardBody>
            {throughput.every((point) => point.count === 0) ? (
              <EmptyState
                icon={<Wrench className="size-5" />}
                title="The board is clear"
                description="No open jobs in the shop."
              />
            ) : (
              <ThroughputChart data={throughput} />
            )}
          </CardBody>
        </Card>
      </div>

      {/* Service mix + technicians ---------------------------------- */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Revenue by service type"
            subtitle="Each job counted against its primary service line"
            icon={<DollarSign className="size-4" />}
          />
          <CardBody>
            {serviceRevenue.length === 0 ? (
              <EmptyState
                icon={<DollarSign className="size-5" />}
                title="Nothing invoiced in this range"
                description="Try 90 or 180 days."
              />
            ) : (
              <ServiceRevenueChart data={serviceRevenue} />
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Technician performance"
            subtitle="Completed jobs, hours logged and diagnostic speed"
            icon={<Gauge className="size-4" />}
          />
          {techRows.length === 0 ? (
            <EmptyState
              icon={<Gauge className="size-5" />}
              title="No technician activity in this range"
            />
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <Th>Technician</Th>
                  <Th align="right">Jobs</Th>
                  <Th>Share</Th>
                  <Th align="right">Hours</Th>
                  <Th align="right">Avg diag.</Th>
                </tr>
              </thead>
              <tbody>
                {techRows.map((row) => (
                  <Tr key={row.tech.id}>
                    <Td>
                      <div className="flex items-center gap-2">
                        <Avatar initials={row.tech.initials} size="sm" />
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900">
                            {row.tech.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {row.tech.certifications[0] ?? 'Technician'}
                          </p>
                        </div>
                      </div>
                    </Td>
                    <Td align="right" className="tabular font-medium">
                      {row.jobs}
                    </Td>
                    <Td>
                      <MeterBar value={row.jobs} max={maxTechJobs} />
                    </Td>
                    <Td align="right" className="tabular">
                      {row.hoursLogged.toFixed(1)}
                    </Td>
                    <Td align="right" className="tabular">
                      {row.avgDiagnosticMinutes === null ? (
                        <span className="text-slate-400">—</span>
                      ) : (
                        <span
                          className={
                            row.avgDiagnosticMinutes <=
                            settings.diagnosticSLAMinutes
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }
                        >
                          {row.avgDiagnosticMinutes} min
                        </span>
                      )}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Card>
      </div>

      {/* Fault codes ------------------------------------------------ */}
      <Card className="mt-6">
        <CardHeader
          title="Top fault codes"
          subtitle="What the ECMs are actually reporting across every diagnosis in range"
          icon={<Stethoscope className="size-4" />}
          action={
            <Link
              href="/diagnostics"
              className="text-sm font-medium text-ltek-700 hover:text-ltek-800"
            >
              Diagnostics library
            </Link>
          }
        />
        {topFaults.length === 0 ? (
          <EmptyState
            icon={<Stethoscope className="size-5" />}
            title="No fault codes recorded in this range"
            description="Diagnostic sessions in range have not logged any J1939 codes."
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Code</Th>
                <Th>Description</Th>
                <Th align="right">Seen</Th>
                <Th>Frequency</Th>
              </tr>
            </thead>
            <tbody>
              {topFaults.map((fault) => (
                <Tr key={`${fault.spn}-${fault.fmi}`}>
                  <Td>
                    <FaultCodeChip
                      reading={{
                        spn: fault.spn,
                        fmi: fault.fmi,
                        state: 'inactive',
                        severity: fault.severity,
                      }}
                    />
                  </Td>
                  <Td>
                    <p className="line-clamp-2 max-w-2xl text-slate-600">
                      {fault.description}
                    </p>
                  </Td>
                  <Td align="right" className="tabular font-medium">
                    {fault.count}
                  </Td>
                  <Td className="w-40">
                    <MeterBar
                      value={fault.count}
                      max={maxFaultCount}
                      tone={fault.severity === 'critical' ? 'red' : 'teal'}
                    />
                  </Td>
                </Tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Card>

      {/* Downtime + compliance -------------------------------------- */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Downtime by fleet"
            subtitle="Average check-in to ready, worst first"
            icon={<Clock className="size-4" />}
          />
          {downtimeByFleet.length === 0 ? (
            <EmptyState
              icon={<Clock className="size-5" />}
              title="No completed jobs in this range"
              description="Downtime is measured on jobs that reached ready for pickup."
            />
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <Th>Fleet</Th>
                  <Th align="right">Jobs</Th>
                  <Th align="right">Avg downtime</Th>
                  <Th>Against worst</Th>
                </tr>
              </thead>
              <tbody>
                {downtimeByFleet.map((row) => (
                  <Tr key={row.fleetId}>
                    <Td>
                      <Link
                        href={`/fleets/${row.fleetId}`}
                        className="font-medium text-slate-900 hover:text-ltek-700"
                      >
                        {row.name}
                      </Link>
                    </Td>
                    <Td align="right" className="tabular">
                      {row.jobs}
                    </Td>
                    <Td align="right" className="tabular font-medium">
                      {longDuration(row.minutes)}
                    </Td>
                    <Td className="w-36">
                      <MeterBar
                        value={row.minutes}
                        max={worstDowntime}
                        tone={
                          row.minutes > settings.turnaroundSLAHours * 60
                            ? 'amber'
                            : 'teal'
                        }
                      />
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Compliance health by fleet"
            subtitle="Share of inspection records still valid"
            icon={<ClipboardCheck className="size-4" />}
            action={
              <Link
                href="/compliance"
                className="text-sm font-medium text-ltek-700 hover:text-ltek-800"
              >
                Compliance center
              </Link>
            }
          />
          {complianceByFleet.length === 0 ? (
            <EmptyState
              icon={<ClipboardCheck className="size-5" />}
              title="No compliance records on file"
            />
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <Th>Fleet</Th>
                  <Th align="right">Current</Th>
                  <Th>Health</Th>
                  <Th align="right">Overdue</Th>
                </tr>
              </thead>
              <tbody>
                {complianceByFleet.map((row) => (
                  <Tr key={row.fleetId}>
                    <Td>
                      <Link
                        href={`/fleets/${row.fleetId}`}
                        className="font-medium text-slate-900 hover:text-ltek-700"
                      >
                        {row.name}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {row.total} {pluralize(row.total, 'record')} tracked
                      </p>
                    </Td>
                    <Td align="right" className="tabular font-medium">
                      {percent(row.health)}
                    </Td>
                    <Td className="w-32">
                      <MeterBar
                        value={row.health}
                        max={100}
                        tone={
                          row.health >= 90
                            ? 'teal'
                            : row.health >= 75
                              ? 'amber'
                              : 'red'
                        }
                      />
                    </Td>
                    <Td align="right">
                      {row.overdue === 0 ? (
                        <span className="text-sm text-slate-400">None</span>
                      ) : (
                        <span className="tabular inline-flex items-center gap-1 text-sm font-semibold text-red-600">
                          <AlertTriangle className="size-3.5" />
                          {row.overdue}
                        </span>
                      )}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Card>
      </div>

      <p className="mt-6 text-xs text-slate-400">
        Figures are calculated live from the demo dataset —{' '}
        {money(revenue)} invoiced across {closedInRange.length}{' '}
        {pluralize(closedInRange.length, 'completed job')} in the selected range.
      </p>
    </div>
  );
}
