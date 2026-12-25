// Edge cases for time handling, gate close and connections. Run: node --test tools/edge.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("./load-logic")();

const a = { flight: "AC1", from: "YYZ", to: "LHR", date: "2026-12-10", depart: "18:00" };
const b = { flight: "AI1", from: "LHR", to: "BOM", date: "2026-12-11", depart: "10:00" };
const NOW = Date.parse("2026-12-11T02:00Z");
const build = (x = {}, y = {}) => L.buildTimeline({ legs: [{ ...a, ...x }, { ...b, ...y }] }, NOW).legs[0];
const Z = (iso) => Date.parse(iso + "Z");

test("default gate close is 15 minutes before departure", () => {
  const l = L.prepareLeg(b);
  assert.equal(l.closeMin, 15);
  assert.equal(l.dep - l.gateClose, 15 * 60000);
});

test("gateCloseMin overrides the default", () => {
  assert.equal(L.prepareLeg({ ...b, gateCloseMin: 30 }).closeMin, 30);
  assert.equal(L.prepareLeg({ ...b, gateCloseMin: 0 }).closeMin, 0);
});

test("gateClose time beats gateCloseMin", () => {
  assert.equal(L.prepareLeg({ ...b, gateClose: "09:20", gateCloseMin: 15 }).closeMin, 40);
});

test("gate close after midnight rolls back to the previous evening", () => {
  const l = L.prepareLeg({ ...b, depart: "00:10", gateClose: "23:40" });
  assert.equal(l.gateClose, Z("2026-12-10T23:40")); // London = UTC in December
  assert.equal(l.closeMin, 30);
});

test("implausible gate close values fall back to the default", () => {
  for (const bad of [{ gateCloseMin: -5 }, { gateCloseMin: 9999 }, { gateCloseMin: "abc" }, { gateClose: "25:99" }, { gateClose: "nonsense" }]) {
    assert.equal(L.prepareLeg({ ...b, ...bad }).closeMin, 15, JSON.stringify(bad));
  }
});

test("gate close follows a delay (it is relative to departure)", () => {
  const raw = { ...b, gateCloseMin: 25 };
  const sched = L.prepareLeg(raw);
  const lv = { dep: sched.dep + 40 * 60000, arr: sched.arr + 40 * 60000, fetchedAt: NOW };
  const late = L.prepareLeg(raw, lv);
  assert.equal(late.gateClose, sched.gateClose + 40 * 60000);
});

test("phase 'closed' starts at this flight's gate close, not a global one", () => {
  const raw = { ...b, gateCloseMin: 40 };
  const l = L.prepareLeg(raw);
  assert.equal(L.phaseOf(l, l.dep - 41 * 60000), "boarding");
  assert.equal(L.phaseOf(l, l.dep - 39 * 60000), "closed");
});

test("connection uses the next flight's gate close", () => {
  const lo = build({ arrive: "2026-12-11T06:30" }, { gateCloseMin: 30 }).layover;
  assert.equal(lo.toGateClose, 180); // lands 06:30, gate closes 09:30
  assert.equal(lo.closeMin, 30);
  assert.equal(build({ arrive: "2026-12-11T06:30" }, { gateClose: "09:20", gateCloseMin: 15 }).layover.toGateClose, 170);
});

test("gate closing before you land is 'risk'", () => {
  const lo = build({ arrive: "2026-12-11T09:50" }).layover; // lands 09:50, gate closed 09:45
  assert.equal(lo.level, "risk");
});

test("next flight leaving before you land is a 'conflict', and says so", () => {
  const lo = build({ arrive: "2026-12-11T11:00" }).layover;
  assert.equal(lo.level, "conflict");
  assert.ok(lo.minutes < 0);
  assert.match(L.describeLayover(lo), /^Check times/);
});

test("estimate from duration, and zero or negative duration falls back to the default", () => {
  assert.equal(L.prepareLeg({ ...a, durationMin: 420 }).arr, L.prepareLeg(a).dep + 420 * 60000);
  assert.equal(L.prepareLeg({ ...a, durationMin: 0 }).arr, L.prepareLeg(a).dep + 120 * 60000);
  assert.equal(L.prepareLeg({ ...a, durationMin: -30 }).arr, L.prepareLeg(a).dep + 120 * 60000);
});

test("India's half-hour offset", () => {
  assert.equal(L.prepareLeg({ ...b, arrive: "2026-12-12T00:30" }).arr, Z("2026-12-11T19:00"));
});

test("daylight saving: summer offset, skipped hour, repeated hour", () => {
  assert.equal(L.localToUtc("2026-07-01T18:00", "America/Toronto"), Z("2026-07-01T22:00"));
  const gap = L.localToUtc("2026-03-08T02:30", "America/Toronto"); // this wall-clock time does not exist
  assert.ok(Number.isFinite(gap) && Math.abs(gap - Z("2026-03-08T07:30")) <= 3600e3);
  assert.equal(L.localToUtc("2026-11-01T01:30", "America/Toronto"), Z("2026-11-01T05:30")); // happens twice: first one
});

test("impossible dates and times are flagged for the import prompt", () => {
  assert.equal(L.isValidLocal("2026-02-30T18:00"), false);
  assert.equal(L.isValidLocal("2026-12-08T24:10"), false);
  assert.equal(L.isValidLocal("2026-12-08T23:00"), true);
  assert.ok(L.legNeeds({ ...a, date: "2026-02-30" }).includes("date"));
  assert.deepEqual(L.legNeeds(a), []);
});

test("a manual or live arrival is never replaced by an estimate", () => {
  const l = L.prepareLeg({ ...a, arrive: "2026-12-11T06:30", arriveEstimated: false });
  assert.equal(l.arriveEstimated, false);
  assert.equal(l.arr, Z("2026-12-11T06:30"));
});

test("UTC display: times marked Z, messages say UTC, and it switches back", () => {
  const l = L.prepareLeg({ ...a, arrive: "2026-12-11T06:30" });
  assert.equal(L.fmtTime(l.dep, l.fromTz), "18:00");
  L.setDisplayTz("UTC");
  try {
    assert.equal(L.fmtTime(l.dep, l.fromTz), "23:00Z");
    assert.equal(L.fmtTime(Z("2026-12-11T19:00"), "Asia/Kolkata"), "19:00Z");
    const msg = L.updateMessage(L.buildTimeline({ legs: [{ ...a, arrive: "2026-12-11T06:30" }, b] }, Z("2026-12-10T22:00")), "seated");
    assert.match(msg, /Departs 23:00 UTC; lands 06:30 UTC\. Then AI1 to Mumbai at 10:00 UTC\./);
    assert.ok(!/Toronto time/.test(msg));
  } finally { L.setDisplayTz(null); }
  assert.equal(L.fmtTime(l.dep, l.fromTz), "18:00");
});

test("no trip", () => {
  const tl = L.buildTimeline({}, NOW);
  assert.equal(tl.legs.length, 0);
});
