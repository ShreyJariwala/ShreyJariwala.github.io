// Offline checks for live-status merging. Run: node tools/test.js
const assert = require("assert");
const fs = require("fs");
const L = require("./load-logic")();
const trip = JSON.parse(fs.readFileSync(__dirname + "/../trips/example.json", "utf8"));
const NOW = Date.parse("2026-12-07T21:30:00Z"); // 16:30 in Toronto/Detroit

// Mock of a FlightAware AeroAPI /flights/{ident} response for the YYZ->LHR leg: gate assigned, 40 min late.
const resp = { flights: [
  { ident_iata: "AC9002", scheduled_out: "2026-12-08T04:00:00Z", estimated_out: "2026-12-08T04:40:00Z",
    scheduled_in: "2026-12-08T10:50:00Z", estimated_in: "2026-12-08T11:30:00Z",
    origin: { code_iata: "YYZ" }, destination: { code_iata: "LHR" },
    gate_origin: "E74", terminal_origin: "1", gate_destination: "B38", terminal_destination: "2", baggage_claim: "7", cancelled: false },
  { ident_iata: "AC9002", scheduled_out: "2026-12-06T04:00:00Z", origin: { code_iata: "YYZ" }, destination: { code_iata: "LHR" }, gate_origin: "WRONG-DAY" },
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
const seated = L.updateMessage(L.buildTimeline(trip, Date.parse("2026-12-08T03:00:00Z"), live), "seated"); // 22:00 Toronto, AC9002 is next
assert.ok(/^Seated on AC9002, Toronto to London/.test(seated), seated);
assert.ok(seated.includes("running 40 min late") && seated.includes("Then AI9003 to Mumbai"), seated);
const afterLhr = L.buildTimeline(trip, Date.parse("2026-12-08T13:00:00Z"), {});
assert.equal(L.updateMessage(afterLhr, "landed"), "Arrival not confirmed.");
const confirmed = { ...live[L.legKey(leg)], confirmed: true };
const landed = L.updateMessage(L.buildTimeline(trip, Date.parse("2026-12-08T13:00:00Z"), { [L.legKey(leg)]: confirmed }), "landed");
assert.ok(/^Landed in London \(AC9002\)\. Next: AI9003 to Mumbai, departs /.test(landed), landed);
assert.strictEqual(L.updateMessage({ legs: [], focus: 0 }, "seated"), "");
console.log("update messages:", seated, "|", landed);

// fillGaps: parser stays authoritative; a model may fill blanks but not invent flights when addLegs is false.
const base = { passenger: "", legs: [{ flight: "AC9002", date: "2026-12-08", from: "YYZ", to: "LHR", gate: null, seat: "40K", boarding: "22:10", depart: "23:00" }] };
const model = { passenger: "EXAMPLE ALEX TRAVELLER", legs: [
  { flight: "AC9002", date: "2026-12-08", from: "YYZ", to: "LHR", gate: "E", seat: "99Z" },
  { flight: "XX999", date: "2026-12-08", from: "YYZ", to: "JFK", depart: "10:00" } ] };
const filled = L.fillGaps(base, model, { addLegs: false });
assert.strictEqual(filled.legs.length, 1, "model cannot add legs");
assert.strictEqual(filled.legs[0].gate, "E"); assert.strictEqual(filled.legs[0].seat, "40K", "parser value wins");
assert.strictEqual(L.fillGaps(base, model).legs.length, 2, "default still adds legs (Claude path)");
console.log("fillGaps model guard ok");

// Ground-level updates beat schedule and live data.
const T0 = Date.parse("2026-12-08T04:03:00Z"); // 23:03 Toronto, 3 min past scheduled AC9002 departure
const withStatus = (status) => ({ ...trip, legs: trip.legs.map((x) => (x.flight === "AC9002" ? { ...x, status } : x)) });
let g = L.buildTimeline(trip, T0, {}).legs[1];
assert.strictEqual(g.phase, "inflight"); assert.strictEqual(g.unconfirmed, true, "past schedule, nothing confirms it");
g = L.buildTimeline(withStatus({ state: "delayed", at: T0, dep: Date.parse("2026-12-08T04:45:00Z") }), T0, {}).legs[1];
assert.strictEqual(g.phase, "boarding", "delay: boarding slides to 22:55, so it is boarding now, not in flight");
assert.strictEqual(g.delayMin, 45); assert.strictEqual(g.unconfirmed, false);
const late = L.buildTimeline(withStatus({ state: "delayed", at: T0, dep: Date.parse("2026-12-08T04:45:00Z") }), Date.parse("2026-12-08T05:30:00Z"), {}).legs[1];
assert.strictEqual(late.phase, "closed", "ground status never drifts to inflight by the clock");
g = L.buildTimeline(withStatus({ state: "doors", at: T0 }), T0, {}).legs[1];
assert.strictEqual(g.phase, "closed");
const air = L.buildTimeline(withStatus({ state: "airborne", at: Date.parse("2026-12-08T04:50:00Z") }), Date.parse("2026-12-08T05:30:00Z"), {}).legs[1];
assert.strictEqual(air.phase, "inflight"); assert.strictEqual(air.unconfirmed, false); assert.strictEqual(air.delayMin, 50);
assert.strictEqual(air.arr, L.buildTimeline(trip, T0, {}).legs[1].arr + 50 * 60000, "arrival shifts with the real departure");
g = L.buildTimeline(withStatus({ state: "landed", at: Date.parse("2026-12-08T11:00:00Z") }), Date.parse("2026-12-08T11:05:00Z"), {}).legs[1];
assert.strictEqual(g.phase, "landed");
assert.strictEqual(L.buildTimeline(withStatus({ state: "cancelled", at: T0 }), T0, {}).legs[1].phase, "cancelled");
console.log("ground-level status ok");
console.log("all live-status tests passed");
