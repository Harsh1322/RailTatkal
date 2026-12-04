# Implementation Plan

## Phase 0: Setup (0.5 day)
- Sheet tabs from `data-model.md`, seed `Config`.
- Drive folder, Apps Script project with `clasp`, Script Properties, `.gitignore` for `.clasp.json`.
- Open a payment gateway test account and a Meta WhatsApp sandbox number.

## Phase 1: Live train data and lookup (2 days)
- Compare two train data APIs (price, limits, licence) and pick one.
- `trains.gs`: provider adapter, caching, fallback snapshot, `searchStations`, `searchTrains`, route validation.
- `dates.gs`: origin date, Tatkal date.

## Phase 2: Core backend (2 days)
1. `sheets.gs`, `config.gs`, `pricing.gs`, `validation.gs`
2. `slots.gs`: hold, lock, release, expire (script lock)
3. `bookings.gs`: `createBooking`, `transition()` with an allowed-transitions map and AuditLog

## Phase 3: Payments (2 days)
- `payments.gs`: create order, signature check, API confirmation, reconciliation trigger
- Ticket cost order and payment
- Refund API and retry

## Phase 4: Customer UI (1.5 days)
- Booking form with train selection, WL/RAC checkbox, gateway checkout
- Status page with ticket payment and cancellation

## Phase 5: Admin (1.5 days)
- Slot sheet, result form with PDF upload, failure and unpaid actions

## Phase 6: WhatsApp and triggers (1.5 days)
- Template submission to Meta (allow time for approval), `notifications.gs`, triggers

## Phase 7: Hardening and pilot (1.5 days)
- Concurrency test, security review, dry run of 5 bookings covering CNF, WL/RAC, failure, unpaid, cancellation

## Test checklist
- [ ] Two users cannot hold the same slot
- [ ] Hold expires after 15 minutes with nothing charged
- [ ] Booking blocked without a valid train, or when From is not before To
- [ ] Train API down: cached fallback shown with warning
- [ ] WL not confirmed: ticket refund equals cost minus recorded IRCTC deduction
- [ ] Train not running on the date is hidden
- [ ] 10 AM maps to AC classes, 11 AM to Sleeper
- [ ] Service fee matches rate x passengers for each class
- [ ] More than 4 passengers rejected
- [ ] Forged payment signature rejected
- [ ] Amount mismatch rejected
- [ ] CNF: fee kept, PNR and PDF hidden until ticket cost paid
- [ ] WL/RAC with opt-in: ticket cost paid, then fee auto-refunded
- [ ] WL/RAC without opt-in: marked failed, fee refunded
- [ ] Failed booking releases slot and refunds in full
- [ ] Unpaid after 24 hours: ticket cancelled, fee kept
- [ ] Customer cancellation: no refund, slot released
- [ ] Invalid status transitions rejected
- [ ] Wrong admin token rejected
- [ ] Formula-like input neutralised

## Definition of done
All checklist items pass and a pilot booking runs from form to ticket release, plus one run through each refund path.
