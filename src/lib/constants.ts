/**
 * Labels, ordering and colours for every enum in the domain.
 *
 * Colour strings are written out in full so Tailwind's scanner picks them up —
 * never assemble a class name from fragments at runtime.
 */

import type {
  BillingTerms,
  ComplianceStatus,
  ContactRole,
  DiagnosticTool,
  InspectionType,
  InvoiceStatus,
  ItemCondition,
  JobPriority,
  JobStatus,
  LineKind,
  PaymentMethod,
  ServiceType,
  StaffRole,
  UnitType,
  WorkItemStatus,
} from './types';

export interface StatusConfig {
  label: string;
  /** Badge styling: background + text + ring. */
  badge: string;
  /** Solid colour for kanban column headers and dots. */
  dot: string;
}

/* ------------------------------------------------------------------ */
/* Job status                                                          */
/* ------------------------------------------------------------------ */

/** Board column order, left to right. Terminal/side states are excluded. */
export const JOB_BOARD_COLUMNS: JobStatus[] = [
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

/** Full pipeline including terminal states, used for progress trails. */
export const JOB_PIPELINE: JobStatus[] = [
  ...JOB_BOARD_COLUMNS,
  'invoiced',
  'paid',
];

export const JOB_STATUS_CONFIG: Record<JobStatus, StatusConfig> = {
  scheduled: {
    label: 'Scheduled',
    badge: 'bg-slate-100 text-slate-700 ring-slate-200',
    dot: 'bg-slate-400',
  },
  checked_in: {
    label: 'Checked In',
    badge: 'bg-blue-50 text-blue-700 ring-blue-200',
    dot: 'bg-blue-500',
  },
  in_diagnosis: {
    label: 'In Diagnosis',
    badge: 'bg-teal-50 text-teal-700 ring-teal-200',
    dot: 'bg-teal-500',
  },
  awaiting_approval: {
    label: 'Awaiting Approval',
    badge: 'bg-amber-50 text-amber-800 ring-amber-200',
    dot: 'bg-amber-500',
  },
  approved: {
    label: 'Approved',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    dot: 'bg-emerald-500',
  },
  awaiting_parts: {
    label: 'Awaiting Parts',
    badge: 'bg-orange-50 text-orange-700 ring-orange-200',
    dot: 'bg-orange-500',
  },
  in_service: {
    label: 'In Service',
    badge: 'bg-cyan-50 text-cyan-700 ring-cyan-200',
    dot: 'bg-cyan-600',
  },
  qc_road_test: {
    label: 'QC / Road Test',
    badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
    dot: 'bg-indigo-500',
  },
  ready_for_pickup: {
    label: 'Ready for Pickup',
    badge: 'bg-green-50 text-green-700 ring-green-200',
    dot: 'bg-green-600',
  },
  invoiced: {
    label: 'Invoiced',
    badge: 'bg-slate-100 text-slate-700 ring-slate-300',
    dot: 'bg-slate-600',
  },
  paid: {
    label: 'Paid',
    badge: 'bg-green-100 text-green-900 ring-green-300',
    dot: 'bg-green-800',
  },
  declined: {
    label: 'Declined',
    badge: 'bg-red-50 text-red-700 ring-red-200',
    dot: 'bg-red-500',
  },
  on_hold: {
    label: 'On Hold',
    badge: 'bg-slate-100 text-slate-500 ring-slate-200',
    dot: 'bg-slate-300',
  },
};

/* ------------------------------------------------------------------ */
/* Inspection & compliance                                             */
/* ------------------------------------------------------------------ */

export const CONDITION_CONFIG: Record<
  ItemCondition,
  StatusConfig & { short: string }
> = {
  pass: {
    label: 'Pass',
    short: 'G',
    badge: 'bg-green-50 text-green-700 ring-green-200',
    dot: 'bg-green-500',
  },
  attention: {
    label: 'Needs Attention',
    short: 'Y',
    badge: 'bg-amber-50 text-amber-800 ring-amber-200',
    dot: 'bg-amber-500',
  },
  fail: {
    label: 'Fail',
    short: 'R',
    badge: 'bg-red-50 text-red-700 ring-red-200',
    dot: 'bg-red-500',
  },
  na: {
    label: 'N/A',
    short: '—',
    badge: 'bg-slate-100 text-slate-500 ring-slate-200',
    dot: 'bg-slate-300',
  },
};

export const COMPLIANCE_STATUS_CONFIG: Record<ComplianceStatus, StatusConfig> = {
  current: {
    label: 'Current',
    badge: 'bg-green-50 text-green-700 ring-green-200',
    dot: 'bg-green-500',
  },
  due_soon: {
    label: 'Due Soon',
    badge: 'bg-amber-50 text-amber-800 ring-amber-200',
    dot: 'bg-amber-500',
  },
  overdue: {
    label: 'Overdue',
    badge: 'bg-red-50 text-red-700 ring-red-200',
    dot: 'bg-red-500',
  },
};

/** Compliance is flagged this many days before it expires. */
export const COMPLIANCE_DUE_SOON_DAYS = 30;

export const INSPECTION_TYPE_LABELS: Record<InspectionType, string> = {
  dot_annual: 'DOT Annual Inspection',
  bit: 'BIT Inspection',
  ninety_day: '90-Day Inspection',
  carb_clean_truck_check: 'CARB Clean Truck Check',
  pm_multipoint: 'PM Multipoint',
  check_in: 'Check-In Walkaround',
};

export const INSPECTION_TYPE_SHORT: Record<InspectionType, string> = {
  dot_annual: 'DOT',
  bit: 'BIT',
  ninety_day: '90-Day',
  carb_clean_truck_check: 'CARB',
  pm_multipoint: 'PM',
  check_in: 'Check-In',
};

/** Inspection types tracked in the Compliance Center, in display order. */
export const COMPLIANCE_TYPES: InspectionType[] = [
  'dot_annual',
  'bit',
  'ninety_day',
  'carb_clean_truck_check',
];

/* ------------------------------------------------------------------ */
/* Service & diagnosis                                                 */
/* ------------------------------------------------------------------ */

export const SERVICE_TYPE_LABELS: Record<ServiceType, string> = {
  diagnostics: 'Diagnostics',
  engine: 'Engine',
  aftertreatment: 'Aftertreatment',
  brakes: 'Brakes',
  electrical: 'Electrical',
  hvac: 'A/C & HVAC',
  transmission: 'Transmission',
  suspension: 'Suspension',
  inspection: 'Inspection',
  pm_service: 'PM Service',
  def_system: 'DEF System',
  mobile_repair: 'Mobile Repair',
};

export const DIAGNOSTIC_TOOL_LABELS: Record<DiagnosticTool, string> = {
  cummins_insite: 'Cummins INSITE',
  detroit_dddl: 'Detroit DDDL',
  paccar_davie: 'PACCAR Davie4',
  volvo_vocom: 'Volvo VOCOM',
  hino_dx: 'Hino DX3',
  navistar: 'Navistar ServiceMaxx',
  generic_j1939: 'Generic J1939',
};

/* ------------------------------------------------------------------ */
/* Priority, location, unit                                            */
/* ------------------------------------------------------------------ */

export const PRIORITY_CONFIG: Record<JobPriority, StatusConfig> = {
  normal: {
    label: 'Normal',
    badge: 'bg-slate-100 text-slate-600 ring-slate-200',
    dot: 'bg-slate-400',
  },
  priority: {
    label: 'Priority',
    badge: 'bg-amber-50 text-amber-800 ring-amber-200',
    dot: 'bg-amber-500',
  },
  emergency: {
    label: 'Emergency',
    badge: 'bg-red-50 text-red-700 ring-red-200',
    dot: 'bg-red-500',
  },
};

export const UNIT_TYPE_LABELS: Record<UnitType, string> = {
  tractor: 'Tractor',
  straight_truck: 'Straight Truck',
  trailer: 'Trailer',
};

/* ------------------------------------------------------------------ */
/* Money                                                               */
/* ------------------------------------------------------------------ */

export const LINE_KIND_LABELS: Record<LineKind, string> = {
  labor: 'Labor',
  part: 'Part',
  fee: 'Fee',
  supplies: 'Shop Supplies',
  travel: 'Travel',
  diagnostic: 'Diagnostic',
};

export const BILLING_TERMS_LABELS: Record<BillingTerms, string> = {
  due_on_receipt: 'Due on Receipt',
  net_15: 'Net 15',
  net_30: 'Net 30',
  net_45: 'Net 45',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  card: 'Card',
  ach: 'ACH Transfer',
  check: 'Check',
  cash: 'Cash',
  fleet_account: 'Fleet Account',
};

export const INVOICE_STATUS_CONFIG: Record<InvoiceStatus, StatusConfig> = {
  draft: {
    label: 'Draft',
    badge: 'bg-slate-100 text-slate-600 ring-slate-200',
    dot: 'bg-slate-400',
  },
  sent: {
    label: 'Sent',
    badge: 'bg-blue-50 text-blue-700 ring-blue-200',
    dot: 'bg-blue-500',
  },
  partial: {
    label: 'Partially Paid',
    badge: 'bg-amber-50 text-amber-800 ring-amber-200',
    dot: 'bg-amber-500',
  },
  paid: {
    label: 'Paid',
    badge: 'bg-green-50 text-green-700 ring-green-200',
    dot: 'bg-green-600',
  },
  overdue: {
    label: 'Overdue',
    badge: 'bg-red-50 text-red-700 ring-red-200',
    dot: 'bg-red-500',
  },
  void: {
    label: 'Void',
    badge: 'bg-slate-100 text-slate-400 ring-slate-200',
    dot: 'bg-slate-300',
  },
};

/* ------------------------------------------------------------------ */
/* Work order & people                                                 */
/* ------------------------------------------------------------------ */

export const WORK_ITEM_STATUS_CONFIG: Record<WorkItemStatus, StatusConfig> = {
  not_started: {
    label: 'Not Started',
    badge: 'bg-slate-100 text-slate-600 ring-slate-200',
    dot: 'bg-slate-400',
  },
  in_progress: {
    label: 'In Progress',
    badge: 'bg-teal-50 text-teal-700 ring-teal-200',
    dot: 'bg-teal-500',
  },
  blocked_parts: {
    label: 'Waiting on Parts',
    badge: 'bg-orange-50 text-orange-700 ring-orange-200',
    dot: 'bg-orange-500',
  },
  complete: {
    label: 'Complete',
    badge: 'bg-green-50 text-green-700 ring-green-200',
    dot: 'bg-green-600',
  },
};

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  technician: 'Technician',
  service_advisor: 'Service Advisor',
  manager: 'Manager',
  owner: 'Owner',
};

export const CONTACT_ROLE_LABELS: Record<ContactRole, string> = {
  fleet_manager: 'Fleet Manager',
  owner: 'Owner',
  dispatcher: 'Dispatcher',
  driver: 'Driver',
  accounts_payable: 'Accounts Payable',
};
