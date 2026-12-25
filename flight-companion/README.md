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
   No key? Use the on-device import below, or copy a trip JSON (see `trips/example.json`) and use **Import from clipboard**.
5. Long-press Home Screen, **+**, Scriptable, pick a size, Edit Widget, Script: `Flight Companion`.

Tip: a Shortcuts automation (e.g. "When I open Air Canada") that runs the script gives a one-tap refresh.

## On-device import (no network, no API key)
Apple's OCR reads the photo, the script's parser turns the text into legs. Nothing leaves the phone.

**Build the Shortcut once** (Shortcuts app, new shortcut named `Flight Companion Import`):
1. Shortcut details: turn on **Show in Share Sheet**, accept **Images**. Run it from Photos or the Share sheet on any boarding-pass or bag-tag photo.
2. **Repeat with Each** item in *Shortcut Input*:
   - **Extract Text from Image** (input: Repeat Item)
   - **Add to Variable** `Pages`
3. **Combine Text**: *Pages*, separator **Custom**, with a line containing `---` (new line, `---`, new line).
4. **Run Script** (Scriptable): script `Flight Companion`, parameter = the combined text, turn on *Run in App*.

The script then:
1. parses the text (several boarding passes in one photo are split automatically; a bag tag fills in the chain of legs and the bag number),
2. if something is missing and an Anthropic key is set, asks Claude to fill only the gaps (text only, no photo),
3. asks you for anything still missing (for example the first origin when you only have a bag tag),
4. shows **Import this trip?** with what it read, so you can catch a misread before saving.

### Add Apple's Use Model step (optional gap-filler)
With **Use Model** the phone's own model reads the OCR text and fills what the parser could not (a missing gate or seat, a garbled name). The parser stays in charge: the model only fills blank fields, it never overrides a value the parser found and it cannot add flights. Pick **On-Device** so nothing leaves the phone and it works offline.

Between steps 3 and 4 above:
- **Use Model** (On-Device), prompt below with the *Combined Text* variable at the end.
- **Text** action containing: *Combined Text*, a new line, `=====MODEL=====`, a new line, the *Model Response*.
- **Run Script**: parameter = that Text.

Prompt:
```
Extract the flights from this boarding-pass and bag-tag OCR text into ONE JSON object. Reply with JSON only: no prose, no code fences. Never invent a gate, seat or terminal: use null if the text does not show it.
{"passenger":"","pnr":"","legs":[{"flight":"AC9002","from":"IATA","to":"IATA","date":"YYYY-MM-DD","boarding":"HH:MM or null","depart":"HH:MM","gate":null,"terminal":null,"seat":null}]}
A lone letter gate like "E" is a pier: keep it as "E". A bag tag lists airports in reverse order.
OCR text:
```

If the model answers with something that isn't JSON, the script ignores it and carries on with the parser (and Claude, if a key is set).

What the parser knows: Air Canada style boarding passes (boarding time, gate, seat, zone, cabin, departure time, operated-by, meal codes), and the standard bag tag layout. Other airlines usually still work because it anchors on labels (`Boarding time`, `Gate`, `Seat`, `Departure time`), and the Claude fallback covers the rest. Arrival times are never printed on passes, so they are estimated from distance and marked `~`.

### Gate close and timing rules
- Gate close defaults to 15 minutes before departure. If a flight differs, set **Gate closes HH:MM** on that leg (tap the leg in the app), or `gateClose` ("HH:MM", local) / `gateCloseMin` (minutes before departure) in the trip JSON. `gateClose` wins over `gateCloseMin`; implausible values (negative, over 4 hours) are ignored. A delay moves the gate close with the departure.
- A connection where the next flight leaves before you land is shown as **Check times**; one where the gate closes before you land is **At risk**.
- Impossible dates ("30 Feb") are caught at import and you are asked for the date.
- Wall-clock times that fall in a daylight-saving gap or repeat resolve to a valid instant (the first occurrence) instead of failing.
- **UTC display**: in the app, Display > Times switches the widget, app and update messages between airport local time (default) and UTC. UTC times are marked `Z` (for example `04:00Z`). Times you type when editing a leg stay airport local, as printed on the pass.
- Tests: `npm test` (live merge, parser, edge cases, widget smoke test).

