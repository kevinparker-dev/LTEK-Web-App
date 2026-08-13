'use client';

/**
 * In-memory demo store.
 *
 * Actions genuinely mutate state so the prototype behaves like a real system —
 * approving an estimate really does move the card on the board. Nothing is
 * persisted; a refresh returns to the seed, and `resetDemo` does the same on
 * demand so the demo can be re-run cleanly.
 *
 * Selector rule: only ever select an existing reference from the store
 * (`s.jobs`, `s.units`). Never build a new array or object inside a selector —
 * derive with `useMemo` in the component instead.
 */

import { create } from 'zustand';
import { buildSeed, type Seed } from '@/data';
import type {
  Appointment,
  Approval,
  ApprovalSignature,
  Estimate,
  EstimateLine,
  ID,
  Inspection,
  InspectionResult,
  Invoice,
  Job,
  JobStatus,
  Message,
  Payment,
  WorkItemStatus,
} from './types';

/** Simulated network latency, so state changes feel like a real system. */
export const DEMO_LATENCY_MS = 550;

export function delay(ms: number = DEMO_LATENCY_MS) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

let idCounter = 0;
function nextId(prefix: string): ID {
  idCounter += 1;
  return `${prefix}-gen-${idCounter}`;
}

function recalcEstimate(estimate: Estimate): Estimate {
  const subtotal = estimate.lines.reduce((sum, line) => sum + line.total, 0);
  const tax = Math.round(subtotal * estimate.taxRate * 100) / 100;
  return {
    ...estimate,
    subtotal: Math.round(subtotal * 100) / 100,
    tax,
    total: Math.round((subtotal + tax) * 100) / 100,
  };
}

function recalcInvoice(invoice: Invoice): Invoice {
  const amountPaid =
    Math.round(invoice.payments.reduce((sum, p) => sum + p.amount, 0) * 100) /
    100;
  const balance = Math.round((invoice.total - amountPaid) * 100) / 100;
  const status: Invoice['status'] =
    balance <= 0 ? 'paid' : amountPaid > 0 ? 'partial' : invoice.status;
  return { ...invoice, amountPaid, balance, status };
}

export interface DemoState extends Seed {
  /** Which persona the demo switcher is currently presenting. */
  persona: 'shop' | 'tech' | 'customer';
  setPersona: (persona: DemoState['persona']) => void;

  /* Jobs ---------------------------------------------------------- */
  setJobStatus: (jobId: ID, status: JobStatus, note?: string) => void;
  assignTech: (jobId: ID, techId: ID) => void;

  /* Diagnosis ----------------------------------------------------- */
  updateDiagnosis: (
    sessionId: ID,
    patch: Partial<
      Pick<
        DemoState['diagnosticSessions'][number],
        'observations' | 'rootCause' | 'recommendation' | 'noFaultFound'
      >
    >,
  ) => void;
  completeDiagnosis: (sessionId: ID) => void;

  /* Inspections --------------------------------------------------- */
  setInspectionResult: (
    inspectionId: ID,
    itemId: ID,
    patch: Partial<InspectionResult>,
  ) => void;
  completeInspection: (inspectionId: ID) => void;

  /* Estimates ----------------------------------------------------- */
  addEstimateLine: (estimateId: ID, line: EstimateLine) => void;
  updateEstimateLine: (
    estimateId: ID,
    lineId: ID,
    patch: Partial<EstimateLine>,
  ) => void;
  removeEstimateLine: (estimateId: ID, lineId: ID) => void;
  sendEstimate: (jobId: ID) => void;

  /* Approval ------------------------------------------------------ */
  submitApproval: (args: {
    jobId: ID;
    decisions: { lineId: ID; decision: 'approved' | 'declined' }[];
    signature: ApprovalSignature;
  }) => void;

  /* Work order ---------------------------------------------------- */
  setWorkItemStatus: (itemId: ID, status: WorkItemStatus) => void;
  logWorkItemHours: (itemId: ID, hours: number) => void;

  /* Money --------------------------------------------------------- */
  recordPayment: (
    invoiceId: ID,
    payment: Omit<Payment, 'id' | 'invoiceId'>,
  ) => void;

  /* Messaging ----------------------------------------------------- */
  sendMessage: (threadId: ID, body: string, channel?: Message['channel']) => void;
  markThreadRead: (threadId: ID) => void;

  /* Scheduling ---------------------------------------------------- */
  addAppointment: (appointment: Omit<Appointment, 'id'>) => ID;

