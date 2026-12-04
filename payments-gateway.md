# Payments (Payment Gateway with UPI)

Razorpay is the reference design. Cashfree or PhonePe PG follow the same pattern.

## Payment types
| Type | Amount | When |
|---|---|---|
| SERVICE_FEE | rate x passengers | At booking, before the slot is locked |
| TICKET_COST | actual fare incurred | After the ticket is booked, within 24 hours |
| FEE_REFUND | full service fee | Booking failed, or WL/RAC ticket completed |
| TICKET_REFUND | ticket cost minus IRCTC deductions | WL/RAC ticket did not confirm after chart preparation |

## Flow
1. Server creates a gateway order (amount in paise, receipt = bookingId).
2. Client opens Checkout with the order id. Customer pays by UPI.
3. Client sends order id, payment id and signature to the server.
4. Server verifies the HMAC-SHA256 signature, then calls the gateway payments API to confirm the status is captured and the amount matches.
5. Only then is the slot locked or the ticket released.
6. A 5-minute trigger checks any order still pending and updates it.

## Refunds
- Call the gateway refund API with the original payment id. Store the refund id.
- Automatic for FAILED and for WL/RAC after COMPLETED (service fee).
- TICKET_REFUND amount = ticket cost minus the deduction IRCTC actually applied, entered by the admin.
- On failure keep REFUND_PENDING, retry, and alert the admin.

## Reconciliation view
Per day: fees collected, fees refunded, service fee earned (kept), ticket costs collected, amount owed to IRCTC spend.

## Gateway fees (you absorb them)
Razorpay's published standard pricing (checked December 2026): 2% platform fee plus 18% GST on the fee, which is about 2.36% per successful payment, with no setup fee, no annual charge and no refund-processing fee. The original fee is not returned when you refund. UPI bank-to-bank carries 0% bank MDR, so the 2% is the gateway's own fee.

Examples (all-in 2.36%):
| Payment | Fee to you |
|---|---|
| Service fee Rs 100 (Sleeper, 1 passenger) | about Rs 2.4 |
| Service fee Rs 1,600 (1AC, 4 passengers) | about Rs 38 |
| Ticket cost Rs 1,500 | about Rs 35 |
| Ticket cost Rs 6,000 | about Rs 142 |

- A refunded service fee still costs you the original fee (about 2.4% of the fee).
- Razorpay advertises a 0% platform fee for new merchants for 90 days or up to Rs 5 lakh, activated on or after 1 July 2026. Confirm eligibility and terms.
- UPI MDR policy is in flux: sources conflict on whether a merchant charge on UPI payments above Rs 2,000 started on 15 October 2026. Re-check before launch, because ticket-cost payments often exceed Rs 2,000.
- Config flag `PASS_GATEWAY_FEE` (default false) lets you add the fee to the customer's total later without code changes.

## Cautions
- Gateway fees apply on each payment and may or may not be refunded on refunds. Check your gateway's current terms and decide whether to absorb or pass them on.
- Gateways run business checks. Ticket resale without IRCTC authorisation may breach their terms. Confirm before onboarding.
- Never store card or UPI credentials. The gateway handles them.
