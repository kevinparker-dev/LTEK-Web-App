# LTEK Diagnostics — Prototype Proposal

**Prepared for:** Basil
**Subject:** Custom shop & fleet management platform — clickable prototype
**Deliverable:** Interactive front-end prototype (Next.js), no backend

---

## 1. What this document is

This describes exactly what we intend to build for LTEK Diagnostics as a first prototype, and why we've shaped it the way we have.

**What the prototype is:** a fully clickable, browser-based mockup of the complete system. Every screen is real, every flow can be walked end-to-end, and it's populated with realistic diesel-shop data. It runs in a browser and can be demoed live to the client.

**What it is not:** a working system. There is no database, no real SMS or email, no payment processing. Data is fixed demo data — actions move you through the interface but don't persist. This is deliberate: it lets us show the *entire* product vision quickly, and gives LTEK something concrete to react to before any backend investment.

---

## 2. What we learned about LTEK

We studied ltekdiagnostics.com before designing anything. This is not a general auto repair shop, and the product shouldn't be built like one.

| | |
|---|---|
| **Business** | Heavy-duty diesel truck repair — Class 7/8 |
| **Position** | *"We Don't Guess. We Diagnose."* Diagnostics-first |
| **Platforms** | Cummins, Detroit Diesel, PACCAR MX, Volvo D11/D13, Hino, International |
| **Trucks** | Freightliner, Peterbilt, Kenworth, Volvo, International, Hino |
| **Customers** | Fleets and owner-operators — B2B, not consumers |
| **Specialties** | ECM diagnostics, aftertreatment (DPF/SCR/DEF/EGR), engine, brakes, electrical |
| **Compliance** | DOT, BIT, 90-day, CARB Clean Truck Check |
| **Service model** | In-shop + mobile mechanic across San Diego County |
| **Promises** | 60-minute diagnostics · 24-hour turnaround · No Fix, No Fee · 1-yr workmanship warranty |
| **Fleet offer** | Dedicated advisor, priority bays, PM programs, consolidated billing, "digital fleet tracking dashboard" |

**Four facts that drove every design decision:**

1. **The customer is not in the building.** A driver drops the truck and leaves. Someone at an office across town approves the work. Approval must be remote, visual, and fast.
2. **A parked truck loses money every hour.** Downtime is the customer's real cost — so downtime is a number we show everywhere.
3. **Compliance is legally mandated and date-driven.** DOT, BIT, 90-day and CARB deadlines are a fleet manager's biggest anxiety. Generic software barely touches this.
4. **The diagnosis is the product.** LTEK sells diagnosis, not parts. So in our system the diagnostic finding is a real, structured record — and the estimate is generated *from* it.

---

## 3. Positioning against Shopmonkey

We reviewed Shopmonkey's full feature set. It's a strong, mature product — but it's built to serve auto repair, tire, quick-lube, detail, and heavy-duty shops from one codebase. Every shop configures around the gaps.

**We are not trying to out-feature Shopmonkey. We're building the version that fits LTEK exactly.**

| Shopmonkey does | We do it LTEK's way |
|---|---|
| Workflow board | Same board, with **downtime clock** and **SLA badges** on every job |
| Generic vehicle record | **Unit record**: unit #, engine make/model, ECM serial, odometer **+ engine hours**, DOT #, plate |
| Inspection templates | **DOT / BIT / 90-day / CARB** forms built in, producing compliance records |
| Notes-based diagnosis | **Structured diagnostic session**: SPN/FMI fault codes, live data, tool used, root cause |
| Customer record | **Fleet account** → many units, many contacts, approval limits, PO numbers |
| Per-invoice payment | **Consolidated monthly fleet billing** + net terms alongside per-job payment |
| — | **Compliance Center** — every truck's next due date, in one screen |
| — | **Fleet Portal** — the "digital fleet dashboard" LTEK already advertises |
| Parts + inventory + accounting | *Intentionally excluded from this prototype* |

**The pitch in one line:** Shopmonkey makes LTEK fit its software. This makes the software fit LTEK.

