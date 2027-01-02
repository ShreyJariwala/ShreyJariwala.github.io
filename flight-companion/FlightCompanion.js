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
const MODEL = "claude-sonnet-5-5";
// Gate closing is flight-specific; no global default.

const AIRPORTS = {
  DTW: { city: "Detroit", tz: "America/Detroit" },
  YYZ: { city: "Toronto", tz: "America/Toronto" },
  LHR: { city: "London", tz: "Europe/London" },
  BOM: { city: "Mumbai", tz: "Asia/Kolkata" },
  DEL: { city: "Delhi", tz: "Asia/Kolkata" },
  AMD: { city: "Ahmedabad", tz: "Asia/Kolkata" },
  JFK: { city: "New York", tz: "America/New_York" },
  EWR: { city: "Newark", tz: "America/New_York" },
  ORD: { city: "Chicago", tz: "America/Chicago" },
  SFO: { city: "San Francisco", tz: "America/Los_Angeles" },
  YVR: { city: "Vancouver", tz: "America/Vancouver" },
  FRA: { city: "Frankfurt", tz: "Europe/Berlin" },
  DXB: { city: "Dubai", tz: "Asia/Dubai" },
};
// Fixed offsets (minutes), used only if Intl time zone support is missing.
const STD_OFFSET = {
  "America/Detroit": -300, "America/Toronto": -300, "America/New_York": -300,
  "Europe/London": 0, "Asia/Kolkata": 330,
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
    return STD_OFFSET[tz] ?? 0;
  }
}

/** "2026-12-07T18:20" wall-clock time in `tz` -> UTC epoch ms. */
function localToUtc(iso, tz) {
  const [d, t] = iso.split("T");
  const [y, m, da] = d.split("-").map(Number);
  const [h, mi] = t.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, da, h, mi);
  const off1 = tzOffsetMin(guess - tzOffsetMin(guess, tz) * 60000, tz);
  return guess - off1 * 60000;
}

