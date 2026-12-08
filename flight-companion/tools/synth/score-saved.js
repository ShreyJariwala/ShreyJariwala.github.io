// Offline regression: parser vs saved Tesseract OCR of the ten synthetic passes (no tesseract needed).
// Fails if accuracy drops below the floors. Run: node tools/synth/score-saved.js
const { execFileSync } = require("child_process");
const path = require("path");
const FLOORS = { "jpg-psm11": 96, "jpg-psm6": 88, "png-psm11": 88, "png-psm6": 92 };
let bad = false;
for (const [set, floor] of Object.entries(FLOORS)) {
  const out = execFileSync("node", [path.join(__dirname, "eval.js"), "-", "-", "--text", path.join(__dirname, "ocr", set)], { encoding: "utf8" });
  const m = out.match(/(\d+)\/(\d+) fields correct \((\d+)%\), (\d+)\/(\d+) legs found/);
  const pct = +m[3];
  console.log(`${set.padEnd(10)} ${m[1]}/${m[2]} fields (${pct}%), ${m[4]}/${m[5]} legs   floor ${floor}%  ${pct >= floor ? "ok" : "BELOW FLOOR"}`);
  if (pct < floor) bad = true;
}
if (bad) process.exit(1);
console.log("synthetic OCR regression passed");
