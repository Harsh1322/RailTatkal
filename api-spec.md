# Server API (Apps Script)

Client calls use `google.script.run`. Every function returns `{ ok, data?, error? }`.

## Customer
| Function | Behaviour |
|---|---|
| `getFormOptions()` | slots, classes per slot, fee rates |
| `searchStations(q)` | matching stations from the live train API (cached) |
| `searchTrains(from, to, journeyDate, class)` | valid trains per `train-lookup.md` |
| `computeBooking(payload)` | tatkalDate, slotKey, serviceFee, availability |
| `createBooking(payload)` | re-validate, lock, hold slot, create rows, create gateway order, return bookingId, accessToken, order data |
| `confirmFeePayment(bookingId, token, orderId, paymentId, signature)` | verify signature, confirm with gateway API, lock slot, status FEE_PAID |
| `getStatus(bookingId, token)` | status, amounts, due time. PNR and ticket only when COMPLETED |
| `createTicketPaymentOrder(bookingId, token)` | order for the ticket cost |
| `confirmTicketPayment(bookingId, token, orderId, paymentId, signature)` | verify, status COMPLETED, release ticket, queue fee refund if WL/RAC |
| `cancelBooking(bookingId, token)` | before slot only, no refund |
| `downloadTicket(bookingId, token)` | PDF blob only when COMPLETED |

## Admin (all take `adminToken`)
| Function | Behaviour |
|---|---|
| `adminList(filters)` | bookings by date, slot, status |
| `adminSlotSheet(slotKey)` | passenger details and train info for the slot, ready to copy into IRCTC |
| `adminMarkInProgress(bookingId)` | status change |
| `adminRecordResult(bookingId, ticketType, pnr, ticketCost, pdfBase64)` | CNF, RAC or WL result, saves PNR and PDF privately, sets `ticketDueAt`, sends ticket cost request. Rejects RAC/WL when `wlRacOk` is N and instead tells the admin to mark failed |
| `adminMarkFailed(bookingId, reason)` | release slot, queue fee refund |
| `adminMarkUnpaidCancelled(bookingId)` | after the due time, fee kept |
| `adminRetryRefund(bookingId)` | re-run a failed refund |
| `adminRecordWlOutcome(bookingId, outcome, irctcDeduction)` | NOT_CONFIRMED triggers a ticket refund of cost minus deduction |

## Triggers (`triggers.gs`)
- Every 5 min: expire holds, reconcile pending gateway orders, retry pending refunds.
- Every 5 min: flag bookings past `ticketDueAt`, send reminder at 2 hours before.
- 15 min before each slot: WhatsApp the admin the slot sheet link.
- Hourly on journey day: remind the admin to check PNR status of WL/RAC bookings after chart preparation.
- Daily: purge old passenger data.

## Validation
- Phone: 10 digits. Passengers 1 to 4. Age 1 to 120. Gender M, F, T.
- Train, stations and class re-validated server side.
- Neutralise values starting with `=`, `+`, `-`, `@` before writing to Sheets.

## Error codes
`SLOT_TAKEN`, `INVALID_INPUT`, `INVALID_TRAIN`, `HOLD_EXPIRED`, `PAYMENT_UNVERIFIED`, `UNAUTHORIZED`, `BAD_STATE`, `NOT_RELEASED`
