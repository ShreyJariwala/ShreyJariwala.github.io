// Scores the parser against synthetic passes. Usage: node eval.js <imagedir> [psm=11] [--save dir] [--fails]   |   node eval.js - - --text <dir-of-saved-ocr-text>
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const L = require("../load-logic")();
const dir = process.argv[2], psm = process.argv[3] || "11";
const textDir = process.argv.includes("--text") ? process.argv[process.argv.indexOf("--text") + 1] : null;
const save = process.argv.includes("--save") ? process.argv[process.argv.indexOf("--save") + 1] : null;
const truth = JSON.parse(fs.readFileSync(path.join(__dirname, "truth.json"), "utf8"));
const FIELDS = ["from", "to", "date", "boarding", "depart", "gate", "seat", "terminal"];
let total = 0, ok = 0, legsWanted = 0, legsFound = 0;
const fails = [];
truth.forEach((t) => {
  const text = textDir
    ? fs.readFileSync(path.join(textDir, t.id + ".txt"), "utf8")
    : execFileSync("tesseract", [path.join(dir, fs.readdirSync(dir).find((f) => f.startsWith(t.id))), "-", "--psm", psm, "-l", "eng"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  if (save) { fs.mkdirSync(save, { recursive: true }); fs.writeFileSync(path.join(save, t.id + ".txt"), text); }
  const r = L.parseDocumentText(text, { today: t.today });
  let line = `${t.id.padEnd(28)}`;
  t.legs.forEach((tl) => {
    legsWanted++;
    const got = r.trip.legs.find((l) => l.flight === tl.flight && l.date === tl.date) || r.trip.legs.find((l) => l.flight === tl.flight);
    if (!got) { line += ` ${tl.flight}: NOT FOUND`; fails.push(`${t.id} ${tl.flight}: leg not found`); FIELDS.forEach((f) => tl[f] !== undefined && total++); return; }
    legsFound++;
    const bad = [];
    FIELDS.forEach((f) => {
      if (tl[f] === undefined) return;
      total++;
      const g = got[f] === undefined ? null : got[f];
      if (g === tl[f]) ok++; else { bad.push(`${f}=${g} (want ${tl[f]})`); fails.push(`${t.id} ${tl.flight}: ${f}=${g} want ${tl[f]}`); }
    });
    line += ` ${tl.flight}:${bad.length ? "✗ " + bad.join(", ") : "✓"}`;
  });
  if (t.pnr) { total++; if (r.trip.pnr === t.pnr) ok++; else fails.push(`${t.id}: pnr=${r.trip.pnr} want ${t.pnr}`); }
  console.log(line, r.needs.length ? ` [needs: ${r.needs.map((n) => n.flight + "." + n.field).join(",")}]` : "");
});
console.log(`\nPSM ${psm}: ${ok}/${total} fields correct (${Math.round((100 * ok) / total)}%), ${legsFound}/${legsWanted} legs found`);
if (process.argv.includes("--fails")) console.log(fails.join("\n"));
