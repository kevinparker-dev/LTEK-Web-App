/**
 * LTEK Diagnostics — domain model.
 *
 * Single source of truth for every shape in the prototype. Nothing redefines
 * these locally. The structure is designed to carry straight into the real
 * backend later, so it is modelled on how a heavy-duty diesel shop actually
 * works, not on generic auto-repair software.
 */

export type ID = string;
/** Calendar date, `YYYY-MM-DD`. */
export type ISODate = string;
/** Instant, full ISO 8601 with offset. */
export type ISODateTime = string;

/* ------------------------------------------------------------------ */
/* Shared                                                              */
/* ------------------------------------------------------------------ */

export interface Address {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  zip: string;
}

export interface Attachment {
  id: ID;
  kind: 'photo' | 'video' | 'document';
  url: string;
  thumbnailUrl?: string;
  caption?: string;
  capturedAt: ISODateTime;
  capturedByStaffId?: ID;
}

/* ------------------------------------------------------------------ */
/* Customer accounts                                                   */
/* ------------------------------------------------------------------ */

export type AccountType = 'fleet' | 'owner_operator';
export type BillingTerms = 'due_on_receipt' | 'net_15' | 'net_30' | 'net_45';

export interface FleetBilling {
  terms: BillingTerms;
  /** One monthly bill covering every job, rather than invoice-per-job. */
  consolidatedMonthly: boolean;
  requiresPO: boolean;
  /** Work under this dollar amount proceeds without waiting for approval. */
  autoApproveLimit?: number;
}

export interface Fleet {
  id: ID;
  name: string;
  type: AccountType;
  dotNumber?: string;
  mcNumber?: string;
  address: Address;
  phone: string;
  email: string;
  primaryContactId: ID;
  contactIds: ID[];
  /** LTEK's dedicated service advisor for this account. */
  assignedAdvisorId: ID;
  billing: FleetBilling;
  laborRateOverride?: number;
  unitIds: ID[];
  createdAt: ISODate;
  notes?: string;
}

export type ContactRole =
  | 'fleet_manager'
  | 'owner'
  | 'dispatcher'
  | 'driver'
  | 'accounts_payable';

export interface Contact {
  id: ID;
  fleetId: ID;
  name: string;
  role: ContactRole;
  email: string;
  phone: string;
  canApprove: boolean;
  approvalLimit?: number;
  preferredChannel: 'sms' | 'email' | 'call';
}

/* ------------------------------------------------------------------ */
/* Equipment                                                           */
/* ------------------------------------------------------------------ */

export type UnitType = 'tractor' | 'straight_truck' | 'trailer';
export type UnitStatus = 'active' | 'in_shop' | 'out_of_service';

export interface UnitEngine {
  make: string;
  model: string;
  ecmSerial?: string;
  /** Engine hours matter as much as odometer on heavy-duty equipment. */
  hours: number;
}

export interface Unit {
  id: ID;
  fleetId: ID;
  /** The fleet's own identifier, e.g. "214". Not LTEK's. */
  unitNumber: string;
  type: UnitType;
  vin: string;
  year: number;
  make: string;
  model: string;
  engine?: UnitEngine;
  odometer: number;
  licensePlate: string;
  state: string;
  dotNumber?: string;
  status: UnitStatus;
  photoUrl?: string;
  createdAt: ISODate;
  notes?: string;
}

/* ------------------------------------------------------------------ */
/* Jobs                                                                */
/* ------------------------------------------------------------------ */

export type JobStatus =
  | 'scheduled'
  | 'checked_in'
  | 'in_diagnosis'
  | 'awaiting_approval'
  | 'approved'
  | 'awaiting_parts'
  | 'in_service'
  | 'qc_road_test'
  | 'ready_for_pickup'
  | 'invoiced'
  | 'paid'
  | 'declined'
  | 'on_hold';

export type JobLocation = 'in_shop' | 'mobile';
export type JobPriority = 'normal' | 'priority' | 'emergency';

