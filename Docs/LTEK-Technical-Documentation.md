# LTEK Diagnostics — Technical Documentation

**Project:** LTEK shop & fleet management platform — clickable prototype
**Type:** Front-end only. No backend, no database, no external services.
**Companion doc:** `LTEK-Prototype-Proposal.md` (scope & rationale)

---

## 1. Stack

| Concern | Choice | Notes |
|---|---|---|
| Framework | **Next.js 15** (App Router) | RSC where useful, `"use client"` for interactive screens |
| Language | **TypeScript**, `strict: true` | No `any` in domain code |
| Styling | **Tailwind CSS v4** | Custom LTEK theme via CSS variables |
| Components | **shadcn/ui** (Radix under the hood) | Copy-in, then restyled to LTEK theme |
| Icons | **lucide-react** | |
| State | **Zustand** | Single in-memory demo store |
| Charts | **Recharts** | Reports screens |
| Dates | **date-fns** | |
| Forms | **react-hook-form** + **zod** | Validation is real even though nothing persists |
| Signature | **react-signature-canvas** | Draw-to-sign |
| Deployment | **Vercel** | Live URL for client demo |

**Do not add:** any auth library, any database/ORM, any API layer, any SMS/email/payment SDK. If a task seems to need one, it's out of scope — ask.

---

## 2. Project structure

```
src/
  app/
    (shop)/                    # internal staff app — shared shell w/ sidebar
      layout.tsx
      page.tsx                 # dashboard
      jobs/page.tsx            # job board
      jobs/[id]/page.tsx
      schedule/page.tsx
      fleets/page.tsx
      fleets/[id]/page.tsx
      units/page.tsx
      units/[id]/page.tsx
      compliance/page.tsx
      diagnostics/page.tsx
      messages/page.tsx
      messages/[threadId]/page.tsx
      invoices/page.tsx
      invoices/[id]/page.tsx
      statements/page.tsx
      statements/[id]/page.tsx
      reports/page.tsx
      staff/page.tsx
      staff/[id]/page.tsx
      settings/...
    (tech)/                    # technician mobile app — own shell, bottom nav
      tech/page.tsx
      tech/jobs/[id]/page.tsx
      tech/jobs/[id]/inspection/page.tsx
      tech/jobs/[id]/diagnosis/page.tsx
    (customer)/                # public / customer-facing — own shell, LTEK brand
      book/page.tsx
      approve/[token]/page.tsx
      portal/page.tsx
      portal/units/page.tsx
      portal/units/[id]/page.tsx
      portal/invoices/page.tsx
      portal/compliance/page.tsx
    layout.tsx
    globals.css
  components/
    ui/                        # shadcn primitives
    shared/                    # StatusBadge, DowntimeClock, UnitCard, ...
    jobs/  fleets/  units/  inspection/  diagnosis/  estimate/  invoice/  compliance/
  lib/
    types.ts                   # ALL domain types — single source of truth
    store.ts                   # Zustand demo store
    format.ts                  # currency, dates, hours, mileage
    constants.ts               # statuses, colors, enums
  data/
    fleets.ts  units.ts  jobs.ts  staff.ts  faultCodes.ts
    inspectionTemplates.ts  invoices.ts  messages.ts  compliance.ts
    index.ts                   # assembles + cross-links everything
```

**Rules**
- Every domain type lives in `lib/types.ts`. Nothing redefines a shape locally.
- Every screen reads from the store, never imports `data/` directly.
- Route groups `(shop)` `(tech)` `(customer)` each have their own layout — three different shells, one codebase.

---

## 3. Data model

This is the contract. Build against it exactly — it carries into the real system later.

### Core entities