function fmtTime(ms, tz) {
  if (!Number.isFinite(ms) || !tz) return "TBD";
  try {
    return new Intl.DateTimeFormat("en-GB", { timeZone: tz, hourCycle: "h23", hour: "2-digit", minute: "2-digit" }).format(new Date(ms));
  } catch (e) {
    return new Date(ms).toISOString().substr(11, 5);
  }
}
function fmtDay(ms, tz) {
  if (!Number.isFinite(ms) || !tz) return "TBD";
  try {
    return new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", day: "numeric", month: "short" }).format(new Date(ms));
  } catch (e) {
    return new Date(ms).toISOString().substr(0, 10);
  }
}
function fmtDur(min) {
  if (!Number.isFinite(min)) return "TBD";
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

const known = Number.isFinite;
function parseLocal(value, tz) {
  if (!tz || typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  try {
    const guess = Date.parse(value + ":00Z");
    if (!known(guess) || new Date(guess).toISOString().slice(0,16) !== value) return null;
    const f = new Intl.DateTimeFormat("sv-SE", {timeZone:tz, year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
    const candidates = [...new Set([-864e5,0,864e5].map(d => guess - tzOffsetMin(guess+d,tz)*60000))].filter(t => f.format(t).replace(" ","T") === value);
    return candidates.length === 1 ? candidates[0] : null;
  } catch (_) { return null; }
}
function priorTime(date, time, tz, dep) {
  if (!time || !known(dep)) return null;
  let t = parseLocal(date+"T"+time,tz);
  if (known(t) && t > dep) {
    const previous = new Date(Date.parse(date+"T00:00:00Z")-864e5).toISOString().slice(0,10);
    t = parseLocal(previous+"T"+time,tz);
  }
  return t;
}
function phaseOf(l, now) {
  if (!known(l.dep)) return "unknown";
  if (now >= l.dep) {
    if (!known(l.arr)) return "arrivalUnknown";
    if (now >= l.arr) return l.arrivalStatus === "estimated" ? "estimatedArrivalPassed" : "scheduledArrivalPassed";
    return "inflight";
  }
  if (known(l.gateClose) && now >= l.gateClose) return "closed";
  if (known(l.brd) && now >= l.brd) return "boarding";
  return "upcoming";
}
function prepareLeg(raw) {
  const a = AIRPORTS[raw.from] || {}, b = AIRPORTS[raw.to] || {};
  const fromTz = raw.fromTz || a.tz || null, toTz = raw.toTz || b.tz || null;
  const dep = parseLocal(raw.date+"T"+raw.depart, fromTz);
  const brd = priorTime(raw.date,raw.boarding,fromTz,dep);
  let arr = parseLocal(raw.arrive,toTz);
  let arrivalStatus = known(arr) ? (raw.arriveEstimated ? "estimated" : "confirmed") : "unknown";
  if (!known(arr) && !raw.arrive && known(dep) && known(raw.durationMin) && raw.durationMin > 0) {
    const candidate = dep + raw.durationMin*60000;
    if (known(candidate) && known(new Date(candidate).getTime())) {
      arr = candidate; arrivalStatus = "estimated";
    }
  }
  if (!known(dep) || (known(arr) && arr <= dep)) { arr = null; arrivalStatus = "unknown"; }
  let gateClose = raw.gateClose ? priorTime(raw.date,raw.gateClose,fromTz,dep) : null;
  if (!raw.gateClose && known(dep) && known(raw.gateCloseMin) && raw.gateCloseMin >= 0 && raw.gateCloseMin <= 1440) gateClose = dep - raw.gateCloseMin*60000;
  if (known(gateClose) && (gateClose > dep || (known(brd) && gateClose < brd))) gateClose = null;
  return {...raw,fromTz,toTz,dep,brd,arr,gateClose,arrivalStatus,arriveEstimated:arrivalStatus==="estimated",boardingKnown:known(brd),fromCity:a.city||raw.from,toCity:b.city||raw.to,gateI:gateInfo(raw),termI:terminalInfo(raw),airlineCode:airlineOf(raw.flight)};
}
function buildTimeline(trip, now=Date.now()) {
  const legs=(trip.legs||[]).map(prepareLeg);
  if (legs.every(l=>known(l.dep))) legs.sort((a,b)=>a.dep-b.dep);
  legs.forEach(l=>l.phase=phaseOf(l,now));
  legs.forEach((l,i)=>{
    const n=legs[i+1]; if(!n) return;
    const sameAirport=!!l.to && l.to===n.from;
    const delta=t=>sameAirport && known(l.arr) && known(t) ? Math.round((t-l.arr)/60000) : null;
    const minutes=delta(n.dep), toBoarding=delta(n.brd), toGateClose=delta(n.gateClose);
    const estimated=l.arrivalStatus==="estimated";
    const level=!known(minutes)?"unknown":minutes<0?"conflict":known(toGateClose)&&toGateClose<=0?"tight":estimated?"estimated":minutes<60?"tight":minutes<120?"short":"review";
    const arrTerm=l.arrTerminal||null, depTerm=n.terminal||null;
    l.layover={airport:l.to,city:l.toCity,minutes,toBoarding,toGateClose,level,estimated,terminalChange:arrTerm&&depTerm?arrTerm!==depTerm:null,bagsThrough:!!(trip.bag&&trip.bag.to&&trip.bag.to!==l.to),next:n.flight,sameAirport};
  });
  // Prefer the next actionable flight, but retain unresolved earlier arrivals.
  let focus=legs.findIndex(l=>!["scheduledArrivalPassed","estimatedArrivalPassed"].includes(l.phase));
  if(focus<0) focus=legs.length-1;
  const actionable=legs.findIndex(l=>["boarding","closed"].includes(l.phase));
  if(actionable>=0 && focus>=0 && actionable>focus) focus=actionable;
  const unresolved=legs.slice(0,Math.max(0,focus)).filter(l=>["arrivalUnknown","estimatedArrivalPassed","scheduledArrivalPassed","inflight","unknown"].includes(l.phase));
  return {legs,focus,unresolved};
}

/** Merge a freshly extracted trip into the saved one. Manual edits survive empty fields. */
function mergeTrips(oldTrip, incoming) {
  if (!oldTrip || !oldTrip.legs || (oldTrip.pnr && incoming.pnr && oldTrip.pnr !== incoming.pnr)) return incoming;
  const key = (l) => `${l.flight}|${l.date}`;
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
  if (!lo.sameAirport) return "Airport transfer · connection time unknown";
  if (!known(lo.minutes)) return "Connection time unknown at " + lo.airport;
  if (lo.minutes < 0) return (lo.estimated?"Estimated ":"")+"connection timing conflict at " + lo.airport;
  const tags={estimated:"Verify connection",tight:"TIGHT",short:"Short",review:"Verify connection"};
  return (lo.estimated?"Estimated ~":"")+fmtDur(lo.minutes)+" at "+lo.airport+" · "+tags[lo.level]+(known(lo.toGateClose)?" · "+lo.toGateClose+"m to gate close":" · Gate close TBD");
}
function arrivalText(l) {
  if (!known(l.arr) || !l.toTz) return "TBD";
  return (l.arrivalStatus==="estimated"?"~":"")+fmtTime(l.arr,l.toTz)+(l.arrivalStatus==="estimated"?" (estimated)":"");
}
function gateCloseText(l) {
  return known(l.gateClose) ? fmtTime(l.gateClose,l.fromTz) : "TBD";
}
function connectionWarning(tl) {
  return tl.unresolved.length ? "Earlier arrival unverified: "+tl.unresolved.map(l=>l.flight).join(", ") : "";
}

// ──────────────── everything below needs the Scriptable runtime ────────────────
// (tools/load-logic.js evaluates only the part above this line under Node.)
{
  // ───────────────────────────── storage ─────────────────────────────
  const fm = FileManager.local();
  const tripPath = fm.joinPath(fm.documentsDirectory(), TRIP_FILE);
  const loadTrip = () => (fm.fileExists(tripPath) ? JSON.parse(fm.readString(tripPath)) : null);
  const saveTrip = (t) => fm.writeString(tripPath, JSON.stringify(t, null, 2));

  // ───────────────────────────── theme ─────────────────────────────
  const C = {
    bg1: new Color("#0B1220"), bg2: new Color("#16233B"), card: new Color("#1E2D4A"),
    text: new Color("#F7FAFC"), muted: new Color("#9FB0C8"), teal: new Color("#4FD1C5"),
    green: new Color("#68D391"), amber: new Color("#F6AD55"), red: new Color("#FC8181"),
  };
  const PHASE = {
    upcoming: ["SCHEDULED", C.muted], boarding: ["SCHED. BOARDING", C.green],
    closed: ["GATE CLOSE DUE", C.red], inflight: ["SCHED. IN FLIGHT", C.teal],
    unknown: ["TIME UNKNOWN", C.amber], arrivalUnknown: ["ARRIVAL UNKNOWN", C.amber],
    estimatedArrivalPassed: ["EST. ARRIVAL PASSED", C.amber], scheduledArrivalPassed: ["SCHED. ARRIVAL PASSED", C.muted],
  };
  const LEVEL_COLOR = { tight: C.red, short: C.amber, review: C.amber, estimated: C.amber, unknown: C.muted, conflict: C.red };

  function T(parent, s, size = 12, color = C.text, bold = false, lines = 1) {
    const t = parent.addText(String(s));
    t.font = bold ? Font.boldSystemFont(size) : Font.systemFont(size);
    t.textColor = color;
    t.lineLimit = lines;
    t.minimumScaleFactor = 0.6;
    return t;
  }
  function tile(parent, label, value, color = C.text, size = 22) {
    const s = parent.addStack();
    s.layoutVertically();
    s.backgroundColor = C.card;
    s.cornerRadius = 8;
    s.setPadding(5, 8, 5, 8);
    T(s, label, 8, C.muted, true);
    const v = T(s, value, size, color, true);
    v.font = Font.boldMonospacedSystemFont(size);
    return s;
  }
  function chip(parent, text, color) {
    const s = parent.addStack();
    s.backgroundColor = color;
    s.cornerRadius = 5;
    s.setPadding(1, 5, 1, 5);
    T(s, text, 8, new Color("#0B1220"), true);
  }
  function countdown(parent, ms, prefix, size = 11, color = C.teal) {
    const r = parent.addStack();
    r.centerAlignContent();
    if (prefix) T(r, prefix + " ", size, C.muted);
    const d = r.addDate(new Date(ms));
    d.applyRelativeStyle();
    d.font = Font.semiboldSystemFont(size);
    d.textColor = color;
    d.minimumScaleFactor = 0.6;
  }

  /** What matters most right now, as one line. */
  function headline(tl, now) {
    const l = tl.legs[tl.focus];
    if (!l) return { text: "No trip loaded", color: C.muted };
    const prev = tl.legs[tl.focus - 1];
    if (l.phase === "unknown") return { text: "Departure time unavailable", color: C.amber };
    if (l.phase === "arrivalUnknown") return { text: "Arrival time unavailable", color: C.amber };
    if (l.phase === "estimatedArrivalPassed" || l.phase === "scheduledArrivalPassed") return { text: "Arrival not verified · "+arrivalText(l), color: C.amber };
    if (l.phase === "inflight") return { text: "Arrives "+arrivalText(l)+" in "+l.toCity, ms: l.toTz ? l.arr : null, color: l.arriveEstimated ? C.amber : C.teal };
    if (l.phase === "closed") return { text: "Scheduled gate close due · Gate "+l.gateI.text, ms: l.dep, color: C.red };
    if (l.phase === "boarding") return { text: "Scheduled boarding · Gate "+l.gateI.text+" · closes "+gateCloseText(l), ms: l.gateClose, color: C.green };
    if (prev && prev.layover && prev.layover.sameAirport) return { text: prev.layover.city+" connection · boards "+fmtTime(l.brd,l.fromTz), ms:l.brd,color:LEVEL_COLOR[prev.layover.level] };
    return { text: "Boards "+fmtTime(l.brd,l.fromTz)+" · Gate "+l.gateI.text, ms:l.brd,color:C.text };
  }

  // ───────────────────────────── widgets ─────────────────────────────
  function baseWidget() {
    const w = new ListWidget();
    const g = new LinearGradient();
    g.colors = [C.bg1, C.bg2];
    g.locations = [0, 1];
    w.backgroundGradient = g;
    w.setPadding(12, 14, 12, 14);
    w.url = URLScheme.forRunningScript();
    return w;
  }

  function legCard(parent, l, big = true) {
    const [label, color] = PHASE[l.phase];
    const top = parent.addStack();
    top.centerAlignContent();
    T(top, l.flight, 12, C.muted, true);
    top.addSpacer(6);
    chip(top, label, color);
    parent.addSpacer(2);
    const route = T(parent, `${l.from} → ${l.to}`, big ? 26 : 20, C.text, true);
    route.font = Font.heavySystemFont(big ? 26 : 20);
    T(parent, `${l.fromCity} to ${l.toCity}`, 10, C.muted);
  }

  function smallWidget(tl, now) {
    const w = baseWidget();
    const l = tl.legs[tl.focus];
    if (!l) { T(w, "Open Flight Companion to add a trip", 12, C.muted, false, 3); return w; }
    legCard(w, l);
    w.addSpacer(6);
    const row = w.addStack();
    tile(row, "GATE", l.gateI.text, l.gateI.pending ? C.amber : C.text, 20);
    row.addSpacer(6);
    tile(row, "TERM", (l.termI.hinted ? "~" : "") + l.termI.text, C.text, 20);
    w.addSpacer();
    const h = headline(tl, now);
    T(w, h.text, 10, h.color, true, 2);
    if (h.ms && h.ms > now) countdown(w, h.ms, "in");
    if (connectionWarning(tl)) T(w, connectionWarning(tl), 9, C.amber, true, 2);
    return w;
  }

  function mediumWidget(tl, now) {
    const w = baseWidget();
    const l = tl.legs[tl.focus];
    if (!l) { T(w, "Open Flight Companion to add a trip", 12, C.muted, false, 3); return w; }
    const body = w.addStack();
    const left = body.addStack();
    left.layoutVertically();
    legCard(left, l);
    left.addSpacer(6);
    const row = left.addStack();
    tile(row, "GATE", l.gateI.text, l.gateI.pending ? C.amber : C.text, 20);
    row.addSpacer(5);
    tile(row, "TERM", (l.termI.hinted ? "~" : "") + l.termI.text, C.text, 20);
    row.addSpacer(5);
    tile(row, "SEAT", l.seat || "-", C.text, 20);
    body.addSpacer(14);

    const right = body.addStack();
    right.layoutVertically();
    const h = headline(tl, now);
    T(right, "NEXT UP", 9, C.muted, true);
    T(right, h.text, 12, h.color, true, 3);
    if (h.ms && h.ms > now) countdown(right, h.ms, "", 16, h.color);
    right.addSpacer(6);
    T(right, `Departs ${fmtTime(l.dep, l.fromTz)} ${l.from}`, 11, C.text);
    T(right, `Arrives ${arrivalText(l)} ${l.to}`, 11, C.text);
    T(right, "Gate close "+gateCloseText(l), 10, C.muted);
    if (connectionWarning(tl)) T(right, connectionWarning(tl), 9, C.amber, true, 2);
    if (l.layover) {
      right.addSpacer(6);
      T(right, describeLayover(l.layover), 10, LEVEL_COLOR[l.layover.level], true, 3);
    }
    return w;
  }

  function largeWidget(tl, now) {
    const w = baseWidget();
    const hd = w.addStack();
    hd.centerAlignContent();
    T(hd, "✈ Trip", 13, C.teal, true);
    hd.addSpacer();
    if (tl.legs.length) T(hd, `${tl.legs[0].from} → ${tl.legs[tl.legs.length - 1].to}`, 12, C.muted, true);
    w.addSpacer(8);
    tl.legs.forEach((l, i) => {
      const focus = i === tl.focus;
      const card = w.addStack();
      card.layoutVertically();
      card.backgroundColor = focus ? C.card : new Color("#142038");
      card.cornerRadius = 10;
      card.setPadding(7, 10, 7, 10);
      const [label, color] = PHASE[l.phase];
      const a = card.addStack();
      a.centerAlignContent();
      T(a, `${l.flight}  ${l.from} → ${l.to}`, 14, C.text, true);
      a.addSpacer();
      chip(a, label, color);
      const g = l.gateI.pending ? C.amber : C.text;
      const b = card.addStack();
      T(b, `${fmtTime(l.dep, l.fromTz)} dep  ·  Gate `, 10, C.muted);
      T(b, l.gateI.text, 10, g, true);
      T(b, `  ·  T${l.termI.hinted ? "~" : ""}${l.termI.text}  ·  Seat ${l.seat || "-"}`, 10, C.muted);
      T(card, "Arrives "+arrivalText(l)+" · Gate close "+gateCloseText(l), 10, C.muted, false, 2);
      if (l.layover) {
        w.addSpacer(3);
        const lo = w.addStack();
        lo.setPadding(0, 10, 0, 0);
        T(lo, "⏱ " + describeLayover(l.layover), 10, LEVEL_COLOR[l.layover.level], true);
        w.addSpacer(3);
      } else w.addSpacer(6);
    });
    w.addSpacer();
    const h = headline(tl, now);
    T(w, h.text, 11, h.color, true);
    return w;
  }

  function lockWidget(family, tl, now) {
    const w = new ListWidget();
    w.url = URLScheme.forRunningScript();
    const l = tl.legs[tl.focus];
    if (!l) { T(w, "No trip", 12); return w; }
    if (family === "accessoryInline") {
      T(w, `${l.flight} · Gate ${l.gateI.text} · ${connectionWarning(tl) || headline(tl,now).text}`, 12);
    } else if (family === "accessoryCircular") {
      T(w, connectionWarning(tl) || PHASE[l.phase][0], 8, C.muted, true, 2);
      T(w, l.gateI.text, 18, C.text, true);
    } else {
      T(w, `${l.flight}  ${l.from}→${l.to}`, 13, C.text, true);
      T(w, `Gate ${l.gateI.text} · T${l.termI.text} · ${l.seat || "-"}`, 12);
      const h = headline(tl, now);
      T(w, h.text, 11, C.muted, false, 2);
      if (connectionWarning(tl)) T(w, connectionWarning(tl), 9, C.amber, true, 2);
    }
    return w;
  }

  function buildWidget(family) {
    const trip = loadTrip();
    const now = Date.now();
    if (!trip) {
      const w = baseWidget();
      T(w, "Open Flight Companion in Scriptable and add a trip", 12, C.muted, false, 4);
      return w;
    }
    const tl = buildTimeline(trip, now);
    let w;
    if (family && family.startsWith("accessory")) w = lockWidget(family, tl, now);
    else if (family === "large" || family === "extraLarge") w = largeWidget(tl, now);
    else if (family === "medium") w = mediumWidget(tl, now);
    else w = smallWidget(tl, now);
    // Refresh sooner when something is about to change.
    const soon = tl.legs.map((l) => [l.brd, l.gateClose, l.dep, l.arr]).flat().filter((t) => known(t) && t > now);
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
 "legs":[{"flight":"AC858","airline":"","from":"IATA","to":"IATA","fromTz":"IANA tz","toTz":"IANA tz",
   "date":"YYYY-MM-DD departure date (local)","boarding":"HH:MM or null","depart":"HH:MM local",
   "arrive":"YYYY-MM-DDTHH:MM local at destination, or null","arriveEstimated":false,"durationMin":null,"gateClose":null,"gateCloseMin":null,
   "gate":null,"terminal":null,"seat":null,"zone":null,"cabin":null,"notes":[]}]}

Rules:
- Order legs chronologically. A bag tag lists legs in REVERSE order: the first airport is the final destination. It gives from/to, flight and date but no gate or seat.
- Boarding pass fields: gate = "Gate/Porte", boarding = "Boarding time", depart = "Departure time". Copy gates exactly (a lone letter like "E" is a pier, keep it as "E").
- Never invent gate, terminal or seat. Use null when the document does not show it.
- If arrival is not printed, use null. Only copy duration or gate-closing time/minutes if explicitly shown; otherwise null. Set arriveEstimated true only if the source identifies an estimate. Never invent timings.
- Infer the year from today's date (departures are within the next few days). Put remarks (special meal, SSR codes, operated-by carrier) in notes.`;
  }

  async function extractFromImages(images) {
    const key = Keychain.contains(KEY_NAME) ? Keychain.get(KEY_NAME) : null;
    if (!key) throw new Error("Add your Anthropic API key first (menu: Set API key).");
    const content = images.map((img) => ({
      type: "image",
      source: { type: "base64", media_type: "image/jpeg", data: Data.fromJPEG(img, 0.7).toBase64String() },
    }));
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

  // ───────────────────────────── edit ─────────────────────────────
  async function editLeg(leg) {
    const trip = loadTrip();
    const target = trip.legs.find((x) => x.flight === leg.flight && x.date === leg.date);
    const a = new Alert();
    a.title = `${leg.flight} ${leg.from} → ${leg.to}`;
    a.message = "Gates change. Update here and the widget follows.";
    a.addTextField("Gate", target.gate || "");
    a.addTextField("Terminal", target.terminal || "");
    a.addTextField("Seat", target.seat || "");
    a.addTextField("Boarding HH:MM", target.boarding || "");
    a.addTextField("Departure HH:MM", target.depart || "");
    a.addTextField("Gate close HH:MM", target.gateClose || "");
    a.addTextField("Gate close minutes before departure", target.gateCloseMin == null ? "" : String(target.gateCloseMin));
    a.addAction("Save");
    a.addCancelAction("Cancel");
    if ((await a.present()) === -1) return;
    const v = (n) => a.textFieldValue(n).trim() || null;
    const t = (n) => { const x = v(n); return x && /^\d{1,2}:\d{2}$/.test(x) ? x.padStart(5, "0") : null; };
    target.gate = v(0);
    target.terminal = v(1);
    target.seat = v(2);
    target.boarding = t(3);
    target.depart = t(4) || target.depart;
    target.gateClose = t(5);
    const closeMin = v(6);
    target.gateCloseMin = closeMin !== null && /^\d+$/.test(closeMin) && Number(closeMin)<=1440 ? Number(closeMin) : null;
    saveTrip(trip);
  }

  // ───────────────────────────── app UI ─────────────────────────────
  function row(table, title, sub, opts = {}) {
    const r = new UITableRow();
    r.height = opts.height || 56;
    r.backgroundColor = opts.bg || C.bg2;
    const c = r.addText(title, sub);
    c.titleFont = Font.boldSystemFont(opts.size || 17);
    c.titleColor = opts.color || C.text;
    c.subtitleFont = Font.systemFont(13);
    c.subtitleColor = opts.subColor || C.muted;
    if (opts.onSelect) { r.onSelect = opts.onSelect; r.dismissOnSelect = false; }
    table.addRow(r);
  }

  async function runApp() {
    const table = new UITable();
    table.showSeparators = false;

    const render = () => {
      table.removeAllRows();
      const trip = loadTrip();
      if (!trip) {
        row(table, "No trip yet", "Scan a boarding pass or load the sample below.");
      } else {
        const now = Date.now();
        const tl = buildTimeline(trip, now);
        row(table, trip.passenger || "Trip", `PNR ${trip.pnr || "-"}${trip.bag ? `  ·  Bag tagged to ${trip.bag.to}` : ""}`, { bg: C.bg1, height: 64 });
        const h = headline(tl, now);
        row(table, h.text, connectionWarning(tl) || "What matters right now", { color: h.color, bg: C.card, height: 64 });
        tl.legs.forEach((l, i) => {
          const [label, color] = PHASE[l.phase];
          row(table, `${l.flight}  ${l.from} → ${l.to}`, `${fmtDay(l.dep, l.fromTz)} · ${l.airline || ""} · ${label}`, {
            color: i === tl.focus ? C.teal : C.text, bg: C.bg1, size: 19, height: 60, subColor: color,
            onSelect: async () => { await editLeg(l); render(); table.reload(); },
          });
          const g = `Gate ${l.gateI.text}${l.gateI.pending ? " (pending)" : ""}  ·  Terminal ${l.termI.hinted ? "~" : ""}${l.termI.text}  ·  Seat ${l.seat || "-"}`;
          const times = `Boards ${l.boardingKnown ? fmtTime(l.brd, l.fromTz) : "TBD"} · Departs ${fmtTime(l.dep, l.fromTz)} · Arrives ${arrivalText(l)} (${l.toCity}) · Gate close ${gateCloseText(l)}`;
          row(table, g, times, { bg: C.bg1, size: 14, height: 56, onSelect: async () => { await editLeg(l); render(); table.reload(); } });
          if (l.layover) row(table, "⏱ " + describeLayover(l.layover), `Time to ${l.layover.next} gate close: ${known(l.layover.toGateClose) ? (l.layover.estimated ? "~" : "") + l.layover.toGateClose + " min" : "TBD"}`, { color: LEVEL_COLOR[l.layover.level], bg: C.bg2, size: 14, height: 56 });
        });
      }
      const act = (title, sub, fn) => row(table, title, sub, { bg: C.bg1, color: C.teal, height: 48, onSelect: async () => { await fn(); render(); table.reload(); } });
      row(table, "", "", { height: 12, bg: C.bg2 });
      act("📷 Scan boarding pass / itinerary", "Photo → Claude → structured trip", async () => { await scanFlow(); });
      act("📋 Paste trip JSON", "From clipboard", async () => {
        try { saveTrip(JSON.parse(Pasteboard.paste())); } catch (e) { const a = new Alert(); a.title = "Clipboard is not valid trip JSON"; a.addAction("OK"); await a.present(); }
      });
      act("🔑 Set API key", "Stored in the iOS Keychain", async () => {
        const a = new Alert(); a.title = "Anthropic API key"; a.addSecureTextField("sk-ant-..."); a.addAction("Save"); a.addCancelAction("Cancel");
        if ((await a.present()) === 0 && a.textFieldValue(0)) Keychain.set(KEY_NAME, a.textFieldValue(0).trim());
      });
      act("🪟 Preview widgets", "Small · Medium · Large", async () => {
        const a = new Alert(); a.title = "Preview"; ["Small", "Medium", "Large"].forEach((s) => a.addAction(s)); a.addCancelAction("Close");
        const i = await a.presentSheet();
        if (i === 0) await buildWidget("small").presentSmall();
        if (i === 1) await buildWidget("medium").presentMedium();
        if (i === 2) await buildWidget("large").presentLarge();
      });
      act("🗑 Clear trip", "Delete saved trip data", async () => { if (fm.fileExists(tripPath)) fm.remove(tripPath); });
    };
    render();
    await table.present(true);
  }

  // ───────────────────────────── entry ─────────────────────────────
  if (config.runsInWidget) {
    Script.setWidget(buildWidget(config.widgetFamily));
  } else {
    await runApp();
  }
  Script.complete();
}
