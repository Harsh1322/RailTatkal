# Business Plan: Tatkal Booking Scheduler (Pilot)

## Summary
A website where customers submit Tatkal journey and passenger details, pay a refundable **service fee** through a payment gateway (UPI), and have the operator book the ticket at the Tatkal opening time. The ticket cost is paid after booking, and the PNR and ticket PDF are released only after that payment.

## Problem
Tatkal booking opens at a fixed time (10 AM for AC classes, 11 AM for Sleeper), sells out in seconds, and needs fast, precise entry. Many travellers fail to get a ticket.

## Service
- Customer picks a slot (10 AM or 11 AM), journey date, From and To stations, and **selects a train** from a lookup that confirms both stations are on its route.
- Customer picks class, enters 1 to 4 passengers (name, age, gender), and says whether WL/RAC is acceptable.
- Tatkal booking date is calculated automatically.
- Service fee is paid in the form flow itself.
- Operator books manually at the slot time. WhatsApp updates go out at each stage.

## Capacity rules
- Slots: 10 AM and 11 AM on each Tatkal date.
- Maximum 1 booking per slot, maximum 4 passengers per booking.
- 10 AM slot: 1AC, 2AC, 3AC, 3E. 11 AM slot: Sleeper.

## Service fee (per ticket)
| Class | Fee |
|---|---|
| 1AC | Rs 400 |
| 2AC | Rs 300 |
| 3AC | Rs 200 |
| 3E | Rs 200 |
| Sleeper | Rs 100 |

Total fee = rate x number of passengers, collected by the payment gateway.

## Outcomes
| Outcome | Service fee | Ticket cost |
|---|---|---|
| Confirmed ticket, customer pays within 1 day | Kept | Customer pays, PNR and PDF released |
| Confirmed ticket, not paid within 1 day | Kept | Operator cancels the ticket |
| WL/RAC booked, customer had opted in, pays | Refunded | Customer pays, PNR and PDF released |
| WL/RAC only, customer had not opted in | Refunded | No ticket |
| No ticket obtained / operator could not complete | Refunded | No ticket |
| WL/RAC did not confirm after chart preparation | Already refunded | Refunded minus IRCTC cancellation charges |
| Customer cancels after paying | Not refunded | No ticket |
| Hold expires unpaid | Nothing charged | None |

## Costs
- Payment gateway: about 2.36% per payment (2% plus 18% GST), absorbed by the operator. Refunds do not return the original fee.
- WhatsApp: about Rs 0.115 per utility message, roughly Rs 1 per booking.
- Train data API subscription.

## Revenue
Service fee on each completed booking. Ticket cost is a pass-through.

## Key risks
| Risk | Mitigation |
|---|---|
| Selling tickets for a fee needs IRCTC agent authorisation (Railways Act s.143) | Register before scaling. Pilot only after a legal check |
| Payment gateways may restrict ticket-resale businesses | Confirm gateway terms and disclose the business model during onboarding |
| Booking not secured | Automatic full service-fee refund |
| Customer does not pay ticket cost | PNR/PDF withheld, 1-day deadline, fee kept |
| Double-booking a slot | Script lock plus unique slot key |
| Train data API outage or wrong data | Cached fallback, re-validate on submit, "verify on IRCTC" note |

## Pilot goals
- 20 bookings end to end, zero slot conflicts
- Refunds triggered within the hour of a failed booking
- Decide on agent registration based on results

## Open decisions
See `docs/open-questions.md`.
