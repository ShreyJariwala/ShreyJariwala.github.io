---
name: flight-itinerary
description: Turn boarding-pass photos, bag tags, or itinerary screenshots into a structured trip for the Flight Companion Scriptable widget, and sanity-check connections, gates and terminals. Use when the user shares flight documents or asks about layovers, gates, terminals, or "my trip".
---

# Flight itinerary -> Flight Companion trip

1. Read every image. Boarding pass = gate, seat, boarding time, departure time, zone, remarks (SSR codes such as HNML = Hindu meal).
   Bag tag = final destination first, legs in REVERSE order, no gate or seat.
2. Write `flight-companion/trips/<first-departure-date>-<PNR>.local.json` using the schema in `flight-companion/trips/example.json`.
   The `.local.json` suffix keeps it out of git. This repo is public, so never commit real names, PNRs or ticket numbers.
   - Never invent gate, terminal or seat: use `null`.
   - A lone-letter gate (e.g. `E`) is a pier. Keep it as-is.
   - Add `fromTz`/`toTz` (IANA) only for airports missing from `AIRPORTS` in `FlightCompanion.js`.
   - Arrival not printed: give a best estimate and set `"arriveEstimated": true`.
3. Verify: `node flight-companion/tools/timeline.js <file> [now-iso]`. Report each layover (duration, terminal change, tight/short/ok).
4. Tell the user how to load it: copy the JSON, then Scriptable app, "Paste trip JSON". Or use Scan in the app.
5. Flag risks in plain words: connections under 60 min, terminal changes, gates not yet assigned, legs known only from a bag tag.