export type ServiceType =
  | 'diagnostics'
  | 'engine'
  | 'aftertreatment'
  | 'brakes'
  | 'electrical'
  | 'hvac'
  | 'transmission'
  | 'suspension'
  | 'inspection'
  | 'pm_service'
  | 'def_system'
  | 'mobile_repair';

export interface JobStatusEvent {
  status: JobStatus;
  at: ISODateTime;
  byStaffId: ID;
  note?: string;
}

export interface Job {
  id: ID;
  /** Human-facing repair order number, e.g. "RO-2618". */
  jobNumber: string;
  fleetId: ID;
  unitId: ID;
  contactId: ID;
  status: JobStatus;
  location: JobLocation;
  /** Present when `location === 'mobile'`. */
  mobileAddress?: Address;
  priority: JobPriority;
  /** The driver's reported symptom, in their words. */
  complaint: string;
  serviceTypes: ServiceType[];
  bayId?: ID;
  assignedTechIds: ID[];
  advisorId: ID;
  odometerIn?: number;
  engineHoursIn?: number;
  poNumber?: string;

  /** Downtime window — the number fleet managers actually care about. */
  checkedInAt?: ISODateTime;
  readyAt?: ISODateTime;
  promisedAt?: ISODateTime;

  diagnosticSessionId?: ID;
  inspectionIds: ID[];
  estimateId?: ID;
  approvalId?: ID;
  invoiceId?: ID;
  threadId?: ID;

  createdAt: ISODateTime;
  statusHistory: JobStatusEvent[];
}

/* ------------------------------------------------------------------ */
/* Diagnosis — LTEK's signature step                                   */
/* ------------------------------------------------------------------ */

export type DiagnosticTool =
  | 'cummins_insite'
  | 'detroit_dddl'
  | 'paccar_davie'
  | 'volvo_vocom'
  | 'hino_dx'
  | 'navistar'
  | 'generic_j1939';

export type FaultSeverity = 'info' | 'warning' | 'critical';

/** A J1939 fault code as read off the ECM. */
export interface FaultCodeReading {
  id: ID;
  /** Suspect Parameter Number. */
  spn: number;
  /** Failure Mode Identifier. */
  fmi: number;
  description: string;
  /** Controller that reported it: ECM, ACM, TCM, ... */
  source: string;
  occurrences: number;
  state: 'active' | 'inactive';
  severity: FaultSeverity;
}

export interface LiveDataReading {
  id: ID;
  parameter: string;
  value: number;
  unit: string;
  expectedRange?: string;
  inRange: boolean;
}

export interface DiagnosticSession {
  id: ID;
  jobId: ID;
  techId: ID;
  startedAt: ISODateTime;
  /** Drives the 60-minute diagnostic promise. */
  completedAt?: ISODateTime;
  toolsUsed: DiagnosticTool[];
  faultCodes: FaultCodeReading[];
  liveData: LiveDataReading[];
  testsPerformed: string[];
  observations: string;
  /** The conclusion. This is the product LTEK actually sells. */
  rootCause?: string;
  recommendation?: string;
  attachments: Attachment[];
  /** Triggers the "No Fix, No Fee" waiver on the invoice. */
  noFaultFound: boolean;
}

/* ------------------------------------------------------------------ */
/* Inspections / DVI                                                   */
/* ------------------------------------------------------------------ */

export type InspectionType =
  | 'dot_annual'
  | 'bit'
  | 'ninety_day'
  | 'carb_clean_truck_check'
  | 'pm_multipoint'
  | 'check_in';

/** Green / yellow / red, plus not-applicable. */
export type ItemCondition = 'pass' | 'attention' | 'fail' | 'na';

export interface InspectionTemplateItem {
  id: ID;
  label: string;
  measurement?: { unit: string; min?: number; max?: number };
  requiresPhotoWhenFailed: boolean;
}

export interface InspectionTemplateSection {
  id: ID;
  name: string;
  items: InspectionTemplateItem[];
}

export interface InspectionTemplate {
  id: ID;
  type: InspectionType;
  name: string;
  appliesTo: UnitType[];
  /** Completing this template produces a compliance record. */
  producesComplianceRecord: boolean;
  sections: InspectionTemplateSection[];
}

