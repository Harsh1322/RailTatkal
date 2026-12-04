# Open Questions and Assumptions

## Decided
- Service fee (not advance): refunded on failure and on WL/RAC, otherwise kept.
- Payment through a gateway (UPI), with automatic refunds. Gateway fees absorbed by the operator.
- Train lookup is mandatory, uses live data, and validates the route.
- 24 hours to pay the ticket cost. Fee kept if missed.
- WL/RAC that does not confirm: ticket cost refunded minus IRCTC cancellation charges.
- Customer cancellation: no refund.
- WhatsApp through the Meta Cloud API.

## Assumptions to confirm
1. The slot is chosen in the form, with classes filtered to match IRCTC timing.
2. For WL/RAC with opt-in, the service fee is refunded after the customer pays the ticket cost.
3. Tatkal date is the journey date at the boarding station minus 1 day.
4. The slot limit (1 booking, 4 seats) applies per Tatkal date and slot.
5. The ticket refund for an unconfirmed WL is paid once the admin records the IRCTC deduction, not before.
6. Customers may cancel before the slot, with no refund.
7. If the operator misses the slot for a reason on your side, the fee is refunded.

## Decisions still needed
1. Which train data API: compare RailRadar, RailwayAPI.com and others on price, limits and commercial licence.
2. Which gateway, and has its team confirmed that ticket-booking services are an allowed business?
3. Is GST registration needed for the service fee income? Check with an accountant.
4. UPI merchant charge status above Rs 2,000: re-check before launch.
5. Maximum open holds per customer phone number (default 2).
