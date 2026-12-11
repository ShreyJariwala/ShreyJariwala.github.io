// Loads the pure-logic half of FlightCompanion.js (everything above the Scriptable-only marker) under Node.
const fs = require("fs");
const path = require("path");

const MARKER = "// ──────────────── everything below needs the Scriptable runtime";
module.exports = function loadLogic() {
  const src = fs.readFileSync(path.join(__dirname, "..", "FlightCompanion.js"), "utf8");
  const cut = src.indexOf(MARKER);
  if (cut < 0) throw new Error("marker not found in FlightCompanion.js");
  const names = "localToUtc, buildTimeline, mergeTrips, describeLayover, fmtTime, fmtDay, fmtDur, gateInfo, terminalInfo, pickFlight, toLiveEntry, legKey, parseDocumentText, fillGaps, tripNeeds, finalizeTrip, estimateArrival, blockMinutes, updateMessage, prepareLeg, closeMinutes, isValidLocal, legNeeds, phaseOf, setDisplayTz";
  return new Function(`${src.slice(0, cut)}\nreturn { ${names} };`)();
};
