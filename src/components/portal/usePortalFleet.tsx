'use client';

import { useMemo } from 'react';
import { complianceStatus } from '@/lib/format';
import {
  complianceBuckets,
  complianceHealth,
  outstandingBalance,
  trucksInShop,
} from '@/lib/metrics';
import { useDemo } from '@/lib/store';
import type {
  ComplianceBuckets,
} from '@/lib/metrics';
import type {
  ComplianceRecord,
  Contact,
  Estimate,
  Fleet,
  ID,
  Invoice,
  Job,
  PMSchedule,
  StaffMember,
  Statement,
  Unit,
} from '@/lib/types';

/**
 * The prototype has no authentication, so the portal presents one fleet as the
 * signed-in customer: LTEK's largest account.
 */
export const PORTAL_FLEET_ID = 'flt-pacific-rim-drayage';

export interface PortalData {
  fleet: Fleet;
  advisor?: StaffMember;
  primaryContact?: Contact;
  /** The contact who is allowed to approve work — used when requesting jobs. */
  approver?: Contact;
  units: Unit[];
  unitById: Map<ID, Unit>;
  jobs: Job[];
  jobsByUnit: Map<ID, Job[]>;
  openJobs: Job[];
  inShop: Job[];
  awaitingApproval: Job[];
  estimateByJob: Map<ID, Estimate>;
  staffById: Map<ID, StaffMember>;
  invoices: Invoice[];
  statements: Statement[];
  balance: number;
  compliance: ComplianceRecord[];
  complianceByUnit: Map<ID, ComplianceRecord[]>;
  buckets: ComplianceBuckets;
  health: number;
  /** Records that need the customer to act, most urgent first. */
  attention: ComplianceRecord[];
  pmByUnit: Map<ID, PMSchedule>;
}

/**
 * Everything the fleet portal renders, derived once. Returns null only if the
 * demo dataset has no fleets at all.
 */
export function usePortalFleet(): PortalData | null {
  const fleets = useDemo((s) => s.fleets);
  const contacts = useDemo((s) => s.contacts);
  const staff = useDemo((s) => s.staff);
  const units = useDemo((s) => s.units);
  const jobs = useDemo((s) => s.jobs);
  const estimates = useDemo((s) => s.estimates);
  const invoices = useDemo((s) => s.invoices);
  const statements = useDemo((s) => s.statements);
  const compliance = useDemo((s) => s.compliance);
  const pmSchedules = useDemo((s) => s.pmSchedules);

  return useMemo<PortalData | null>(() => {
    if (fleets.length === 0) return null;

    const fleet =
      fleets.find((f) => f.id === PORTAL_FLEET_ID) ??
      [...fleets].sort((a, b) => b.unitIds.length - a.unitIds.length)[0]!;

    const fleetContacts = contacts.filter((c) => c.fleetId === fleet.id);
    const primaryContact =
      fleetContacts.find((c) => c.id === fleet.primaryContactId) ??
      fleetContacts[0];
    const approver = fleetContacts.find((c) => c.canApprove) ?? primaryContact;

    const fleetUnits = units
      .filter((unit) => unit.fleetId === fleet.id)
      .sort((a, b) =>
        a.unitNumber.localeCompare(b.unitNumber, 'en', { numeric: true }),
      );
    const unitById = new Map(fleetUnits.map((unit) => [unit.id, unit]));

    const fleetJobs = jobs
      .filter((job) => job.fleetId === fleet.id)
      .sort(
        (a, b) =>
          new Date(b.checkedInAt ?? b.createdAt).getTime() -
          new Date(a.checkedInAt ?? a.createdAt).getTime(),
      );

    const jobsByUnit = new Map<ID, Job[]>();
    fleetJobs.forEach((job) => {
      const list = jobsByUnit.get(job.unitId);
      if (list) list.push(job);
      else jobsByUnit.set(job.unitId, [job]);
    });

    const inShop = trucksInShop(fleetJobs);
    const openJobs = fleetJobs.filter(
      (job) => job.status !== 'invoiced' && job.status !== 'paid' && job.status !== 'declined',
    );
    const awaitingApproval = fleetJobs.filter(
      (job) => job.status === 'awaiting_approval',
    );

    const fleetJobIds = new Set(fleetJobs.map((job) => job.id));
    const estimateByJob = new Map(
      estimates
        .filter((estimate) => fleetJobIds.has(estimate.jobId))
        .map((estimate) => [estimate.jobId, estimate]),
    );

    const fleetInvoices = invoices
      .filter((invoice) => invoice.fleetId === fleet.id && invoice.status !== 'draft')
      .sort(
        (a, b) => new Date(b.issuedAt).getTime() - new Date(a.issuedAt).getTime(),
      );

    const fleetStatements = statements
      .filter((statement) => statement.fleetId === fleet.id)
      .sort(
        (a, b) =>
          new Date(b.periodEnd).getTime() - new Date(a.periodEnd).getTime(),
      );

    const unitIds = new Set(fleetUnits.map((unit) => unit.id));
    const fleetCompliance = compliance.filter((record) =>
      unitIds.has(record.unitId),
    );

    const complianceByUnit = new Map<ID, ComplianceRecord[]>();
    fleetCompliance.forEach((record) => {
      const list = complianceByUnit.get(record.unitId);
      if (list) list.push(record);
      else complianceByUnit.set(record.unitId, [record]);
    });
    complianceByUnit.forEach((list) =>
      list.sort((a, b) => a.expiresAt.localeCompare(b.expiresAt)),
    );

    const buckets = complianceBuckets(fleetCompliance);

    return {
      fleet,
      advisor: staff.find((member) => member.id === fleet.assignedAdvisorId),
      primaryContact,
      approver,
      units: fleetUnits,
      unitById,
      jobs: fleetJobs,
      jobsByUnit,
      openJobs,
      inShop,
      awaitingApproval,
      estimateByJob,
      staffById: new Map(staff.map((member) => [member.id, member])),
      invoices: fleetInvoices,
      statements: fleetStatements,
      balance: outstandingBalance(fleetInvoices),
      compliance: fleetCompliance,
      complianceByUnit,
      buckets,
      health: complianceHealth(fleetCompliance),
      attention: [...buckets.overdue, ...buckets.dueSoon],
      pmByUnit: new Map(
        pmSchedules
          .filter((schedule) => unitIds.has(schedule.unitId))
          .map((schedule) => [schedule.unitId, schedule]),
      ),
    };
  }, [
    compliance,
    contacts,
    estimates,
    fleets,
    invoices,
    jobs,
    pmSchedules,
    staff,
    statements,
    units,
  ]);
}

/** Earliest-expiring certification for a unit, or undefined if none tracked. */
export function nextComplianceDue(
  records: ComplianceRecord[] | undefined,
): ComplianceRecord | undefined {
  if (!records || records.length === 0) return undefined;
  return records.reduce((soonest, record) =>
    record.expiresAt < soonest.expiresAt ? record : soonest,
  );
}

/** How many of a unit's certifications need action. */
export function complianceAttentionCount(
  records: ComplianceRecord[] | undefined,
): number {
  if (!records) return 0;
  return records.filter(
    (record) => complianceStatus(record.expiresAt) !== 'current',
  ).length;
}
