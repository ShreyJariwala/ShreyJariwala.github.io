// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-blue; icon-glyph: plane;

/**
 * Flight Companion: a Scriptable widget plus an app in one file.
 *
 *  - Run it inside Scriptable to open the trip app: legs, layovers, quick gate edits,
 *    "scan boarding pass" (photo -> Claude vision -> structured trip).
 *  - Add it as a Home Screen or Lock Screen widget to see the live "what's next" view.
 *
 * Trip data lives in Scriptable's Documents folder as flight-companion-trip.json.
 * The same file is used by the CLI check in tools/timeline.js (see README).
 */

// ───────────────────────────── config ─────────────────────────────
const TRIP_FILE = "flight-companion-trip.json";
const KEY_NAME = "flight-companion.anthropic-key";
const AERO_KEY_NAME = "flight-companion.aeroapi-key"; // FlightAware AeroAPI (live gates/delays)
const LIVE_FILE = "flight-companion-live.json";
const PEOPLE_FILE = "flight-companion-people.json"; // [{ name, phone }] for "Send update"
const LIVE_MIN_INTERVAL_MIN = 10; // never call the API more often than this per leg
const MODEL = "claude-sonnet-5-5";
const GATE_CLOSE_MIN = 15;
const VERSION = "v17"; // bump on every change so you can see which copy is installed

const AIRPORTS = {
  DTW: { city: "Detroit", tz: "America/Detroit", ll: [42.21, -83.35] },
  YYZ: { city: "Toronto", tz: "America/Toronto", ll: [43.68, -79.63] },
  LHR: { city: "London", tz: "Europe/London", ll: [51.47, -0.45] },
  BOM: { city: "Mumbai", tz: "Asia/Kolkata", ll: [19.09, 72.87] },
  DEL: { city: "Delhi", tz: "Asia/Kolkata", ll: [28.56, 77.1] },
  AMD: { city: "Ahmedabad", tz: "Asia/Kolkata", ll: [23.07, 72.63] },
  JFK: { city: "New York", tz: "America/New_York", ll: [40.64, -73.78] },
  EWR: { city: "Newark", tz: "America/New_York", ll: [40.69, -74.17] },
  ORD: { city: "Chicago", tz: "America/Chicago", ll: [41.98, -87.9] },
  SFO: { city: "San Francisco", tz: "America/Los_Angeles", ll: [37.62, -122.38] },
  YVR: { city: "Vancouver", tz: "America/Vancouver", ll: [49.19, -123.18] },
  FRA: { city: "Frankfurt", tz: "Europe/Berlin", ll: [50.03, 8.57] },
  DXB: { city: "Dubai", tz: "Asia/Dubai", ll: [25.25, 55.36] },
  ATL: { city: "Atlanta", tz: "America/New_York", ll: [33.64, -84.43] },
  BOS: { city: "Boston", tz: "America/New_York", ll: [42.36, -71.01] },
  MIA: { city: "Miami", tz: "America/New_York", ll: [25.79, -80.29] },
  IAD: { city: "Washington", tz: "America/New_York", ll: [38.95, -77.46] },
  MCO: { city: "Orlando", tz: "America/New_York", ll: [28.43, -81.31] },
  DFW: { city: "Dallas", tz: "America/Chicago", ll: [32.9, -97.04] },
  DEN: { city: "Denver", tz: "America/Denver", ll: [39.86, -104.67] },
  PHX: { city: "Phoenix", tz: "America/Phoenix", ll: [33.43, -112.01] },
  LAX: { city: "Los Angeles", tz: "America/Los_Angeles", ll: [33.94, -118.41] },
  SEA: { city: "Seattle", tz: "America/Los_Angeles", ll: [47.45, -122.31] },
  LAS: { city: "Las Vegas", tz: "America/Los_Angeles", ll: [36.08, -115.15] },
  YUL: { city: "Montreal", tz: "America/Toronto", ll: [45.47, -73.74] },
  YOW: { city: "Ottawa", tz: "America/Toronto", ll: [45.32, -75.67] },
  YYC: { city: "Calgary", tz: "America/Edmonton", ll: [51.11, -114.02] },
  YEG: { city: "Edmonton", tz: "America/Edmonton", ll: [53.31, -113.58] },
  YHZ: { city: "Halifax", tz: "America/Halifax", ll: [44.88, -63.51] },
  CDG: { city: "Paris", tz: "Europe/Paris", ll: [49.01, 2.55] },
  AMS: { city: "Amsterdam", tz: "Europe/Amsterdam", ll: [52.31, 4.76] },
  MAD: { city: "Madrid", tz: "Europe/Madrid", ll: [40.49, -3.57] },
  FCO: { city: "Rome", tz: "Europe/Rome", ll: [41.8, 12.24] },
  MUC: { city: "Munich", tz: "Europe/Berlin", ll: [48.35, 11.79] },
  ZRH: { city: "Zurich", tz: "Europe/Zurich", ll: [47.46, 8.55] },
  IST: { city: "Istanbul", tz: "Europe/Istanbul", ll: [41.26, 28.74] },
  DOH: { city: "Doha", tz: "Asia/Qatar", ll: [25.27, 51.61] },
  AUH: { city: "Abu Dhabi", tz: "Asia/Dubai", ll: [24.43, 54.65] },
  SIN: { city: "Singapore", tz: "Asia/Singapore", ll: [1.36, 103.99] },
  HKG: { city: "Hong Kong", tz: "Asia/Hong_Kong", ll: [22.31, 113.91] },
  NRT: { city: "Tokyo", tz: "Asia/Tokyo", ll: [35.77, 140.39] },
  SYD: { city: "Sydney", tz: "Australia/Sydney", ll: [-33.94, 151.18] },
  BLR: { city: "Bengaluru", tz: "Asia/Kolkata", ll: [13.2, 77.71] },
  MAA: { city: "Chennai", tz: "Asia/Kolkata", ll: [12.99, 80.17] },
  HYD: { city: "Hyderabad", tz: "Asia/Kolkata", ll: [17.24, 78.43] },
  CCU: { city: "Kolkata", tz: "Asia/Kolkata", ll: [22.65, 88.45] },
  GOI: { city: "Goa", tz: "Asia/Kolkata", ll: [15.38, 73.83] },
};
// Typical terminals. Shown with "~" and never trusted over what the pass says.
const TERMINAL_HINTS = { LHR: { AC: "2", AI: "2" }, YYZ: { AC: "1" } };

// ─────────────────────── pure logic (testable under Node) ───────────────────────
function tzOffsetMin(utcMs, tz) {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit",
      day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(new Date(utcMs));
    const p = {};
    parts.forEach((x) => (p[x.type] = x.value));
    const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
    return Math.round((asUtc - utcMs) / 60000);
  } catch (e) {
    return NaN;
  }
}

/** "2026-12-07T18:20" wall-clock time in `tz` -> UTC epoch ms. */
function localToUtc(iso, tz) {
  if (!tz || !isValidLocal(iso)) return null;
  // Try offsets on both sides of a clock change. A skipped hour gives
  // no match, and a repeated hour needs clarification from the traveller.
  const wall = Date.parse(iso + ":00Z");
  const offsets = new Set([-864e5, 864e5].map(diff => tzOffsetMin(wall + diff, tz)));
  const matches = [...offsets].filter(Number.isFinite)
    .map(offset => wall - offset * 60000)
    .filter(ms => utcToLocalIso(ms, tz) === iso);
  return matches.length === 1 ? matches[0] : null;
}

/** Real calendar date and clock time? ("2026-02-30T18:00" is not.) */
function isValidLocal(iso) {
  if (typeof iso !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(iso)) return false;
  const t = Date.parse(iso + ":00Z");
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 16) === iso;
}

/**
 * Minutes before departure that the gate closes. A flight-specific value wins; otherwise the usual default.
 * `gateClose` ("HH:MM", local, rolls back past midnight) beats `gateCloseMin`. Anything implausible is ignored.
 */
function closeMinutes(raw, schedDep, fromTz) {
  if (/^\d{1,2}:\d{2}$/.test(String(raw.gateClose || "")) && Number.isFinite(schedDep)) {
    let t = localToUtc(`${raw.date}T${String(raw.gateClose).padStart(5, "0")}`, fromTz);
    if (t != null && t > schedDep) t -= 864e5;
    const m = t == null ? NaN : Math.round((schedDep - t) / 60000);
    if (m >= 0 && m <= 240) return m;
  }
  const n = raw.gateCloseMin;
  if (n !== null && n !== undefined && n !== "" && Number.isFinite(Number(n)) && Number(n) >= 0 && Number(n) <= 240) return Number(n);
  return GATE_CLOSE_MIN;
}

// Display zone. null = each airport's local time (as printed on the pass); "UTC" = everything in UTC, marked "Z".
let DISPLAY_TZ = null;
function setDisplayTz(tz) { DISPLAY_TZ = tz || null; }

function fmtTime(ms, tz) {
  if (!Number.isFinite(ms) || (!tz && !DISPLAY_TZ)) return "TBD";
  if (DISPLAY_TZ) return new Date(ms).toISOString().substr(11, 5) + "Z";
  try {
    return new Intl.DateTimeFormat("en-GB", { timeZone: tz, hourCycle: "h23", hour: "2-digit", minute: "2-digit" }).format(new Date(ms));
  } catch (e) {
    return "TBD";
  }
}
function fmtDay(ms, tz) {
  if (!Number.isFinite(ms) || (!tz && !DISPLAY_TZ)) return "TBD";
  if (DISPLAY_TZ) tz = DISPLAY_TZ;
  try {
    return new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", day: "numeric", month: "short" }).format(new Date(ms));
  } catch (e) {
    return "TBD";
  }
}
function fmtDur(min) {
  const m = Math.max(0, Math.round(min));
  const h = Math.floor(m / 60);
  return h ? `${h}h ${String(m % 60).padStart(2, "0")}m` : `${m}m`;
}
const airlineOf = (flight) => (String(flight).match(/^[A-Z0-9]{2}/) || [""])[0];

function gateInfo(leg) {
  const g = String(leg.gate || "").trim().toUpperCase();
  if (!g) return { text: "TBD", pending: true, note: "Gate not assigned yet" };
  if (/^[A-Z]$/.test(g)) return { text: g, pending: true, note: `Pier ${g}. Exact gate comes later` };
  return { text: g, pending: false };
}

function terminalInfo(leg) {
  if (leg.terminal) return { text: String(leg.terminal), hinted: false };
  const hint = (TERMINAL_HINTS[leg.from] || {})[airlineOf(leg.flight)];
  return hint ? { text: hint, hinted: true } : { text: "-", hinted: false };
}

function phaseOf(l, now) {
  if (l.cancelled) return "cancelled";
  if (l.dep == null) return "timeUnknown";
  if (l.confirmed) return "landed";
  if (l.arr != null && now >= l.arr) return "arrivalUnconfirmed";
  if (now >= l.dep && l.arr == null) return "arrivalUnknown";
  if (now >= l.dep) return "inflight";
  if (now >= l.gateClose) return "closed";
  if (l.brd != null && now >= l.brd) return "boarding";
  return "upcoming";
}

const legKey = (l) => `${l.flight}|${l.date}`;
const schedDepUtc = (raw) => localToUtc(`${raw.date}T${raw.depart}`, raw.fromTz || (AIRPORTS[raw.from] || {}).tz || null);

/** Pick the AeroAPI flight record that matches this leg (right route, scheduled within 36h). */
function pickFlight(resp, raw) {
  const want = schedDepUtc(raw);
  if (want == null) return null;
  const near = (f) => Math.abs(Date.parse(f.scheduled_out) - want);
  const ok = ((resp && resp.flights) || []).filter(
    (f) =>
      f.scheduled_out && near(f) < 36 * 3600e3 &&
      (!f.origin || !f.origin.code_iata || f.origin.code_iata === raw.from) &&
      (!f.destination || !f.destination.code_iata || f.destination.code_iata === raw.to)
  );
  ok.sort((a, b) => near(a) - near(b));
  return ok[0] || null;
}

/** AeroAPI flight record -> the small live entry we cache. Gate-out/gate-in times match boarding-pass times. */
function toLiveEntry(f, now) {
  const ms = (x) => (x ? Date.parse(x) : null);
  return {
    gate: f.gate_origin || null, terminal: f.terminal_origin || null,
    arrGate: f.gate_destination || null, arrTerminal: f.terminal_destination || null,
    baggage: f.baggage_claim || null,
    dep: ms(f.actual_out) || ms(f.estimated_out) || ms(f.scheduled_out),
    arr: ms(f.actual_in) || ms(f.estimated_in) || ms(f.scheduled_in),
    confirmed: Number.isFinite(ms(f.actual_in)) || Number.isFinite(ms(f.actual_on)),
    estimated: !f.actual_in && !!f.estimated_in,
    cancelled: !!f.cancelled, status: f.status || null, fetchedAt: now,
  };
}