```ts
type ID = string;
type ISODate = string;   // "2026-08-12"
type ISODateTime = string;

// ---------- Customer side ----------

export type AccountType = 'fleet' | 'owner_operator';

export interface Fleet {
  id: ID;
  name: string;                    // "Otay Mesa Logistics LLC"
  type: AccountType;
  dotNumber?: string;
  mcNumber?: string;
  address: Address;
  primaryContactId: ID;
  contactIds: ID[];
  assignedAdvisorId: ID;           // dedicated service advisor
  billing: {
    terms: 'due_on_receipt' | 'net_15' | 'net_30' | 'net_45';
    consolidatedMonthly: boolean;
    requiresPO: boolean;
    autoApproveLimit?: number;     // USD; under this, no approval needed
  };
  laborRateOverride?: number;
  unitIds: ID[];
  createdAt: ISODate;
  notes?: string;
}

export interface Contact {
  id: ID;
  fleetId: ID;
  name: string;
  role: 'fleet_manager' | 'owner' | 'dispatcher' | 'driver' | 'accounts_payable';
  email: string;
  phone: string;
  canApprove: boolean;
  approvalLimit?: number;
  preferredChannel: 'sms' | 'email' | 'call';
}

// ---------- Equipment ----------

export type UnitType = 'tractor' | 'straight_truck' | 'trailer';

export interface Unit {
  id: ID;
  fleetId: ID;
  unitNumber: string;              // fleet's own number: "Unit 214"
  type: UnitType;
  vin: string;
  year: number;
  make: string;                    // Freightliner | Peterbilt | Kenworth | Volvo | International
  model: string;                   // Cascadia | 579 | T680 | VNL 760 | LT
  engine?: {
    make: string;                  // Cummins | Detroit Diesel | PACCAR | Volvo
    model: string;                 // X15 | DD15 | MX-13 | D13
    ecmSerial?: string;
    hours: number;                 // engine hours — as important as mileage
  };
  odometer: number;
  licensePlate: string;
  state: string;
  dotNumber?: string;
  status: 'active' | 'in_shop' | 'out_of_service';
  photoUrl?: string;
  complianceIds: ID[];
  pmScheduleId?: ID;
  createdAt: ISODate;
}

// ---------- The job ----------

export type JobStatus =
  | 'scheduled' | 'checked_in' | 'in_diagnosis' | 'awaiting_approval'
  | 'approved' | 'awaiting_parts' | 'in_service' | 'qc_road_test'
  | 'ready_for_pickup' | 'invoiced' | 'paid' | 'declined' | 'on_hold';

export type JobLocation = 'in_shop' | 'mobile';
export type JobPriority = 'normal' | 'priority' | 'emergency';

export interface Job {
  id: ID;
  jobNumber: string;               // "RO-2618"
  fleetId: ID;
  unitId: ID;
  contactId: ID;                   // who to talk to
  status: JobStatus;
  location: JobLocation;
  mobileAddress?: Address;         // when location === 'mobile'
  priority: JobPriority;
  complaint: string;               // driver's reported symptom
  serviceTypes: ServiceType[];
  bayId?: ID;
  assignedTechIds: ID[];
  advisorId: ID;
  odometerIn?: number;
  engineHoursIn?: number;
  poNumber?: string;

  // downtime tracking — the number fleets care about
  checkedInAt?: ISODateTime;
  readyAt?: ISODateTime;
  promisedAt?: ISODateTime;

  diagnosticSessionId?: ID;
  inspectionIds: ID[];
  estimateId?: ID;
  approvalId?: ID;
  workOrderItemIds: ID[];
  invoiceId?: ID;
  threadId?: ID;

  createdAt: ISODateTime;
  statusHistory: { status: JobStatus; at: ISODateTime; byStaffId: ID }[];
}

export type ServiceType =
  | 'diagnostics' | 'engine' | 'aftertreatment' | 'brakes' | 'electrical'
  | 'hvac' | 'transmission' | 'suspension' | 'inspection' | 'pm_service'
  | 'def_system' | 'mobile_repair';

// ---------- Diagnosis (LTEK's signature step) ----------

export type DiagnosticTool =
  | 'cummins_insite' | 'detroit_dddl' | 'paccar_davie'
  | 'volvo_vocom' | 'hino_dx' | 'navistar' | 'generic_j1939';

export interface DiagnosticSession {
  id: ID;
  jobId: ID;
  techId: ID;
  startedAt: ISODateTime;
  completedAt?: ISODateTime;       // drives the 60-minute SLA
  toolsUsed: DiagnosticTool[];
  faultCodes: FaultCodeReading[];
  liveData: LiveDataReading[];
  testsPerformed: string[];
  observations: string;
  rootCause?: string;              // the conclusion — the product LTEK sells
  recommendation?: string;
  attachments: Attachment[];
  noFaultFound: boolean;           // triggers "No Fix, No Fee"
}

export interface FaultCodeReading {
  id: ID;
  spn: number;                     // e.g. 3251
  fmi: number;                     // e.g. 0
  description: string;             // "DPF Differential Pressure — data valid but above normal"
  source: string;                  // "ECM" | "ACM" | "TCM"
  occurrences: number;
  state: 'active' | 'inactive';
  severity: 'info' | 'warning' | 'critical';
}

export interface LiveDataReading {
  parameter: string;               // "DPF Differential Pressure"
  value: number;
  unit: string;                    // "psi" | "°F" | "rpm" | "%"
  expectedRange?: string;
  inRange: boolean;
}

// ---------- Inspection / DVI ----------

export type InspectionType =
  | 'dot_annual' | 'bit' | 'ninety_day' | 'carb_clean_truck_check'
  | 'pm_multipoint' | 'check_in';

export type ItemCondition = 'pass' | 'attention' | 'fail' | 'na';  // green | yellow | red

export interface InspectionTemplate {
  id: ID;
  type: InspectionType;
  name: string;
  appliesTo: UnitType[];
  sections: { id: ID; name: string; items: InspectionTemplateItem[] }[];
}

export interface InspectionTemplateItem {
  id: ID;
  label: string;                   // "Front brake lining thickness"
  measurement?: { unit: string; min?: number; max?: number };  // e.g. "mm", min 4
  requiresPhotoWhenFailed: boolean;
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
  producesComplianceRecord: boolean;
}

export interface InspectionResult {
  itemId: ID;
  condition: ItemCondition;
  measuredValue?: number;
  note?: string;
  attachments: Attachment[];
  estimateLineId?: ID;             // link: finding → priced line item
}

// ---------- Estimate & approval ----------

export type LineKind = 'labor' | 'part' | 'fee' | 'supplies' | 'travel' | 'diagnostic';

export interface Estimate {
  id: ID;
  jobId: ID;
  estimateNumber: string;
  lines: EstimateLine[];
  laborRate: number;
  taxRate: number;
  subtotal: number; tax: number; total: number;
  createdAt: ISODateTime;
  sentAt?: ISODateTime;
  expiresAt?: ISODate;
}

export interface EstimateLine {
  id: ID;
  kind: LineKind;
  description: string;
  detail?: string;                 // tech's explanation shown to the customer
  hours?: number;                  // labor
  rate?: number;
  quantity?: number;               // parts
  unitPrice?: number;
  total: number;
  category: 'recommended' | 'optional';
  sourceInspectionItemId?: ID;     // where this finding came from
  sourceFaultCodeId?: ID;
  attachments: Attachment[];       // photos shown on the approval screen
  decision: 'pending' | 'approved' | 'declined';
}

export interface Approval {
  id: ID;
  jobId: ID;
  estimateId: ID;
  contactId: ID;
  decisions: { lineId: ID; decision: 'approved' | 'declined' }[];
  approvedTotal: number;
  signature: {
    method: 'typed' | 'drawn' | 'uploaded';
    value: string;                 // typed name, or data-URL of drawing/upload
    signedName: string;
  };
  signedAt: ISODateTime;
  ipAddress: string;               // demo value
  userAgent: string;
}

// ---------- Work, invoice, payment ----------

export interface WorkOrderItem {
  id: ID;
  jobId: ID;
  estimateLineId: ID;
  description: string;
  assignedTechId?: ID;
  status: 'not_started' | 'in_progress' | 'blocked_parts' | 'complete';
  hoursLogged: number;
  notes?: string;
  attachments: Attachment[];
  completedAt?: ISODateTime;
}

export interface Invoice {
  id: ID;
  invoiceNumber: string;
  jobId: ID;
  fleetId: ID;
  lines: EstimateLine[];
  subtotal: number; tax: number; total: number;
  amountPaid: number;
  balance: number;
  status: 'draft' | 'sent' | 'partial' | 'paid' | 'overdue' | 'void';
  terms: Fleet['billing']['terms'];
  poNumber?: string;
  issuedAt: ISODate;
  dueAt: ISODate;
  payments: Payment[];
  noFixNoFee?: { applied: boolean; waivedAmount: number; reason: string };
  statementId?: ID;                // if rolled into monthly consolidated bill
}

export interface Payment {
  id: ID;
  invoiceId: ID;
  amount: number;
  method: 'card' | 'ach' | 'check' | 'cash' | 'fleet_account';
  reference?: string;              // check #, last4
  receivedAt: ISODate;
  recordedByStaffId: ID;
}

export interface Statement {          // consolidated monthly fleet bill
  id: ID;
  fleetId: ID;
  periodStart: ISODate; periodEnd: ISODate;
  invoiceIds: ID[];
  total: number; amountPaid: number; balance: number;
  status: 'open' | 'sent' | 'paid' | 'overdue';
}

// ---------- Compliance & PM ----------

export interface ComplianceRecord {
  id: ID;
  unitId: ID;
  type: InspectionType;             // dot_annual | bit | ninety_day | carb...
  performedAt?: ISODate;
  performedBy: 'ltek' | 'external';
  expiresAt: ISODate;
  certificateNumber?: string;
  jobId?: ID;
  status: 'current' | 'due_soon' | 'overdue';   // derived from expiresAt
  documentUrl?: string;
}

export interface PMSchedule {
  id: ID;
  unitId: ID;
  intervalType: 'mileage' | 'engine_hours' | 'calendar';
  intervalValue: number;            // 25000 mi | 500 hrs | 90 days
  lastServiceAt?: ISODate;
  lastServiceOdometer?: number;
  lastServiceHours?: number;
  nextDueAt?: ISODate;
  nextDueOdometer?: number;
  status: 'current' | 'due_soon' | 'overdue';
}

// ---------- Communication ----------

export interface MessageThread {
  id: ID;
  fleetId: ID;
  contactId: ID;
  jobId?: ID;
  messages: Message[];
  lastMessageAt: ISODateTime;
  unreadCount: number;
}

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

// ---------- Shop ----------

export interface StaffMember {
  id: ID;
  name: string;
  role: 'technician' | 'service_advisor' | 'manager' | 'owner';
  email: string; phone: string;
  avatarUrl?: string;
  certifications: string[];        // "ASE T2 Diesel Engines", "CARB Clean Truck Check"
  specialties: DiagnosticTool[];
  active: boolean;
  hourlyRate?: number;
}

export interface Bay { id: ID; name: string; type: 'standard' | 'heavy' | 'mobile'; }

export interface Appointment {
  id: ID;
  fleetId: ID; unitId: ID; contactId: ID;
  serviceTypes: ServiceType[];
  location: JobLocation;
  scheduledStart: ISODateTime;
  estimatedDuration: number;       // minutes
  bayId?: ID;
  techId?: ID;
  status: 'requested' | 'confirmed' | 'checked_in' | 'no_show' | 'cancelled';
  source: 'online' | 'phone' | 'walk_in';
  jobId?: ID;
  notes?: string;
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

export interface Address {
  line1: string; line2?: string;
  city: string; state: string; zip: string;
}
```