export interface InspectionResult {
  itemId: ID;
  condition: ItemCondition;
  measuredValue?: number;
  note?: string;
  attachments: Attachment[];
  /** Set once this finding has been turned into a priced line item. */
  estimateLineId?: ID;
}

export interface Inspection {
  id: ID;
  jobId: ID;
  unitId: ID;
  templateId: ID;
  type: InspectionType;
  techId: ID;
  startedAt: ISODateTime;
  completedAt?: ISODateTime;
  results: InspectionResult[];
  overallResult?: 'pass' | 'fail';
}

/* ------------------------------------------------------------------ */
/* Estimate & approval                                                 */
/* ------------------------------------------------------------------ */

export type LineKind =
  | 'labor'
  | 'part'
  | 'fee'
  | 'supplies'
  | 'travel'
  | 'diagnostic';

export type LineDecision = 'pending' | 'approved' | 'declined';

export interface EstimateLine {
  id: ID;
  kind: LineKind;
  description: string;
  /** Plain-language explanation shown to the customer on the approval page. */
  detail?: string;
  hours?: number;
  rate?: number;
  quantity?: number;
  unitPrice?: number;
  total: number;
  category: 'recommended' | 'optional';
  /** Back-reference to the inspection finding that produced this line. */
  sourceInspectionItemId?: ID;
  sourceFaultCodeId?: ID;
  /** Evidence photos, surfaced next to the price at approval time. */
  attachments: Attachment[];
  decision: LineDecision;
}

export interface Estimate {
  id: ID;
  jobId: ID;
  estimateNumber: string;
  lines: EstimateLine[];
  laborRate: number;
  taxRate: number;
  subtotal: number;
  tax: number;
  total: number;
  createdAt: ISODateTime;
  sentAt?: ISODateTime;
  expiresAt?: ISODate;
}

export interface ApprovalSignature {
  method: 'typed' | 'drawn' | 'uploaded';
  /** Typed name, or a data-URL for a drawn/uploaded signature. */
  value: string;
  signedName: string;
}

export interface Approval {
  id: ID;
  jobId: ID;
  estimateId: ID;
  contactId: ID;
  decisions: { lineId: ID; decision: 'approved' | 'declined' }[];
  approvedTotal: number;
  signature: ApprovalSignature;
  signedAt: ISODateTime;
  ipAddress: string;
  userAgent: string;
}

/* ------------------------------------------------------------------ */
/* Work order                                                          */
/* ------------------------------------------------------------------ */

export type WorkItemStatus =
  | 'not_started'
  | 'in_progress'
  | 'blocked_parts'
  | 'complete';

export interface WorkOrderItem {
  id: ID;
  jobId: ID;
  estimateLineId: ID;
  description: string;
  assignedTechId?: ID;
  status: WorkItemStatus;
  hoursLogged: number;
  notes?: string;
  attachments: Attachment[];
  completedAt?: ISODateTime;
}

/* ------------------------------------------------------------------ */
/* Money                                                               */
/* ------------------------------------------------------------------ */

export type PaymentMethod = 'card' | 'ach' | 'check' | 'cash' | 'fleet_account';

export interface Payment {
  id: ID;
  invoiceId: ID;
  amount: number;
  method: PaymentMethod;
  /** Check number, card last-four, ACH trace. */
  reference?: string;
  receivedAt: ISODate;
  recordedByStaffId: ID;
}

export type InvoiceStatus =
  | 'draft'
  | 'sent'
  | 'partial'
  | 'paid'
  | 'overdue'
  | 'void';

export interface NoFixNoFee {
  applied: boolean;
  waivedAmount: number;
  reason: string;
}

export interface Invoice {
  id: ID;
  invoiceNumber: string;
  jobId: ID;
  fleetId: ID;
  lines: EstimateLine[];
  subtotal: number;
  tax: number;
  total: number;
  amountPaid: number;
  balance: number;
  status: InvoiceStatus;
  terms: BillingTerms;
  poNumber?: string;
  issuedAt: ISODate;
  dueAt: ISODate;
  payments: Payment[];
  noFixNoFee?: NoFixNoFee;
  /** Set when this invoice has been rolled into a monthly fleet statement. */
  statementId?: ID;
}