function prepareLeg(raw, lv) {
  const a = AIRPORTS[raw.from] || {};
  const b = AIRPORTS[raw.to] || {};
  const fromTz = raw.fromTz || a.tz || null;
  const toTz = raw.toTz || b.tz || null;
  const schedDep = localToUtc(`${raw.date}T${raw.depart}`, fromTz);
  let dep = schedDep;
  let brd = dep == null ? null : raw.boarding ? localToUtc(`${raw.date}T${raw.boarding}`, fromTz) : dep - 45 * 60000;
  if (brd != null && brd > dep) brd -= 864e5;
  const duration = Number(raw.durationMin);
  let arr = raw.arrive ? localToUtc(raw.arrive, toTz)
    : dep != null && Number.isFinite(duration) && duration > 0 ? dep + duration * 60000 : null;

  // Live data layers on top. Ignore it if it clearly describes another day's flight.
  const live = schedDep != null && lv && lv.dep && Math.abs(lv.dep - schedDep) < 36 * 3600e3 ? lv : null;
  const delayMin = live ? Math.round((live.dep - schedDep) / 60000) : 0;
  let arriveEstimated = arr != null && (!raw.arrive || !!raw.arriveEstimated);
  if (live) {
    dep = live.dep;
    if (brd != null) brd += Math.max(0, delayMin) * 60000; // boarding slides with a delay, never earlier
    if (live.arr) { arr = live.arr; arriveEstimated = !!live.estimated; }
  }
  // Ground-level update you entered (raw.status) beats live and schedule.
  // delayed: new expected departure. airborne: actual departure. landed: actual arrival.
  const st = raw.status && raw.status.state ? raw.status : null;
  if (dep != null && st && (st.state === "delayed" || st.state === "airborne") && (st.state === "airborne" ? st.at : st.dep)) {
    const newDep = st.state === "airborne" ? st.at : st.dep;
    const shift = newDep - dep;
    dep = newDep;
    if (brd != null) brd = Math.max(brd, brd + shift);
    if (arr != null && !(live && live.arr)) arr += shift;
  }
  if (st && st.state === "landed" && st.at) { arr = st.at; arriveEstimated = false; }
  // Manual edits (pinned) beat live. Otherwise live beats what was printed on the pass.
  const gate = !raw.pinGate && live && live.gate ? live.gate : raw.gate;
  const terminal = !raw.pinTerminal && live && live.terminal ? live.terminal : raw.terminal;
  const eff = { ...raw, gate, terminal };
  const closeMin = closeMinutes(raw, schedDep, fromTz); // follows delays, since it is relative to departure
  return {
    ...eff, fromTz, toTz, dep, brd, arr, arriveEstimated, schedDep, closeMin, confirmed: !!(live && live.confirmed), gateClose: dep == null ? null : dep - closeMin * 60000, delayMin: st ? Math.round((dep - schedDep) / 60000) : delayMin, manual: st,
    fromCity: a.city || raw.fromCity || raw.from, toCity: b.city || raw.toCity || raw.to,
    gateI: gateInfo(eff), termI: terminalInfo(eff), airlineCode: airlineOf(raw.flight),
    boardingKnown: !!raw.boarding && brd != null,
    live: !!live, liveAt: live ? live.fetchedAt : null, cancelled: !!(live && live.cancelled),
    gateLive: !!(live && live.gate && !raw.pinGate), arrGate: live ? live.arrGate : null,
    arrTerminal: (live && live.arrTerminal) || raw.arrTerminal || null, baggage: live ? live.baggage : null,
  };
}

/** Your ground update decides the phase. Ground states never drift on to "inflight" by the clock. */
function phaseWithStatus(l, now) {
  const base = phaseOf(l, now);
  const st = l.manual;
  if (!st || base === "cancelled") return base;
  if (st.state === "cancelled") return "cancelled";
  if (st.state === "landed") return "landed";
  if (base === "timeUnknown") return base;
  if (st.state === "airborne") return base === "arrivalUnconfirmed" || base === "landed" ? base : l.arr == null ? "arrivalUnknown" : "inflight";
  const ground = ["arrivalUnconfirmed","arrivalUnknown","inflight","landed"].includes(base) ? "closed" : base;
  if (st.state === "doors") return "closed";
  if (st.state === "boarding" && ground === "upcoming") return "boarding";
  return ground;
}

function buildTimeline(trip, now = Date.now(), live = {}) {
  const legs = (trip.legs || []).map((r) => prepareLeg(r, (live || {})[legKey(r)]));
  if (legs.every(l => l.dep != null)) legs.sort((x, y) => x.dep - y.dep);
  legs.forEach((l) => {
    l.phase = phaseWithStatus(l, now);
    // Past its scheduled time with nothing from live data or you: don't claim it left.
    l.unconfirmed = l.phase === "inflight" && !l.live && !l.manual && now - l.dep < 90 * 60000;
  });
  legs.forEach((l, i) => {
    const n = legs[i + 1];
    if (!n) return;
    const transfer = l.to && n.from && l.to !== n.from;
    if (transfer || !l.to || !n.from || l.arr == null || n.dep == null) {
      l.layover = { level: transfer ? "transfer" : "unknown", airport: l.to, onward: n.from,
        next: n.flight, minutes: null, toBoarding: null, toGateClose: null };
      return;
    }
    const minutes = Math.round((n.dep - l.arr) / 60000);
    const arrTerm = l.arrTerminal || (TERMINAL_HINTS[l.to] || {})[l.airlineCode] || null;
    const depTerm = n.terminal || (TERMINAL_HINTS[n.from] || {})[n.airlineCode] || null;
    l.layover = {
      airport: l.to, city: l.toCity, minutes,
      toBoarding: !n.boardingKnown ? null : Math.round((n.brd - l.arr) / 60000),
      toGateClose: Math.round((n.gateClose - l.arr) / 60000),
      closeMin: n.closeMin,
      level: minutes < 0 ? "conflict" : n.gateClose < l.arr ? "risk" : minutes < 60 ? "tight" : minutes < 120 ? "short" : "ok",
      terminalChange: arrTerm && depTerm ? arrTerm !== depTerm : null,
      bagsThrough: !!(trip.bag && trip.bag.to && trip.bag.to !== l.to),
      estimated: !!l.arriveEstimated,
      next: n.flight,
    };
  });
  let focus = legs.findIndex(l => l.phase !== "landed" && l.phase !== "arrivalUnconfirmed");
  if (focus < 0) legs.forEach((l, i) => { if (l.phase === "arrivalUnconfirmed") focus = i; });
  if (focus < 0) focus = legs.length - 1;
  return { legs, focus };
}

/** Merge a freshly extracted trip into the saved one. Manual edits survive empty fields. */
function mergeTrips(oldTrip, incoming) {
  if (!oldTrip || !oldTrip.legs || (oldTrip.pnr && incoming.pnr && oldTrip.pnr !== incoming.pnr)) return incoming;
  const key = legKey;
  const byKey = new Map(oldTrip.legs.map((l) => [key(l), l]));
  incoming.legs.forEach((n) => {
    const o = byKey.get(key(n)) || {};
    const merged = { ...o };
    Object.entries(n).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== "" && !(Array.isArray(v) && !v.length)) merged[k] = v;
    });
    byKey.set(key(n), merged);
  });
  return { ...oldTrip, ...incoming, bag: incoming.bag || oldTrip.bag, legs: [...byKey.values()] };
}

function describeLayover(lo) {
  if (lo.level === "transfer") return `Airport transfer required: ${lo.airport} → ${lo.onward}`;
  if (lo.level === "unknown") return `Connection time unknown at ${lo.airport}`;
  if (lo.level === "conflict") return `Check times: ${lo.next} departs before you land at ${lo.airport}`;
  const tag = lo.level === "risk" ? "AT RISK: gate closes before you land" : lo.level === "tight" ? "TIGHT" : lo.level === "short" ? "Short" : "Comfortable";
  const bits = [`${lo.estimated ? "~" : ""}${fmtDur(lo.minutes)} at ${lo.airport}`, tag];
  if (lo.terminalChange === true) bits.push("change terminal");
  if (lo.terminalChange === false) bits.push("same terminal");
  if (lo.bagsThrough) bits.push("bags through");
  return bits.join(" · ");
}

/**
 * Short plain-text update for iMessage / WhatsApp.
 * kind "seated": the current flight (not yet landed). kind "landed": the last flight that landed.
 * Times are local to the airport they refer to, and the text says which.
 */
function updateMessage(tl, kind) {
  const legs = tl.legs || [];
  if (!legs.length) return "";
  const t = (ms, tz) => (DISPLAY_TZ ? fmtTime(ms, tz).replace("Z", " UTC") : fmtTime(ms, tz));
  const at = (ms, tz, city) => (DISPLAY_TZ ? t(ms, tz) : `${t(ms, tz)} ${city} time`);
  let i = tl.focus;
  if (kind === "landed") {
    i = -1;
    legs.forEach((l, k) => { if (l.phase === "landed") i = k; });
    if (i < 0) return "Arrival not confirmed.";
    const l = legs[i], n = legs[i + 1];
    let s = `Landed in ${l.toCity} (${l.flight}).`;
    if (n) {
      const gate = n.gateI && !n.gateI.pending ? `, gate ${n.gateI.text}` : "";
      const term = n.termI && n.termI.text !== "-" && !n.termI.hinted ? `, terminal ${n.termI.text}` : "";
      s += ` Next: ${n.flight} to ${n.toCity}, departs ${t(n.dep, n.fromTz)}${term}${gate}.`;
    } else s += " That's the last flight.";
    return s;
  }
  const l = legs[i], n = legs[i + 1];
  const seat = l.seat ? `, seat ${l.seat}` : "";
  const late = l.delayMin >= 5 ? ` (running ${l.delayMin} min late)` : "";
  let s = `Seated on ${l.flight}, ${l.fromCity} to ${l.toCity}${seat}. Departs ${at(l.dep, l.fromTz, l.fromCity)}${late}; lands ${l.arriveEstimated ? "about " : ""}${at(l.arr, l.toTz, l.toCity)}.`;
  if (n) s += ` Then ${n.flight} to ${n.toCity} at ${t(n.dep, n.fromTz)}.`;
  return s;
}

// ───────────────────── document text parser (OCR text -> trip) ─────────────────────
// Input is plain text from on-device OCR (Shortcuts "Extract Text from Image").
// Label-anchored regexes, so column/line order from the OCR engine matters little.
const MON = "JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC";
const MONTHS = MON.split("|");
const CARRIERS = {
  AC: "Air Canada", AI: "Air India", BA: "British Airways", LH: "Lufthansa", UA: "United", DL: "Delta", AA: "American Airlines", EK: "Emirates", QR: "Qatar Airways",
  WS: "WestJet", VS: "Virgin Atlantic", KL: "KLM", AF: "Air France", SQ: "Singapore Airlines", EY: "Etihad", TK: "Turkish Airlines", QF: "Qantas", NH: "ANA", JL: "Japan Airlines",
  CX: "Cathay Pacific", LX: "Swiss", OS: "Austrian", SK: "SAS", AY: "Finnair", IB: "Iberia", AZ: "ITA Airways", WN: "Southwest", B6: "JetBlue", AS: "Alaska", AM: "Aeromexico", "6E": "IndiGo", UK: "Vistara",
};
const SSR = {
  HNML: "Hindu non-vegetarian meal", VGML: "Vegan meal", AVML: "Asian vegetarian meal", VJML: "Vegetarian Jain meal", KSML: "Kosher meal",
  MOML: "Muslim meal", DBML: "Diabetic meal", GFML: "Gluten-free meal", CHML: "Child meal", BBML: "Baby meal", NLML: "Low-lactose meal",
};
const RE_FD = new RegExp(`\\b([A-Z][A-Z0-9]|[0-9][A-Z])\\s?(\\d{1,4})\\s+(?<![0-9])([OQD]?\\d{1,2})(${MON})\\b`);
const RE_BAGLEG = new RegExp(`\\b([A-Z]{3})\\s+([A-Z][A-Z0-9]|[0-9][A-Z])\\s?(\\d{1,4})\\s+[=~_-]?(?<![0-9])([OQD]?\\d{1,2})(${MON})\\s+(\\d{1,2})[:.](\\d{2})\\b`, "g");
const NAME_NO = /\b(AIR|CANADA|ECO|ECONOMY|PREMIUM|BUSINESS|STANDARD|BASIC|FLEX|BOARDING|PASS|CARTE|FLIGHT|VOL|DATE|GATE|PORTE|SEAT|PLACE|CABIN|CABINE|ZONE|FREQUENT|FLYER|DEPARTURE|TIME|FROM|DESTINATION|REMARKS|OBSERVATIONS|OPER|EXPRESS|STAR|ALLIANCE|MEMBER|HEURE|ETKT|AEROPLAN|MEMBRE)\b/;