### Derived values (compute, never store)

| Value | Formula |
|---|---|
| Downtime | `now − checkedInAt`, frozen at `readyAt` |
| SLA badge | `diagnosticSession` duration vs 60 min; job duration vs `promisedAt` |
| Compliance status | `expiresAt` — overdue if past, `due_soon` within 30 days |
| Invoice status | from `balance`, `dueAt` |
| Approval rate | approved lines ÷ total lines presented |

---

## 4. Demo state

Zustand store, seeded from `data/`, held in memory for the session.

```ts
interface DemoStore {
  fleets: Fleet[]; contacts: Contact[]; units: Unit[]; jobs: Job[];
  diagnosticSessions: DiagnosticSession[]; inspections: Inspection[];
  estimates: Estimate[]; approvals: Approval[]; workOrderItems: WorkOrderItem[];
  invoices: Invoice[]; payments: Payment[]; statements: Statement[];
  threads: MessageThread[]; compliance: ComplianceRecord[];
  pmSchedules: PMSchedule[]; staff: StaffMember[]; bays: Bay[];
  appointments: Appointment[]; templates: InspectionTemplate[];

  // actions — mutate in memory, no persistence
  advanceJobStatus(jobId: ID, status: JobStatus): void;
  submitApproval(jobId: ID, decisions, signature): void;
  recordPayment(invoiceId: ID, payment): void;
  completeInspectionItem(inspectionId: ID, itemId: ID, result): void;
  sendMessage(threadId: ID, body: string): void;
  resetDemo(): void;
}
```

