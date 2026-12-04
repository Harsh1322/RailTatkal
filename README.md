# Tatkal Booking Scheduler

Web app to collect Tatkal booking requests with train and route validation, hold slots, take a refundable service fee through a UPI payment gateway, collect the ticket cost after booking, and release the PNR and ticket PDF only after that payment.

## Stack
- Google Apps Script web app (HtmlService) deployed with `clasp`
- Google Sheets as the database, Google Drive for ticket PDFs
- Payment gateway with UPI (Razorpay used as the reference design)
- WhatsApp Business Cloud API (Meta) for notifications
- Train and route data from a dataset or API (see `train-lookup.md`)

## Docs
| File | Purpose |
|---|---|
| `business-plan.md` | Brief business plan and outcome table |
| `architecture.md` | System design and repo layout |
| `data-model.md` | Sheet tabs, columns, Drive structure |
| `train-lookup.md` | Train search, route validation, Tatkal date |
| `booking-flow.md` | Statuses, slot, fee and refund rules |
| `api-spec.md` | Server functions |
| `ui-spec.md` | Pages and fields |
| `payments-gateway.md` | Service fee, ticket cost, refunds |
| `whatsapp-notifications.md` | Templates, triggers, cost |
| `security-compliance.md` | Access, privacy, legal |
| `implementation-plan.md` | Build order, tasks, tests |
| `open-questions.md` | Assumptions and decisions needed |

## Quick start
1. `npm i -g @google/clasp` then `clasp login`
2. Create the Sheet and Drive folder (`data-model.md`)
3. `clasp create --type webapp --title "Tatkal Scheduler"`
4. Set Script Properties (`architecture.md`)
5. `clasp push`, deploy as a web app
6. Open the app once and run `setupPilot()` in the Apps Script editor
7. Configure an hourly trigger for `expireHeldBookings()`
8. Configure the Razorpay webhook and WhatsApp templates

## Validation
```sh
npm test
npm run check
```