const titleCase = (s) => s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
const hhmm = (h, m) => `${String(h).padStart(2, "0")}:${m}`;

/** DDMMM -> YYYY-MM-DD, choosing the year closest to `today`. */
function inferDate(dd, mon, today) {
  const t = today ? Date.parse(today) : Date.now();
  const y0 = new Date(t).getUTCFullYear();
  let best = null;
  [y0 - 1, y0, y0 + 1].forEach((y) => {
    const d = Date.UTC(y, MONTHS.indexOf(mon), +dd);
    if (best === null || Math.abs(d - t) < Math.abs(best - t)) best = d;
  });
  return new Date(best).toISOString().slice(0, 10);
}

function utcToLocalIso(ms, tz) {
  const p = {};
  new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
    .formatToParts(new Date(ms)).forEach((x) => (p[x.type] = x.value));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** Rough gate-to-gate minutes from great-circle distance. Good to ~15 min, always flagged as an estimate. */
function blockMinutes(from, to) {
  const a = AIRPORTS[from], b = AIRPORTS[to];
  if (!a || !b || !a.ll || !b.ll) return null;
  const rad = Math.PI / 180;
  const dLat = (b.ll[0] - a.ll[0]) * rad, dLon = (b.ll[1] - a.ll[1]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.ll[0] * rad) * Math.cos(b.ll[0] * rad) * Math.sin(dLon / 2) ** 2;
  const km = 2 * 6371 * Math.asin(Math.sqrt(h));
  return Math.round(25 + (km / (km < 1000 ? 550 : 850)) * 60);
}

function estimateArrival(leg) {
  if (leg.arrive || leg.durationMin > 0 || !leg.from || !leg.to || !leg.date || !leg.depart) return;
  const m = blockMinutes(leg.from, leg.to);
  const ftz = leg.fromTz || (AIRPORTS[leg.from] || {}).tz, ttz = leg.toTz || (AIRPORTS[leg.to] || {}).tz;
  if (m == null || !ftz || !ttz) return;
  const dep = localToUtc(`${leg.date}T${leg.depart}`, ftz);
  if (dep == null || !Number.isFinite(tzOffsetMin(dep, ttz))) return;
  leg.arrive = utcToLocalIso(dep + m * 60000, ttz);
  leg.arriveEstimated = true;
}

/** What a leg still needs before it can be shown correctly. */
function legNeeds(l) {
  const n = ["from", "to", "date", "depart"].filter((f) => !l[f]);
  if (l.date && l.depart && !n.includes("date") && !isValidLocal(`${l.date}T${l.depart}`)) n.push("date");
  if (l.from && !AIRPORTS[l.from] && !l.fromTz) n.push("fromTz");
  if (l.to && !AIRPORTS[l.to] && !l.toTz) n.push("toTz");
  if (l.fromTz && !Number.isFinite(tzOffsetMin(Date.now(), l.fromTz))) n.push("fromTz");
  if (l.toTz && !Number.isFinite(tzOffsetMin(Date.now(), l.toTz))) n.push("toTz");
  if (!n.length && schedDepUtc(l) == null) n.push("depart");
  return n;
}
const tripNeeds = (trip) => (trip.legs || []).flatMap((l) => legNeeds(l).map((field) => ({ flight: l.flight, field })));
function finalizeTrip(trip) { (trip.legs || []).forEach(estimateArrival); return trip; }

function findName(t) {
  for (const line of t.split(/\n/)) {
    const s = line.trim();
    if (/^[A-Z][A-Z'-]+(?: [A-Z][A-Z'-]+){1,3}$/.test(s) && !NAME_NO.test(s) && !s.split(" ").some((w) => AIRPORTS[w])) return s;
  }
  return null;
}
const longer = (a, b) => (!a ? b : !b ? a : b.startsWith(a) && b.length > a.length ? b : a);

const STOP3 = new Set(["AIR", "THE", "FOR", "ECO", "PAX", "PNR", "FLT", "VOL", "DAY", "AND", "NEW", "MRS", "MSS", "MIN", "VIP", "TSA", "SEQ", "BAG", "GMT", "ETA", "DEP", "ARR", "VIA", "OPS", "TOO", "USA", "VON", "DER", "DIE", "UND", "AVL", "SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT", ...MONTHS]);
const RE_DATE_A = new RegExp(`(?<![0-9])([OQD]?\\d{1,2})\\s?(${MON})\\b(?:\\s?(20\\d{2})\\b|(\\d{2})\\b)?`);
const RE_DATE_B = new RegExp(`\\b(${MON})[A-Z]*\\.?\\s+(\\d{1,2})\\b`);
const RE_CARRIER_FLIGHT = new RegExp(`\\b(AL|${Object.keys(CARRIERS).join("|")})\\s?(\\d{1,4})\\b`);
const to24 = (h, m, ap) => hhmm(((+h % 12) + (ap === "PM" ? 12 : 0)) % 24, m);
/** OCR sometimes misreads one letter of a month ("PEC"). Fix it only when exactly one month is one letter away. */
function fixMonths(text) {
  return text.replace(/(?<![0-9])([OQD]?\d{1,2})\s?([A-Z]{3})\b/g, (m, day, tok) => {
    if (MONTHS.includes(tok)) return m;
    const near = MONTHS.filter((mo) => [...mo].filter((c, i) => c !== tok[i]).length === 1);
    return near.length === 1 ? day + near[0] : m;
  });
}
const zeroFix = (s) => s.replace(/[OQD]/g, "0");
const fixCarrier = (c) => (c === "AL" ? "AI" : c); // OCR reads Air India's "AI" as "Al"

function dateFrom(day, mon, year, today) {
  if (!year) return inferDate(day, mon, today);
  const y = String(year).length === 2 ? 2000 + +year : +year;
  return `${y}-${String(MONTHS.indexOf(mon) + 1).padStart(2, "0")}-${String(+day).padStart(2, "0")}`;
}

/**
 * Fields are recognised by shape first (gate B36, seat 23A, times, dates), labels second.
 * That survives column layouts ("labels, then a row of values") and dropped or garbled labels.
 */
