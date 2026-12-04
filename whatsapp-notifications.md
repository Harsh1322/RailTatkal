# WhatsApp Notifications

## Approach
WhatsApp Business Cloud API (Meta), called with `UrlFetchApp`. Needs a Meta business account, a verified business, a phone number, and approved message templates. Log every send in `Notifications`.

## Cost (checked December 2026)
- The API itself has no platform fee, but Meta charges per delivered template message.
- Since 1 October 2026, utility templates are charged even inside the 24-hour customer service window. India utility rate was reported at about Rs 0.115 per message.
- Each business phone number gets 1,000 free service messages a month (free-form replies when the customer messages first).
- At roughly 8 to 10 messages per booking, the pilot cost is a few rupees per booking. Rates change, so verify on Meta's pricing page before launch.
- Fallback: manual `wa.me` links from the admin dashboard.

## Templates (category: Utility)
| Template | Trigger | Content |
|---|---|---|
| booking_received | Fee paid, slot locked | Booking ID, slot, status link |
| booking_started | In progress | Booking attempt has started |
| ticket_booked | Result recorded | Ticket type, ticket cost, pay-by time, payment link |
| ticket_payment_reminder | 2 hours before deadline | Amount and link |
| ticket_ready | Completed | PNR and download link |
| booking_failed | Failed | Reason, refund is on its way |
| fee_refunded | Refund processed | Amount and timeline |
| booking_cancelled_unpaid | Deadline missed | Ticket cancelled, fee retained |
| hold_expired | Hold lapsed | Rebook link |
| admin_alert | Refund failure, slot reminder | Booking ID and action |

## Rules
- PNR is sent only in `ticket_ready`.
- Phones stored in E.164 (+91...). Opt-in captured on the form.
- Retry failed sends up to 3 times and log the error.