  /* Demo ---------------------------------------------------------- */
  resetDemo: () => void;
}

export const useDemo = create<DemoState>((set, get) => ({
  ...buildSeed(),
  persona: 'shop',

  setPersona: (persona) => set({ persona }),

  /* ---------------------------------------------------------------- */

  setJobStatus: (jobId, status, note) =>
    set((state) => ({
      jobs: state.jobs.map((job) =>
        job.id === jobId
          ? {
              ...job,
              status,
              checkedInAt:
                status === 'checked_in' && !job.checkedInAt
                  ? new Date().toISOString()
                  : job.checkedInAt,
              readyAt:
                status === 'ready_for_pickup' && !job.readyAt
                  ? new Date().toISOString()
                  : job.readyAt,
              statusHistory: [
                ...job.statusHistory,
                {
                  status,
                  at: new Date().toISOString(),
                  byStaffId: job.advisorId,
                  note,
                },
              ],
            }
          : job,
      ),
    })),

  assignTech: (jobId, techId) =>
    set((state) => ({
      jobs: state.jobs.map((job) =>
        job.id === jobId && !job.assignedTechIds.includes(techId)
          ? { ...job, assignedTechIds: [...job.assignedTechIds, techId] }
          : job,
      ),
    })),

  /* ---------------------------------------------------------------- */

  updateDiagnosis: (sessionId, patch) =>
    set((state) => ({
      diagnosticSessions: state.diagnosticSessions.map((session) =>
        session.id === sessionId ? { ...session, ...patch } : session,
      ),
    })),

  completeDiagnosis: (sessionId) =>
    set((state) => ({
      diagnosticSessions: state.diagnosticSessions.map((session) =>
        session.id === sessionId
          ? { ...session, completedAt: new Date().toISOString() }
          : session,
      ),
    })),

  /* ---------------------------------------------------------------- */

  setInspectionResult: (inspectionId, itemId, patch) =>
    set((state) => ({
      inspections: state.inspections.map((inspection) =>
        inspection.id === inspectionId
          ? {
              ...inspection,
              results: inspection.results.map((result) =>
                result.itemId === itemId ? { ...result, ...patch } : result,
              ),
            }
          : inspection,
      ),
    })),

  completeInspection: (inspectionId) =>
    set((state) => ({
      inspections: state.inspections.map((inspection) => {
        if (inspection.id !== inspectionId) return inspection;
        const failed = inspection.results.some((r) => r.condition === 'fail');
        return {
          ...inspection,
          completedAt: new Date().toISOString(),
          overallResult: failed ? ('fail' as const) : ('pass' as const),
        };
      }),
    })),

  /* ---------------------------------------------------------------- */

  addEstimateLine: (estimateId, line) =>
    set((state) => ({
      estimates: state.estimates.map((estimate) =>
        estimate.id === estimateId
          ? recalcEstimate({ ...estimate, lines: [...estimate.lines, line] })
          : estimate,
      ),
    })),

  updateEstimateLine: (estimateId, lineId, patch) =>
    set((state) => ({
      estimates: state.estimates.map((estimate) =>
        estimate.id === estimateId
          ? recalcEstimate({
              ...estimate,
              lines: estimate.lines.map((line) =>
                line.id === lineId ? { ...line, ...patch } : line,
              ),
            })
          : estimate,
      ),
    })),

  removeEstimateLine: (estimateId, lineId) =>
    set((state) => ({
      estimates: state.estimates.map((estimate) =>
        estimate.id === estimateId
          ? recalcEstimate({
              ...estimate,
              lines: estimate.lines.filter((line) => line.id !== lineId),
            })
          : estimate,
      ),
    })),

  sendEstimate: (jobId) => {
    const now = new Date().toISOString();
    set((state) => ({
      estimates: state.estimates.map((estimate) =>
        estimate.jobId === jobId ? { ...estimate, sentAt: now } : estimate,
      ),
    }));
    get().setJobStatus(jobId, 'awaiting_approval', 'Estimate sent to customer');
  },

  /* ---------------------------------------------------------------- */

  submitApproval: ({ jobId, decisions, signature }) => {
    const state = get();
    const job = state.jobs.find((j) => j.id === jobId);
    const estimate = state.estimates.find((e) => e.jobId === jobId);
    if (!job || !estimate) return;

    const decisionFor = new Map(decisions.map((d) => [d.lineId, d.decision]));
    const lines = estimate.lines.map((line) => ({
      ...line,
      decision: decisionFor.get(line.id) ?? line.decision,
    }));
    const approvedLines = lines.filter((l) => l.decision === 'approved');
    const approvedTotal =
      Math.round(approvedLines.reduce((sum, l) => sum + l.total, 0) * 100) / 100;

    const approval: Approval = {
      id: nextId('apr'),
      jobId,
      estimateId: estimate.id,
      contactId: job.contactId,
      decisions,
      approvedTotal,
      signature,
      signedAt: new Date().toISOString(),
      ipAddress: '198.51.100.24',
      userAgent: 'Mobile Safari / iOS',
    };

    // Approved lines become work order items the technician can act on.
    const workItems = approvedLines
      .filter((line) => line.kind === 'labor' || line.kind === 'diagnostic')
      .map((line) => ({
        id: nextId('wi'),
        jobId,
        estimateLineId: line.id,
        description: line.description,
        assignedTechId: job.assignedTechIds[0],
        status: 'not_started' as WorkItemStatus,
        hoursLogged: 0,
        attachments: [],
      }));

    set((s) => ({
      estimates: s.estimates.map((e) =>
        e.id === estimate.id ? recalcEstimate({ ...e, lines }) : e,
      ),
      approvals: [...s.approvals, approval],
      workOrderItems: [...s.workOrderItems, ...workItems],
      jobs: s.jobs.map((j) =>
        j.id === jobId ? { ...j, approvalId: approval.id } : j,
      ),
    }));

    get().setJobStatus(
      jobId,
      approvedLines.length > 0 ? 'approved' : 'declined',
      approvedLines.length > 0
        ? `Customer approved ${approvedLines.length} of ${lines.length} items`
        : 'Customer declined all recommended work',
    );
  },

  /* ---------------------------------------------------------------- */

  setWorkItemStatus: (itemId, status) =>
    set((state) => ({
      workOrderItems: state.workOrderItems.map((item) =>
        item.id === itemId
          ? {
              ...item,
              status,
              completedAt:
                status === 'complete'
                  ? new Date().toISOString()
                  : item.completedAt,
            }
          : item,
      ),
    })),

  logWorkItemHours: (itemId, hours) =>
    set((state) => ({
      workOrderItems: state.workOrderItems.map((item) =>
        item.id === itemId
          ? { ...item, hoursLogged: Math.max(0, item.hoursLogged + hours) }
          : item,
      ),
    })),

  /* ---------------------------------------------------------------- */

  recordPayment: (invoiceId, payment) =>
    set((state) => ({
      invoices: state.invoices.map((invoice) =>
        invoice.id === invoiceId
          ? recalcInvoice({
              ...invoice,
              payments: [
                ...invoice.payments,
                { ...payment, id: nextId('pay'), invoiceId },
              ],
            })
          : invoice,
      ),
    })),

  /* ---------------------------------------------------------------- */

  sendMessage: (threadId, body, channel = 'sms') =>
    set((state) => {
      const now = new Date().toISOString();
      return {
        threads: state.threads.map((thread) =>
          thread.id === threadId
            ? {
                ...thread,
                lastMessageAt: now,
                messages: [
                  ...thread.messages,
                  {
                    id: nextId('msg'),
                    threadId,
                    direction: 'outbound' as const,
                    channel,
                    body,
                    attachments: [],
                    sentAt: now,
                    status: 'sent' as const,
                  },
                ],
              }
            : thread,
        ),
      };
    }),

  markThreadRead: (threadId) =>
    set((state) => ({
      threads: state.threads.map((thread) =>
        thread.id === threadId ? { ...thread, unreadCount: 0 } : thread,
      ),
    })),

  /* ---------------------------------------------------------------- */

  addAppointment: (appointment) => {
    const id = nextId('apt');
    set((state) => ({
      appointments: [...state.appointments, { ...appointment, id }],
    }));
    return id;
  },

  /* ---------------------------------------------------------------- */

  resetDemo: () => set({ ...buildSeed(), persona: get().persona }),
}));

/* ------------------------------------------------------------------ */
/* Lookup helpers                                                      */
/* ------------------------------------------------------------------ */

export function byId<T extends { id: ID }>(
  items: T[],
  id: ID | undefined,
): T | undefined {
  if (!id) return undefined;
  return items.find((item) => item.id === id);
}

export function indexById<T extends { id: ID }>(items: T[]): Map<ID, T> {
  return new Map(items.map((item) => [item.id, item]));
}

export type { Job, Inspection, Estimate, Invoice };
