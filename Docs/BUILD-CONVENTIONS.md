# LTEK Prototype — Build Conventions

**Read this before writing any code. Follow it exactly.** Reference implementations
already in the repo: `src/app/(shop)/page.tsx` (dashboard) and
`src/app/(shop)/jobs/page.tsx` (job board). Match their structure and style.

---

## 1. Hard rules

1. **Do NOT add npm dependencies.** Installed: `next` 16, `react` 19, `tailwindcss` 4,
   `zustand`, `lucide-react`, `date-fns`, `clsx`, `tailwind-merge`, `recharts`. Nothing else.
2. **Do NOT modify** `src/lib/*`, `src/data/*`, `src/components/ui/*`,
   `src/components/shared/*`, `src/components/shell/*`, `src/app/layout.tsx`,
   `src/app/globals.css`, `next.config.ts`, `package.json`.
   If you need something there that doesn't exist, build it locally inside your own
   feature folder instead.
3. **Only create the files assigned to you.** Never touch another agent's routes.
4. Every page you write starts with `'use client';` — the whole app is client-rendered
   behind a mount gate.
5. **No `any`.** `tsc --noEmit` must pass. Import domain types from `@/lib/types`.
6. No placeholder text, no TODO, no lorem ipsum, no dead buttons. Every control either
   does something real against the store or is deliberately read-only.

## 2. Reading data

```ts
import { useDemo, indexById, byId } from '@/lib/store';

const jobs  = useDemo((s) => s.jobs);      // ✅ selects an existing reference
const units = useDemo((s) => s.units);
```

**Selector rule (important):** only ever select an existing reference off the store.
Never build a new array/object inside a selector — `useDemo(s => s.jobs.filter(...))`
returns a new array each render and will loop. Derive with `useMemo` in the component.

Store collections: `settings, staff, bays, templates, messageTemplates, fleets, contacts,
units, jobs, diagnosticSessions, inspections, estimates, approvals, workOrderItems,
invoices, statements, threads, compliance, pmSchedules, appointments`.

Store actions: `setJobStatus(jobId, status, note?)`, `assignTech`, `updateDiagnosis`,
`completeDiagnosis`, `setInspectionResult`, `completeInspection`, `addEstimateLine`,
`updateEstimateLine`, `removeEstimateLine`, `sendEstimate`, `submitApproval`,
`setWorkItemStatus`, `logWorkItemHours`, `recordPayment`, `sendMessage`,
`markThreadRead`, `addAppointment`, `resetDemo`.

Also exported from `@/lib/store`: `delay()` (simulated latency, ~550ms) — use it with a
loading state on any action that would hit a server in the real system.

## 3. Components you must reuse

```ts
// @/components/ui/Button
<Button variant="primary|secondary|ghost|danger|success" size="sm|md|lg"
        loading icon={<Icon className="size-4"/>} fullWidth />

// @/components/ui/Card
<Card className>…</Card>
<CardHeader title subtitle action icon />
<CardBody className>…</CardBody>

// @/components/ui/Badge
<Badge tone="<full tailwind class string>" dot="bg-x-500" size="sm|md">…</Badge>

// @/components/ui/Tabs
<Tabs tabs={[{id,label,count?}]} active={id} onChange={fn} />

// @/components/ui/Modal
<Modal open onClose title subtitle footer size="sm|md|lg|xl">…</Modal>

// @/components/ui/Field
<TextInput label hint … />  <TextArea … />  <Select …><option/></Select>  <Label/>

// @/components/ui/Table
<TableWrap><thead><tr><Th align="left|right|center"/></tr></thead>
  <tbody><Tr onClick><Td align/></Tr></tbody></TableWrap>

// @/components/shared/Chrome
<PageHeader title subtitle actions />
<EmptyState icon title description action />
<StatTile label value hint icon tone="default|warning|danger|success" onClick />
<Avatar initials size="xs|sm|md" />
<DetailRow label value />
<SectionTitle>…</SectionTitle>

// @/components/shared/Domain
<JobStatusBadge status size />      <PriorityBadge priority />
<ConditionPill condition size />    <ComplianceBadge expiresAt size />
<InvoiceStatusBadge status />       <WorkItemStatusBadge status />
<DowntimeClock checkedInAt readyAt promisedAt className showIcon />
<DiagnosticSLA minutes targetMinutes />
<UnitRef unit showSpec />           <FaultCodeChip reading={{spn,fmi,state,severity}} />
<PhotoGrid attachments onSelect size="sm|md|lg" />

// @/components/jobs/JobCard
<JobCard data={{job, unit, fleet, estimate, techs}} draggable … />
```

