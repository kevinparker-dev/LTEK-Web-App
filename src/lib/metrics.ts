/**
 * Derived business metrics.
 *
 * Shared by the dashboard, the reports screen and the fleet portal so a number
 * shown in two places is always computed the same way.
 */

import { differenceInCalendarDays, format, parseISO, subDays } from 'date-fns';
import { complianceStatus, diagnosticMinutes, downtimeMinutes } from './format';
import type {
  ComplianceRecord,
  DiagnosticSession,
  Estimate,
  Inspection,
  Invoice,
  Job,
  JobStatus,
  StaffMember,
} from './types';

export const OPEN_JOB_STATUSES: JobStatus[] = [
  'scheduled',
  'checked_in',
  'in_diagnosis',
  'awaiting_approval',
  'approved',
  'awaiting_parts',
  'in_service',
  'qc_road_test',
  'ready_for_pickup',
];

/** Jobs still moving through the shop. */
export function openJobs(jobs: Job[]): Job[] {
  return jobs.filter((job) => OPEN_JOB_STATUSES.includes(job.status));
}

/** Trucks physically on site — scheduled work hasn't arrived yet. */
export function trucksInShop(jobs: Job[]): Job[] {
  return jobs.filter(
    (job) =>
      OPEN_JOB_STATUSES.includes(job.status) && job.status !== 'scheduled',
  );
}

export function closedJobs(jobs: Job[]): Job[] {
  return jobs.filter(
    (job) => job.status === 'invoiced' || job.status === 'paid',
  );
}

/* ------------------------------------------------------------------ */
/* Money                                                               */
/* ------------------------------------------------------------------ */

export function revenueSince(invoices: Invoice[], days: number): number {
  const cutoff = subDays(new Date(), days);
  return round(
    invoices
      .filter(
        (inv) =>
          inv.status !== 'void' && parseISO(inv.issuedAt).getTime() >= cutoff.getTime(),
      )
      .reduce((sum, inv) => sum + inv.total, 0),
  );
}

export function outstandingBalance(invoices: Invoice[]): number {
  return round(
    invoices
      .filter((inv) => inv.status !== 'void' && inv.status !== 'paid')
      .reduce((sum, inv) => sum + inv.balance, 0),
  );
}

export function overdueInvoices(invoices: Invoice[]): Invoice[] {
  return invoices.filter((inv) => inv.status === 'overdue');
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Percentage change from `previous` to `current`; null when there is no base. */
export function percentChange(
  current: number,
  previous: number,
): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / Math.abs(previous)) * 1000) / 10;
}

function windowBounds(daysBack: number, daysSpan: number) {
  const end = Date.now() - daysBack * DAY_MS;
  return { start: end - daysSpan * DAY_MS, end };
}

/** Invoiced value inside a window measured in days before now. */
export function revenueWindow(
  invoices: Invoice[],
  daysBack: number,
  daysSpan: number,
): number {
  const { start, end } = windowBounds(daysBack, daysSpan);
  return round(
    invoices
      .filter((invoice) => {
        if (invoice.status === 'void') return false;
        const at = parseISO(invoice.issuedAt).getTime();
        return at >= start && at < end;
      })
      .reduce((sum, invoice) => sum + invoice.total, 0),
  );
}

export function jobsClosedWindow(
  jobs: Job[],
  daysBack: number,
  daysSpan: number,
): number {
  const { start, end } = windowBounds(daysBack, daysSpan);
  return closedJobs(jobs).filter((job) => {
    const at = parseISO(job.readyAt ?? job.createdAt).getTime();
    return at >= start && at < end;
  }).length;
}

/** Average downtime in minutes for jobs finished inside a window. */
export function downtimeWindow(
  jobs: Job[],
  daysBack: number,
  daysSpan: number,
): number | null {
  const { start, end } = windowBounds(daysBack, daysSpan);
  return averageDowntime(
    jobs.filter((job) => {
      if (!job.readyAt) return false;
      const at = parseISO(job.readyAt).getTime();
      return at >= start && at < end;
    }),
  );
}

