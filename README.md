# Tatkal Booking Scheduler

Web app to collect Tatkal booking requests with train and route validation, hold slots, take a refundable service fee through a UPI payment gateway, collect the ticket cost after booking, and release the PNR and ticket PDF only after that payment.

## Stack
- Google Apps Script web app (HtmlService) deployed with `clasp`
- Google Sheets as the database, Google Drive for ticket PDFs
- Payment gateway with UPI (Razorpay used as the reference design)
- WhatsApp Business Cloud API (Meta) for notifications
- Train and route data from a dataset or API (see `docs/train-lookup.md`)

## Docs
| File | Purpose |
|---|---|
| `business-plan.md` | Brief business plan and outcome table |
| `docs/architecture.md` | System design and repo layout |
| `docs/data-model.md` | Sheet tabs, columns, Drive structure |
| `docs/train-lookup.md` | Train search, route validation, Tatkal date |
| `docs/booking-flow.md` | Statuses, slot, fee and refund rules |
| `docs/api-spec.md` | Server functions |
| `docs/ui-spec.md` | Pages and fields |
| `docs/payments-gateway.md` | Service fee, ticket cost, refunds |
| `docs/whatsapp-notifications.md` | Templates, triggers, cost |
| `docs/security-compliance.md` | Access, privacy, legal |
| `docs/implementation-plan.md` | Build order, tasks, tests |
| `docs/open-questions.md` | Assumptions and decisions needed |

## Quick start
1. `npm i -g @google/clasp` then `clasp login`
2. Create the Sheet and Drive folder (`docs/data-model.md`)
3. `clasp create --type webapp --title "Tatkal Scheduler"`
4. Set Script Properties (`docs/architecture.md`)
5. `clasp push`, deploy as a web app
