// Offline checks for the OCR-text parser. Fixtures are sanitized. Run: node tools/parse-test.js
const assert = require("assert");
const fs = require("fs");
const L = require("./load-logic")();
const fx = (n) => fs.readFileSync(__dirname + "/fixtures/" + n, "utf8");
const TODAY = "2026-12-08";
const P = (t) => L.parseDocumentText(t, { today: TODAY });
const leg = (r, f) => r.trip.legs.find((l) => l.flight === f);

// 1. Two passes in one photo, labels then values on separate lines.
let r = P(fx("two-passes-one-photo.txt"));
assert.strictEqual(r.trip.legs.length, 2, "splits two passes");
let a = leg(r, "AC9001");
assert.deepStrictEqual([a.from, a.to, a.date, a.boarding, a.depart, a.gate, a.seat, a.zone], ["DTW", "YYZ", "2026-12-07", "17:55", "18:20", "D24", "17F", "4"]);
assert.strictEqual(a.airline, "Air Canada Express - Jazz");
assert.strictEqual(a.cabin, "Eco Standard");
let b = leg(r, "AC9002");
assert.deepStrictEqual([b.from, b.to, b.boarding, b.depart, b.gate, b.seat], ["YYZ", "LHR", "22:10", "23:00", "E", "40K"]);
assert.deepStrictEqual(b.notes, ["Hindu non-vegetarian meal (HNML)"]);
assert.strictEqual(r.trip.ticket, "0140000000000");
assert.strictEqual(r.trip.passenger, "EXAMPLE ALEX TRAVELLER");
assert.strictEqual(r.trip.frequentFlyer, "Aeroplan");
assert.ok(a.arrive && a.arriveEstimated, "arrival is estimated");
assert.deepStrictEqual(r.needs, []);
console.log("ok  two passes in one photo:", r.trip.legs.map((l) => `${l.flight} ${l.from}>${l.to} gate ${l.gate} ${l.boarding}/${l.depart} arr~${l.arrive}`).join(" | "));

// 2. Labels first, then a value row "22:10 E 40K".
r = P(fx("value-row-layout.txt"));
b = leg(r, "AC9002");
assert.deepStrictEqual([b.boarding, b.depart, b.gate, b.seat], ["22:10", "23:00", "E", "40K"]);
console.log("ok  value-row layout");

// 3. Lowercase and dotted times.
r = P(fx("noisy-lowercase.txt"));
a = leg(r, "AC9001");
assert.deepStrictEqual([a.boarding, a.depart, a.gate, a.seat, a.from, a.to], ["17:55", "18:20", "D24", "17F", "DTW", "YYZ"]);
console.log("ok  lowercase + dotted times");

// 4. Bag tag alone: chronological order, chained origins, first origin unknown.
r = P(fx("bag-tag.txt"));
assert.deepStrictEqual(r.trip.legs.map((l) => l.flight), ["AC9001", "AC9002", "AI9003"]);
assert.deepStrictEqual(r.trip.legs.map((l) => [l.from, l.to]), [[null, "YYZ"], ["YYZ", "LHR"], ["LHR", "BOM"]]);
assert.deepStrictEqual(r.trip.bag, { tag: "0014 AC 000000", to: "BOM", count: 1 });
assert.strictEqual(r.trip.pnr, "DEMO01");
assert.deepStrictEqual(r.needs, [{ flight: "AC9001", field: "from" }], "asks only for the unknown origin");
console.log("ok  bag tag alone; needs:", JSON.stringify(r.needs));

// 5. Passes + bag tag together (documents separated by ---) give the full trip and match the example file.
r = P(fx("two-passes-one-photo.txt") + "\n---\n" + fx("bag-tag.txt"));
assert.deepStrictEqual(r.needs, [], "origin filled from the boarding pass");
assert.strictEqual(r.trip.legs.length, 3);
assert.strictEqual(r.trip.pnr, "DEMO01");
assert.strictEqual(r.trip.passenger, "EXAMPLE ALEX TRAVELLER", "keeps the longer, untruncated name");
const ex = JSON.parse(fs.readFileSync(__dirname + "/../trips/example.json", "utf8"));
r.trip.legs.forEach((l) => {
  const e = ex.legs.find((x) => x.flight === l.flight);
  assert.deepStrictEqual([l.from, l.to, l.date, l.depart, l.gate || null, l.seat || null], [e.from, e.to, e.date, e.depart, e.gate, e.seat], l.flight);
});
const tl = L.buildTimeline(r.trip, Date.parse("2026-12-08T01:45:00Z"));
assert.strictEqual(tl.legs[1].layover.level, "ok");
console.log("ok  passes + bag tag = example trip; LHR layover:", L.describeLayover(tl.legs[1].layover));

// 6. Unknown airport (CDG): needs a time zone, which a Claude/user fallback can supply.
r = P(fx("unknown-airport.txt"));
assert.deepStrictEqual(r.needs, [{ flight: "AC9004", field: "toTz" }]);
const filled = L.fillGaps(r.trip, { legs: [{ flight: "AC9004", date: "2026-12-09", toTz: "Europe/Paris", gate: "ZZ", arrive: "2026-12-10T08:30" }] });
assert.deepStrictEqual(L.tripNeeds(filled), []);
assert.strictEqual(leg({ trip: filled }, "AC9004").gate, "F63", "fillGaps never overrides parsed values");
console.log("ok  unknown airport -> needs toTz -> fillGaps");

// 6b. Synthetic OCR reconstruction of one pass (garbled labels, "17: 55", split seat label, "Aeropian").
r = P(fx("garbled-pass.txt"));
a = leg(r, "AC9001");
assert.deepStrictEqual([a.from, a.to, a.boarding, a.depart, a.gate, a.seat, a.zone], ["DTW", "YYZ", "17:55", "18:20", "D24", "17F", "4"]);
assert.strictEqual(r.trip.frequentFlyer, "Aeroplan");
assert.strictEqual(r.trip.ticket, "0140000000000");
assert.deepStrictEqual(r.issues, []);
console.log("ok  noisy sample OCR (garbled labels, spaced time, split seat label)");

// 7. Garbage in -> no legs, nothing invented.
r = P("hello world\nnothing here");
assert.strictEqual(r.trip.legs.length, 0);
console.log("ok  garbage text yields no legs");
console.log("all parser tests passed");