---

## 4. The core workflow

Everything in the system hangs off one spine. This is the flow we'll demo.

```
BOOKING → CHECK-IN → DIAGNOSIS → ESTIMATE → APPROVAL → SERVICE → QC → INVOICE → PAID
```

### Job status pipeline

Every job sits in exactly one status, shown as a column on the board:

`Scheduled` → `Checked In` → `In Diagnosis` → `Awaiting Approval` → `Approved` → `Awaiting Parts` → `In Service` → `QC / Road Test` → `Ready for Pickup` → `Invoiced` → `Paid`

Two side states: `Declined` (customer said no — recorded, not deleted) and `On Hold`.

### Step by step

**1 — Booking**
Three ways in: fleet manager books through the public booking page; LTEK books it by phone from the internal calendar; or a walk-in is created on the spot. Booking captures the unit, the complaint, and whether it's in-shop or mobile.

**2 — Check-In**
Advisor confirms unit details, records current **odometer and engine hours**, notes the driver's reported symptom, and assigns a bay and technician. The **downtime clock starts here** and runs until pickup.

**3 — Diagnosis** *(LTEK's signature step)*
The technician opens the diagnostic session on a tablet and records:
- Fault codes as structured **SPN / FMI** pairs, marked active or inactive
- Live data readings taken
- Which OEM tool was used — Cummins Insite, DDDL, PACCAR Davie, VOCOM, Hino DX
- Tests performed and observations
- **Root cause** — the conclusion
- Photos and video as evidence

Alongside it, the **inspection** runs: a DOT / BIT / 90-day / CARB checklist where each point is marked green / yellow / red. Green = good. Yellow = wearing, needs attention soon. Red = unsafe now. Photos attach to yellow and red items only.

The 60-minute promise is tracked live on screen.

**4 — Estimate**
Built directly from the findings — each red/yellow item can be converted to a line item in one click. Lines cover labor (hours × rate), parts (typed, priced — no inventory), fees, and shop supplies. Items are grouped **Recommended** vs **Optional** so the customer can choose.

**5 — Approval** *(the moment that matters)*
The customer receives a link and opens it on their phone. They see:
- The truck and unit number
- The full inspection result — including everything that passed, which is what makes the failures credible
- Each finding with its photos, the technician's note, and its price
- **Approve or decline each line individually**
- A signature: type their name, draw it, or upload an image
- Timestamp and record captured on submit

Approved items flow into the work order. Declined items are recorded on the unit's history and resurface as future recommendations.

**6 — Service**
Work order shows only approved items. Technician marks items complete, logs time, and adds notes. Status moves through `Awaiting Parts` if needed. Customer sees live progress in the portal.

**7 — QC & Pickup**
Final check and road test, verification photos, then `Ready for Pickup`. Driver is notified; downtime clock stops.

**8 — Invoice & Payment**
Estimate converts to invoice automatically. Handles LTEK's specifics: the **diagnostic fee**, and **"No Fix, No Fee"** — if no fault was identified, the diagnostic line is waived with the reason recorded on the invoice. Payment can be taken per job, or the invoice can be rolled into that fleet's monthly consolidated bill.

### Parallel flow — Mobile / roadside

Same spine, different shape. The job is created with a **location** instead of a bay, dispatched to a mobile technician, and carries a travel fee line. The technician works from the phone view. Everything else is identical.

### Parallel flow — Compliance

Independent of any job: the system knows every unit's DOT, BIT, 90-day and CARB due dates. As a date approaches, the unit surfaces in the Compliance Center, a reminder goes to the fleet manager, and booking an inspection creates a normal job. Completing it writes a compliance record with a new expiry date and closes the loop.

---

## 5. Modules & screens

### A. Shop side

**Dashboard** — Today at a glance: trucks in the shop, jobs by status, estimates awaiting approval, compliance items due this month, revenue, average downtime, approval rate.

**Job Board** — The main working screen. Kanban across the status pipeline. Each card: unit #, fleet, complaint, technician, downtime elapsed, SLA badge. Filter by tech, bay, fleet, in-shop vs mobile. Table view alternative.

**Job Detail** — One repair order, tabbed: Overview · Diagnosis · Inspection · Estimate · Approval · Work Order · Messages · Invoice · History. This is the deepest screen in the product.

**Schedule** — Calendar by day/week. Bays and technicians as resources, drag-to-reschedule, mobile jobs on a separate lane. Shows capacity so overbooking is visible.

**Fleets & Customers** — Fleet accounts with contacts, approval limits, PO requirements, billing terms, assigned advisor, all units, and account-level spend. Owner-operators are a simpler version of the same record.

**Units (Trucks)** — Full truck record: unit #, VIN, year/make/model, engine make/model, ECM serial, odometer, engine hours, plate, DOT #. Tabs for complete service history, diagnostic history, compliance status, PM schedule, and photos. Trailers supported as a separate unit type.

**Compliance Center** — *Differentiator.* Every unit × every inspection type, with due dates and status: current, due soon, overdue. Filter by fleet. One click books the inspection.

**Diagnostics Library** — Searchable history of fault codes seen across all units, with what the root cause turned out to be. Builds LTEK's institutional knowledge over time.

**Messages** — Threaded conversation per customer, linked to jobs. Templates for status updates, approval requests, and compliance reminders. Shows SMS and email in one thread.

**Invoices & Payments** — All invoices with status. Per-job payment (card, ACH, check, cash) and fleet monthly statements with net terms and aging.

**Reports** — Revenue, job throughput, technician performance, average diagnostic time vs the 60-minute target, approval rate, top fault codes, downtime by fleet.

**Staff** — Technicians and advisors: profile, certifications, assigned jobs, current workload, schedule.

**Settings** — Shop profile, labor rates, inspection templates, message templates, canned jobs, bays.

### B. Customer-facing

**Public Booking Page** — LTEK-branded. Pick service type, unit, describe the issue, choose in-shop or mobile, pick a slot, confirm.

**Approval Page** — Mobile-first. The screen described in step 5 above. This is the highest-impact screen in the demo.

**Fleet Portal** — The dashboard LTEK already promises publicly. Fleet manager signs in and sees: all units and their status, which trucks are in the shop right now, compliance status across the fleet, upcoming PM, open estimates awaiting their approval, invoices and statements, and full service history per unit.

### C. Technician view

Phone/tablet-optimised. My jobs → open job → run inspection (big tap targets, everything defaults to green, camera one tap away, voice-to-text notes) → record diagnosis → mark work complete. Designed so an inspection takes minutes, not fifteen — the main reason digital inspections fail in real shops is technicians finding them slow.

---

## 6. Design & brand

- **Primary:** `#0A9B8E` (LTEK teal), with a supporting range of tints and shades
- **Neutrals:** deep slate surfaces, high-contrast text — legible in a workshop, on a tablet, under bad lighting
- **Status colours:** green / amber / red for inspections and compliance, used consistently everywhere
- **Logo:** LTEK's existing mark
- **Typeface:** clean industrial sans, sized for glanceability
- **Light and dark mode**

Design principles: information-dense but not cluttered; the job board readable from across the room; every screen answers "what needs my attention right now"; and mobile-first for anything a technician or customer touches.

---

## 7. Demo data

The prototype ships populated with realistic data, not placeholders — this matters for the demo landing well.

- **Fleets** with plausible San Diego / Otay Mesa border-freight names and 3–25 units each
- **Units** — Freightliner Cascadia, Peterbilt 579, Kenworth T680, Volvo VNL 760, International LT — with real engine pairings (Cummins X15, Detroit DD15, PACCAR MX-13), realistic mileage and engine hours
- **Real J1939 fault codes** — e.g. SPN 3251 FMI 0 (DPF differential pressure), SPN 4364 FMI 18 (SCR conversion efficiency), SPN 3364 FMI 1 (DEF quality)
- **Realistic pricing** for diesel labor rates and parts
- Jobs spread across every status, with history going back months so reports and compliance look real

---

## 8. Technical approach

| | |
|---|---|
| **Framework** | Next.js (App Router), TypeScript |
| **Styling** | Tailwind CSS with a custom LTEK theme |
| **Data** | Typed mock data in-repo; no database, no API |
| **State** | Client-side only — actions update the view within a session |
| **Delivery** | Deployed to a live URL the client can open on any device |
| **Responsive** | Desktop for the shop, mobile-first for technician and customer screens |

Every screen is built against a properly typed data model, so the same structure carries directly into the real build later — this prototype is the foundation, not throwaway work.

---

## 9. Out of scope for this prototype

Excluded per your brief, and worth stating clearly so expectations are aligned:

- Parts ordering and inventory management
- Accounting / QuickBooks integration
- Real SMS or email sending
- Real payment processing
- Third-party integrations of any kind
- Login and user permissions — the demo opens with full access to everything so the whole product can be shown
- Any backend, database, or data persistence

---

## 10. Recommendations we'd make

You invited suggestions. These two go beyond your original list, and we believe they're what will win the deal:

**1. Compliance tracking & reminders.** DOT, BIT, 90-day and CARB Clean Truck Check are California-specific, legally mandated, and deadline-driven. Fleet managers lose sleep over them, and general shop software handles them poorly. This is the clearest thing LTEK could offer that Shopmonkey does not.

**2. Digital inspections with photo evidence, built on DOT/BIT forms.** Not a generic checklist — the actual inspection forms LTEK already performs, producing both a sales tool and a compliance record from the same action. Combined with the remote approval screen, this directly addresses the fact that LTEK's customers are never in the building.

We'd also flag: LTEK's own website already advertises a "digital fleet tracking dashboard." Whether or not that exists today, it's a public commitment — so we've built the Fleet Portal as a core part of the prototype rather than an extra.

---

## 11. Open questions

We've built this from LTEK's public information and our research into their workflow. These are the points where a short conversation with the client would let us make the prototype materially more accurate — none of them block us from starting.

**Shop operations**
1. How many technicians and bays? (Makes the schedule realistic)
2. How many mobile units, and is mobile dispatched from the same schedule or separately?
3. Are labor rates flat, or different for diagnostic / repair / mobile work?
4. How is the diagnostic fee charged, and how does "No Fix, No Fee" appear on an invoice in practice?
5. Are trailers serviced and inspected separately from tractors?

**Fleet & billing**
6. Do fleets get net terms and one consolidated monthly invoice?
7. Do any fleets require PO numbers on invoices?
8. Do fleets set approval limits — e.g. under $500 auto-approved?
9. How do customers actually pay today — check, ACH, card, net terms?

**Compliance**
10. Which inspections does LTEK perform itself, and which does it only track?
11. What are the real renewal intervals LTEK works to for each?
12. Should reminders go to the fleet manager, the driver, or LTEK's advisor?
13. Are PM intervals driven by mileage, engine hours, calendar — or a combination?

**Other**
14. What specifically frustrates them about Shopmonkey today? *This is the single most valuable input we could get — their pain points become our differentiators.*
15. Is the "digital fleet tracking dashboard" on their site live today, or aspirational?
16. Should warranty claims (1-yr workmanship / 6-mo labor) be tracked in the system?

**Where we've made a judgement call**, and would welcome correction:
- Signature is capture-and-record (type / draw / upload), not legally-binding third-party e-sign — that would require an integration you excluded
- Messaging is fully designed but simulated; wiring real SMS is a backend task
- Payments are shown both ways — per-job and consolidated fleet billing — because we believe LTEK needs both
- Parts appear as priced line items only, with no inventory behind them

---

## 12. Summary

A complete, clickable Next.js prototype of a shop and fleet management platform built specifically around LTEK's diagnostics-first, heavy-duty diesel, fleet-heavy workflow — covering the full Booking → Diagnosis → Approval → Service → Invoice spine, plus a fleet portal and compliance tracking that Shopmonkey doesn't offer in this form.

It demonstrates that we understand their business, not just their software category — and gives LTEK something real to react to before committing to a full build.
