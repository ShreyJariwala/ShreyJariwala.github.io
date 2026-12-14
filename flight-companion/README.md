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

## Privacy
Photos go to the Anthropic API only when you tap Scan. Trip data stays in Scriptable's local Documents folder.
Real trip files in this repo must be named `*.local.json` (git-ignored). The repo is public.

## Check the logic off-device
```
node tools/timeline.js trips/example.json 2026-12-08T12:00:00Z
```
Pretends it is that moment and prints phase, gates and layovers.

## Roadmap
- Live gate/terminal/delay feed (AeroDataBox or FlightAware AeroAPI key in Keychain) to auto-update gates.
- Walking-time estimate per terminal change.
- Multiple trips.

---

# Train Tracker (Scriptable)

`TrainTracker.js`: live Indian Railways running status as a widget plus an app, same install flow as above.

- Widget **Parameter** = train number, e.g. `12302` (or `12302,0` if it started today; default is yesterday's start, `1`). No parameter uses the train saved in the app.
- Sizes: small, medium, large, and Lock Screen inline / circular / rectangular. Shows delay, last station, next stop and platform.
- Data: RapidAPI "IRCTC1" (IRCTC has no official public API). In the app tap **Set RapidAPI key**; it is stored in the iOS Keychain. **Demo mode** needs no key.
- If a refresh fails, the widget shows the last cached result flagged with the time and the error.
- Check the logic off-device: `node tools/train-check.js`.
