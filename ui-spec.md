# UI Spec

Mobile first, single column.

## 1. Booking form (`index.html`)
1. Slot: 10 AM or 11 AM (filters the class list)
2. Journey date
3. From and To station (search)
4. Train list for the route and date. **Selection required.**
5. Class (only classes the train has and the slot allows)
6. Read-only: Tatkal booking date, slot availability
7. Passengers 1 to 4: name, age, gender, berth preference
8. Customer name and WhatsApp number (with consent checkbox)
9. WL/RAC checkbox with refund wording
10. Summary: passengers x rate = service fee
11. Terms checkbox (fee policy, refund policy, 1-day ticket payment, no guarantee)
12. Pay service fee: gateway checkout (UPI)

If the slot is taken, offer other dates or slots.

## 2. Status page (`status.html?id=...&t=...`)
- Progress tracker
- Service fee paid or refunded
- When AWAITING_TICKET_PAYMENT: ticket cost, countdown to 24-hour deadline, Pay button
- When COMPLETED: PNR and Download PDF
- Cancel button before the slot (shows the no-refund warning)

## 3. Admin dashboard (`admin.html`)
- Token prompt
- Tabs: Upcoming slots, In progress, Awaiting ticket payment, Refunds, All
- Slot sheet view with copy buttons for passenger details
- Result form: ticket type (CNF, RAC, WL), PNR, ticket cost, PDF upload
- Mark failed, mark unpaid cancelled, retry refund
- Countdown to the next slot
