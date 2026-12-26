import assert from "node:assert/strict";
import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { now, matches, distance, schedule } from "./schedule.js";

const t = now(new Date("2026-01-02T04:30:00Z"));
assert.equal(t.minute, 23 * 60 + 30);
assert.equal(t.day, Date.UTC(2026, 0, 1) / 86400000);
assert.equal(now(new Date("2026-07-02T04:30:00Z")).minute, 30);
assert.equal(now(new Date("2026-03-08T07:00:00Z")).minute, 180);
const drop = [t.day, 720, 780, t.day, 0];
const course = [t.day - 12, 1020, 1080, t.day + 12, 2];
assert.equal(matches(drop, t), false);
assert.equal(matches(drop, { ...t, minute: 780 }), false);
assert.equal(matches(drop, { ...t, minute: 779 }, String(t.day), "1"), true);
assert.equal(matches(drop, { ...t, minute: 719 }, String(t.day + 1)), false);
assert.equal(matches(course, t, "1", "2"), true);
assert.equal(matches(course, t, "0"), false);
assert.equal(matches(course, t, "1", "1"), false);
assert.equal(matches(course, { day: t.day + 13, minute: 0 }), false);
assert.match(schedule(course), /^Mon · Dec 20 – Jan 13 · 5:00 pm – 6:00 pm/);
const varied = [0, -1, -1, 99999, 6];
assert.equal(matches(varied, t, "2", "0"), false);
assert.match(schedule(varied), /Mon, Tue.*Check times/);
assert.equal(distance([-79, 43], [-79, 43]), 0);
assert.ok(Math.abs(distance([-79, 43], [-79, 44]) - 111.195) < 0.01);
const read = (name) =>
  JSON.parse(
    gunzipSync(
      readFileSync(
        new URL(
          "../public/toronto-recreation/" + name + ".bin",
          import.meta.url,
        ),
      ),
    ),
  );
const { places, updated } = read("places");
const { courses, updated: asOf } = read("programs");
assert.equal(updated, asOf);
const ids = new Set(places.map((p) => p[0]));
assert.equal(places.length, ids.size);
assert.ok(places.length > 1500);
assert.ok(
  places.some(
    (p) => p[1] === "High Park" && p[5] && p[6].includes("Playground"),
  ),
);
assert.ok(read("map").every((layer) => layer.length));
for (const [id, list] of Object.entries(courses)) {
  assert.ok(ids.has(+id));
  for (const [first, start, end, last, mask, code, title] of list) {
    assert.ok(first <= last && (mask || first === last));
    assert.ok(start < end || (mask && start === -1 && end === -1));
    assert.ok(code > 0 && title);
  }
}
console.log(
  "Toronto schedules, date filters, distance and snapshot integrity passed",
);
