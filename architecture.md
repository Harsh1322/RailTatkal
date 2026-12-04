# Architecture

```
Customer browser --> Apps Script web app (doGet + google.script.run)
Admin browser    -->        |
                            +--> Google Sheets (database)
                            +--> Google Drive (ticket PDFs)
                            +--> Payment gateway (Checkout, Orders, Refunds API)
                            +--> WhatsApp Cloud API
                            +--> Live train data API (via adapter, cached)
```

## Repo layout
```
src/
  Code.gs            doGet router, include() helper
  config.gs          constants, Config sheet reader
  sheets.gs          read/write/find helpers
  trains.gs          station search, train search, route validation
  dates.gs           journey and Tatkal date calculation
  slots.gs           slot key, hold, lock, release, expiry
  pricing.gs         service fee calculation
  validation.gs      input validation
  bookings.gs        create booking, allowed status transitions
  payments.gs        gateway orders, signature check, polling, refunds
  tickets.gs         PDF upload, gated download
  notifications.gs   WhatsApp templates, sends, log
  auth.gs            admin token, customer access token
  triggers.gs        time-driven jobs
  index.html  status.html  admin.html  styles.html  client.html
appsscript.json
tests/
docs/
```

## Script Properties (never commit)
`SHEET_ID`, `DRIVE_ROOT_FOLDER_ID`, `ADMIN_TOKEN`, `PG_KEY_ID`, `PG_KEY_SECRET`, `WA_PHONE_NUMBER_ID`, `WA_ACCESS_TOKEN`, `ADMIN_WHATSAPP`, `TRAIN_API_KEY`, `TRAIN_API_BASE`

## Gateway constraint in Apps Script
`doPost` in Apps Script does not expose request headers, so a gateway webhook signature header cannot be verified there. Design:
1. Verify the checkout response signature (HMAC-SHA256 of order id and payment id with the secret) on the server after the customer pays.
2. Confirm by calling the gateway's payments API from the server.
3. A 5-minute trigger reconciles any order still pending.
Optional: put a small relay (for example a Cloudflare Worker) in front to verify webhooks, then forward to the script.

## Concurrency
Slot claims and status changes run inside `LockService.getScriptLock()` with a 20 second wait.