`cn()` from `@/lib/cn` merges class names.

## 4. Labels and colours

Never hard-code a status label or colour. Import from `@/lib/constants`:

`JOB_STATUS_CONFIG`, `JOB_BOARD_COLUMNS`, `JOB_PIPELINE`, `CONDITION_CONFIG`,
`COMPLIANCE_STATUS_CONFIG`, `COMPLIANCE_TYPES`, `COMPLIANCE_DUE_SOON_DAYS`,
`INSPECTION_TYPE_LABELS`, `INSPECTION_TYPE_SHORT`, `SERVICE_TYPE_LABELS`,
`DIAGNOSTIC_TOOL_LABELS`, `PRIORITY_CONFIG`, `UNIT_TYPE_LABELS`, `LINE_KIND_LABELS`,
`BILLING_TERMS_LABELS`, `PAYMENT_METHOD_LABELS`, `INVOICE_STATUS_CONFIG`,
`WORK_ITEM_STATUS_CONFIG`, `STAFF_ROLE_LABELS`, `CONTACT_ROLE_LABELS`.

Each `*_CONFIG` entry is `{ label, badge, dot }` — `badge` is a full Tailwind class
string for `<Badge tone={…}>`, `dot` a solid colour for a dot.

## 5. Formatting

From `@/lib/format`: `money, moneyCompact, number, miles, engineHours, percent,
shortDate, tinyDate, dateTime, timeOnly, weekdayDate, relativeTime, daysUntil,
duePhrase, duration, longDuration, downtimeMinutes, diagnosticMinutes,
complianceStatus, initials, faultCode, phone, vinShort, pluralize`.

From `@/lib/metrics`: `openJobs, trucksInShop, closedJobs, revenueSince,
outstandingBalance, overdueInvoices, revenueByMonth, averageDowntime,
averageDiagnosticTime, diagnosticsWithinTarget, approvalRate, technicianPerformance,
complianceBuckets, complianceHealth, daysToExpiry, faultFrequency, inspectionSummary`.

Add `className="tabular"` to any cell showing money, mileage or hours.

## 6. Visual language

- Brand teal is `ltek-50 … ltek-900` (e.g. `bg-ltek-600`, `text-ltek-700`). Neutrals: `slate`.
- Page background is `slate-50`; cards are white with `ring-1 ring-slate-200`.
- Shop screens are information-dense: `text-sm` body, `text-xs` secondary.
- Wide tables/boards must scroll inside their own container — the page body never
  scrolls horizontally.
- Every list and detail screen needs a real empty state.
- Status colour is never the only signal — pair it with a label or icon.
- Tech and customer screens are mobile-first with 44px minimum tap targets.

## 7. Layouts

Route groups already exist:
- `src/app/(shop)/` — desktop shell with sidebar, already wired. Just add `page.tsx` files.
- `src/app/(tech)/` — you create `layout.tsx` if assigned; mobile-first, bottom nav.
- `src/app/(customer)/` — you create `layout.tsx` if assigned; LTEK-branded, no sidebar.

`(tech)` and `(customer)` layouts must wrap children in
`<MountGate>` from `@/components/shared/MountGate`.

## 8. Before you finish

Run `npx tsc --noEmit` from the project root and fix every error in **your** files.
Do not run `next build` or `npm run dev` (a dev server is already running on port 3000).
Report which files you created and confirm typecheck is clean.