/** Trailing weekly totals, oldest first — the shape a sparkline wants. */
export function weeklyRevenue(invoices: Invoice[], weeks = 8): number[] {
  const out: number[] = [];
  for (let i = weeks - 1; i >= 0; i -= 1) {
    out.push(revenueWindow(invoices, i * 7, 7));
  }
  return out;
}

export function weeklyJobsClosed(jobs: Job[], weeks = 8): number[] {
  const out: number[] = [];
  for (let i = weeks - 1; i >= 0; i -= 1) {
    out.push(jobsClosedWindow(jobs, i * 7, 7));
  }
  return out;
}

export function weeklyDowntime(jobs: Job[], weeks = 8): number[] {
  const out: number[] = [];
  for (let i = weeks - 1; i >= 0; i -= 1) {
    out.push(downtimeWindow(jobs, i * 7, 7) ?? 0);
  }
  return out;
}

export function weeklyDiagnosticMinutes(
  sessions: DiagnosticSession[],
  weeks = 8,
): number[] {
  const out: number[] = [];
  for (let i = weeks - 1; i >= 0; i -= 1) {
    const { start, end } = windowBounds(i * 7, 7);
    const slice = sessions.filter((session) => {
      if (!session.completedAt) return false;
      const at = parseISO(session.completedAt).getTime();
      return at >= start && at < end;
    });
    out.push(averageDiagnosticTime(slice) ?? 0);
  }
  return out;
}

export interface MonthlyRevenue {
  month: string;
  revenue: number;
  jobs: number;
}

export function revenueByMonth(
  invoices: Invoice[],
  months = 6,
): MonthlyRevenue[] {
  const buckets = new Map<string, MonthlyRevenue>();
  const now = new Date();

  for (let i = months - 1; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = format(date, 'MMM');
    buckets.set(format(date, 'yyyy-MM'), { month: key, revenue: 0, jobs: 0 });
  }

  invoices.forEach((invoice) => {
    if (invoice.status === 'void') return;
    const key = invoice.issuedAt.slice(0, 7);
    const bucket = buckets.get(key);
    if (!bucket) return;
    bucket.revenue = round(bucket.revenue + invoice.total);
    bucket.jobs += 1;
  });

  return [...buckets.values()];
}

/* ------------------------------------------------------------------ */
/* Throughput & service quality                                        */
/* ------------------------------------------------------------------ */