**Behaviour rules**
- Actions **do** update the UI — approving an estimate really moves the card on the board. This makes the demo convincing.
- Nothing survives a page refresh. That's fine and expected.
- A **"Reset demo"** control sits in the shop header so the demo can be re-run cleanly.
- Simulated async: `await delay(600)` before state changes, with a loading state, so it feels like a real system.

---

## 5. Design system

### Colour tokens (`globals.css`)

```css
--ltek-50:  #E6F7F5;  --ltek-100: #C2ECE8;  --ltek-200: #8FDBD4;
--ltek-300: #5CC9C0;  --ltek-400: #2FB4A9;  --ltek-500: #0A9B8E;  /* brand */
--ltek-600: #087F74;  --ltek-700: #06635B;  --ltek-800: #044A44;
--ltek-900: #03332F;
```

Neutrals: Tailwind `slate`. Semantic: `success #16A34A`, `warning #F59E0B`, `danger #DC2626`, `info #2563EB`.

**Inspection / compliance colours are fixed and used identically everywhere:**
`pass` → green · `attention` → amber · `fail` → red · `na` → slate

### Job status colours

| Status | Colour |
|---|---|
| `scheduled` | slate |
| `checked_in` | blue |
| `in_diagnosis` | **teal (brand)** |
| `awaiting_approval` | amber |
| `approved` | green |
| `awaiting_parts` | orange |
| `in_service` | teal-600 |
| `qc_road_test` | indigo |
| `ready_for_pickup` | green-600 |
| `invoiced` | slate-600 |
| `paid` | green-800 |
| `declined` | red |
| `on_hold` | slate-400 |

