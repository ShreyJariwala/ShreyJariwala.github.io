import test from "node:test";
import assert from "node:assert/strict";
import { assess, parseDuration, hours, utc, stamp } from "./rules.js";
import { example } from "./example.js";
const base = { ...example, start: "2026-11-13T08:00", end: "2026-11-13T22:00" };
const check = (patch) => assess({ ...base, ...patch });
const state = (patch, expected) =>
  assert.equal(check(patch).state, expected, JSON.stringify(patch));
const metric = (patch, label) =>
  check(patch).limits.find((l) => l.label === label);

test("worked example fails by 30 minutes and becomes valid at 08:00Z", () => {
  const r = assess(example);
  assert.equal(r.state, "block");
  assert.equal(r.issues.length, 1);
  assert.equal(r.limits[1].margin, -30);
  assert.equal(stamp(r.restReady), "2026-11-13 08:00Z");
  assert.equal(stamp(r.latest), "2026-11-13 21:30Z");
  state({}, "within");
});
test("UTC and duration parsing reject rollover and malformed inputs", () => {
  for (const x of [
    "12:60",
    " 2:10",
    "2.5",
    "-1:15",
    "5:5",
    "12000:00",
    "1:000",
    "",
  ])
    assert.equal(parseDuration(x), null);
  for (const x of [
    "2026-02-29T12:00",
    "2026-01-01T25:00",
    "2026-10-02T01:00Z",
    "2026-01-01T24:00",
  ])
    assert.equal(utc(x), null);
  assert.equal(utc("2028-03-01T00:01") - utc("2028-02-29T23:59"), 2);
  for (let minutes = 0; minutes <= 1200 * 60; minutes++)
    assert.equal(parseDuration(hours(minutes)), minutes);
});
test("one minute either side of 14 h and 10 h plus travel", () => {
  state({ end: "2026-11-13T22:01" }, "block");
  state({ end: "2026-11-13T21:59" }, "within");
  state({ travel: "1:01" }, "block");
  state({ travel: "0:59" }, "within");
  state({ released: "2026-11-12T22:00", travel: "0:00" }, "within");
  state({ released: "2026-11-12T22:01", travel: "0:00" }, "block");
});
test("overnight, month and year boundary use elapsed UTC minutes", () => {
  const p = {
    released: "2026-12-31T08:00",
    start: "2026-12-31T20:00",
    end: "2027-01-01T06:00",
  };
  state(p, "within");
  assert.equal(metric(p, "Flight duty").actual, 600);
});
test("700.120 distinguishes 24 h free from flight duty from release plus travel", () => {
  const p = { long: "due", previousEnd: "2026-11-12T08:00" };
  state(p, "within");
  state({ ...p, previousEnd: "2026-11-12T08:01" }, "block");
  state({ ...p, previousEnd: "2026-11-12T07:59" }, "within");
  state({ long: "both" }, "within");
  state({ long: "due" }, "incomplete");
  assert.equal(
    check({ ...p, previousEnd: "2026-11-12T09:00" }).restReady,
    utc("2026-11-13T09:00"),
  );
});
for (const part of ["703", "704", "705"])
  for (const aircraft of ["plane", "heli"]) {
    const cap = part === "703" || aircraft === "heli" ? 60 : 40;
    test(part + " " + aircraft + " 7-day limit " + cap + " h", () => {
      const patch = { part, aircraft, mode: "peak" };
      for (const delta of [-1, 0, 1])
        state(
          { ...patch, d7: hours(cap * 60 + delta) },
          delta > 0 ? "block" : "within",
        );
      assert.equal(metric({ part, aircraft }, "7 days").limit, cap * 60);
    });
  }
for (const [key, cap, patch] of [
  ["h24", 8, { crew: "single" }],
  ["d30", 100, { availability: "call" }],
  ["d30", 120, {}],
  ["d90", 300, {}],
  ["d365", 1200, {}],
]) {
  test(key + " at and around " + cap + " h", () => {
    for (const delta of [-1, 0, 1])
      state(
        { ...patch, mode: "peak", [key]: hours(cap * 60 + delta) },
        delta > 0 ? "block" : "within",
      );
  });
}
test("single pilot vs two pilots and planned flight alone over 8 hours", () => {
  state({ crew: "single" }, "incomplete");
  state({ crew: "single", h24: "0:00", flight: "8:01" }, "block");
  state({ flight: "8:01" }, "within");
  state({ crew: "single", h24: "2:30" }, "within");
  state({ crew: "single", h24: "2:31" }, "review");
});
test("prior plus planned is an upper bound, verified peaks are not added twice", () => {
  state({ d7: "34:30" }, "within");
  state({ d7: "34:31" }, "review");
  state({ d7: "40:00", mode: "peak" }, "within");
  state({ d7: "40:01", mode: "peak" }, "block");
  assert.equal(metric({}, "30 days").actual, 78 * 60 + 45);
  state({ d7: "34:31", travel: "1:01" }, "block");
});
test("medical positioning qualifies, excluded rules never clear", () => {
  state({ mission: "position" }, "within");
  for (const patch of [
    { mission: "other" },
    { part: "other" },
    { availability: "reserve" },
    { crew: "augmented" },
    { ordinary: "no" },
  ]) {
    state(patch, "scope");
    assert.equal(check(patch).limits.length, 0);
  }
});
test("record, notice, time-off and fitness checks", () => {
  for (const timeOff of ["7", "17", "19"]) state({ timeOff }, "within");
  state({ records: "no" }, "review");
  state({ notice: "no" }, "block");
  state({ timeOff: "no" }, "block");
  state({ fit: "no", part: "other" }, "stop");
  state({ qualified: "no" }, "stop");
});
test("missing fields, unknown options, impossible inputs never clear", () => {
  for (const field of Object.keys(base))
    assert.notEqual(check({ [field]: "" }).state, "within", field);
  for (const patch of [
    { start: "n/a" },
    { end: base.start },
    { flight: "0:00" },
    { flight: "14:01" },
    { d30: "1:00" },
    { mode: "peak", d7: "5:29" },
    { d7: "169:00" },
    { crew: "single", h24: "13:01" },
    { long: "due", previousEnd: base.start },
  ])
    state(patch, "invalid");
  state({ part: "unknown" }, "incomplete");
  assert.equal(assess({}).state, "incomplete");
});

test("the three long-duty rest threshold is inclusive and additive travel is checked separately", () => {
  state(
    { long: "due", previousEnd: "2026-11-12T08:00", travel: "1:01" },
    "block",
  );
  assert.equal(check({ end: "2026-11-13T20:00" }).longDuty, undefined);
  assert.equal(check({ end: "2026-11-13T20:01" }).longDuty, true);
});
test("changing limits between operations cannot turn a conservative bound into a confirmed breach", () => {
  state({ part: "704", d7: "45:00" }, "review");
  state({ crew: "single", h24: "9:00" }, "review");
  assert.equal(check({ part: "" }).limits.length, 0);
});
