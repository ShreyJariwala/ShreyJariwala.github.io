// Off-device check of TrainTracker.js logic: node tools/train-check.js
const assert = require("assert");
const T = require("../TrainTracker.js");

const d = T.demoStatus("12302");
assert.strictEqual(T.nextStop(d).code, "DDU");
assert.strictEqual(T.delayText(0), "On time");
assert.strictEqual(T.delayText(75), "1h 15m late");
assert.strictEqual(T.delayLevel(45), "bad");
assert.deepStrictEqual(T.parseParam("12302,0", null), { trainNo: "12302", startDay: 0 });
assert.deepStrictEqual(T.parseParam("12302", null), { trainNo: "12302", startDay: 1 });
assert.strictEqual(T.parseParam("abc", null), null);

const n = T.normalise({
  train_number: 12951, train_name: "Mumbai Rajdhani", delay: "7", current_station_name: "Kota Jn",
  upcoming_stations: [{ station_code: "RTM", station_name: "Ratlam Jn", eta: "02:10", platform_number: "3", arrival_delay: "7" }],
});
assert.strictEqual(n.trainNo, "12951");
assert.strictEqual(n.delayMin, 7);
assert.strictEqual(n.stations[0].platform, "3");
console.log("train-check: all assertions passed");