## How it works
- **Scan** sends your photos to Claude vision with a strict JSON schema (`extractionPrompt()`), then merges the result into the saved trip. Manual edits are never overwritten by empty fields.
- A bag tag lists legs in reverse (final destination first). The prompt knows this, so a tag alone still yields the whole route.
- Times are wall-clock at each airport, converted with IANA time zones, so layovers across zones are right.
- A single-letter gate (e.g. `E`) is flagged amber as a **pier, exact gate pending**.
- Terminals marked `~` are typical-for-airline hints, not from your pass. Edit the leg to set the real one.
- Arrival times marked `~` are estimates (boarding passes do not print them).
- The widget asks iOS to refresh at boarding, gate close, departure and arrival, otherwise about every 15 min. iOS decides the real cadence.

## Send update (iMessage / WhatsApp)
Once you're seated (or have landed), the app writes the message and opens it addressed, ready for you to tap Send. iOS does not let any script send a message silently.

1. In the app, **People to message** > **Add someone**: name, phone with country code (e.g. `+14165550123`), and iMessage/SMS or WhatsApp. Saved on the phone only.
2. **Send an update** > *I'm seated* or *I've landed* > pick the person. Or tap **Send update >** at the bottom of the large widget, which opens the same flow.
3. "Someone else..." opens the normal share sheet, so you can pick any chat.

Example: `Seated on AC9002, Toronto to London, seat 40K. Departs 23:00 Toronto time; lands 10:50 London time. Then AI9003 to Mumbai at 13:30.`

### Send update from a Shortcut
For a message that goes out on its own (for example when you turn on Airplane Mode), build a Shortcut automation: Run Script (Flight Companion) with text `FC:MESSAGE:seated` (or `FC:MESSAGE:landed`), then Send Message with the script's result, with *Ask Before Sending* turned off. Check that action's options on your iOS version; I have not tested this part on a device.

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
node tools/parse-test.js   # OCR text -> trip parser against sanitized fixtures (tools/fixtures)
node tools/test.js   # live gate/delay/pin/misconnect/cancel checks against a mock AeroAPI response
node tools/smoke.js  # runs every widget size and the app against stub Scriptable classes (catches code errors, not iOS rendering)
```
Pretends it is that moment and prints phase, gates and layovers.

### Parser accuracy test (ten synthetic passes)
`tools/synth` renders ten fake passes (Air Canada, United with 12-hour clocks, British Airways, Lufthansa, Emirates, Air India, WestJet, a Delta-style wallet pass, two Air Canada passes stacked in one photo, and a bag tag), degrades half of them like phone photos (tilt, blur, JPEG), OCRs them with Tesseract, parses, and scores every field against known answers (`truth.json`).
```
node tools/synth/score-saved.js            # offline: saved OCR text, fails if accuracy drops below its floor
node tools/synth/gen.js out/png && python3 tools/synth/degrade.py out/png out/jpg
node tools/synth/eval.js out/jpg 11 --fails   # needs tesseract installed
```
Current scores (87 fields, 13 flights): 98% on photo-like images with sparse-text OCR, 89-94% on the other modes. Tesseract is not Apple's OCR, so treat this as a stress test of layout variety, not a promise about your phone. What it still misses are OCR-level errors a parser should not guess at: `VA` for `UA`, `Decs` for `Dec 8`, a smudged date, `349` for `34J`. Those surface as "no seat/date found" on the review screen, and the Claude fallback fills them if a key is set.

## Roadmap
- Walking-time estimate per terminal change.
- Multiple trips.

## Timing checks on iPhone

Use the fictional traveller in `trips/example.json` in a test library. Check the app and Home Screen widgets. A past scheduled arrival should say “Arrival not confirmed” until you mark the flight as landed or a live record confirms it. Use Update status before sharing a landing message. A missing time appears as TBD. An arrival derived from a duration carries an estimate mark. The gate closes 15 minutes before departure unless the pass specifies otherwise.

For a transfer test, change the next departure airport to a different one in a copy of the sample. Check that there is a transfer warning without a connection duration. An import with departure at 02:30 in Toronto on March 8, 2026 should prompt for correction, since that time never occurs.
