#!/usr/bin/env node
// Prints the trip timeline as the widget would compute it.
//   node tools/timeline.js trips/example.json [ISO-time-to-pretend-it-is]
const fs = require("fs");
const L = require("./load-logic")();

const file = process.argv[2];
if (!file) { console.error("usage: node tools/timeline.js <trip.json> [now-iso]"); process.exit(1); }
const trip = JSON.parse(fs.readFileSync(file, "utf8"));
const now = process.argv[3] ? Date.parse(process.argv[3]) : Date.now();
const tl = L.buildTimeline(trip, now);

console.log(`${trip.passenger}  PNR ${trip.pnr}  (now = ${new Date(now).toISOString()})`);
tl.legs.forEach((l, i) => {
  console.log(`\n${i === tl.focus ? "▶" : " "} ${l.flight}  ${l.from} → ${l.to}  [${l.phase}]`);
  console.log(`    ${L.fmtDay(l.dep, l.fromTz)}  boards ${l.boardingKnown ? L.fmtTime(l.brd, l.fromTz) : "TBD"}  dep ${L.fmtTime(l.dep, l.fromTz)}  arr ${L.arrivalText(l)} (${l.toCity})  gate close ${L.gateCloseText(l)}`);
  console.log(`    gate ${l.gateI.text}${l.gateI.pending ? " (pending: " + l.gateI.note + ")" : ""}  terminal ${l.termI.hinted ? "~" : ""}${l.termI.text}  seat ${l.seat || "-"}`);
  if (l.layover) console.log(`  ⏱ ${L.describeLayover(l.layover)}  (${l.layover.toBoarding ?? "TBD"} min arrival→boarding, ${l.layover.toGateClose ?? "TBD"} min to gate close)`);
});

if (L.connectionWarning(tl)) console.log(L.connectionWarning(tl));