Defined **once** in `lib/constants.ts` as `JOB_STATUS_CONFIG` — label, colour, order. Never hard-code a status colour in a component.

### Typography & density

- UI sans (Inter or Geist). Tabular numerals for money, mileage, hours.
- Base 14px in shop screens (dense), 16px on customer/tech screens (touch).
- Tech and customer screens: minimum 44px tap targets.

### Shared components to build first

`StatusBadge` · `DowntimeClock` · `SLAIndicator` · `UnitBadge` (unit # + make/model) · `FleetBadge` · `ConditionPill` (G/Y/R) · `FaultCodeChip` (SPN/FMI) · `PhotoGrid` · `MoneyCell` · `EmptyState` · `PageHeader` · `DataTable` · `KanbanBoard` · `SignaturePad` · `TimelineTrail`

---

## 6. Screens

Every screen: what it shows, and what must be clickable. **Definition of done = a stakeholder can complete the listed interactions without hitting a dead end.**

### Shop app — `(shop)`

| Route | Screen | Must contain | Must be clickable |
|---|---|---|---|
| `/` | Dashboard | Trucks in shop, jobs by status, estimates awaiting approval, compliance due this month, today's revenue, avg downtime, approval rate, activity feed | Every tile navigates to its filtered list |
| `/jobs` | **Job Board** | Kanban across all statuses. Card: unit #, fleet, complaint, tech avatar, downtime clock, SLA badge, priority flag, mobile icon | Drag card between columns; filter by tech/bay/fleet/location; toggle table view; open job |
| `/jobs/[id]` | **Job Detail** | Tabs: Overview · Diagnosis · Inspection · Estimate · Approval · Work Order · Messages · Invoice · History. Header: unit, fleet, status, downtime, promised time | Advance status; open each tab; create estimate from findings; send for approval; record payment |
| `/schedule` | Schedule | Day/week calendar, bays + techs as resource rows, mobile jobs in own lane, capacity indicator | Drag to reschedule; click slot → new appointment; convert appointment → job |
| `/fleets` | Fleets | Table: name, units, open jobs, balance, advisor, compliance health | Search, filter, open fleet |
| `/fleets/[id]` | Fleet Detail | Contacts w/ approval limits, billing terms, all units, job history, statements, spend chart | Open unit; open invoice; message contact |
| `/units` | Units | Table: unit #, fleet, make/model, engine, odometer, hours, status, next compliance due | Filter by fleet/status/make; open unit |
| `/units/[id]` | **Unit Detail** | Full spec, tabs: Service History · Diagnostic History · Compliance · PM Schedule · Photos | Open past job; book service; view compliance record |
| `/compliance` | **Compliance Center** | Matrix: units × inspection types, with due dates and status. Grouped by fleet. Filter overdue/due-soon | Book inspection → creates job; send reminder; open unit |
| `/diagnostics` | Diagnostics Library | Fault codes seen across all units, frequency, typical root cause, linked jobs | Search by SPN/FMI; open source job |
| `/messages` | Messages | Thread list + conversation. SMS/email in one view. Templates | Send message; insert template; attach estimate link |
| `/invoices` | Invoices | All invoices, status, aging | Filter; open invoice |
| `/invoices/[id]` | Invoice Detail | Lines, totals, No Fix No Fee waiver, payment history | Record payment; send; add to statement |
| `/statements` | Fleet Statements | Monthly consolidated bills per fleet | Open, send, record payment |
| `/reports` | Reports | Revenue, throughput, tech performance, avg diagnostic time vs 60-min target, approval rate, top fault codes, downtime by fleet | Change date range; drill into chart |
| `/staff` | Staff | Technicians & advisors, certifications, current workload, schedule | Open profile; view assigned jobs |
| `/settings/*` | Settings | Shop profile, labor rates, inspection templates, message templates, canned jobs, bays | Edit each (visual only) |

### Technician app — `(tech)`

Mobile-first. Bottom nav. Large targets.

| Route | Screen | Notes |
|---|---|---|
| `/tech` | My Jobs | Assigned jobs, priority first, tap to open |
| `/tech/jobs/[id]` | Job | Complaint, unit info, actions: start diagnosis, run inspection, log time, mark complete |
| `/tech/jobs/[id]/inspection` | **Inspection** | Section by section. **Every item defaults to `pass`** — tech only touches exceptions. One tap to camera. Voice-to-text notes. Progress bar. Photo required on `fail` |
| `/tech/jobs/[id]/diagnosis` | **Diagnosis** | Add fault codes (SPN/FMI picker with search), live data readings, tool used, tests, root cause, attachments. Live 60-minute timer |

Speed is the requirement. A 40-point inspection must be completable in under 3 minutes when everything passes.

### Customer-facing — `(customer)`

| Route | Screen | Notes |
|---|---|---|
| `/book` | Public Booking | LTEK-branded. Service type → unit → complaint → in-shop or mobile → slot → confirm |
| `/approve/[token]` | **Approval** | **The most important screen in the demo.** Mobile-first. Truck header · full inspection result including passes · each finding with photos, tech note and price · approve/decline per line · running approved total · signature (type / draw / upload) · submit → confirmation |
| `/portal` | Fleet Portal | Fleet overview: units in shop, compliance health, open approvals, balance, recent activity |
| `/portal/units` · `/units/[id]` | Units | All units, status, service history, compliance |
| `/portal/invoices` | Invoices | Invoices, statements, balance |
| `/portal/compliance` | Compliance | Every unit's DOT/BIT/90-day/CARB status and due dates |

---

## 7. Demo data requirements

No `Test Customer 1`. The demo fails if the data looks fake.

- **6–8 fleets**, plausible San Diego / Otay Mesa border-freight names, 3–25 units each, plus 3–4 owner-operators
- **60–80 units** — Freightliner Cascadia, Peterbilt 579, Kenworth T680, Volvo VNL 760, International LT, Hino 268 — correctly paired engines (Cummins X15, Detroit DD15, PACCAR MX-13, Volvo D13), realistic mileage (150k–900k) and engine hours
- **~40 jobs** spread across every status, plus ~6 months of closed history so reports and compliance look real
- **Real J1939 fault codes** — e.g. `SPN 3251 FMI 0` (DPF differential pressure), `SPN 4364 FMI 18` (SCR conversion efficiency), `SPN 3364 FMI 1` (DEF quality), `SPN 102 FMI 16` (boost pressure), `SPN 157 FMI 18` (fuel rail pressure), `SPN 3216 FMI 20` (NOx sensor)
- **Realistic pricing** — diesel labor $145–185/hr, parts priced sensibly (DPF filter ~$1,800, DEF pump ~$900, injector set ~$2,400)
- **Real staff names** for technicians and advisors; **US phone numbers and addresses**
- **Compliance spread** — some current, several due soon, a few overdue, so the Compliance Center demonstrates itself
- **Inspection photos** — sourced stock imagery of diesel components, not placeholder grey boxes

---

## 8. Build order

Each phase ends with something demonstrable.

| Phase | Contents |
|---|---|
| **1 — Foundation** | Types, store, demo data, theme, shared components, three app shells |
| **2 — The spine** | Job board → job detail → diagnosis → inspection → estimate → approval → work order → invoice. **One job walkable end-to-end.** This is the demo's core |
| **3 — Entities** | Fleets, units, contacts, service history, unit detail |
| **4 — Differentiators** | Compliance Center, PM schedules, Fleet Portal |
| **5 — Supporting** | Schedule, booking page, messages, invoices, statements |
| **6 — Depth** | Reports, diagnostics library, staff, settings |
| **7 — Polish** | Empty/loading states, responsive pass, transitions, demo script rehearsal |

Phases 1–2 are the priority. If time runs short, everything after phase 4 can be reduced — but the spine and the approval screen must be flawless.

---

## 9. Conventions

- **Components:** PascalCase files, named exports. Props interfaces as `XProps`.
- **Server components by default**; `"use client"` only where interaction requires it.
- **Never** hard-code a colour or label for a status — read from `lib/constants.ts`.
- **Money:** store as number (USD), format only at render via `lib/format.ts`.
- **Dates:** ISO strings in data, `date-fns` for display. Fix "today" to a constant so the demo is stable.
- **Loading & empty states** are required on every list and detail screen. A blank screen is a bug.
- **Responsive:** shop screens ≥1024px (sidebar collapses at 1280); tech and customer screens must work at 375px.
- **Accessibility:** semantic HTML, labelled inputs, visible focus, colour never the sole signal — pair every status colour with an icon or text.

---

## 10. Constraints

Firm boundaries for this build:

- No authentication. The shop app opens with full access; portal and tech views are reachable from a demo switcher in the header.
- No persistence. Refresh resets to seed data.
- No real SMS, email, payment processing, or e-sign service. All simulated in-UI.
- No parts catalog or inventory. Parts are typed line items with a price.
- No accounting integration.
- Signature is captured and displayed, not legally binding.

If a ticket appears to require any of the above, stop and raise it rather than building around it.
