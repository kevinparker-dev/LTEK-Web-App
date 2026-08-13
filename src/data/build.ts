/**
 * Builds the complete demo dataset.
 *
 * Everything is generated from one deterministic seed and cross-linked as it
 * goes, so every job points at a real unit, every invoice at a real job, and
 * every compliance record at a real truck. Timestamps are anchored to the
 * moment the module loads, so the demo always looks current.
 */

import {
  ADVISOR_IDS,
  BAYS,
  CHASSIS,
  COMPLAINTS,
  ENGINE_TOOL,
  EVIDENCE_PHOTOS,
  FLEET_SEEDS,
  MESSAGE_TEMPLATES,
  MOBILE_TECH_IDS,
  PARTS,
  SHOP,
  STAFF,
  TECH_IDS,
  type ChassisSpec,
} from './catalog';
import { INSPECTION_TEMPLATES } from './inspectionTemplates';
import { createRng, type Rng } from './rng';
import {
  faultCodesForSystem,
  partsForSystem,
  systemForComplaint,
} from './systems';
import { COMPLIANCE_TYPES } from '@/lib/constants';
import type {
  Appointment,
  Approval,
  Attachment,
  Bay,
  ComplianceRecord,
  Contact,
  DiagnosticSession,
  Estimate,
  EstimateLine,
  FaultCodeReading,
  Fleet,
  Inspection,
  InspectionResult,
  InspectionTemplate,
  Invoice,
  ItemCondition,
  ISODate,
  ISODateTime,
  Job,
  JobStatus,
  LiveDataReading,
  Message,
  MessageTemplate,
  MessageThread,
  PMSchedule,
  ShopSettings,
  StaffMember,
  Statement,
  Unit,
  WorkOrderItem,
} from '@/lib/types';

export interface Seed {
  settings: ShopSettings;
  staff: StaffMember[];
  bays: Bay[];
  templates: InspectionTemplate[];
  messageTemplates: MessageTemplate[];
  fleets: Fleet[];
  contacts: Contact[];
  units: Unit[];
  jobs: Job[];
  diagnosticSessions: DiagnosticSession[];
  inspections: Inspection[];
  estimates: Estimate[];
  approvals: Approval[];
  workOrderItems: WorkOrderItem[];
  invoices: Invoice[];
  statements: Statement[];
  threads: MessageThread[];
  compliance: ComplianceRecord[];
  pmSchedules: PMSchedule[];
  appointments: Appointment[];
}

/* ------------------------------------------------------------------ */
/* Time helpers                                                        */
/* ------------------------------------------------------------------ */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function iso(date: Date): ISODateTime {
  return date.toISOString();
}

function isoDay(date: Date): ISODate {
  return date.toISOString().slice(0, 10);
}

/* ------------------------------------------------------------------ */
/* Small generators                                                    */
/* ------------------------------------------------------------------ */

const VIN_CHARS = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789';
const VIN_PREFIX: Record<string, string> = {
  Freightliner: '3AKJHH',
  Peterbilt: '1XPBD9',
  Kenworth: '1XKYD4',
  Volvo: '4V4NC9',
  International: '3HSDJA',
  Hino: '5PVNJ8',
  Utility: '1UYVS2',
  'Great Dane': '1GRAA0',
  Wabash: '1JJV53',
};

function makeVin(rng: Rng, make: string): string {
  const prefix = VIN_PREFIX[make] ?? '1FUJGL';
  let rest = '';
  for (let i = prefix.length; i < 17; i += 1) {
    rest += VIN_CHARS[rng.int(0, VIN_CHARS.length - 1)];
  }
  return prefix + rest;
}

function makePlate(rng: Rng): string {
  const digits = rng.int(1000000, 9999999);
  return `${digits}`;
}

/**
 * A measured value that agrees with the condition the technician recorded.
 * A checkpoint marked "pass" must not read out of spec, and a "fail" must.
 * Handles one-sided specs and negative limits (coolant freeze point).
 */
function measuredFor(
  rng: Rng,
  measurement: { unit: string; min?: number; max?: number },
  condition: ItemCondition,
): number | undefined {
  if (condition === 'na') return undefined;

  const { min, max } = measurement;
  const clamp = (value: number) =>
    max !== undefined && max > 0 ? Math.max(0, value) : value;

  if (min !== undefined && max !== undefined) {
    const range = Math.max(max - min, 0.1);
    if (condition === 'pass')
      return rng.float(min + range * 0.15, max - range * 0.15, 1);
    if (condition === 'attention')
      return rng.chance(0.5)
        ? rng.float(min, min + range * 0.1, 1)
        : rng.float(max - range * 0.1, max, 1);
    return rng.chance(0.5)
      ? rng.float(min - range * 0.6, min - range * 0.02, 1)
      : rng.float(max + range * 0.02, max + range * 0.6, 1);
  }

  if (min !== undefined) {
    const span = Math.abs(min) * 0.5 + 1;
    if (condition === 'pass') return rng.float(min + span * 0.2, min + span * 1.5, 1);
    if (condition === 'attention') return rng.float(min, min + span * 0.15, 1);
    return clamp(rng.float(min - span * 0.8, min - span * 0.05, 1));
  }

  if (max !== undefined) {
    const span = Math.abs(max) * 0.5 + 1;
    if (condition === 'pass')
      return clamp(rng.float(max - span * 1.5, max - span * 0.2, 1));
    if (condition === 'attention')
      return clamp(rng.float(max - span * 0.15, max, 1));
    return rng.float(max + span * 0.05, max + span * 0.8, 1);
  }

  return rng.float(1, 10, 1);
}

