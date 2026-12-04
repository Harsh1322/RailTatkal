# Booking Flow and Rules

## Statuses
| Status | Meaning | Next |
|---|---|---|
| SLOT_HELD | Form submitted, slot held 15 min, gateway order created | FEE_PAID, EXPIRED |
| FEE_PAID | Service fee captured (verified by signature and API), slot locked | BOOKING_IN_PROGRESS, CANCELLED_BY_CUSTOMER |
| BOOKING_IN_PROGRESS | Operator booking at the slot time | AWAITING_TICKET_PAYMENT, FAILED |
| AWAITING_TICKET_PAYMENT | Ticket booked (CNF, or RAC/WL if opted in). Customer has 24 hours | COMPLETED, CANCELLED_UNPAID |
| COMPLETED | Ticket cost paid, PNR and PDF released | REFUND_PENDING (service fee) if WL/RAC |
| WL_NOT_CONFIRMED | WL/RAC ticket did not confirm after chart preparation | TICKET_REFUND_PENDING |
| TICKET_REFUND_PENDING | Ticket cost minus IRCTC deductions to be returned | REFUNDED |
| FAILED | No ticket, or WL/RAC when customer did not opt in | REFUND_PENDING |
| REFUND_PENDING | Service fee refund requested through the gateway | REFUNDED |
| REFUNDED | Refund processed | end |
| EXPIRED | Hold lapsed unpaid, nothing charged | end |
| CANCELLED_UNPAID | Ticket cost not paid in 24 hours, operator cancels ticket, fee kept | end |
| CANCELLED_BY_CUSTOMER | Customer cancelled after paying, fee not refunded | end |

## Slot rules
- `slotKey = tatkalDate + "|" + HH`
- 10:00 for 1AC, 2AC, 3AC, 3E. 11:00 for Sleeper.
- One booking per slotKey, at most 4 passengers.
- Claim inside a script lock. If HELD or LOCKED, reject with `SLOT_TAKEN`.
- Hold expires after HOLD_MINUTES if the fee is not paid.

## Service fee
`serviceFee = FEE_<class> x passengerCount`, paid via the gateway in the form flow.

## WL/RAC rule
- The form has a checkbox: "I accept WL/RAC if a confirmed seat is not available. My service fee will be refunded in that case."
- Operator records the result:
  - **CNF**: success, fee kept.
  - **RAC or WL and wlRacOk = Y**: success, status AWAITING_TICKET_PAYMENT, `ticketType` set. On COMPLETED, the service fee is refunded automatically.
  - **RAC or WL and wlRacOk = N**: operator does not keep that ticket (cancels it) and marks FAILED, fee refunded.
  - **Nothing booked**: FAILED, fee refunded.

## Ticket payment
- After booking, the customer gets the actual ticket cost and a gateway payment link, valid 24 hours (`ticketDueAt`).
- PNR and PDF are returned only when status is COMPLETED.
- Unpaid at `ticketDueAt`: operator cancels on IRCTC, status CANCELLED_UNPAID, fee kept.

## Refunds
Automatic through the gateway Refunds API for FAILED and for WL/RAC after COMPLETED. If the refund call fails, keep REFUND_PENDING and retry from the trigger, and alert the admin.

## Customer cancellation
Allowed before the slot time. No refund of the service fee (shown in the terms). The slot is released.

## WL/RAC that does not confirm
1. After chart preparation the admin checks PNR status and records the outcome (`adminRecordWlOutcome`).
2. If confirmed or RAC with a seat: nothing more to do.
3. If not confirmed: IRCTC cancels the ticket and refunds the operator's payment minus its deductions.
4. Admin enters the deduction. `ticketRefundAmount = ticketCost - irctcDeduction`.
5. The refund goes to the customer through the gateway (TICKET_REFUND). The service fee was already refunded when the ticket was completed.
6. Customer is told up front, in the terms and in the WL/RAC checkbox, that IRCTC cancellation charges are deducted.
7. Gateway fees on the original payment are borne by the operator.