function parseBoardingPass(raw, today) {
  let t = fixMonths(raw.toUpperCase().replace(/[|_]/g, " ").replace(/¢/g, "C"));
  t = t.replace(/\b(\d{1,2})\s?[:.]\s?(\d{2})\s?(AM|PM)\b/g, (_, h, m, ap) => to24(h, m, ap)); // 12-hour clocks -> 24-hour
  const spans = []; // text we must not mistake for gate/terminal numbers
  const mark = (m) => m && spans.push([m.index, m.index + m[0].length]);
  let flight = null, date = null, routeAt = -1;
  const fd = t.match(RE_FD);
  if (fd) {
    flight = fixCarrier(fd[1]) + String(+fd[2]);
    date = inferDate(zeroFix(fd[3]), fd[4], today);
    routeAt = fd.index + fd[0].length;
    mark(fd);
  } else {
    const dm = t.match(RE_DATE_A);
    const dm2 = dm ? null : t.match(RE_DATE_B);
    if (dm) { date = dateFrom(zeroFix(dm[1]), dm[2], dm[3] || dm[4], today); mark(dm); }
    else if (dm2) { date = dateFrom(dm2[2], dm2[1], null, today); mark(dm2); }
    const f = t.match(/(?:FLIGHT|FLT|VOL|FLUG)\W{0,14}([A-Z][A-Z0-9]|[0-9][A-Z])\s?(\d{1,4})\b/) || t.match(RE_CARRIER_FLIGHT);
    if (f) { flight = fixCarrier(f[1]) + String(+f[2]); mark(f); }
  }
  if (!flight) return null;
  const leg = { flight, date };

  // Route: "DTW DETROIT YYZ TORONTO" after the date, else the first two airport-shaped codes.
  const route = routeAt >= 0 ? t.slice(routeAt).match(/^\s*([A-Z]{3})\s+([A-Z][A-Z .'-]*?)\s+(?:DESTINATION\s+)?([A-Z]{3})\s+([A-Z][A-Z .'-]*)/) : null;
  if (route && !STOP3.has(route[1]) && !STOP3.has(route[3])) {
    leg.from = route[1]; leg.to = route[3];
    if (!AIRPORTS[route[1]]) leg.fromCity = titleCase(route[2].trim());
    if (!AIRPORTS[route[3]]) leg.toCity = titleCase(route[4].split(/\s{2,}|\n/)[0].trim());
  } else {
    const codes = [...new Set((t.match(/\b[A-Z]{3}\b/g) || []).filter((c) => !STOP3.has(c) && !CARRIERS[c]))];
    const known = codes.filter((c) => AIRPORTS[c]);
    const pick = known.length >= 2 ? known : codes;
    if (pick.length >= 2) { leg.from = pick[0]; leg.to = pick[1]; }
  }

  // Times
  const TIME = "(\\d{1,2})\\s?[:.]\\s?(\\d{2})";
  const tm = (label) => { const x = t.match(new RegExp(`${label}[^0-9]{0,90}?${TIME}`)); return x ? hhmm(x[1], x[2]) : null; };
  leg.boarding = tm("[BJ]OARD\\w*(?:\\s*TIME)?");
  leg.depart = tm("DEPARTURE\\s*TIME") || tm("DEP\\w*\\.?(?:\\s*TIME)?");
  if (leg.boarding && leg.boarding === leg.depart) leg.boarding = leg.depart = null; // both labels grabbed the same value
  const row = t.match(new RegExp(`\\b${TIME}\\s+([A-Z]{1,2}\\d{1,3}|\\d{1,3}[A-Z]?|[A-Z])\\s+(\\d{1,3}[A-K])\\b`));
  if (!leg.boarding && row) leg.boarding = hhmm(row[1], row[2]);
  if (!leg.depart || !leg.boarding) {
    const all = [...new Set([...t.matchAll(new RegExp(`\\b${TIME}\\b`, "g"))].map((x) => hhmm(x[1], x[2])))];
    const sorted = all.slice().sort();
    if (!leg.depart && sorted.length) leg.depart = sorted[sorted.length - 1];
    if (!leg.boarding) leg.boarding = sorted.filter((x) => x < (leg.depart || "99:99")).pop() || null;
  }

  // Seat: labelled, else the most repeated seat-shaped token.
  const seatTokens = t.match(/\b\d{1,2}[A-K]\b/g) || [];
  const topSeat = [...new Set(seatTokens)].sort((a, b) => seatTokens.filter((x) => x === b).length - seatTokens.filter((x) => x === a).length)[0];
  const seatL = t.match(/SEAT\s*(?:\/?\s*PLACE)?\s*:?\s*(\d{1,3}[A-K])\b/);
  leg.seat = seatL ? seatL[1] : (row ? row[4] : null) || topSeat || null;

  // Gate: labelled, value row, letter+digits shape, token after the boarding time, then a lone number.
  const gateL = [...t.matchAll(/GATE\s*(?:\/?\s*PORTE)?\s*:?\s*([A-Z]{0,2}\d{1,3}[A-Z]?|[A-Z])\b/g)].map((x) => x[1]).find((g) => g !== leg.seat);
  let gate = gateL || (row ? row[3] : null);
  if (!gate) {
    const shaped = [...t.matchAll(/\b([A-Z]\d{1,3})\b/g)].map((x) => x[1]).filter((g) => !/^T\d$/.test(g));
    gate = shaped[0] || null;
  }
  if (!gate && leg.boarding) {
    const at = t.search(new RegExp(TIME));
    const after = at >= 0 ? t.slice(at).match(new RegExp(`${TIME}[^0-9A-Z]*(?:[A-Z]{3,}\\s+)?([A-Z]{1,2}\\d{1,3}[A-Z]?)\\b`)) : null;
    if (after) gate = after[3];
  }
  [RE_DATE_A, RE_DATE_B].forEach((re) => mark(t.match(re)));
  const nums = [...t.matchAll(/(?<![A-Z0-9:.\/'-])(\d{1,3})(?![A-Z0-9:.\/]|\s*(?:MIN|MINUTE|KG|LB))/g)]
    .filter((x) => !spans.some(([a, b]) => x.index >= a && x.index < b))
    .filter((x) => !/(?:ZONE|GROUP|SEQ|COUPON)[ :\t]*$/.test(t.slice(Math.max(0, x.index - 12), x.index)))
    .map((x) => x[1]);
  const termL = t.match(/TERMINAL\s*:?\s*([A-Z0-9]{1,2})\b/);
  let terminal = termL && !/^(GA|SE|BO)/.test(termL[1]) && !CARRIERS[termL[1]] ? termL[1] : null;
  const hasT = /TERMINAL/.test(t), hasG = /GATE/.test(t);
  let rest = nums.slice();
  if (!terminal && hasT && gate && rest.length) terminal = rest.shift();
  else if (!terminal && hasT && !gate && rest.length >= 2 && t.indexOf("TERMINAL") < t.indexOf("GATE")) terminal = rest.shift();
  if (/GROUP|ZONE/.test(t) && rest.length >= 2 && rest.some((x) => x.length >= 2)) rest = rest.filter((x) => x.length >= 2); // a lone digit is probably the group
  if (!gate && rest.length && (hasG || rest.length === 1)) gate = rest[0]; // without a Gate label, only a single leftover number is trusted
  // "1 C12 24B ...": a lone digit read as the gate while a gate-shaped token exists is really the terminal.
  const shapedGate = [...t.matchAll(/\b([A-Z]\d{1,3})\b/g)].map((x) => x[1]).filter((g) => !/^T\d$/.test(g))[0];
  if (gate && /^\d{1,2}$/.test(gate) && shapedGate && hasT) { terminal = terminal || gate; gate = shapedGate; }
  leg.gate = gate;
  leg.terminal = terminal;

  const zone = t.match(/(?:ZONE|GROUP)\s*:?\s*(\d)\b/);
  leg.zone = zone ? zone[1] : null;
  const fare = t.match(/^\s*((?:ECO|ECONOMY|PREMIUM|BUSINESS|SIGNATURE|COMFORT|FIRST)[A-Z ]*)$/m);
  leg.cabin = fare ? titleCase(fare[1].trim()) : null;
  const oper = t.match(/OPER\s*BY\s*\/?\s*EXPL\s*PAR\s*:\s*([^\n]+)/);
  leg.airline = oper ? titleCase(oper[1].trim()) : CARRIERS[flight.slice(0, 2)] || null;
  const notes = [];
  const rem = t.match(/REMARKS\s*\/?\s*OBSERVATIONS?\s*([A-Z0-9 ]+)/);
  (rem ? rem[1].split(/\s+/) : []).filter((c) => SSR[c]).forEach((c) => notes.push(`${SSR[c]} (${c})`));
  leg.notes = notes;
  const ticket = t.match(/ETKT\s*(\d{13})/) || t.match(/\b(\d{13})\b/);
  const ff = t.match(/AERO[A-Z]{2,4}N|MILES\s*&\s*MORE|FLYING RETURNS|EXECUTIVE CLUB/);
  return { leg, passenger: findName(t), ticket: ticket ? ticket[1] : null, frequentFlyer: ff ? (/^AERO/.test(ff[0]) ? "Aeroplan" : titleCase(ff[0])) : null };
}

function parseBagTag(raw, today) {
  const t = fixMonths(raw.toUpperCase().replace(/_/g, " "));
  const ms = [...t.matchAll(RE_BAGLEG)];
  if (!ms.length || /ETKT|BOARDING\s*TIME|PORTE/.test(t)) return null;
  const chrono = ms.slice().reverse(); // tags list the final destination first
  const legs = chrono.map((x, i) => ({
    flight: fixCarrier(x[2]) + String(+x[3]), date: inferDate(zeroFix(x[4]), x[5], today), to: x[1], from: i ? chrono[i - 1][1] : null, depart: hhmm(x[6], x[7]),
  }));
  const pnr = t.match(/\b([A-Z0-9]{6})\s+\d+\s*\/\s*(?:KG|LB)\b/);
  const num = t.match(/\b(\d)\s?(\d{3})\s+([A-Z]{2})\s+(\d{6})\b/);
  const cnt = t.match(/\b(\d+)\s*\/\s*(?:KG|LB)\b/);
  return {
    legs, passenger: findName(t), pnr: pnr && /[A-Z]/.test(pnr[1]) ? pnr[1] : null,
    bag: { tag: num ? `${num[1]}${num[2]} ${num[3]} ${num[4]}` : null, to: ms[0][1], count: cnt ? +cnt[1] : 1 },
  };
}

/** Split one OCR block holding several boarding passes (e.g. two passes in one photo). */
function splitPasses(text) {
  const lines = text.split(/\n/);
  const etkt = [];
  lines.forEach((ln, i) => { if (/\bETKT\b/i.test(ln)) etkt.push(i); });
  let anchors = etkt, back = 2; // name + fare lines sit just above ETKT
  if (etkt.length < 2) {
    anchors = [];
    lines.forEach((ln, i) => { if (RE_FD.test(ln.toUpperCase())) anchors.push(i); });
    back = 3;
  }
  if (anchors.length < 2) return [text];
  const cuts = anchors.map((a, k) => (k === 0 ? 0 : Math.max(anchors[k - 1] + 1, a - back)));
  return cuts.map((c, k) => lines.slice(c, k + 1 < cuts.length ? cuts[k + 1] : lines.length).join("\n"));
}

function upsertLeg(legs, n, issues) {
  const o = legs.find((l) => l.flight === n.flight && l.date === n.date);
  if (!o) { legs.push(n); return; }
  Object.entries(n).forEach(([k, v]) => {
    if (v === null || v === undefined || v === "" || (Array.isArray(v) && !v.length)) return;
    if (o[k] === null || o[k] === undefined || o[k] === "" || (Array.isArray(o[k]) && !o[k].length)) o[k] = v;
    else if (["from", "to", "depart"].includes(k) && o[k] !== v) issues.push(`${n.flight}: ${k} differs between documents (${o[k]} vs ${v})`);
  });
}

/**
 * Parse OCR text (one or many documents, separated by a line of ---) into a trip.
 * Returns { trip, docs, issues, needs }. `needs` are blocking gaps; `issues` are warnings.
 */
function parseDocumentText(text, opts = {}) {
  const today = opts.today;
  const trip = { version: 1, legs: [] };
  const docs = [], issues = [];
  String(text).split(/\n\s*(?:-{3,}|={3,})\s*\n|\f/).map((s) => s.trim()).filter(Boolean).forEach((chunk) => {
    const bag = parseBagTag(chunk, today);
    if (bag) {
      docs.push("bag tag");
      bag.legs.forEach((l) => upsertLeg(trip.legs, l, issues));
      trip.passenger = longer(trip.passenger, bag.passenger);
      trip.pnr = trip.pnr || bag.pnr;
      trip.bag = bag.bag;
      return;
    }
    splitPasses(chunk).forEach((seg) => {
      const p = parseBoardingPass(seg, today);
      if (!p) { issues.push("Some text was not recognised as a boarding pass or bag tag"); return; }
      docs.push("boarding pass");
      upsertLeg(trip.legs, p.leg, issues);
      trip.passenger = longer(trip.passenger, p.passenger);
      trip.ticket = trip.ticket || p.ticket;
      trip.frequentFlyer = trip.frequentFlyer || p.frequentFlyer;
    });
  });
  // A bag tag chains legs, so a missing origin is the previous leg's destination.
  trip.legs.sort((a, b) => `${a.date}${a.depart}`.localeCompare(`${b.date}${b.depart}`));
  trip.legs.forEach((l, i) => { if (!l.from && i > 0 && trip.legs[i - 1].to) l.from = trip.legs[i - 1].to; });
  Object.keys(trip).forEach((k) => (trip[k] == null || trip[k] === "") && delete trip[k]);
  finalizeTrip(trip);
  trip.legs.forEach((l) => { if (l.boarding !== undefined && !l.gate) issues.push(`${l.flight}: no gate found`); if (l.boarding !== undefined && !l.seat) issues.push(`${l.flight}: no seat found`); if (l.boarding === null) issues.push(`${l.flight}: no boarding time found`); });
  return { trip, docs, issues, needs: tripNeeds(trip) };
}

/** Fill only the holes in `base` from `extra` (e.g. a Claude result). Never overrides what the parser found. */
function fillGaps(base, extra, opts = {}) {
  const addLegs = opts.addLegs !== false; // false: only fill fields of flights the parser already found
  const out = JSON.parse(JSON.stringify(base));
  const empty = (v) => v === null || v === undefined || v === "" || (Array.isArray(v) && !v.length);
  Object.entries(extra || {}).forEach(([k, v]) => { if (k !== "legs" && empty(out[k]) && !empty(v)) out[k] = v; });
  ((extra && extra.legs) || []).forEach((n) => {
    const o = out.legs.find((l) => l.flight === n.flight && l.date === n.date);
    if (!o) { if (addLegs) out.legs.push(n); return; }
    Object.entries(n).forEach(([k, v]) => { if (empty(o[k]) && !empty(v)) o[k] = v; });
  });
  return finalizeTrip(out);
}

// ──────────────── everything below needs the Scriptable runtime ────────────────
// (tools/load-logic.js evaluates only the part above this line under Node.)
{
  // ───────────────────────────── storage ─────────────────────────────
  const fm = FileManager.local();
  const tripPath = fm.joinPath(fm.documentsDirectory(), TRIP_FILE);
  const loadTrip = () => (fm.fileExists(tripPath) ? JSON.parse(fm.readString(tripPath)) : null);
  const saveTrip = (t) => fm.writeString(tripPath, JSON.stringify(t, null, 2));
  const livePath = fm.joinPath(fm.documentsDirectory(), LIVE_FILE);
  const loadLive = () => { try { return fm.fileExists(livePath) ? JSON.parse(fm.readString(livePath)) : {}; } catch (e) { return {}; } };
  const saveLive = (o) => fm.writeString(livePath, JSON.stringify(o));
  // Settings (display options). { utc: true } shows every time in UTC.
  const settingsPath = fm.joinPath(fm.documentsDirectory(), "flight-companion-settings.json");
  const loadSettings = () => { try { return fm.fileExists(settingsPath) ? JSON.parse(fm.readString(settingsPath)) : {}; } catch (e) { return {}; } };
  const saveSettings = (o) => fm.writeString(settingsPath, JSON.stringify(o));
  setDisplayTz(loadSettings().utc ? "UTC" : null);
  // People to message. Stays on this phone (Documents folder), never in the repo.
  const peoplePath = fm.joinPath(fm.documentsDirectory(), PEOPLE_FILE);
  const loadPeople = () => { try { return fm.fileExists(peoplePath) ? JSON.parse(fm.readString(peoplePath)) : []; } catch (e) { return []; } };
  const savePeople = (p) => fm.writeString(peoplePath, JSON.stringify(p));

  /**
   * Pull live gate/terminal/delay for the current and next leg from FlightAware AeroAPI.
   * Throttled per leg; `force` skips the throttle. Never throws: errors land in live.__meta.
   */
  async function refreshLive(force = false) {
    const key = Keychain.contains(AERO_KEY_NAME) ? Keychain.get(AERO_KEY_NAME) : null;
    const trip = loadTrip();
    if (!key || !trip) return { ok: false, reason: key ? "No trip loaded" : "No live-status key set" };
    const live = loadLive();
    const now = Date.now();
    const tl = buildTimeline(trip, now, live);
    const targets = tl.legs.slice(tl.focus, tl.focus + 2).filter((l) => l.phase !== "landed" && l.schedDep != null && now > schedDepUtc(l) - 30 * 3600e3);
    let calls = 0;
    live.__meta = live.__meta || {};
    for (const l of targets) {
      const k = legKey(l);
      if (!force && live[k] && now - live[k].fetchedAt < LIVE_MIN_INTERVAL_MIN * 60000) continue;
      try {
        const d = schedDepUtc(l);
        const q = (t) => encodeURIComponent(new Date(t).toISOString().replace(/\.\d+Z$/, "Z"));
        const req = new Request(`https://aeroapi.flightaware.com/aeroapi/flights/${encodeURIComponent(l.flight)}?start=${q(d - 6 * 3600e3)}&end=${q(d + 6 * 3600e3)}`);
        req.headers = { "x-apikey": key, Accept: "application/json" };
        const json = await req.loadJSON();
        const status = req.response && req.response.statusCode;
        if (status !== 200) throw new Error(status === 401 ? "Live key rejected (401)" : status === 429 ? "Live API rate limit (429)" : `Live API error ${status}`);
        const f = pickFlight(json, l);
        live[k] = f ? toLiveEntry(f, now) : { fetchedAt: now, noMatch: true };
        calls++;
        live.__meta.lastOk = now;
        delete live.__meta.lastError;
      } catch (e) {
        live.__meta.lastError = String(e.message || e);
        live.__meta.lastErrorAt = now;
      }
    }
    saveLive(live);
    return { ok: !live.__meta.lastError, calls, reason: live.__meta.lastError };
  }

  // ───────────────────────────── theme ─────────────────────────────
  // Apple-style: system colours that follow light/dark, SF type, SF Symbols.
  // Colour only carries meaning: blue = the thing to watch, orange = needs attention,
  // red = problem, green = boarding/live. Everything else is greyscale.
  const dyn = (l, d) => Color.dynamic(new Color(l), new Color(d));
  const C = {
    bg: dyn("#FFFFFF", "#1C1C1E"),
    label: dyn("#000000", "#FFFFFF"),
    label2: Color.dynamic(new Color("#3C3C43", 0.6), new Color("#EBEBF5", 0.6)),
    label3: Color.dynamic(new Color("#3C3C43", 0.3), new Color("#EBEBF5", 0.3)),
    sep: Color.dynamic(new Color("#3C3C43", 0.2), new Color("#EBEBF5", 0.2)),
    blue: dyn("#007AFF", "#0A84FF"),
    green: dyn("#34C759", "#30D158"),
    orange: dyn("#FF9500", "#FF9F0A"),
    red: dyn("#FF3B30", "#FF453A"),
  };
  const F = {
    rounded: (s) => Font.boldRoundedSystemFont(s),
    bold: (s) => Font.boldSystemFont(s),
    semi: (s) => Font.semiboldSystemFont(s),
    med: (s) => Font.mediumSystemFont(s),
    reg: (s) => Font.systemFont(s),
  };
  const LEVEL_COLOR = { conflict: C.red, risk: C.red, tight: C.red, short: C.orange, ok: C.label2 };

  function T(parent, s, font, color = C.label, opts = {}) {
    const t = parent.addText(String(s));
    t.font = font;
    t.textColor = color;
    t.lineLimit = opts.lines || 1;
    t.minimumScaleFactor = opts.scale || 0.7;
    if (opts.right) t.rightAlignText();
    return t;
  }
  function sym(parent, name, size, color) {
    const s = SFSymbol.named(name);
    if (!s) return null;
    s.applyFont(Font.systemFont(size));
    const im = parent.addImage(s.image);
    im.imageSize = new Size(size, size);
    im.tintColor = color;
    return im;
  }
  const fmtLocal = (ms) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const gateText = (l) => (l.gateI.text === "TBD" ? "–" : l.gateI.text);
  const gateColor = (l) => (l.gateI.text === "TBD" ? C.label3 : l.gateI.pending ? C.orange : C.label);
  const gateLabel = (l) => (l.gateI.text === "TBD" ? "Gate TBA" : `Gate ${l.gateI.text}`);
  const gateNote = (l) => (l.gateI.text === "TBD" ? "Not assigned yet" : l.gateI.pending ? "Pier only, gate TBA" : null);
  const detailLine = (l) => [l.termI.text !== "-" ? `Terminal ${l.termI.hinted ? "~" : ""}${l.termI.text}` : null, l.seat ? `Seat ${l.seat}` : null].filter(Boolean).join(" · ");

  /** The single exception worth a colour, or null when all is normal. */
  const warnings = { timeUnknown: "Departure time unknown", arrivalUnknown: "Arrival time unknown", arrivalUnconfirmed: "Arrival not confirmed" };
  function statusNote(l) {
    if (warnings[l.phase]) return [warnings[l.phase], C.orange];
    if (l.phase === "cancelled") return ["Cancelled", C.red];
    if (l.phase === "closed") return l.manual && l.manual.state === "doors" ? ["Doors closed", C.orange] : l.dep <= Date.now() ? ["On the ground", C.orange] : ["Gate closing", C.red];
    if (l.phase === "boarding") return ["Boarding", C.green];
    if (l.phase === "inflight") return l.unconfirmed ? ["Not confirmed", C.orange] : ["In flight", C.blue];
    if (l.delayMin >= 5 && l.phase === "upcoming") return [`Delayed ${l.delayMin} min`, C.orange];
    return null;
  }
  function statusText(l) {
    const n = statusNote(l);
    if (n) return n;
    if (l.phase === "landed") return ["Landed", C.label3];
    return [l.live ? "On time" : "Scheduled", C.label2];
  }

  /** What matters right now: a leg, a label, and the moment it counts down to. */
  function hero(tl, now) {
    const l = tl.legs[tl.focus];
    if (!l) return { none: true, summary: "No trip loaded" };
    const prev = tl.legs[tl.focus - 1];
    const eyebrow = prev && prev.phase === "landed" ? `${prev.toCity} connection` : l.flight;
    const base = { leg: l, eyebrow };
    if (warnings[l.phase]) return { ...base, label: "Check flight", ms: null, summary: warnings[l.phase] };
    if (l.phase === "cancelled") return { ...base, label: "Cancelled", ms: null, summary: "Cancelled. See the airline now" };
    if (l.phase === "inflight") return { ...base, label: l.arriveEstimated ? "Estimated arrival in" : "Lands in", ms: l.arr, summary: `${l.arriveEstimated ? "Estimated arrival" : "Lands"} ${fmtTime(l.arr, l.toTz)} in ${l.toCity}` };
    if (l.phase === "closed" && l.dep <= now) return { ...base, label: "Waiting to depart", ms: null, summary: `On the ground · was due ${fmtTime(l.dep, l.fromTz)}` };
    if (l.phase === "closed") return { ...base, label: "Departs in", ms: l.dep, summary: "Gate closing" };
    if (l.phase === "boarding") return { ...base, label: "Gate closes in", ms: l.gateClose, summary: `Boarding now · Gate ${l.gateI.text}` };
    if (l.phase === "landed") return { ...base, label: "Trip complete", ms: null, summary: "Trip complete" };
    return l.boardingKnown
      ? { ...base, label: "Boards in", ms: l.brd, summary: `Boards ${fmtTime(l.brd, l.fromTz)} · Gate ${l.gateI.text}` }
      : { ...base, label: "Departs in", ms: l.dep, summary: `Departs ${fmtTime(l.dep, l.fromTz)}` };
  }

  /** One short line for the gap between two flights. */
  function layoverShort(lo) {
    if (lo.minutes == null) return [describeLayover(lo), C.orange];
    let text = `${lo.estimated ? "~" : ""}${fmtDur(lo.minutes)} in ${lo.city}`;
    let color = LEVEL_COLOR[lo.level];
    if (lo.level === "conflict") text = `Check times · ${lo.next} departs before you land`;
    else if (lo.level === "risk") text = `At risk · ${text}`;
    else if (lo.level === "tight") text = `Tight · ${text}`;
    if (lo.terminalChange === true) { text += " · change terminal"; if (lo.level === "ok") color = C.orange; }
    return [text, color];
  }

  /** Layover as separate columns: duration | place | the one warning worth showing (or none). */
  function layoverParts(lo, showEst) {
    if (lo.minutes == null) return { dur: "–", where: lo.airport, tag: lo.level === "transfer" ? "Transfer to " + lo.onward : "Time unknown", tagColor: C.orange, durColor: C.label };
    let tag = null, tagColor = C.orange;
    if (lo.level === "conflict") { tag = "Check times"; tagColor = C.red; }
    else if (lo.level === "risk") { tag = "At risk"; tagColor = C.red; }
    else if (lo.level === "tight") { tag = "Tight"; tagColor = C.red; }
    else if (lo.terminalChange === true) tag = "Change terminal";
    else if (lo.level === "short") tag = "Short";
    const durColor = lo.level === "conflict" || lo.level === "risk" || lo.level === "tight" ? C.red : lo.level === "short" ? C.orange : C.label;
    return { dur: lo.minutes < 0 ? "–" : fmtDur(lo.minutes), where: `${lo.city}${lo.estimated && showEst ? " · est." : ""}`, tag, tagColor, durColor };
  }

  // ───────────────────────────── widgets ─────────────────────────────
  // The widget's colour field is the flight's state: calm dark, boarding green, in-flight blue,
  // delayed orange, at-risk/cancelled pink-red. Same idea as a gallery card, but the colour is data.
  const white = (a = 1) => new Color("#FFFFFF", a);
  const GRADIENTS = { boarding: ["#17794A", "#2FAE6B"], inflight: ["#1F4FD8", "#4C8DF6"], delayed: ["#E8702A", "#F2A23B"], alert: ["#D6306C", "#A81E5C"] };

  function toneOf(tl) {
    const l = tl.legs[tl.focus];
    let name = "calm";
    if (l) {
      const atRisk = tl.legs.some((x) => x.layover && (x.layover.level === "risk" || x.layover.level === "conflict") && x.phase !== "landed" && x.phase !== "cancelled");
      if (l.phase === "cancelled" || l.phase === "closed" || atRisk) name = "alert";
      else if (l.phase === "boarding") name = "boarding";
      else if (l.phase === "inflight") name = "inflight";
      else if (l.delayMin >= 5 && l.phase === "upcoming") name = "delayed";
    }
    if (name === "calm") {
      return { name, colored: false, bg: C.bg, card: dyn("#F2F2F7", "#2C2C2E"), fg: C.label, fg2: C.label2, fg3: C.label3, accent: C.blue, pill: C.sep,
        bar: { track: new Color("#8E8E93", 0.3), done: new Color("#8E8E93", 0.9), live: new Color("#0A84FF") } };
    }
    const g = GRADIENTS[name];
    return { name, colored: true, bg: g.map((h) => new Color(h)), card: new Color(g[0]), fg: white(), fg2: white(0.8), fg3: white(0.55), accent: white(), pill: white(0.22),
      bar: { track: white(0.3), done: white(0.95), live: white() } };
  }
  const CALM = () => toneOf({ legs: [], focus: 0 });
  const gateColorT = (l, t) => (t.colored ? t.fg : gateColor(l));
  const noteColor = (n, t) => (t.colored ? t.fg : n[1]);

  function baseWidget(t, pad = 16) {
    const w = new ListWidget();
    if (Array.isArray(t.bg)) {
      const g = new LinearGradient();
      g.colors = t.bg;
      g.locations = [0, 1];
      g.startPoint = new Point(0, 0);
      g.endPoint = new Point(1, 1);
      w.backgroundGradient = g;
    } else w.backgroundColor = t.bg;
    w.setPadding(pad, pad, pad, pad);
    w.url = URLScheme.forRunningScript();
    return w;
  }
  function countdown(parent, ms, size, color = C.blue) {
    // Live timer only inside the last hour (m:ss). Further out, a timer renders
    // as an ambiguous, clippable H:MM:SS — show plain "12h 33m" instead.
    const mins = (ms - Date.now()) / 60000;
    let d;
    if (mins >= 60) d = parent.addText(fmtDur(mins));
    else {
      d = parent.addDate(new Date(ms));
      d.applyTimerStyle();
    }
    d.font = F.rounded(size);
    d.textColor = color;
    d.leftAlignText();
    d.minimumScaleFactor = 0.7;
    return d;
  }
  function empty(w) {
    T(w, "No trip yet", F.semi(15));
    T(w, "Open Flight Companion in Scriptable to add one.", F.reg(12), C.label2, { lines: 3 });
    return w;
  }
  function footer(parent, tl) {
    const r = parent.addStack();
    r.centerAlignContent();
    const l = tl.legs[tl.focus];
    const err = tl.meta && tl.meta.lastError;
    if (err) T(r, `Live update failed · ${err}`, F.reg(10), C.orange);
    else if (l && l.live) { T(r, "● ", F.reg(8), C.green); T(r, `Live · updated ${fmtLocal(l.liveAt)}`, F.reg(10), C.label2); }
    else T(r, "Manual · no live data", F.reg(10), C.label3);
    if (DISPLAY_TZ) T(r, " · UTC", F.semi(10), C.label2);
    r.addSpacer();
    if (l && l.phase !== "cancelled") {
      // Tapping these opens the app straight to "Update status" / "Send an update" (a widget can't act by itself).
      const u = URLScheme.forRunningScript();
      const link = (text, param) => { const x = T(r, text, F.semi(10), C.blue); x.url = `${u}${u.includes("?") ? "&" : "?"}${param}=1`; r.addSpacer(10); };
      link("Status ›", "status");
      link("Send ›", "share");
    }
    T(r, VERSION, F.reg(9), C.label3);
  }

  function pill(parent, text, t, color) {
    const s = parent.addStack();
    s.backgroundColor = t.pill;
    s.cornerRadius = 9;
    s.setPadding(2, 8, 2, 8);
    T(s, text, F.semi(11), t.colored ? t.fg : color);
  }

  /** Symbol + accent label on the left, status pill (or "2 / 3") on the right. */
  function eyebrowRow(parent, t, h, tl, withCount) {
    const r = parent.addStack();
    r.centerAlignContent();
    sym(r, h.eyebrow !== h.leg.flight ? "figure.walk" : "airplane", 13, t.accent);
    r.addSpacer(5);
    T(r, h.eyebrow, F.semi(13), t.accent);
    r.addSpacer();
    const n = statusNote(h.leg);
    if (n) pill(r, n[0], t, n[1]);
    else if (withCount) T(r, `${tl.focus + 1} / ${tl.legs.length}`, F.med(12), t.fg2);
    return r;
  }

  /** One segment per leg: done = solid, in flight = partly filled, next = small stub. */
  function stepBar(parent, tl, t, now) {
    const W = 600, H = 10, gap = 12, n = tl.legs.length, w = (W - gap * (n - 1)) / n;
    const dc = new DrawContext();
    dc.size = new Size(W, H);
    dc.opaque = false;
    dc.respectScreenScale = true;
    const seg = (x, wd, color) => {
      const p = new Path();
      p.addRoundedRect(new Rect(x, 0, Math.max(wd, H), H), H / 2, H / 2);
      dc.addPath(p);
      dc.setFillColor(color);
      dc.fillPath();
    };
    tl.legs.forEach((l, i) => {
      const x = i * (w + gap);
      seg(x, w, t.bar.track);
      if (l.phase === "landed") seg(x, w, t.bar.done);
      else if (l.phase === "inflight") seg(x, w * Math.min(1, Math.max(0.1, (now - l.dep) / (l.arr - l.dep))), t.bar.live);
      else if (i === tl.focus) seg(x, H * 2.4, t.bar.live);
    });
    const img = parent.addImage(dc.getImage());
    img.resizable = true;
    img.applyFittingContentMode();
    return img;
  }

  /** Route and countdown left, big gate numeral right. */
  function heroBody(parent, h, t, routeSize, timerSize, gateSize) {
    const l = h.leg;
    const row = parent.addStack();
    const left = row.addStack();
    left.layoutVertically();
    T(left, `${l.from} → ${l.to}`, F.rounded(routeSize), t.fg);
    T(left, `${l.fromCity} to ${l.toCity}`, F.reg(12), t.fg2);
    left.addSpacer();
    if (h.ms) {
      T(left, h.label, F.med(11), t.fg2);
      countdown(left, h.ms, timerSize, t.colored ? t.fg : C.blue);
    } else T(left, h.summary, F.semi(13), t.colored ? t.fg : l.phase === "cancelled" ? C.red : C.label2, { lines: 2 });
    row.addSpacer();
    const right = row.addStack();
    right.layoutVertically();
    T(right, "GATE", F.semi(10), t.fg2, { right: true });
    T(right, gateText(l), F.rounded(gateSize), gateColorT(l, t), { right: true });
    const note = gateNote(l);
    if (note) T(right, note, F.reg(11), t.colored ? t.fg2 : C.orange, { right: true });
    else T(right, detailLine(l), F.reg(12), t.fg2, { right: true });
    return row;
  }

  function smallWidget(tl, now, t) {
    const w = baseWidget(t, 14);
    const h = hero(tl, now);
    if (h.none) return empty(w);
    const l = h.leg;
    const top = w.addStack();
    top.centerAlignContent();
    sym(top, h.eyebrow !== l.flight ? "figure.walk" : "airplane", 12, t.accent);
    top.addSpacer(5);
    T(top, `${l.from} → ${l.to}`, F.semi(13), t.accent);
    w.addSpacer();
    T(w, "GATE", F.semi(10), t.fg2);
    T(w, gateText(l), F.rounded(54), gateColorT(l, t));
    w.addSpacer();
    if (h.ms) {
      T(w, h.label, F.med(11), t.fg2);
      countdown(w, h.ms, 20, t.colored ? t.fg : C.blue);
    } else T(w, h.summary, F.semi(12), t.fg2, { lines: 2 });
    return w;
  }

  function mediumWidget(tl, now, t) {
    const w = baseWidget(t, 14);
    const h = hero(tl, now);
    if (h.none) return empty(w);
    eyebrowRow(w, t, h, tl, true);
    w.addSpacer(6);
    stepBar(w, tl, t, now);
    w.addSpacer(6);
    heroBody(w, h, t, 26, 22, 46);
    return w;
  }

  function railColumn(parent, dot, lineH, lineColor) {
    const rail = parent.addStack();
    rail.layoutVertically();
    rail.size = new Size(16, 0);
    if (dot) {
      const d = rail.addStack();
      d.size = new Size(16, 16);
      d.centerAlignContent();
      sym(d, dot[0], 15, dot[1]);
    }
    if (lineH > 0) {
      const lw = rail.addStack();
      lw.size = new Size(16, lineH);
      lw.addSpacer();
      const ln = lw.addStack();
      ln.size = new Size(1.5, lineH);
      ln.backgroundColor = lineColor;
      lw.addSpacer();
    }
    return rail;
  }

  function timeline(parent, tl, H, L) {
    const n = tl.legs.length;
    const start = n > 3 ? Math.max(0, Math.min(tl.focus - 1, n - 3)) : 0;
    const shown = tl.legs.slice(start, start + 3);
    shown.forEach((l, k) => {
      const i = start + k;
      const done = l.phase === "landed";
      const isFocus = i === tl.focus;
      const dot = l.phase === "cancelled" ? ["xmark.circle.fill", C.red]
        : done ? ["checkmark.circle.fill", C.label3]
        : l.phase === "inflight" ? ["airplane.circle.fill", C.blue]
        : isFocus ? ["circle.inset.filled", C.blue] : ["circle", C.label2];
      const last = k === shown.length - 1;
      const row = parent.addStack();
      row.size = new Size(0, H);
      railColumn(row, dot, last ? 0 : H - 16, done ? C.label3 : C.sep);
      row.addSpacer(8);
      const mid = row.addStack();
      mid.layoutVertically();
      T(mid, `${l.from} → ${l.to}`, F.semi(14), done ? C.label3 : C.label);
      T(mid, `${l.flight} · ${fmtTime(l.dep, l.fromTz)}${l.delayMin >= 5 ? ` (+${l.delayMin}m)` : ""}`, F.reg(11), done ? C.label3 : l.delayMin >= 5 ? C.orange : C.label2);
      row.addSpacer();
      const right = row.addStack();
      right.layoutVertically();
      T(right, done ? "Landed" : warnings[l.phase] || gateLabel(l), F.semi(14), done ? C.label3 : gateColor(l), { right: true });
      if (!done) {
        const term = l.termI.text !== "-" ? `T${l.termI.text}${l.termI.hinted ? " expected" : ""}` : null;
        T(right, [term, l.seat].filter(Boolean).join(" · "), F.reg(11), C.label2, { right: true });
      }
      if (!last && l.layover) {
        // Past only when both flights around it are done; the connection you're in now stays bright.
        const past = done && shown[k + 1] && shown[k + 1].phase === "landed";
        const p = layoverParts(l.layover, !done);
        const lo = parent.addStack();
        lo.size = new Size(0, L);
        lo.centerAlignContent();
        lo.setPadding(0, 0, 3, 0); // optical centre: flight rows leave their spare height underneath
        railColumn(lo, null, L, done ? C.label3 : C.sep);
        lo.addSpacer(8);
        const dur = lo.addStack(); // fixed column; spacer keeps the text on the left edge
        dur.size = new Size(58, 0);
        T(dur, p.dur, F.semi(12), past ? C.label3 : p.durColor);
        dur.addSpacer();
        T(lo, p.where, F.reg(11), past ? C.label3 : C.label2);
        lo.addSpacer();
        if (p.tag && !past) T(lo, p.tag, F.semi(11), p.tagColor, { right: true });
      }
    });
  }

  /** Boards / gate closes / departs for the focus leg, as three aligned columns. */
  function keyTimes(parent, l, t) {
    const items = [
      ["BOARDS", l.boardingKnown || l.delayMin ? fmtTime(l.brd, l.fromTz) : "–"],
      ["GATE CLOSES", fmtTime(l.gateClose, l.fromTz)],
      ["DEPARTS", fmtTime(l.dep, l.fromTz)],
    ];
    const row = parent.addStack();
    items.forEach(([label, value], i) => {
      if (i) row.addSpacer();
      const c = row.addStack();
      c.layoutVertically();
      T(c, label, F.semi(10), C.label2);
      T(c, value, F.rounded(22), l.delayMin >= 5 ? C.orange : C.label);
    });
    return row;
  }

  function largeWidget(tl, now, t) {
    const w = baseWidget(CALM(), 16);
    const h = hero(tl, now);
    if (h.none) return empty(w);
    const card = w.addStack();
    card.layoutVertically();
    card.backgroundColor = t.card;
    card.cornerRadius = 20;
    card.setPadding(12, 14, 12, 14);
    card.size = new Size(0, 128);
    eyebrowRow(card, t, h, tl, true);
    card.addSpacer(8);
    heroBody(card, h, t, 26, 22, 44);
    w.addSpacer(10);
    timeline(w, tl, 34, 22);
    w.addSpacer();
    if (!warnings[h.leg.phase] && h.leg.phase !== "landed" && h.leg.phase !== "cancelled" && h.leg.phase !== "inflight") { keyTimes(w, h.leg, t); w.addSpacer(8); }
    footer(w, tl);
    return w;
  }

  /** Lock Screen widgets are tinted by iOS, so no custom colours here. */
  function lockWidget(family, tl, now) {
    const w = new ListWidget();
    w.url = URLScheme.forRunningScript();
    const h = hero(tl, now);
    if (h.none) { w.addText("No trip"); return w; }
    const l = h.leg;
    const add = (s, size, bold) => { const t = w.addText(s); t.font = bold ? Font.boldSystemFont(size) : Font.systemFont(size); t.lineLimit = 1; t.minimumScaleFactor = 0.7; return t; };
    if (warnings[l.phase] && family === "accessoryInline") add(l.flight + " · " + warnings[l.phase], 12);
    else if (warnings[l.phase] && family === "accessoryCircular") { add(l.flight, 8, true); add("Check", 12, true); }
    else if (family === "accessoryInline") add(`${l.flight} · Gate ${gateText(l)} · ${fmtTime(l.brd, l.fromTz)}`, 12);
    else if (family === "accessoryCircular") { add("GATE", 8, true); add(gateText(l), 20, true); }
    else {
      add(`${l.flight}  ${l.from} → ${l.to}`, 13, true);
      add(`Gate ${gateText(l)} · ${detailLine(l).replace("Terminal ", "T").replace("Seat ", "")}`, 12);
      add(h.summary, 11);
    }
    return w;
  }

  /** Fake clock + live data for the focus leg, to preview each colour state. Nothing is saved. */
  function demoScenario(trip, state) {
    const base = buildTimeline(trip, Date.now(), loadLive());
    const l = base.legs[base.focus];
    const lk = legKey(l);
    const sd = l.schedDep, M = 60000;
    const entry = (delay, extra = {}) => ({ gate: "E74", terminal: l.terminal || null, dep: sd + delay * M, arr: l.arr == null ? null : l.arr + delay * M, fetchedAt: Date.now(), ...extra });
    if (state === "boarding") return { now: l.brd + 5 * M, live: { [lk]: entry(0) } };
    if (state === "inflight") return { now: sd + 90 * M, live: { [lk]: entry(0) } };
    if (state === "delayed") return { now: l.brd - 70 * M, live: { [lk]: entry(40) } };
    return { now: l.brd - 70 * M, live: { [lk]: entry(150) } }; // at risk
  }

  async function buildWidget(family, demo) {
    if (!demo) { try { await refreshLive(); } catch (e) { /* widget must still render */ } }
    const trip = loadTrip();
    const now = demo ? demo.now : Date.now();
    if (!trip) return empty(baseWidget(CALM(), 16));
    const live = demo ? demo.live : loadLive();
    const tl = buildTimeline(trip, now, live);
    tl.meta = live.__meta || {};
    const t = toneOf(tl);
    let w;
    if (family && family.startsWith("accessory")) w = lockWidget(family, tl, now);
    else if (family === "large" || family === "extraLarge") w = largeWidget(tl, now, t);
    else if (family === "medium") w = mediumWidget(tl, now, t);
    else w = smallWidget(tl, now, t);
    // Refresh sooner when something is about to change.
    const soon = tl.legs.map((l) => [l.brd, l.gateClose, l.dep, l.arr]).flat().filter((t) => t > now);
    const next = Math.min(now + 15 * 60000, soon.length ? Math.min(...soon) + 60000 : Infinity);
    w.refreshAfterDate = new Date(next);
    return w;
  }

  // ───────────────────────── scan with Claude vision ─────────────────────────
  function extractionPrompt() {
    const today = new Date().toISOString().slice(0, 10);
    return `Today is ${today}. The images are travel documents for ONE trip: boarding passes, bag tags, itinerary screenshots or confirmation emails. Extract everything into a single JSON object and reply with JSON only, no prose or code fences.

Schema:
{"version":1,"passenger":"","pnr":"","ticket":"","frequentFlyer":null,
 "bag":{"tag":"","to":"IATA final destination","count":1} or null,
 "legs":[{"flight":"AC9002","airline":"","from":"IATA","to":"IATA","fromTz":"IANA tz","toTz":"IANA tz",
   "date":"YYYY-MM-DD departure date (local)","boarding":"HH:MM or null","depart":"HH:MM local",
   "arrive":"YYYY-MM-DDTHH:MM local at destination, or null","arriveEstimated":true,
   "gate":null,"terminal":null,"seat":null,"zone":null,"cabin":null,"gateClose":null,"gateCloseMin":null,"notes":[]}]}

Rules:
- Order legs chronologically. A bag tag lists legs in REVERSE order: the first airport is the final destination. It gives from/to, flight and date but no gate or seat.
- Boarding pass fields: gate = "Gate/Porte", boarding = "Boarding time", depart = "Departure time". Copy gates exactly (a lone letter like "E" is a pier, keep it as "E").
- Never invent gate, terminal or seat. Use null when the document does not show it.
- gateClose ("HH:MM") or gateCloseMin (minutes before departure) only if the document prints when the gate closes; otherwise null.
- If arrival time is not printed, give your best estimate from typical scheduled block time and set arriveEstimated true.
- Infer the year from today's date (departures are within the next few days). Put remarks (special meal, SSR codes, operated-by carrier) in notes.`;
  }

  async function callClaude(content) {
    const key = Keychain.contains(KEY_NAME) ? Keychain.get(KEY_NAME) : null;
    if (!key) throw new Error("Add your Anthropic API key first (Set Anthropic API key).");
    content.push({ type: "text", text: extractionPrompt() });
    const req = new Request("https://api.anthropic.com/v1/messages");
    req.method = "POST";
    req.headers = { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" };
    req.body = JSON.stringify({ model: MODEL, max_tokens: 2000, messages: [{ role: "user", content }] });
    const res = await req.loadJSON();
    if (res.error) throw new Error(res.error.message || "API error");
    const text = res.content.map((c) => c.text || "").join("");
    const m = text.match(/\{[\s\S]*\}/);
    if (!m) throw new Error("Could not read a trip from the response.");
    return JSON.parse(m[0]);
  }
  const extractFromImages = (images) => callClaude(images.map((img) => ({
    type: "image",
    source: { type: "base64", media_type: "image/jpeg", data: Data.fromJPEG(img, 0.7).toBase64String() },
  })));
  const extractFromText = (text) => callClaude([{ type: "text", text: `OCR text of the documents (separated by ---):\n${text}` }]);

  async function scanFlow() {
    const images = [];
    for (;;) {
      const a = new Alert();
      a.title = `Add documents (${images.length} so far)`;
      a.message = "Boarding passes, bag tags, itinerary screenshots. Add as many as you like.";
      a.addAction("Photo library");
      a.addAction("Camera");
      if (images.length) a.addAction("Done, extract");
      a.addCancelAction("Cancel");
      const i = await a.presentSheet();
      if (i === -1) return false;
      if (i === 0) images.push(await Photos.fromLibrary());
      else if (i === 1) images.push(await Camera.takePicture());
      else break;
    }
    try {
      const incoming = await extractFromImages(images);
      saveTrip(mergeTrips(loadTrip(), incoming));
      return true;
    } catch (e) {
      const a = new Alert();
      a.title = "Extraction failed";
      a.message = String(e.message || e);
      a.addAction("OK");
      await a.present();
      return false;
    }
  }

  // ───────────────────────────── import (OCR text / JSON / shared images) ─────────────────────────────
  const NEED_LABEL = { from: "departure airport", to: "arrival airport", date: "date", depart: "departure time", fromTz: "departure time zone", toTz: "arrival time zone" };
  const NEED_HINT = { from: "IATA code, e.g. DTW", to: "IATA code, e.g. LHR", date: "YYYY-MM-DD", depart: "HH:MM", fromTz: "e.g. Europe/Paris", toTz: "e.g. Europe/Paris" };
  const say = async (title, message) => { const a = new Alert(); a.title = title; a.message = message; a.addAction("OK"); await a.present(); };

  function reviewText(trip, notes, issues) {
    const lines = trip.legs.map((l) => `${l.flight}  ${l.from || "?"} → ${l.to || "?"}  ${l.date || "?"}\n   boards ${l.boarding || "-"} · departs ${l.depart || "-"} · gate ${l.gate || "-"} · seat ${l.seat || "-"}`);
    return `${trip.passenger || "Passenger not found"}${trip.pnr ? " · PNR " + trip.pnr : ""}\n\n${lines.join("\n")}\n\nRead from: ${notes.join(", ")}${issues.length ? "\n\nCheck: " + issues.slice(0, 4).join("; ") : ""}`;
  }

  /**
   * Turn OCR text or trip JSON into a saved trip: parser first, Claude fills gaps (if a key is set),
   * ask for anything still missing, show a review, then merge into the saved trip.
   */
  // Shortcut input may be "OCR text" + MODEL_MARK + "JSON from the on-device Use Model action".
  const MODEL_MARK = "=====MODEL=====";
  async function importFlow(input) {
    const whole = (typeof input === "string" ? input : JSON.stringify(input)).trim();
    const mi = whole.indexOf(MODEL_MARK);
    const text = (mi >= 0 ? whole.slice(0, mi) : whole).trim();
    const modelRaw = mi >= 0 ? whole.slice(mi + MODEL_MARK.length) : "";
    if (!text) { await say("Nothing to import", "The input was empty."); return false; }
    let trip, notes = [], issues = [];
    if (/^[\s`]*\{/.test(text)) {
      try { trip = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)); notes.push("trip JSON"); } catch (e) { /* fall through to text */ }
    }
    if (!trip) {
      const res = parseDocumentText(text, { today: new Date().toISOString().slice(0, 10) });
      trip = res.trip; issues = res.issues; notes.push(res.docs.length ? `${res.docs.join(" + ")} (on-device parser)` : "text");
      const needsMore = () => !trip.legs.length || tripNeeds(trip).length || trip.legs.some((l) => !l.gate && l.boarding);
      if (needsMore() && modelRaw.includes("{")) {
        try {
          const mt = JSON.parse(modelRaw.slice(modelRaw.indexOf("{"), modelRaw.lastIndexOf("}") + 1));
          trip = fillGaps(trip, mt, { addLegs: !trip.legs.length });
          notes.push("on-device model filled gaps");
        } catch (e) { issues.push("On-device model output was not valid JSON, ignored"); }
      }
      if (needsMore() && Keychain.contains(KEY_NAME)) {
        try { trip = fillGaps(trip, await extractFromText(text)); notes.push("Claude filled gaps"); }
        catch (e) { issues.push("Claude fallback failed: " + (e.message || e)); }
      }
    }
    if (!trip.legs || !trip.legs.length) { await say("No flights found", "Could not find a boarding pass or bag tag in that text. Try a clearer photo" + (Keychain.contains(KEY_NAME) ? "." : ", or set an Anthropic API key for a smarter fallback.")); return false; }
    for (const n of tripNeeds(trip)) {
      const leg = trip.legs.find((l) => l.flight === n.flight);
      const a = new Alert();
      a.title = `${n.flight}: check ${NEED_LABEL[n.field]}`;
      if (n.field === "depart" && leg.depart) a.message = "This local time may be skipped or repeated by a clock change. Check the departure time and zone.";
      a.addTextField(NEED_HINT[n.field], "");
      a.addAction("OK");
      a.addCancelAction("Skip");
      if ((await a.present()) === 0 && a.textFieldValue(0).trim()) leg[n.field] = ["from", "to"].includes(n.field) ? a.textFieldValue(0).trim().toUpperCase() : a.textFieldValue(0).trim();
    }
    finalizeTrip(trip);
    if (tripNeeds(trip).length) { await say("Still incomplete", "Some flights are missing required details, so nothing was saved."); return false; }
    const r = new Alert();
    r.title = "Import this trip?";
    r.message = reviewText(trip, notes, issues);
    r.addAction("Save");
    r.addCancelAction("Cancel");
    if ((await r.present()) !== 0) return false;
    saveTrip(mergeTrips(loadTrip(), trip));
    return true;
  }

  // ───────────────────────────── edit ─────────────────────────────
  async function editLeg(leg) {
    const trip = loadTrip();
    const target = trip.legs.find((x) => x.flight === leg.flight && x.date === leg.date);
    const a = new Alert();
    a.title = `${leg.flight} ${leg.from} → ${leg.to}`;
    a.message = "A value you change is pinned and beats live data. Blank it to return to live. Times here are airport local time, as printed on the pass" + (loadSettings().utc ? " (not UTC)." : ".");
    a.addTextField("Gate", leg.gate || "");
    a.addTextField("Terminal", leg.terminal || "");
    a.addTextField("Seat", target.seat || "");
    a.addTextField("Boarding HH:MM", target.boarding || "");
    a.addTextField("Departure HH:MM", target.depart || "");
    a.addTextField("Gate closes HH:MM (blank = 15 min before)", target.gateClose || "");
    a.addAction("Save");
    a.addCancelAction("Cancel");
    if ((await a.present()) === -1) return;
    const v = (n) => a.textFieldValue(n).trim() || null;
    const t = (n) => { const x = v(n); return x && /^\d{1,2}:\d{2}$/.test(x) ? x.padStart(5, "0") : null; };
    // Only a value you actually changed becomes a manual override (pinned over live data).
    // Blank it to hand control back to the live feed.
    if ((v(0) || "") !== (leg.gate || "")) { target.gate = v(0); target.pinGate = !!v(0); }
    if ((v(1) || "") !== (leg.terminal || "")) { target.terminal = v(1); target.pinTerminal = !!v(1); }
    target.seat = v(2);
    target.boarding = t(3);
    target.depart = t(4) || target.depart;
    target.gateClose = t(5);
    saveTrip(trip);
  }

  // ───────────────────────────── app UI ─────────────────────────────
  // Grouped-list look: section headers, one big route per leg, a four-column data row, quiet captions.
  function addRow(table, cells, o = {}) {
    const r = new UITableRow();
    r.height = o.height || 48;
    cells.forEach((c) => {
      const cell = r.addText(c.title, c.sub);
      cell.widthWeight = c.w || 100;
      cell.titleFont = c.tf || F.semi(17);
      cell.titleColor = c.color || C.label;
      cell.subtitleFont = c.sf || F.reg(13);
      cell.subtitleColor = c.subColor || C.label2;
      if (c.right) cell.rightAligned();
    });
    if (o.onSelect) { r.onSelect = o.onSelect; r.dismissOnSelect = false; }
    table.addRow(r);
    return r;
  }
  // ───────────────────────────── ground-level update ─────────────────────────────
  // What you can see from the gate beats the schedule and live data. Stored on the leg as `status`.
  async function groundFlow() {
    const trip = loadTrip();
    if (!trip) { await say("No trip yet", "Add a trip first."); return; }
    const tl = buildTimeline(trip, Date.now(), loadLive());
    const l = tl.legs[tl.focus];
    const raw = trip.legs.find((x) => legKey(x) === legKey(l));
    if (!raw) return;
    const cur = raw.status && raw.status.state ? raw.status.state : null;
    const labels = { boarding: "Boarding", doors: "Doors closed", airborne: "Airborne", landed: "Landed", cancelled: "Cancelled", delayed: "Delayed" };
    const a = new Alert();
    a.title = `${l.flight} ${l.from} → ${l.to}`;
    a.message = `Now showing: ${statusText(l)[0]}${cur ? ` (your update: ${labels[cur] || cur})` : ""}.\nWhat is happening at the airport?`;
    const opts = [["boarding", "Boarding now"], ["delayed", "Delayed: new departure time…"], ["doors", "Doors closed"], ["airborne", "Airborne / pushed back"], ["landed", "Landed"], ["cancelled", "Cancelled"]];
    opts.forEach(([, t]) => a.addAction(t));
    if (cur) a.addDestructiveAction("Clear my update");
    a.addCancelAction("Cancel");
    const i = await a.presentSheet();
    if (i === -1) return;
    if (i === opts.length) { delete raw.status; saveTrip(trip); return; }
    const state = opts[i][0];
    const status = { state, at: Date.now() };
    if (state === "delayed") {
      const d = new Alert();
      d.title = "New departure time";
      const utc = !!loadSettings().utc;
      d.message = `Scheduled ${fmtTime(l.schedDep, l.fromTz)}${utc ? " (UTC)" : ` ${l.fromCity} time`}. Enter the new time${utc ? " in UTC" : ""} (like 23:55) or minutes late (like +45).`;
      d.addTextField("23:55 or +45");
      d.addAction("Save");
      d.addCancelAction("Cancel");
      if ((await d.present()) === -1) return;
      const v = d.textFieldValue(0).trim();
      const m = v.match(/^\+\s*(\d{1,3})$/), hm = v.match(/^(\d{1,2})[:.]?(\d{2})$/);
      if (l.schedDep == null) return say("Check departure", "Correct the airport time zone and departure first.");
      if (m) status.dep = l.schedDep + +m[1] * 60000;
      else if (hm) {
        let dep = localToUtc(`${raw.date}T${String(hm[1]).padStart(2, "0")}:${hm[2]}`, utc ? "UTC" : l.fromTz);
        if (dep == null) return say("Check departure", "That local time is invalid or ambiguous. Check the clocks at the airport.");
        if (dep < l.schedDep - 6 * 3600e3) dep += 864e5; // past midnight
        if (dep > l.schedDep + 30 * 3600e3) dep -= 864e5; // UTC date can run a day ahead of the local one
        status.dep = dep;
      } else { await say("Not understood", "Use a time like 23:55, or minutes late like +45."); return; }
    }
    raw.status = status;
    saveTrip(trip);
  }

  // ───────────────────────────── send an update ─────────────────────────────
  // iOS never lets a script send a message silently, so this opens the message already written
  // and addressed; you tap Send. (Hands-free: see README, "Send update from a Shortcut".)
  async function editPeople() {
    for (;;) {
      const people = loadPeople();
      const a = new Alert();
      a.title = "People to message";
      a.message = people.length ? "Tap a name to remove it." : "Nobody yet.";
      people.forEach((p) => a.addAction(`${p.name} · ${p.ch === "whatsapp" ? "WhatsApp" : "iMessage"}`));
      a.addAction("Add someone");
      a.addCancelAction("Done");
      const i = await a.presentSheet();
      if (i === -1) return;
      if (i < people.length) {
        const c = new Alert(); c.title = `Remove ${people[i].name}?`; c.addDestructiveAction("Remove"); c.addCancelAction("Cancel");
        if ((await c.present()) === 0) { people.splice(i, 1); savePeople(people); }
        continue;
      }
      const f = new Alert();
      f.title = "Add someone";
      f.message = "Phone number with country code, e.g. +14165550123. Saved on this phone only.";
      f.addTextField("Name");
      f.addTextField("Phone");
      f.addAction("iMessage / SMS");
      f.addAction("WhatsApp");
      f.addCancelAction("Cancel");
      const r = await f.present();
      if (r === -1) continue;
      const name = f.textFieldValue(0).trim(), phone = f.textFieldValue(1).trim();
      if (!name || !phone) continue;
      people.push({ name, phone, ch: r === 1 ? "whatsapp" : "messages" });
      savePeople(people);
    }
  }

  async function sendText(person, text) {
    if (!person) { await ShareSheet.present([text]); return; }
    if (person.ch === "whatsapp") {
      const digits = String(person.phone).replace(/\D/g, "");
      Safari.open(`whatsapp://send?phone=${digits}&text=${encodeURIComponent(text)}`);
    } else {
      const m = new Message();
      m.recipients = [person.phone];
      m.body = text;
      await m.send();
    }
  }

  /** kind: "seated" | "landed" | null (ask). */
  async function shareFlow(kind) {
    const trip = loadTrip();
    if (!trip) { await say("No trip yet", "Add a trip first."); return; }
    if (!kind) {
      const k = new Alert(); k.title = "Send an update"; k.addAction("I'm seated"); k.addAction("I've landed"); k.addCancelAction("Cancel");
      const ki = await k.presentSheet();
      if (ki === -1) return;
      kind = ki === 0 ? "seated" : "landed";
    }
    const text = updateMessage(buildTimeline(trip, Date.now(), loadLive()), kind);
    if (text === "Arrival not confirmed.") return say(text, "Mark your flight as landed under Update status first.");
    const people = loadPeople();
    const a = new Alert();
    a.title = "Send to";
    a.message = text;
    people.forEach((p) => a.addAction(p.name));
    a.addAction("Someone else…");
    a.addCancelAction("Cancel");
    const i = await a.presentSheet();
    if (i === -1) return;
    await sendText(i < people.length ? people[i] : null, text);
  }

  const sectionHeader = (table, text) => addRow(table, [{ title: text.toUpperCase(), tf: F.semi(12), color: C.label2 }], { height: 40 });
  const spacerRow = (table, h = 8) => addRow(table, [{ title: "" }], { height: h });

  async function runApp() {
    const table = new UITable();
    table.showSeparators = false;

    const render = () => {
      table.removeAllRows();
      const trip = loadTrip();
      if (!trip) {
        addRow(table, [{ title: "No trip yet", sub: "Scan a boarding pass or paste a trip below.", tf: F.rounded(24), sf: F.reg(15) }], { height: 80 });
      } else {
        const now = Date.now();
        const live = loadLive();
        const tl = buildTimeline(trip, now, live);
        const meta = live.__meta || {};
        const h = hero(tl, now);
        const hl = h.leg;
        addRow(table, [{
          title: h.summary, tf: F.rounded(26),
          color: hl && hl.phase === "cancelled" ? C.red : C.label,
          sub: `${trip.passenger || "Trip"} · PNR ${trip.pnr || "-"}${trip.bag ? ` · Bag to ${trip.bag.to}` : ""}`, sf: F.reg(13),
        }], { height: 84 });
        const liveSub = meta.lastError ? `Live update failed: ${meta.lastError}` : hl && hl.live ? `Live · updated ${fmtLocal(hl.liveAt)}` : "Manual · no live data";
        addRow(table, [{ title: liveSub, tf: F.reg(12), color: meta.lastError ? C.orange : hl && hl.live ? C.green : C.label3 }], { height: 28 });

        addRow(table, [{ title: `Flight Companion ${VERSION}`, tf: F.reg(11), color: C.label3 }], { height: 24 });
        sectionHeader(table, "Itinerary");
        tl.legs.forEach((l, i) => {
          const done = l.phase === "landed";
          const edit = async () => { await editLeg(l); render(); table.reload(); };
          const [st, stColor] = statusText(l);
          addRow(table, [
            { title: `${l.from} → ${l.to}`, sub: `${l.flight} · ${fmtDay(l.dep, l.fromTz)}${l.airline ? ` · ${l.airline}` : ""}`, tf: F.rounded(24), color: done ? C.label3 : i === tl.focus ? C.blue : C.label, w: 72 },
            { title: st, tf: F.semi(13), color: stColor, w: 28, right: true },
          ], { height: 64, onSelect: edit });
          const col = (value, label, color) => ({ title: value, sub: label, tf: F.rounded(20), color: done ? C.label3 : color || C.label, w: 25 });
          addRow(table, [
            col(gateText(l), l.gateI.pending && l.gateI.text !== "TBD" ? "Gate (pier)" : "Gate", gateColor(l)),
            col(l.termI.text === "-" ? "–" : `${l.termI.hinted ? "~" : ""}${l.termI.text}`, "Terminal"),
            col(l.seat || "–", "Seat"),
            col(l.boardingKnown ? fmtTime(l.brd, l.fromTz) : "–", "Boards", l.delayMin >= 5 ? C.orange : C.label),
          ], { height: 56, onSelect: edit });
          const arrive = `${l.arriveEstimated ? "~" : ""}${fmtTime(l.arr, l.toTz)} ${l.toCity}${l.arrGate ? ` · gate ${l.arrGate}` : ""}${l.baggage ? ` · belt ${l.baggage}` : ""}`;
          addRow(table, [{ title: `Departs ${fmtTime(l.dep, l.fromTz)} · Arrives ${arrive}`, tf: F.reg(13), color: C.label2 }], { height: 32, onSelect: edit });
          if (l.layover) {
            const [txt, color] = layoverShort(l.layover);
            addRow(table, [{ title: `${txt}${l.layover.bagsThrough ? " · bags through" : ""}`, tf: F.med(13), color: done ? C.label3 : color, sub: l.layover.minutes == null ? "" : `Gate closes ${l.layover.closeMin} min before ${l.layover.next} departs`, sf: F.reg(11), subColor: C.label3 }], { height: 52 });
          }
          spacerRow(table, 6);
        });
      }

      const act = (title, sub, fn) => addRow(table, [{ title, sub, color: C.blue, tf: F.reg(17), sf: F.reg(12), subColor: C.label3 }], { height: 54, onSelect: async () => { await fn(); render(); table.reload(); } });
      sectionHeader(table, "Trip");
      act("Scan boarding pass or itinerary", "Photos to structured trip, using Claude", async () => { await scanFlow(); });
      act("Import from clipboard", "Boarding-pass text (OCR) or trip JSON", async () => { await importFlow(Pasteboard.paste() || ""); });
      act("Clear trip", "Delete saved trip data", async () => { if (fm.fileExists(tripPath)) fm.remove(tripPath); });
      sectionHeader(table, "Right now");
      act("Update status", "Boarding, delayed, doors closed, airborne, landed. Beats schedule and live data", async () => { await groundFlow(); });
      sectionHeader(table, "Send update");
      act("Send an update", "I'm seated / I've landed, by iMessage or WhatsApp", async () => { await shareFlow(null); });
      act("People to message", `${loadPeople().length} saved · stored on this phone only`, async () => { await editPeople(); });
      sectionHeader(table, "Live status");
      act("Refresh live status now", "Gate, terminal and delays from FlightAware", async () => {
        const r = await refreshLive(true);
        const a = new Alert(); a.title = r.ok ? "Live status updated" : "Live status failed"; a.message = r.ok ? `${r.calls} flight(s) checked.` : r.reason; a.addAction("OK"); await a.present();
      });
      act("Set live-status key", "FlightAware AeroAPI key, stored in Keychain", async () => {
        const a = new Alert(); a.title = "FlightAware AeroAPI key"; a.message = "Create one at flightaware.com/aeroapi."; a.addSecureTextField("AeroAPI key"); a.addAction("Save"); a.addCancelAction("Cancel");
        if ((await a.present()) === 0 && a.textFieldValue(0)) Keychain.set(AERO_KEY_NAME, a.textFieldValue(0).trim());
      });
      sectionHeader(table, "Display");
      act(`Times: ${loadSettings().utc ? "UTC" : "Airport local"}`, loadSettings().utc ? "Every time is in UTC, marked Z. Tap for airport local time" : "As printed on the boarding pass. Tap to show UTC", async () => {
        const st = loadSettings(); st.utc = !st.utc; saveSettings(st); setDisplayTz(st.utc ? "UTC" : null);
      });
      sectionHeader(table, "Setup");
      act("Set Anthropic API key", "Needed for scanning, stored in Keychain", async () => {
        const a = new Alert(); a.title = "Anthropic API key"; a.addSecureTextField("sk-ant-..."); a.addAction("Save"); a.addCancelAction("Cancel");
        if ((await a.present()) === 0 && a.textFieldValue(0)) Keychain.set(KEY_NAME, a.textFieldValue(0).trim());
      });
      act("Preview widgets", "Small, medium, large, and every colour state", async () => {
        const trip = loadTrip();
        if (!trip) return;
        const st = new Alert(); st.title = "State to preview"; ["Now (real)", "Boarding", "In flight", "Delayed", "At risk"].forEach((x) => st.addAction(x)); st.addCancelAction("Close");
        const si = await st.presentSheet();
        if (si === -1) return;
        const demo = si === 0 ? null : demoScenario(trip, ["", "boarding", "inflight", "delayed", "risk"][si]);
        const a = new Alert(); a.title = "Size"; ["Small", "Medium", "Large"].forEach((x) => a.addAction(x)); a.addCancelAction("Close");
        const i = await a.presentSheet();
        if (i === 0) await (await buildWidget("small", demo)).presentSmall();
        if (i === 1) await (await buildWidget("medium", demo)).presentMedium();
        if (i === 2) await (await buildWidget("large", demo)).presentLarge();
      });
    };
    try { await refreshLive(); } catch (e) { /* offline is fine */ }
    render();
    await table.present(true);
  }

  // ───────────────────────────── entry ─────────────────────────────
  if (config.runsInWidget) {
    Script.setWidget(await buildWidget(config.widgetFamily));
  } else {
    // From a Shortcut ("Run Script" with text), the Share sheet (text or images), or opened by hand.
    const sp = args.shortcutParameter;
    // Shortcut hook: "FC:MESSAGE" (or FC:MESSAGE:seated / FC:MESSAGE:landed) returns the update text, no UI.
    const mm = typeof sp === "string" && sp.trim().match(/^FC:MESSAGE(?::(seated|landed))?$/);
    if (mm) {
      const trip = loadTrip();
      Script.setShortcutOutput(trip ? updateMessage(buildTimeline(trip, Date.now(), loadLive()), mm[1] || "seated") : "");
    } else {
      const inbound = sp != null && sp !== "" ? sp : args.plainTexts && args.plainTexts.length ? args.plainTexts.join("\n---\n") : null;
      let imported = false;
      const qp = args.queryParameters || {};
      if (qp.status) await groundFlow();
      if (qp.share) await shareFlow(qp.share === "seated" || qp.share === "landed" ? qp.share : null);
      if (inbound) imported = await importFlow(inbound);
      else if (args.images && args.images.length) {
        try { saveTrip(mergeTrips(loadTrip(), await extractFromImages(args.images))); imported = true; }
        catch (e) { await say("Could not read the photos", String(e.message || e) + "\nTip: use the Import shortcut, which reads text on-device."); }
      }
      if (imported) Script.setShortcutOutput("Trip updated");
      await runApp();
    }
  }
  Script.complete();
}
