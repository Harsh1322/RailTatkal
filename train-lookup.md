# Train Lookup and Date Logic

Selecting a valid train is **mandatory**. The booking cannot be submitted without it.

## Flow
1. Customer enters journey date, From station, To station (station search by name or code).
2. Server lists trains where:
   - both stations are in the train's stops,
   - From comes before To (`seq(from) < seq(to)`),
   - the train runs on the derived origin date's weekday,
   - the chosen class exists on the train.
3. Customer selects one train. The server re-validates all of the above on submit.

## Date derivation
- `dayOffset(from)` comes from `TrainStops`.
- `originDate = journeyDate - dayOffset(from)`. The train must run on `originDate`.
- `tatkalDate = journeyDate - 1 day`, where `journeyDate` is the date at the boarding station. Verify this against current IRCTC rules before launch.
- Reject if the Tatkal date has passed, or is today and the slot time is past.

## Slot from class
- 1AC, 2AC, 3AC, 3E: 10:00. Sleeper: 11:00.
- In the form the customer picks the slot first, and the class list is filtered to match.

## Data source: live data via an API adapter
Train, route and running-day data must come from a live source, not a static file.

- IRCTC has no public schedule or booking API, so use a third-party Indian Railways data API.
- Candidates found (not yet evaluated for price, limits or terms): RailRadar (`api.railradar.in`, endpoints for train details with stops, trains between stations, station board) and RailwayAPI.com (paid, trains between stations, route, running days). Third-party scrapers of IRCTC or erail pages exist but carry terms-of-service and reliability risk, so avoid them for production.
- The Claude RailCore connector is a chat tool and cannot be called from this web app.

### Adapter design (`trains.gs`)
```
TrainProvider.trainsBetween(fromCode, toCode, date)  -> [{trainNo, name, runDays, classes}]
TrainProvider.trainRoute(trainNo)                    -> [{seq, stationCode, dayOffset, arr, dep}]
TrainProvider.searchStations(q)                      -> [{code, name}]
```
- One provider file maps the vendor's response to these three shapes, so switching vendor is a one-file change.
- Cache with `CacheService` (6 hours for routes, 1 hour for trains between stations) to cut cost and latency.
- Keep the last good result in the `Trains` and `TrainStops` sheets as a fallback snapshot. If the API is down, show the cached result with a "verify on IRCTC" banner and let the admin override.
- On submit, call `trainRoute` again and re-validate From before To and the running day.
- Store `trainNo`, `trainName`, stations and the origin date on the booking, so the operator sheet does not depend on the API later.

### Pilot checklist
1. Pick 2 providers, compare price per call, rate limit, uptime, licence for commercial use.
2. Run 20 known routes and compare against the IRCTC app.
3. Choose one, store the key in Script Properties.

## Edge cases
- Train does not run on the date: hide it.
- Cancelled, diverted or short-terminated trains: if the API exposes this, hide or warn.
- Station code changes: refresh the station list weekly.