function photo(rng: Rng, capturedAt: ISODateTime, caption: string): Attachment {
  return {
    id: `att-${rng.int(100000, 999999)}`,
    kind: 'photo',
    url: rng.pick(EVIDENCE_PHOTOS),
    caption,
    capturedAt,
  };
}

/* ------------------------------------------------------------------ */
/* Build                                                               */
/* ------------------------------------------------------------------ */

export function buildSeed(): Seed {
  const rng = createRng(20260813);
  const now = new Date();
  const nowMs = now.getTime();

  const at = (offsetMs: number) => iso(new Date(nowMs + offsetMs));
  const atDay = (offsetMs: number) => isoDay(new Date(nowMs + offsetMs));

  const fleets: Fleet[] = [];
  const contacts: Contact[] = [];
  const units: Unit[] = [];
  const compliance: ComplianceRecord[] = [];
  const pmSchedules: PMSchedule[] = [];

  /* ---------------- Fleets, contacts, units ---------------- */

  let unitSeq = 0;

  FLEET_SEEDS.forEach((seed) => {
    const fleetContacts: Contact[] = seed.contacts.map((c, index) => ({
      id: `${seed.id}-ct-${index + 1}`,
      fleetId: seed.id,
      name: c.name,
      role: c.role,
      email: `${c.name.toLowerCase().replace(/[^a-z]+/g, '.')}@${seed.id
        .replace('flt-', '')
        .replace(/-/g, '')}.com`,
      phone: `619${rng.int(2000000, 8999999)}`,
      canApprove: c.canApprove,
      approvalLimit: c.approvalLimit,
      preferredChannel: c.canApprove ? 'sms' : 'email',
    }));
    contacts.push(...fleetContacts);

    const fleetUnits: Unit[] = [];
    for (let i = 0; i < seed.unitCount; i += 1) {
      // Fleets run mostly tractors, with a few trailers and straight trucks.
      const roll = rng.next();
      const type: ChassisSpec['type'] =
        roll > 0.86 ? 'trailer' : roll > 0.78 ? 'straight_truck' : 'tractor';
      const chassis = rng.pick(CHASSIS.filter((c) => c.type === type));
      const engine =
        chassis.engines.length > 0 ? rng.pick(chassis.engines) : undefined;
      const year = rng.int(chassis.yearRange[0], chassis.yearRange[1]);
      const age = Math.max(1, new Date().getFullYear() - year);
      const odometer =
        type === 'trailer' ? 0 : rng.int(90_000, 165_000) * Math.min(age, 6);

      unitSeq += 1;
      const unit: Unit = {
        id: `unt-${unitSeq}`,
        fleetId: seed.id,
        unitNumber:
          type === 'trailer'
            ? `T-${rng.int(100, 899)}`
            : `${rng.int(101, 949)}`,
        type,
        vin: makeVin(rng, chassis.make),
        year,
        make: chassis.make,
        model: chassis.model,
        engine: engine
          ? {
              make: engine.make,
              model: engine.model,
              ecmSerial: `${rng.int(10000000, 99999999)}`,
              hours: Math.round(odometer / rng.float(38, 48, 1)),
            }
          : undefined,
        odometer,
        licensePlate: makePlate(rng),
        state: 'CA',
        dotNumber: seed.dotNumber,
        status: 'active',
        createdAt: `${year}-0${rng.int(1, 9)}-1${rng.int(0, 9)}`,
      };
      fleetUnits.push(unit);
      units.push(unit);

      /* Compliance — spread so the Compliance Center demonstrates itself. */
      COMPLIANCE_TYPES.forEach((type_, typeIndex) => {
        if (type_ === 'carb_clean_truck_check' && unit.type === 'trailer')
          return;
        if (type_ === 'bit' && unit.type === 'trailer') return;

        // Roughly: most current, a quarter due soon, one in ten overdue.
        const bucket = rng.next();
        const daysOut =
          bucket > 0.9
            ? rng.int(-45, -1)
            : bucket > 0.68
              ? rng.int(1, 30)
              : rng.int(45, 330);

        const intervalDays =
          type_ === 'ninety_day' ? 90 : type_ === 'bit' ? 365 : 365;
        const expires = new Date(nowMs + daysOut * DAY);
        const performed = new Date(expires.getTime() - intervalDays * DAY);

        compliance.push({
          id: `cmp-${unitSeq}-${typeIndex}`,
          unitId: unit.id,
          type: type_,
          performedAt: isoDay(performed),
          performedBy: rng.chance(0.75) ? 'ltek' : 'external',
          expiresAt: isoDay(expires),
          certificateNumber: `${type_.slice(0, 3).toUpperCase()}-${rng.int(
            100000,
            999999,
          )}`,
        });
      });

      /* PM schedule — mileage for tractors, calendar for trailers. */
      if (type === 'trailer') {
        pmSchedules.push({
          id: `pm-${unitSeq}`,
          unitId: unit.id,
          intervalType: 'calendar',
          intervalValue: 180,
          lastServiceAt: atDay(-rng.int(30, 200) * DAY),
          nextDueAt: atDay(rng.int(-20, 150) * DAY),
        });
      } else {
        const interval = rng.pick([20000, 25000, 30000]);
        const lastOdo = unit.odometer - rng.int(2000, interval);
        pmSchedules.push({
          id: `pm-${unitSeq}`,
          unitId: unit.id,
          intervalType: 'mileage',
          intervalValue: interval,
          lastServiceAt: atDay(-rng.int(20, 160) * DAY),
          lastServiceOdometer: lastOdo,
          lastServiceHours: unit.engine?.hours
            ? unit.engine.hours - rng.int(200, 700)
            : undefined,
          nextDueOdometer: lastOdo + interval,
          nextDueAt: atDay(rng.int(-15, 120) * DAY),
        });
      }
    }

    fleets.push({
      id: seed.id,
      name: seed.name,
      type: seed.type,
      dotNumber: seed.dotNumber,
      mcNumber: `MC-${rng.int(400000, 999999)}`,
      address: {
        line1: seed.street,
        city: seed.city,
        state: 'CA',
        zip: seed.zip,
      },
      phone: `619${rng.int(2000000, 8999999)}`,
      email: `dispatch@${seed.id.replace('flt-', '').replace(/-/g, '')}.com`,
      primaryContactId: fleetContacts[0]!.id,
      contactIds: fleetContacts.map((c) => c.id),
      assignedAdvisorId: seed.advisorId,
      billing: {
        terms: seed.terms,
        consolidatedMonthly: seed.consolidated,
        requiresPO: seed.requiresPO,
        autoApproveLimit: seed.autoApproveLimit,
      },
      unitIds: fleetUnits.map((u) => u.id),
      createdAt: `20${rng.int(19, 23)}-0${rng.int(1, 9)}-1${rng.int(0, 9)}`,
    });
  });

  /* ---------------- Jobs and their artifacts ---------------- */

  const jobs: Job[] = [];
  const diagnosticSessions: DiagnosticSession[] = [];
  const inspections: Inspection[] = [];
  const estimates: Estimate[] = [];
  const approvals: Approval[] = [];
  const workOrderItems: WorkOrderItem[] = [];
  const invoices: Invoice[] = [];
  const threads: MessageThread[] = [];

  let jobSeq = 2600;
  let lineSeq = 0;
  let invoiceSeq = 8400;

  const serviceableUnits = units.filter((u) => u.type !== 'trailer');

  const nextLineId = () => {
    lineSeq += 1;
    return `eln-${lineSeq}`;
  };

  /** Statuses that mean the truck is physically in (or committed to) the shop. */
  const OPEN_STATUSES: JobStatus[] = [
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

  /** A truck can only be in the shop for one job at a time. */
  const unitsInShop = new Set<string>();
  /** Round-robin so every technician carries a realistic share of the board. */
  let techCursor = 0;

  interface JobPlan {
    status: JobStatus;
    /** Hours before "now" that the job was checked in. */
    checkedInHoursAgo: number;
    priority?: Job['priority'];
    location?: Job['location'];
  }

  function buildJob(plan: JobPlan): Job {
    const isOpenPlan = OPEN_STATUSES.includes(plan.status);
    const available = isOpenPlan
      ? serviceableUnits.filter((candidate) => !unitsInShop.has(candidate.id))
      : serviceableUnits;
    const unit = rng.pick(available.length > 0 ? available : serviceableUnits);
    if (isOpenPlan) unitsInShop.add(unit.id);
    const fleet = fleets.find((f) => f.id === unit.fleetId)!;
    const fleetContactList = contacts.filter((c) => c.fleetId === fleet.id);
    const approver =
      fleetContactList.find((c) => c.canApprove) ?? fleetContactList[0]!;
    const complaintSeed = rng.pick(COMPLAINTS);
    const location: Job['location'] =
      plan.location ??
      (complaintSeed.serviceTypes.includes('mobile_repair')
        ? 'mobile'
        : 'in_shop');
    const techPool = location === 'mobile' ? MOBILE_TECH_IDS : TECH_IDS;

    jobSeq += 1;
    const checkedInAt = at(-plan.checkedInHoursAgo * HOUR);
    const isOpen = OPEN_STATUSES.includes(plan.status);
    const readyAt =
      plan.status === 'ready_for_pickup' ||
      plan.status === 'invoiced' ||
      plan.status === 'paid'
        ? at(-Math.max(0, plan.checkedInHoursAgo - rng.int(4, 20)) * HOUR)
        : undefined;

    const job: Job = {
      id: `job-${jobSeq}`,
      jobNumber: `RO-${jobSeq}`,
      fleetId: fleet.id,
      unitId: unit.id,
      contactId: approver.id,
      status: plan.status,
      location,
      mobileAddress:
        location === 'mobile'
          ? {
              line1: rng.pick([
                'Otay Mesa Port of Entry — Truck Lot',
                'I-805 S near Palm Ave',
                'SR-905 at Britannia Blvd',
                '2200 Customer Yard, Otay Mesa',
              ]),
              city: 'San Diego',
              state: 'CA',
              zip: '92154',
            }
          : undefined,
      priority:
        plan.priority ??
        (location === 'mobile'
          ? 'emergency'
          : rng.chance(0.2)
            ? 'priority'
            : 'normal'),
      complaint: complaintSeed.complaint,
      serviceTypes: complaintSeed.serviceTypes,
      bayId:
        location === 'mobile'
          ? 'bay-mobile'
          : plan.status === 'scheduled'
            ? undefined
            : rng.pick(BAYS.filter((b) => b.type !== 'mobile')).id,
      assignedTechIds:
        plan.status === 'scheduled'
          ? []
          : [techPool[techCursor++ % techPool.length]!],
      advisorId: fleet.assignedAdvisorId,
      // Readings are taken back from today's odometer by how long ago the
      // truck was in, so history always reads lower than the current figure.
      odometerIn:
        plan.status === 'scheduled'
          ? undefined
          : Math.max(
              1_000,
              Math.round(unit.odometer - (plan.checkedInHoursAgo / 24) * 385),
            ),
      engineHoursIn:
        plan.status === 'scheduled' || !unit.engine
          ? undefined
          : Math.max(
              100,
              Math.round(
                unit.engine.hours - (plan.checkedInHoursAgo / 24) * 8.5,
              ),
            ),
      poNumber: fleet.billing.requiresPO
        ? `PO-${rng.int(20000, 99999)}`
        : undefined,
      checkedInAt: plan.status === 'scheduled' ? undefined : checkedInAt,
      readyAt,
      promisedAt: at(
        (-plan.checkedInHoursAgo + SHOP.turnaroundSLAHours) * HOUR,
      ),
      inspectionIds: [],
      // Always in the past. Scheduled jobs have a negative "hours ago" because
      // they arrive in the future, but the booking itself was made earlier.
      createdAt: at(
        -(Math.max(plan.checkedInHoursAgo, 0) + rng.int(2, 48)) * HOUR,
      ),
      statusHistory: [],
    };

    // Status history walks the pipeline up to the current status.
    const pipelineIndex = OPEN_STATUSES.indexOf(plan.status);
    const walked =
      pipelineIndex >= 0
        ? OPEN_STATUSES.slice(0, pipelineIndex + 1)
        : [...OPEN_STATUSES, 'invoiced' as JobStatus, plan.status];
    job.statusHistory = walked.map((status, index) => ({
      status,
      at: at(
        (-plan.checkedInHoursAgo +
          (index * plan.checkedInHoursAgo) / Math.max(1, walked.length)) *
          HOUR,
      ),
      byStaffId: job.advisorId,
    }));

    if (isOpen && unit.status === 'active') {
      unit.status = 'in_shop';
    }

    return job;
  }

  function buildDiagnosis(job: Job, unit: Unit): DiagnosticSession | undefined {
    if (!job.serviceTypes.includes('diagnostics')) return undefined;

    const engineMake = unit.engine?.make ?? 'Cummins';
    const tool = ENGINE_TOOL[engineMake] ?? 'generic_j1939';

    // Codes must belong to the system the driver actually complained about.
    const relevant = faultCodesForSystem(systemForComplaint(job.complaint));
    const chosen = rng.sample(relevant, rng.int(1, 3));

    const startedAt = at(-(job.checkedInAt ? 0 : 0) - rng.int(1, 6) * HOUR);
    // Most diagnostics land inside LTEK's published 60-minute promise.
    const elapsed = rng.chance(0.82) ? rng.int(24, 58) : rng.int(61, 96);

    const faultCodes: FaultCodeReading[] = chosen.map((entry, index) => ({
      id: `${job.id}-fc-${index}`,
      spn: entry.spn,
      fmi: entry.fmi,
      description: entry.description,
      source: entry.source,
      occurrences: rng.int(1, 24),
      state: index === 0 ? 'active' : rng.chance(0.5) ? 'active' : 'inactive',
      severity: entry.severity,
    }));

    const liveData: LiveDataReading[] = [
      {
        id: `${job.id}-ld-1`,
        parameter: 'DPF Differential Pressure',
        value: rng.float(1.2, 9.8, 1),
        unit: 'psi',
        expectedRange: '0.5 – 4.0 psi',
        inRange: false,
      },
      {
        id: `${job.id}-ld-2`,
        parameter: 'Boost Pressure',
        value: rng.float(12, 34, 1),
        unit: 'psi',
        expectedRange: '18 – 32 psi',
        inRange: rng.chance(0.6),
      },
      {
        id: `${job.id}-ld-3`,
        parameter: 'Coolant Temperature',
        value: rng.float(178, 226, 0),
        unit: '°F',
        expectedRange: '180 – 210 °F',
        inRange: rng.chance(0.7),
      },
      {
        id: `${job.id}-ld-4`,
        parameter: 'DEF Tank Level',
        value: rng.float(8, 96, 0),
        unit: '%',
        expectedRange: '> 15%',
        inRange: rng.chance(0.8),
      },
    ];

    const primary = chosen[0]!;
    const session: DiagnosticSession = {
      id: `dgs-${job.id}`,
      jobId: job.id,
      techId: job.assignedTechIds[0] ?? 'stf-sebastian',
      startedAt,
      completedAt:
        job.status === 'in_diagnosis' ? undefined : at(-rng.int(1, 4) * HOUR),
      toolsUsed: [tool],
      faultCodes,
      liveData,
      testsPerformed: [
        'ECM fault code scan and freeze-frame capture',
        'Live data recorded under load',
        rng.pick([
          'Manual regeneration attempted',
          'Air leak-down test',
          'Charging system load test',
          'Boost leak test',
        ]),
      ],
      observations: `Verified the driver complaint on arrival. ${primary.description} present with ${faultCodes[0]!.occurrences} counts logged. Live data confirms the reading is outside spec under load.`,
      rootCause:
        job.status === 'in_diagnosis' ? undefined : primary.typicalRootCause,
      recommendation:
        job.status === 'in_diagnosis' ? undefined : primary.typicalRepair,
      attachments: [
        photo(rng, startedAt, 'ECM scan result'),
        photo(rng, startedAt, 'Component condition'),
      ],
      noFaultFound: false,
    };

    // Reflect the 60-minute promise: most sessions land inside it.
    if (session.completedAt) {
      session.completedAt = iso(
        new Date(new Date(startedAt).getTime() + elapsed * MINUTE),
      );
    }

    return session;
  }

  function buildInspection(
    job: Job,
    unit: Unit,
    template: InspectionTemplate,
  ): Inspection {
    const items = template.sections.flatMap((s) => s.items);
    const startedAt = at(-rng.int(2, 8) * HOUR);

    const results: InspectionResult[] = items.map((item) => {
      const roll = rng.next();
      const condition =
        roll > 0.94 ? 'fail' : roll > 0.84 ? 'attention' : 'pass';
      const needsPhoto = condition !== 'pass' && item.requiresPhotoWhenFailed;
      return {
        itemId: item.id,
        condition,
        measuredValue: item.measurement
          ? measuredFor(rng, item.measurement, condition)
          : undefined,
        note:
          condition === 'fail'
            ? 'Below minimum spec — recommend replacement before return to service.'
            : condition === 'attention'
              ? 'Wearing but serviceable. Monitor and plan replacement.'
              : undefined,
        attachments: needsPhoto
          ? [photo(rng, startedAt, item.label)]
          : [],
      };
    });

    const failed = results.some((r) => r.condition === 'fail');

    return {
      id: `insp-${job.id}-${template.id}`,
      jobId: job.id,
      unitId: unit.id,
      templateId: template.id,
      type: template.type,
      techId: job.assignedTechIds[0] ?? 'stf-raul',
      startedAt,
      completedAt:
        job.status === 'in_diagnosis' ? undefined : at(-rng.int(1, 2) * HOUR),
      results,
      overallResult:
        job.status === 'in_diagnosis'
          ? undefined
          : failed
            ? 'fail'
            : 'pass',
    };
  }

  function buildEstimate(
    job: Job,
    session: DiagnosticSession | undefined,
    inspection: Inspection | undefined,
    template: InspectionTemplate | undefined,
  ): Estimate {
    const fleet = fleets.find((f) => f.id === job.fleetId)!;
    const laborRate =
      fleet.laborRateOverride ??
      (job.location === 'mobile'
        ? SHOP.laborRates.mobile
        : SHOP.laborRates.repair);

    const lines: EstimateLine[] = [];
    // Parts are drawn from the same system as the complaint, so the estimate
    // reads coherently: a cooling fault quotes cooling parts.
    const systemParts = partsForSystem(systemForComplaint(job.complaint));

    // Diagnostic time is always billed first — it is what LTEK sells.
    if (session) {
      lines.push({
        id: nextLineId(),
        kind: 'diagnostic',
        description: 'Diagnostic — ECM scan, live data analysis, root cause',
        detail:
          'Factory OEM software used to read fault codes and analyse live data under load.',
        hours: 1,
        rate: SHOP.laborRates.diagnostic,
        total: SHOP.laborRates.diagnostic,
        category: 'recommended',
        attachments: [],
        decision: 'pending',
      });
    }

    // Primary repair, driven by the fault code that was found.
    if (session && session.faultCodes.length > 0) {
      const part = rng.pick(systemParts);
      const partLineId = nextLineId();
      lines.push({
        id: partLineId,
        kind: 'part',
        description: `${part.name} (${part.partNumber})`,
        detail: session.recommendation,
        quantity: 1,
        unitPrice: part.price,
        total: part.price,
        category: 'recommended',
        sourceFaultCodeId: session.faultCodes[0]!.id,
        attachments: session.attachments.slice(0, 1),
        decision: 'pending',
      });
      lines.push({
        id: nextLineId(),
        kind: 'labor',
        description: `Labor — replace ${part.name.toLowerCase()}`,
        hours: part.laborHours,
        rate: laborRate,
        total: Math.round(part.laborHours * laborRate * 100) / 100,
        category: 'recommended',
        sourceFaultCodeId: session.faultCodes[0]!.id,
        attachments: [],
        decision: 'pending',
      });
    }

    // Scheduled service and non-diagnostic work still carries real repair lines.
    if (!session) {
      const part = rng.pick(systemParts);
      lines.push({
        id: nextLineId(),
        kind: 'part',
        description: `${part.name} (${part.partNumber})`,
        quantity: 1,
        unitPrice: part.price,
        total: part.price,
        category: 'recommended',
        attachments: [],
        decision: 'pending',
      });
      lines.push({
        id: nextLineId(),
        kind: 'labor',
        description: `Labor — ${
          job.serviceTypes.includes('inspection')
            ? 'inspection and certification'
            : job.serviceTypes.includes('pm_service')
              ? 'preventive maintenance service'
              : `replace ${part.name.toLowerCase()}`
        }`,
        hours: part.laborHours,
        rate: laborRate,
        total: Math.round(part.laborHours * laborRate * 100) / 100,
        category: 'recommended',
        attachments: [],
        decision: 'pending',
      });
    }

    // Inspection findings become priced line items with their photos attached.
    if (inspection && template) {
      const itemsById = new Map(
        template.sections.flatMap((s) => s.items).map((i) => [i.id, i]),
      );
      const findings = inspection.results
        .filter((r) => r.condition === 'fail' || r.condition === 'attention')
        .slice(0, 4);

      findings.forEach((finding) => {
        const item = itemsById.get(finding.itemId);
        if (!item) return;
        const part = rng.pick(PARTS.filter((p) => p.laborHours > 0));
        const lineId = nextLineId();
        finding.estimateLineId = lineId;
        const hours = part.laborHours;
        lines.push({
          id: lineId,
          kind: 'labor',
          description: `${item.label} — ${
            finding.condition === 'fail' ? 'replace' : 'service'
          }`,
          detail: finding.note,
          hours,
          rate: laborRate,
          total:
            Math.round((hours * laborRate + part.price * 0.6) * 100) / 100,
          category: finding.condition === 'fail' ? 'recommended' : 'optional',
          sourceInspectionItemId: finding.itemId,
          attachments: finding.attachments,
          decision: 'pending',
        });
      });
    }

    if (job.location === 'mobile') {
      lines.push({
        id: nextLineId(),
        kind: 'travel',
        description: 'Mobile service call — travel and setup',
        hours: 1,
        rate: SHOP.laborRates.mobile,
        total: SHOP.laborRates.mobile,
        category: 'recommended',
        attachments: [],
        decision: 'pending',
      });
    }

    lines.push({
      id: nextLineId(),
      kind: 'supplies',
      description: 'Shop supplies and disposal',
      total: rng.float(38, 96, 2),
      category: 'recommended',
      attachments: [],
      decision: 'pending',
    });

    const subtotal =
      Math.round(lines.reduce((sum, l) => sum + l.total, 0) * 100) / 100;
    const tax = Math.round(subtotal * SHOP.taxRate * 100) / 100;

    return {
      id: `est-${job.id}`,
      jobId: job.id,
      estimateNumber: `EST-${job.jobNumber.replace('RO-', '')}`,
      lines,
      laborRate,
      taxRate: SHOP.taxRate,
      subtotal,
      tax,
      total: Math.round((subtotal + tax) * 100) / 100,
      createdAt: at(-rng.int(2, 10) * HOUR),
      sentAt:
        job.status === 'in_diagnosis' || job.status === 'checked_in'
          ? undefined
          : at(-rng.int(1, 8) * HOUR),
      expiresAt: atDay(14 * DAY),
    };
  }

  /** Statuses at or beyond customer approval. */
  const APPROVED_ONWARD: JobStatus[] = [
    'approved',
    'awaiting_parts',
    'in_service',
    'qc_road_test',
    'ready_for_pickup',
    'invoiced',
    'paid',
  ];

  function finishJob(job: Job) {
    const unit = units.find((u) => u.id === job.unitId)!;

    const session = buildDiagnosis(job, unit);
    if (session) {
      diagnosticSessions.push(session);
      job.diagnosticSessionId = session.id;
    }

    let inspection: Inspection | undefined;
    let template: InspectionTemplate | undefined;

    if (job.serviceTypes.includes('inspection')) {
      template =
        INSPECTION_TEMPLATES.find((t) =>
          job.complaint.includes('BIT')
            ? t.type === 'bit'
            : job.complaint.includes('CARB')
              ? t.type === 'carb_clean_truck_check'
              : t.type === 'dot_annual',
        ) ?? INSPECTION_TEMPLATES[0]!;
    } else if (job.serviceTypes.includes('pm_service')) {
      template =
        INSPECTION_TEMPLATES.find((t) => t.type === 'pm_multipoint') ??
        INSPECTION_TEMPLATES[0]!;
    } else if (rng.chance(0.88)) {
      // LTEK runs a multipoint walkaround on almost everything that comes in.
      template =
        INSPECTION_TEMPLATES.find((t) => t.type === 'pm_multipoint') ??
        INSPECTION_TEMPLATES[0]!;
    }

    if (template && job.status !== 'scheduled') {
      inspection = buildInspection(job, unit, template);
      inspections.push(inspection);
      job.inspectionIds = [inspection.id];
    }

    if (job.status === 'scheduled' || job.status === 'checked_in') return;

    const estimate = buildEstimate(job, session, inspection, template);
    estimates.push(estimate);
    job.estimateId = estimate.id;

    if (!APPROVED_ONWARD.includes(job.status)) return;

    /* Approval */
    const decisions = estimate.lines.map((line) => ({
      lineId: line.id,
      decision:
        line.category === 'optional' && rng.chance(0.45)
          ? ('declined' as const)
          : ('approved' as const),
    }));
    const decisionFor = new Map(decisions.map((d) => [d.lineId, d.decision]));
    estimate.lines = estimate.lines.map((line) => ({
      ...line,
      decision: decisionFor.get(line.id) ?? 'approved',
    }));

    const approvedLines = estimate.lines.filter(
      (l) => l.decision === 'approved',
    );
    const contact = contacts.find((c) => c.id === job.contactId)!;
    const approval: Approval = {
      id: `apr-${job.id}`,
      jobId: job.id,
      estimateId: estimate.id,
      contactId: contact.id,
      decisions,
      approvedTotal:
        Math.round(approvedLines.reduce((s, l) => s + l.total, 0) * 100) / 100,
      signature: {
        method: rng.pick(['typed', 'drawn'] as const),
        value: contact.name,
        signedName: contact.name,
      },
      signedAt: at(-rng.int(1, 6) * HOUR),
      ipAddress: `198.51.100.${rng.int(2, 250)}`,
      userAgent: rng.pick([
        'Mobile Safari / iOS 18',
        'Chrome / Android 15',
        'Chrome / Windows',
      ]),
    };
    approvals.push(approval);
    job.approvalId = approval.id;

    /* Work order items */
    const workItems = approvedLines
      .filter((l) => l.kind === 'labor' || l.kind === 'diagnostic')
      .map((line, index) => {
        const done =
          job.status === 'qc_road_test' ||
          job.status === 'ready_for_pickup' ||
          job.status === 'invoiced' ||
          job.status === 'paid';
        return {
          id: `wki-${job.id}-${index}`,
          jobId: job.id,
          estimateLineId: line.id,
          description: line.description,
          assignedTechId: job.assignedTechIds[0],
          status: done
            ? ('complete' as const)
            : job.status === 'awaiting_parts'
              ? ('blocked_parts' as const)
              : job.status === 'in_service'
                ? index === 0
                  ? ('in_progress' as const)
                  : ('not_started' as const)
                : ('not_started' as const),
          hoursLogged: done ? (line.hours ?? 1) : 0,
          attachments: [],
          completedAt: done ? at(-rng.int(1, 5) * HOUR) : undefined,
        };
      });
    workOrderItems.push(...workItems);

    /* Invoice */
    if (job.status !== 'invoiced' && job.status !== 'paid') return;

    const fleet = fleets.find((f) => f.id === job.fleetId)!;
    const subtotal =
      Math.round(approvedLines.reduce((s, l) => s + l.total, 0) * 100) / 100;
    const tax = Math.round(subtotal * SHOP.taxRate * 100) / 100;
    const total = Math.round((subtotal + tax) * 100) / 100;
    const paid = job.status === 'paid';
    const termDays =
      fleet.billing.terms === 'net_45'
        ? 45
        : fleet.billing.terms === 'net_30'
          ? 30
          : fleet.billing.terms === 'net_15'
            ? 15
            : 0;

    invoiceSeq += 1;
    const issuedAt = job.readyAt ? job.readyAt.slice(0, 10) : atDay(0);
    const dueDate = new Date(new Date(issuedAt).getTime() + termDays * DAY);
    const overdue = !paid && dueDate.getTime() < nowMs;

    const invoice: Invoice = {
      id: `inv-${job.id}`,
      invoiceNumber: `INV-${invoiceSeq}`,
      jobId: job.id,
      fleetId: fleet.id,
      lines: approvedLines,
      subtotal,
      tax,
      total,
      amountPaid: paid ? total : 0,
      balance: paid ? 0 : total,
      status: paid ? 'paid' : overdue ? 'overdue' : 'sent',
      terms: fleet.billing.terms,
      poNumber: job.poNumber,
      issuedAt,
      dueAt: isoDay(dueDate),
      payments: paid
        ? [
            {
              id: `pay-${job.id}`,
              invoiceId: `inv-${job.id}`,
              amount: total,
              method: fleet.billing.consolidatedMonthly
                ? 'fleet_account'
                : rng.pick(['card', 'ach', 'check'] as const),
              reference: `${rng.int(1000, 9999)}`,
              receivedAt: isoDay(
                new Date(new Date(issuedAt).getTime() + rng.int(1, 20) * DAY),
              ),
              recordedByStaffId: 'stf-karen',
            },
          ]
        : [],
    };
    invoices.push(invoice);
    job.invoiceId = invoice.id;
  }

  /* Active board — one job per column, weighted to look like a real day. */
  const boardPlan: JobPlan[] = [
    { status: 'scheduled', checkedInHoursAgo: -18 },
    { status: 'scheduled', checkedInHoursAgo: -30 },
    { status: 'scheduled', checkedInHoursAgo: -44 },
    { status: 'checked_in', checkedInHoursAgo: 1 },
    { status: 'checked_in', checkedInHoursAgo: 2 },
    { status: 'in_diagnosis', checkedInHoursAgo: 3 },
    { status: 'in_diagnosis', checkedInHoursAgo: 5 },
    { status: 'in_diagnosis', checkedInHoursAgo: 2 },
    { status: 'awaiting_approval', checkedInHoursAgo: 7 },
    { status: 'awaiting_approval', checkedInHoursAgo: 11 },
    { status: 'awaiting_approval', checkedInHoursAgo: 26 },
    { status: 'awaiting_approval', checkedInHoursAgo: 5 },
    { status: 'approved', checkedInHoursAgo: 9 },
    { status: 'approved', checkedInHoursAgo: 14 },
    { status: 'awaiting_parts', checkedInHoursAgo: 52 },
    { status: 'awaiting_parts', checkedInHoursAgo: 76 },
    { status: 'in_service', checkedInHoursAgo: 12 },
    { status: 'in_service', checkedInHoursAgo: 20 },
    { status: 'in_service', checkedInHoursAgo: 31 },
    { status: 'qc_road_test', checkedInHoursAgo: 27 },
    { status: 'ready_for_pickup', checkedInHoursAgo: 22 },
    { status: 'ready_for_pickup', checkedInHoursAgo: 34 },
    { status: 'in_service', checkedInHoursAgo: 6, location: 'mobile' },
    { status: 'awaiting_approval', checkedInHoursAgo: 4, location: 'mobile' },
  ];

  boardPlan.forEach((plan) => {
    const job = buildJob(plan);
    jobs.push(job);
    finishJob(job);
  });

  /* Closed history — six months of completed work for reports and history. */
  for (let i = 0; i < 130; i += 1) {
    const daysBack = rng.int(2, 180);
    const job = buildJob({
      status: rng.chance(0.82) ? 'paid' : 'invoiced',
      checkedInHoursAgo: daysBack * 24 + rng.int(1, 10),
    });
    jobs.push(job);
    finishJob(job);
  }

  /* Units not currently in the shop are back on the road. */
  const openUnitIds = new Set(
    jobs.filter((j) => OPEN_STATUSES.includes(j.status)).map((j) => j.unitId),
  );
  units.forEach((unit) => {
    if (!openUnitIds.has(unit.id)) unit.status = 'active';
  });

  /* ---------------- Message threads ---------------- */

  const activeJobs = jobs.filter((j) => OPEN_STATUSES.includes(j.status));
  activeJobs.slice(0, 14).forEach((job, index) => {
    const contact = contacts.find((c) => c.id === job.contactId)!;
    const unit = units.find((u) => u.id === job.unitId)!;
    const threadId = `thr-${job.id}`;
    const base = nowMs - rng.int(2, 30) * HOUR;

    const messages: Message[] = [
      {
        id: `${threadId}-m1`,
        threadId,
        direction: 'outbound' as const,
        channel: 'sms' as const,
        body: `LTEK Diagnostics: Unit ${unit.unitNumber} is checked in and going into diagnostics now. We will have findings for you within the hour.`,
        attachments: [],
        sentAt: iso(new Date(base)),
        staffId: job.advisorId,
        templateUsed: 'tmpl-checked-in',
        status: 'read' as const,
      },
      {
        id: `${threadId}-m2`,
        threadId,
        direction: 'inbound' as const,
        channel: 'sms' as const,
        body: rng.pick([
          'Thanks. Let me know what you find — we need it back on dispatch tomorrow.',
          'Appreciate it. Send the estimate when ready.',
          'Ok. That truck has been giving us trouble for two weeks.',
          'Copy that. Keep me posted.',
        ]),
        attachments: [],
        sentAt: iso(new Date(base + 22 * MINUTE)),
        status: 'read' as const,
      },
    ];

    if (job.status === 'awaiting_approval') {
      messages.push({
        id: `${threadId}-m3`,
        threadId,
        direction: 'outbound' as const,
        channel: 'sms' as const,
        body: `LTEK Diagnostics: Diagnosis complete on Unit ${unit.unitNumber}. Your estimate with photos is ready to review and approve.`,
        attachments: [],
        sentAt: iso(new Date(base + 90 * MINUTE)),
        staffId: job.advisorId,
        templateUsed: 'tmpl-estimate-ready',
        status: 'delivered' as const,
      });
    }

    job.threadId = threadId;
    threads.push({
      id: threadId,
      fleetId: job.fleetId,
      contactId: contact.id,
      jobId: job.id,
      messages,
      lastMessageAt: messages[messages.length - 1]!.sentAt,
      unreadCount: index < 3 ? 1 : 0,
    });
  });

  /* ---------------- Monthly statements ---------------- */

  const statements: Statement[] = [];
  let statementSeq = 500;

  fleets
    .filter((f) => f.billing.consolidatedMonthly)
    .forEach((fleet) => {
      for (let monthsBack = 0; monthsBack < 3; monthsBack += 1) {
        const periodEnd = new Date(nowMs - monthsBack * 30 * DAY);
        const periodStart = new Date(periodEnd.getTime() - 30 * DAY);
        const included = invoices.filter(
          (inv) =>
            inv.fleetId === fleet.id &&
            new Date(inv.issuedAt) >= periodStart &&
            new Date(inv.issuedAt) < periodEnd,
        );
        if (included.length === 0) continue;

        const total =
          Math.round(included.reduce((s, i) => s + i.total, 0) * 100) / 100;
        const amountPaid =
          Math.round(included.reduce((s, i) => s + i.amountPaid, 0) * 100) / 100;

        statementSeq += 1;
        const statementId = `stm-${statementSeq}`;
        included.forEach((inv) => {
          inv.statementId = statementId;
        });

        statements.push({
          id: statementId,
          statementNumber: `STM-${statementSeq}`,
          fleetId: fleet.id,
          periodStart: isoDay(periodStart),
          periodEnd: isoDay(periodEnd),
          invoiceIds: included.map((i) => i.id),
          total,
          amountPaid,
          balance: Math.round((total - amountPaid) * 100) / 100,
          status:
            amountPaid >= total ? 'paid' : monthsBack === 0 ? 'open' : 'overdue',
          issuedAt: isoDay(periodEnd),
          dueAt: isoDay(new Date(periodEnd.getTime() + 30 * DAY)),
        });
      }
    });

  /* ---------------- Upcoming appointments ---------------- */

  const appointments: Appointment[] = [];
  for (let i = 0; i < 26; i += 1) {
    const unit = rng.pick(serviceableUnits);
    const fleet = fleets.find((f) => f.id === unit.fleetId)!;
    const contact = contacts.find((c) => c.fleetId === fleet.id)!;
    const dayOffset = rng.int(0, 13);
    const start = new Date(nowMs + dayOffset * DAY);
    start.setHours(rng.int(8, 15), rng.chance(0.5) ? 0 : 30, 0, 0);

    const complaint = rng.pick(COMPLAINTS);
    const location: Appointment['location'] = complaint.serviceTypes.includes(
      'mobile_repair',
    )
      ? 'mobile'
      : 'in_shop';

    appointments.push({
      id: `apt-${i + 1}`,
      fleetId: fleet.id,
      unitId: unit.id,
      contactId: contact.id,
      serviceTypes: complaint.serviceTypes,
      location,
      scheduledStart: iso(start),
      estimatedDuration: rng.pick([60, 90, 120, 180, 240]),
      bayId:
        location === 'mobile'
          ? 'bay-mobile'
          : rng.pick(BAYS.filter((b) => b.type !== 'mobile')).id,
      techId: rng.pick(location === 'mobile' ? MOBILE_TECH_IDS : TECH_IDS),
      status: rng.chance(0.8) ? 'confirmed' : 'requested',
      source: rng.pick(['online', 'phone', 'walk_in'] as const),
      notes: complaint.complaint,
    });
  }

  return {
    settings: SHOP,
    staff: STAFF,
    bays: BAYS,
    templates: INSPECTION_TEMPLATES,
    messageTemplates: MESSAGE_TEMPLATES,
    fleets,
    contacts,
    units,
    jobs,
    diagnosticSessions,
    inspections,
    estimates,
    approvals,
    workOrderItems,
    invoices,
    statements,
    threads,
    compliance,
    pmSchedules,
    appointments,
  };
}

/** Advisor pool, re-exported for screens that need to assign work. */
export { ADVISOR_IDS, TECH_IDS };
