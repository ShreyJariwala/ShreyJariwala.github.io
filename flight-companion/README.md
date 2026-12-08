# Flight Companion (Scriptable)

A single Scriptable script that is both an **app** and a **widget** for the trip you are on right now.

| Where | What you get |
|---|---|
| Open in Scriptable | Trip app: every leg, layover verdicts, tap a leg to edit gate/terminal/seat/times, scan documents, preview widgets |
| Small widget | Next flight, route, gate, terminal, countdown to boarding |
| Medium widget | Focus leg, gate/terminal/seat tiles, next-up countdown and layover verdict |
| Large widget | Full timeline, one card per leg, layover pills between them |
| Lock Screen | Inline, circular (gate) and rectangular (flight, gate, terminal, seat, boarding) |

## Install (2 minutes)
1. Install **Scriptable** from the App Store.
2. In Scriptable tap **+**, paste the contents of `FlightCompanion.js`, name it `Flight Companion`.
3. Run it once. Tap **Set API key** and paste an Anthropic API key (stored in the iOS Keychain).
4. Tap **Scan boarding pass / itinerary**, add photos (boarding passes, bag tag, itinerary screenshot), tap **Done, extract**.
   No key? Copy a trip JSON (see `trips/example.json`) and use **Paste trip JSON**.
5. Long-press Home Screen, **+**, Scriptable, pick a size, Edit Widget, Script: `Flight Companion`.

Tip: a Shortcuts automation (e.g. "When I open Air Canada") that runs the script gives a one-tap refresh.

## How it works
- **Scan** sends your photos to Claude vision with a strict JSON schema (`extractionPrompt()`), then merges the result into the saved trip. Manual edits are never overwritten by empty fields.
- A bag tag lists legs in reverse (final destination first). The prompt knows this, so a tag alone still yields the whole route.
- Times are wall-clock at each airport, converted with IANA time zones, so layovers across zones are right.
- A single-letter gate (e.g. `E`) is flagged amber as a **pier, exact gate pending**.
- Terminals marked `~` are typical-for-airline hints, not from your pass. Edit the leg to set the real one.
- Arrival times marked `~` are estimates (boarding passes do not print them).
- The widget asks iOS to refresh at boarding, gate close, departure and arrival, otherwise about every 15 min. iOS decides the real cadence.

## Live gate updates (FlightAware AeroAPI)
1. Create an AeroAPI key at flightaware.com/aeroapi (check their current free/personal tier and pricing).
2. In the app tap **Set live-status key**, then **Refresh live status now** to test.
3. After that the app and every widget refresh pull live data on their own, at most once per 10 min per leg, for the current and next leg only.

What changes when live data arrives: gate and terminal (shown teal in widgets), delay (amber `DELAYED +40m`, boarding slides with it), cancellations (red), arrival gate and baggage belt (in the app), and layover maths recomputed from live arrival and departure. If a delay means the next gate closes before you land, the layover turns red: **AT RISK**.
A gate or terminal you type yourself is pinned and beats live data. Blank the field to hand it back to the live feed.
Footer shows `● LIVE · updated HH:MM`, or `○ MANUAL` when there is no live data.

## Privacy
Photos go to the Anthropic API only when you tap Scan. Trip data stays in Scriptable's local Documents folder.
Real trip files in this repo must be named `*.local.json` (git-ignored). The repo is public.

## Check the logic off-device
```
node tools/timeline.js trips/example.json 2026-12-08T12:00:00Z
node tools/test.js   # live gate/delay/pin/misconnect/cancel checks against a mock AeroAPI response
node tools/smoke.js  # runs every widget size and the app against stub Scriptable classes (catches code errors, not iOS rendering)
```
Pretends it is that moment and prints phase, gates and layovers.

## Roadmap
- Walking-time estimate per terminal change.
- Multiple trips.
