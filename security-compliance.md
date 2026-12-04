# Security and Compliance

## Access control
- Customer pages need `bookingId` and a random `accessToken`.
- Admin functions need `ADMIN_TOKEN` from Script Properties, checked on every call.
- Anonymous web apps cannot read the visitor's Google identity, so admin checks must not rely on `Session.getActiveUser()`.
- Optional: a second, private admin deployment (access: only me).

## Payments
- Verify gateway signatures server side. Confirm amount and status through the gateway API.
- Never trust client-reported payment success.
- Reject reused payment ids.
- Keep gateway keys only in Script Properties.

## Data protection
- Collect only name, age, gender, phone, journey details. No Aadhaar or ID.
- Drive files private. Tickets served via the script only when COMPLETED.
- Sheet shared with the owner only.
- Delete passenger rows 90 days after the journey.

## Input safety
- Validate on the server. Neutralise Sheets formula characters. Escape HTML output.

## Abuse prevention
- Hold expiry, limit open holds per phone number, rate-limit train search.

## Legal and policy
- Selling tickets for a fee needs IRCTC authorisation (Railways Act, Section 143). Register before scaling.
- Show terms before payment: fee policy, refund rules table, 1-day ticket payment, no guarantee of a ticket, WL/RAC handling.
- Verify current IRCTC Tatkal rules before launch.
- Follow India's Digital Personal Data Protection Act: consent, purpose limitation, deletion on request.