/** Average downtime in minutes across completed jobs. */
export function averageDowntime(jobs: Job[]): number | null {
  const values = jobs
    .map((job) => downtimeMinutes(job.checkedInAt, job.readyAt))
    .filter((value): value is number => value !== null && value > 0);
  if (values.length === 0) return null;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

/** Average completed diagnostic time, against the 60-minute promise. */
export function averageDiagnosticTime(
  sessions: DiagnosticSession[],
): number | null {
  const values = sessions
    .filter((session) => session.completedAt)
    .map((session) => diagnosticMinutes(session.startedAt, session.completedAt));
  if (values.length === 0) return null;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

export function diagnosticsWithinTarget(
  sessions: DiagnosticSession[],
  targetMinutes: number,
): number {
  const completed = sessions.filter((s) => s.completedAt);
  if (completed.length === 0) return 0;
  const within = completed.filter(
    (s) => diagnosticMinutes(s.startedAt, s.completedAt) <= targetMinutes,
  ).length;
  return Math.round((within / completed.length) * 100);
}

/** Share of presented estimate value the customer approved. */
export function approvalRate(estimates: Estimate[]): number {
  const decided = estimates.flatMap((estimate) =>
    estimate.lines.filter((line) => line.decision !== 'pending'),
  );
  if (decided.length === 0) return 0;
  const approvedValue = decided
    .filter((line) => line.decision === 'approved')
    .reduce((sum, line) => sum + line.total, 0);
  const totalValue = decided.reduce((sum, line) => sum + line.total, 0);
  if (totalValue === 0) return 0;
  return Math.round((approvedValue / totalValue) * 100);
}

export interface TechPerformance {
  tech: StaffMember;
  jobs: number;
  hoursLogged: number;
  avgDiagnosticMinutes: number | null;
}

export function technicianPerformance(
  staff: StaffMember[],
  jobs: Job[],
  sessions: DiagnosticSession[],
  hoursByTech: Map<string, number>,
): TechPerformance[] {
  return staff
    .filter((member) => member.role === 'technician' || member.role === 'owner')
    .map((tech) => {
      const techJobs = jobs.filter((job) =>
        job.assignedTechIds.includes(tech.id),
      );
      const techSessions = sessions.filter(
        (session) => session.techId === tech.id && session.completedAt,
      );
      const avg =
        techSessions.length === 0
          ? null
          : Math.round(
              techSessions.reduce(
                (sum, s) =>
                  sum + diagnosticMinutes(s.startedAt, s.completedAt),
                0,
              ) / techSessions.length,
            );
      return {
        tech,
        jobs: techJobs.length,
        hoursLogged: round(hoursByTech.get(tech.id) ?? 0),
        avgDiagnosticMinutes: avg,
      };
    })
    .sort((a, b) => b.jobs - a.jobs);
}

/* ------------------------------------------------------------------ */
/* Compliance                                                          */
/* ------------------------------------------------------------------ */

export interface ComplianceBuckets {
  current: ComplianceRecord[];
  dueSoon: ComplianceRecord[];
  overdue: ComplianceRecord[];
}

export function complianceBuckets(
  records: ComplianceRecord[],
): ComplianceBuckets {
  const buckets: ComplianceBuckets = { current: [], dueSoon: [], overdue: [] };
  records.forEach((record) => {
    const status = complianceStatus(record.expiresAt);
    if (status === 'overdue') buckets.overdue.push(record);
    else if (status === 'due_soon') buckets.dueSoon.push(record);
    else buckets.current.push(record);
  });
  buckets.dueSoon.sort(
    (a, b) => parseISO(a.expiresAt).getTime() - parseISO(b.expiresAt).getTime(),
  );
  buckets.overdue.sort(
    (a, b) => parseISO(a.expiresAt).getTime() - parseISO(b.expiresAt).getTime(),
  );
  return buckets;
}

/** Percentage of compliance records that are not overdue. */
export function complianceHealth(records: ComplianceRecord[]): number {
  if (records.length === 0) return 100;
  const ok = records.filter(
    (record) => complianceStatus(record.expiresAt) !== 'overdue',
  ).length;
  return Math.round((ok / records.length) * 100);
}

export function daysToExpiry(record: ComplianceRecord): number {
  return differenceInCalendarDays(parseISO(record.expiresAt), new Date());
}

/* ------------------------------------------------------------------ */
/* Diagnostics library                                                 */
/* ------------------------------------------------------------------ */

export interface FaultFrequency {
  spn: number;
  fmi: number;
  description: string;
  severity: 'info' | 'warning' | 'critical';
  count: number;
  jobIds: string[];
}

export function faultFrequency(
  sessions: DiagnosticSession[],
): FaultFrequency[] {
  const map = new Map<string, FaultFrequency>();

  sessions.forEach((session) => {
    session.faultCodes.forEach((code) => {
      const key = `${code.spn}-${code.fmi}`;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        if (existing.jobIds.length < 40) existing.jobIds.push(session.jobId);
      } else {
        map.set(key, {
          spn: code.spn,
          fmi: code.fmi,
          description: code.description,
          severity: code.severity,
          count: 1,
          jobIds: [session.jobId],
        });
      }
    });
  });

  return [...map.values()].sort((a, b) => b.count - a.count);
}

/* ------------------------------------------------------------------ */
/* Inspections                                                         */
/* ------------------------------------------------------------------ */

export function inspectionSummary(inspection: Inspection) {
  const pass = inspection.results.filter((r) => r.condition === 'pass').length;
  const attention = inspection.results.filter(
    (r) => r.condition === 'attention',
  ).length;
  const fail = inspection.results.filter((r) => r.condition === 'fail').length;
  const na = inspection.results.filter((r) => r.condition === 'na').length;
  return { pass, attention, fail, na, total: inspection.results.length };
}

/* ------------------------------------------------------------------ */

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