export interface Statement {
  id: ID;
  statementNumber: string;
  fleetId: ID;
  periodStart: ISODate;
  periodEnd: ISODate;
  invoiceIds: ID[];
  total: number;
  amountPaid: number;
  balance: number;
  status: 'open' | 'sent' | 'paid' | 'overdue';
  issuedAt: ISODate;
  dueAt: ISODate;
}

/* ------------------------------------------------------------------ */
/* Compliance & preventive maintenance                                 */
/* ------------------------------------------------------------------ */

export type ComplianceStatus = 'current' | 'due_soon' | 'overdue';

export interface ComplianceRecord {
  id: ID;
  unitId: ID;
  type: InspectionType;
  performedAt?: ISODate;
  performedBy: 'ltek' | 'external';
  expiresAt: ISODate;
  certificateNumber?: string;
  jobId?: ID;
  documentUrl?: string;
}

export type PMIntervalType = 'mileage' | 'engine_hours' | 'calendar';

export interface PMSchedule {
  id: ID;
  unitId: ID;
  intervalType: PMIntervalType;
  /** 25000 (mi) | 500 (hrs) | 90 (days), matching `intervalType`. */
  intervalValue: number;
  lastServiceAt?: ISODate;
  lastServiceOdometer?: number;
  lastServiceHours?: number;
  nextDueAt?: ISODate;
  nextDueOdometer?: number;
  nextDueHours?: number;
}

/* ------------------------------------------------------------------ */
/* Communication                                                       */
/* ------------------------------------------------------------------ */

export interface Message {
  id: ID;
  threadId: ID;
  direction: 'inbound' | 'outbound';
  channel: 'sms' | 'email';
  body: string;
  attachments: Attachment[];
  sentAt: ISODateTime;
  staffId?: ID;
  templateUsed?: string;
  status: 'sent' | 'delivered' | 'read';
}

export interface MessageThread {
  id: ID;
  fleetId: ID;
  contactId: ID;
  jobId?: ID;
  messages: Message[];
  lastMessageAt: ISODateTime;
  unreadCount: number;
}

export interface MessageTemplate {
  id: ID;
  name: string;
  channel: 'sms' | 'email';
  body: string;
}

/* ------------------------------------------------------------------ */
/* Shop                                                                */
/* ------------------------------------------------------------------ */

export type StaffRole = 'technician' | 'service_advisor' | 'manager' | 'owner';

export interface StaffMember {
  id: ID;
  name: string;
  role: StaffRole;
  email: string;
  phone: string;
  initials: string;
  certifications: string[];
  specialties: DiagnosticTool[];
  active: boolean;
  hourlyRate?: number;
  hiredAt: ISODate;
}

export interface Bay {
  id: ID;
  name: string;
  type: 'standard' | 'heavy' | 'mobile';
}

export type AppointmentStatus =
  | 'requested'
  | 'confirmed'
  | 'checked_in'
  | 'no_show'
  | 'cancelled';

export interface Appointment {
  id: ID;
  fleetId: ID;
  unitId: ID;
  contactId: ID;
  serviceTypes: ServiceType[];
  location: JobLocation;
  scheduledStart: ISODateTime;
  /** Minutes. */
  estimatedDuration: number;
  bayId?: ID;
  techId?: ID;
  status: AppointmentStatus;
  source: 'online' | 'phone' | 'walk_in';
  jobId?: ID;
  notes?: string;
}

export interface CannedJob {
  id: ID;
  name: string;
  serviceType: ServiceType;
  lines: Omit<EstimateLine, 'id' | 'decision' | 'attachments'>[];
}

export interface ShopSettings {
  name: string;
  tagline: string;
  address: Address;
  phone: string;
  email: string;
  website: string;
  hours: string;
  laborRates: {
    diagnostic: number;
    repair: number;
    mobile: number;
  };
  taxRate: number;
  /** Minutes — the promise made on LTEK's website. */
  diagnosticSLAMinutes: number;
  /** Hours — the turnaround goal for common repairs. */
  turnaroundSLAHours: number;
}
