# LTEK Prototype — Demo Script

Run `npm run dev` and open **http://localhost:3000**.

The header has a **view switcher** (Shop / Tech / Fleet) — that's how you move
between the three audiences. The sidebar footer has **Reset demo data** to put
everything back before a second run-through.

---

## The 8-minute walkthrough

**1. Dashboard** — `/`
Open on the shop's day: trucks on site, estimates waiting on customers,
compliance overdue, average downtime, average diagnostic time against LTEK's
published 60-minute promise.

**2. Job Board** — `/jobs`
The screen the front desk lives on. Nine columns across the real pipeline.
**Drag a card between columns** — it moves and the status history records it.
Filter by technician, fleet, or in-shop vs mobile. Toggle to table view.

**3. Job Detail** — click any card in *Awaiting Approval*
Nine tabs. Walk them in order:
- **Overview** — complaint in the driver's words, truck spec, odometer and
  engine hours at check-in, customer's billing terms and approval limits
- **Diagnosis** — real SPN/FMI fault codes, live data with out-of-spec flags,
  which OEM software was used, and the root cause
- **Inspection** — the multipoint with pass/attention/fail and photo evidence
- **Estimate** — findings converted to priced lines, split recommended vs optional

**4. The approval page** — from the Estimate tab, click *Open the customer's view*
This is the one to slow down on. It is what the fleet manager sees on their
phone: the truck, the root cause, the full checklist including what passed,
each finding with its photo and price, approve/decline **per line**, and a
signature they can type, draw, or upload. Sign it — the job moves to *Approved*
on the board and work order items appear.

**5. Compliance Center** — `/compliance`
The differentiator. Every unit × DOT / BIT / 90-day / CARB, grouped by fleet,
overdue first. Click a cell for the certificate and next step; book an
inspection or send a reminder. This is what Shopmonkey does not do for a
California diesel fleet.

**6. Fleet Portal** — switch the view to **Fleet**
The "digital fleet tracking dashboard" LTEK already advertises. Units in the
shop right now, estimates waiting on them, compliance health, balance.

**7. Technician view** — switch to **Tech**
Open a job → **Run inspection**. Every item defaults to pass; the tech only
touches exceptions. Mark something *Fail* on a safety item and try to finish —
it blocks until a photo is attached. Measurements flag out-of-spec against the
real limits.

**8. Reports** — `/reports`
Revenue, throughput, technician performance, diagnostics inside the 60-minute
promise, top fault codes, downtime by fleet.

---

## Talking points

- **Booking → Diagnosis → Approval → Service → Invoice** is one continuous
  thread; every screen is a view onto the same repair order.
- The **diagnosis is a structured record**, not a text note — that is LTEK's
  brand ("We Don't Guess. We Diagnose.") turned into software.
- **Downtime** is shown everywhere because that is the fleet's actual cost.
- **Compliance and the fleet portal** are the two things a generic shop system
  cannot give them.

## What is deliberately not built

No backend, no database, no login. Messaging, payments and e-signature are
captured in the UI but not wired to live services. Parts inventory, accounting
integrations and third-party integrations are out of scope per the brief.
Refreshing the page returns to the seeded dataset.
