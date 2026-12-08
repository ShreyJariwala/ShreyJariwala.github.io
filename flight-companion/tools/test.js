// Offline checks for live-status merging. Run: node tools/test.js
const assert = require("assert");
const fs = require("fs");
const L = require("./load-logic")();
const trip = JSON.parse(fs.readFileSync(__dirname + "/../trips/example.json", "utf8"));
const NOW = Date.parse("2026-12-07T21:30:00Z"); // 16:30 in Toronto/Detroit

// Mock of a FlightAware AeroAPI /flights/{ident} response for the YYZ->LHR leg: gate assigned, 40 min late.
const resp = { flights: [
  { ident_iata: "AC858", scheduled_out: "2026-12-08T04:00:00Z", estimated_out: "2026-12-08T04:40:00Z",
    scheduled_in: "2026-12-08T10:50:00Z", estimated_in: "2026-12-08T11:30:00Z",
    origin: { code_iata: "YYZ" }, destination: { code_iata: "LHR" },
    gate_origin: "E74", terminal_origin: "1", gate_destination: "B38", terminal_destination: "2", baggage_claim: "7", cancelled: false },
  { ident_iata: "AC858", scheduled_out: "2026-12-06T04:00:00Z", origin: { code_iata: "YYZ" }, destination: { code_iata: "LHR" }, gate_origin: "WRONG-DAY" },
] };
const leg = trip.legs[1];
const f = L.pickFlight(resp, leg);
assert.strictEqual(f.gate_origin, "E74", "picks the right day");
const live = { [L.legKey(leg)]: L.toLiveEntry(f, NOW) };

let tl = L.buildTimeline(trip, NOW, live);
const l2 = tl.legs[1];
assert.strictEqual(l2.gateI.text, "E74"); assert.strictEqual(l2.gateI.pending, false);
assert.strictEqual(l2.delayMin, 40);
assert.strictEqual(l2.live, true);
assert.strictEqual(l2.arrGate, "B38");
assert.strictEqual(tl.legs[1].layover.minutes, Math.round((tl.legs[2].dep - l2.arr) / 60000));
console.log("live gate + 40m delay applied:", l2.gateI.text, "+" + l2.delayMin + "m, LHR layover", L.describeLayover(tl.legs[1].layover));

// Manual pin beats live.
const pinned = JSON.parse(JSON.stringify(trip)); pinned.legs[1].gate = "E99"; pinned.legs[1].pinGate = true;
assert.strictEqual(L.buildTimeline(pinned, NOW, live).legs[1].gateI.text, "E99", "pinned gate wins");

// Delay that blows the connection.
const bad = { ...live[L.legKey(leg)], arr: Date.parse("2026-12-08T13:20:00Z") };
const risk = L.buildTimeline(trip, NOW, { [L.legKey(leg)]: bad }).legs[1].layover;
assert.strictEqual(risk.level, "risk"); console.log("misconnect:", L.describeLayover(risk));

// Cancelled + stale/mismatched live data.
const canc = L.buildTimeline(trip, NOW, { [L.legKey(leg)]: { ...live[L.legKey(leg)], cancelled: true } });
assert.strictEqual(canc.legs[1].phase, "cancelled");
const wrong = L.buildTimeline(trip, NOW, { [L.legKey(leg)]: { ...live[L.legKey(leg)], dep: Date.parse("2026-12-20T00:00:00Z") } });
assert.strictEqual(wrong.legs[1].live, false, "live data for another day is ignored");
assert.strictEqual(L.pickFlight({ flights: [] }, leg), null);

// Update text for iMessage / WhatsApp.
const seated = L.updateMessage(L.buildTimeline(trip, Date.parse("2026-12-08T03:00:00Z"), live), "seated"); // 22:00 Toronto, AC858 is next
assert.ok(/^Seated on AC858, Toronto to London/.test(seated), seated);
assert.ok(seated.includes("running 40 min late") && seated.includes("Then AI128 to Mumbai"), seated);
const afterLhr = L.buildTimeline(trip, Date.parse("2026-12-08T13:00:00Z"), {});
const landed = L.updateMessage(afterLhr, "landed");
assert.ok(/^Landed in London \(AC858\)\. Next: AI128 to Mumbai, departs /.test(landed), landed);
assert.strictEqual(L.updateMessage({ legs: [], focus: 0 }, "seated"), "");
console.log("update messages:", seated, "|", landed);
console.log("all live-status tests passed");
