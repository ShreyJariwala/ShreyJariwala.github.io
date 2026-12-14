// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: orange; icon-glyph: train;

/**
 * Train Tracker: live Indian Railways running status as a Scriptable widget + app.
 *
 *  - Widget: set the widget Parameter to a train number, e.g. "12302" (optional
 *    second value = days ago it started, e.g. "12302,1"). With no parameter the
 *    train saved in the app is used.
 *  - App (run inside Scriptable): set the train number, set the RapidAPI key
 *    (stored in the iOS Keychain), try demo data, preview widgets.
 *
 * IRCTC has no official public API. This uses RapidAPI "IRCTC1"
 * (irctc1.p.rapidapi.com). Field names are normalised defensively in normalise().
 */

// ───────────────────────────── config ─────────────────────────────
const HOST = "irctc1.p.rapidapi.com";
const KEY_NAME = "train-tracker.rapidapi-key";
const STATE_FILE = "train-tracker-state.json";
const CACHE_FILE = "train-tracker-cache.json";
const REFRESH_MIN = 10; // iOS decides the real cadence; this is a request.

// ─────────────────────── pure logic (testable under Node) ───────────────────────
const num = (v) => (v === undefined || v === null || v === "" ? null : Number(v));

function normalise(d) {
  const list = d.upcoming_stations || d.stations || d.route || [];
  return {
    trainNo: String(d.train_number || d.train_no || d.trainNo || ""),
    name: d.train_name || d.name || "",
    status: d.status || d.new_alert_msg || "",
    updatedAt: d.status_as_of || d.update_time || d.updated_time || "",
    currentStation: d.current_station_name || d.current_station || "",
    delayMin: num(d.delay ?? d.current_delay),
    stations: list.map((s) => ({
      code: s.station_code || s.stationCode || "",
      name: s.station_name || s.stationName || "",
      platform: s.platform_number || s.platform || "",
      arr: s.actual_arrival_time || s.eta || s.sta || s.arrival_time || "",
      dep: s.actual_departure_time || s.etd || s.std || s.departure_time || "",
      delayMin: num(s.arrival_delay ?? s.delay),
      passed: s.has_departed ?? s.passed ?? false,
    })),
  };
}

/** Next station not yet passed, else null. */
function nextStop(t) {
  return t.stations.find((s) => !s.passed) || null;
}

function delayText(min) {
  if (min === null || min === undefined) return "—";
  return min <= 0 ? "On time" : min >= 60 ? `${Math.floor(min / 60)}h ${min % 60}m late` : `${min}m late`;
}
function delayLevel(min) {
  if (min === null || min === undefined) return "unknown";
  return min <= 0 ? "ok" : min < 30 ? "warn" : "bad";
}

function parseParam(p, fallback) {
  const [no, day] = String(p || "").split(",").map((x) => x.trim());
  if (/^\d{5}$/.test(no || "")) return { trainNo: no, startDay: day === undefined ? 1 : Number(day) || 0 };
  return fallback;
}

function demoStatus(trainNo) {
  const rows = [
    ["NDLS", "New Delhi", "", "16:55", 0, true],
    ["CNB", "Kanpur Central", "21:45", "21:50", 5, true],
    ["PRYJ", "Prayagraj Jn", "00:15", "00:25", 12, true],
    ["DDU", "Pt DD Upadhyaya Jn", "02:50", "03:00", 18, false],
    ["PNBE", "Patna Jn", "05:25", "05:35", 22, false],
    ["HWH", "Howrah Jn", "10:05", "", 22, false],
  ];
  return {
    trainNo: trainNo || "12302", name: "Howrah Rajdhani (demo)", status: "Demo data",
    updatedAt: "", currentStation: "Prayagraj Jn", delayMin: 12,
    stations: rows.map(([code, name, arr, dep, delayMin, passed]) => ({ code, name, platform: "", arr, dep, delayMin, passed })),
  };
}

// ───────────────────────────── Scriptable-only ─────────────────────────────
if (typeof module !== "undefined") {
  module.exports = { normalise, nextStop, delayText, delayLevel, parseParam, demoStatus };
} else {
 (async () => {
  const fm = FileManager.local();
  const docs = fm.documentsDirectory();
  const statePath = fm.joinPath(docs, STATE_FILE);
  const cachePath = fm.joinPath(docs, CACHE_FILE);
  const readJson = (p, d) => { try { return JSON.parse(fm.readString(p)); } catch (e) { return d; } };
  const loadState = () => readJson(statePath, { trainNo: "", startDay: 1, demo: false });
  const saveState = (s) => fm.writeString(statePath, JSON.stringify(s));

  const C = {
    bg: new Color("#14171f"), fg: new Color("#f2f2f5"), mute: new Color("#8e93a3"),
    ok: new Color("#3ddc84"), warn: new Color("#ffb020"), bad: new Color("#ff5d5d"), accent: new Color("#ff9f43"),
  };
  const levelColor = (min) => ({ ok: C.ok, warn: C.warn, bad: C.bad, unknown: C.mute })[delayLevel(min)];

  async function fetchLive(q) {
    if (!Keychain.contains(KEY_NAME)) throw new Error("No API key. Open the script and tap Set API key.");
    const req = new Request(`https://${HOST}/api/v1/liveTrainStatus?trainNo=${q.trainNo}&startDay=${q.startDay}`);
    req.headers = { "X-RapidAPI-Key": Keychain.get(KEY_NAME), "X-RapidAPI-Host": HOST };
    const json = await req.loadJSON();
    const code = req.response && req.response.statusCode;
    if (code === 401 || code === 403) throw new Error("API key rejected");
    if (code === 429) throw new Error("Rate limit hit");
    if (code && code >= 400) throw new Error(`API error ${code}`);
    if (json.status === false) throw new Error(json.message || "No data for that train");
    return normalise(json.data || json);
  }

  /** Live data, falling back to the last cached result (flagged stale) on any failure. */
  async function getStatus(q, state) {
    if (state.demo) return { t: demoStatus(q.trainNo), stale: false };
    try {
      const t = await fetchLive(q);
      fm.writeString(cachePath, JSON.stringify({ q, t, at: Date.now() }));
      return { t, stale: false };
    } catch (e) {
      const c = readJson(cachePath, null);
      if (c && c.q.trainNo === q.trainNo) return { t: c.t, stale: true, at: c.at, err: e.message };
      return { err: e.message };
    }
  }

  function text(parent, s, size, color, weight) {
    const t = parent.addText(String(s));
    t.font = weight ? Font.boldSystemFont(size) : Font.systemFont(size);
    t.textColor = color || C.fg;
    t.lineLimit = 1;
    t.minimumScaleFactor = 0.6;
    return t;
  }

  function buildWidget(res, family) {
    const w = new ListWidget();
    w.backgroundColor = C.bg;
    w.refreshAfterDate = new Date(Date.now() + REFRESH_MIN * 60000);

    if (!res.t) {
      text(w, "🚆 Train Tracker", 14, C.accent, true);
      text(w, res.err || "Set a train number in the app", 12, C.mute).lineLimit = 3;
      return w;
    }
    const t = res.t, next = nextStop(t);
    const stamp = res.stale ? `cached ${new Date(res.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "live";

    if (family === "accessoryInline") {
      text(w, `🚆 ${t.trainNo} ${delayText(t.delayMin)}`, 12);
      return w;
    }
    if (family === "accessoryCircular") {
      text(w, t.trainNo, 11, C.fg, true);
      text(w, t.delayMin === null ? "—" : t.delayMin <= 0 ? "OK" : `+${t.delayMin}m`, 14, C.fg, true);
      return w;
    }
    if (family === "accessoryRectangular") {
      text(w, `${t.trainNo} ${t.name}`, 12, C.fg, true);
      text(w, delayText(t.delayMin), 12);
      if (next) text(w, `Next: ${next.name} ${next.arr}`, 11, C.mute);
      return w;
    }

    text(w, `${t.trainNo} · ${t.name}`, 13, C.accent, true);
    w.addSpacer(4);
    text(w, delayText(t.delayMin), family === "small" ? 20 : 26, levelColor(t.delayMin), true);
    if (t.currentStation) text(w, `Last: ${t.currentStation}`, 12, C.mute);
    w.addSpacer(6);
    if (next) {
      text(w, "NEXT", 10, C.mute, true);
      text(w, next.name, 15, C.fg, true);
      text(w, `${next.arr || next.dep || "—"}${next.platform ? ` · PF ${next.platform}` : ""}`, 13);
    }
    if (family === "large" || family === "medium") {
      const upcoming = t.stations.filter((s) => !s.passed).slice(1, family === "large" ? 8 : 3);
      if (upcoming.length) w.addSpacer(6);
      upcoming.forEach((s) => {
        const r = w.addStack();
        text(r, s.name, 12, C.fg).lineLimit = 1;
        r.addSpacer();
        text(r, s.arr || s.dep || "—", 12, C.mute);
      });
    }
    w.addSpacer();
    text(w, res.stale ? `${stamp} · ${res.err}` : stamp, 9, res.stale ? C.warn : C.mute);
    return w;
  }

  async function ask(title, placeholder, current, secure) {
    const a = new Alert(); a.title = title;
    if (secure) a.addSecureTextField(placeholder); else a.addTextField(placeholder, current || "");
    a.addAction("Save"); a.addCancelAction("Cancel");
    return (await a.present()) === 0 ? a.textFieldValue(0).trim() : null;
  }

  async function runApp() {
    const t = new UITable();
    const render = () => {
      const s = loadState();
      t.removeAllRows();
      const row = (title, sub, fn) => {
        const r = new UITableRow(); r.height = 56; r.dismissOnSelect = false;
        const c = r.addText(title, sub); c.titleFont = Font.semiboldSystemFont(16); c.subtitleColor = Color.gray();
        r.onSelect = async () => { await fn(); render(); t.reload(); };
        t.addRow(r);
      };
      row(`🚆 Train: ${s.trainNo || "not set"}`, `Started ${s.startDay === 0 ? "today" : s.startDay + " day(s) ago"}`, async () => {
        const v = await ask("Train number (and days ago)", "12302 or 12302,1", s.trainNo ? `${s.trainNo},${s.startDay}` : "");
        const p = v && parseParam(v, null);
        if (p) saveState({ ...s, ...p });
      });
      row("🔑 Set RapidAPI key", Keychain.contains(KEY_NAME) ? "Saved in Keychain" : "Not set", async () => {
        const v = await ask("RapidAPI key (IRCTC1)", "key", "", true);
        if (v) Keychain.set(KEY_NAME, v);
      });
      row(`🧪 Demo mode: ${s.demo ? "on" : "off"}`, "Sample data, no API call", async () => saveState({ ...s, demo: !s.demo }));
      row("🪟 Preview widget", "Small · Medium · Large", async () => {
        const st = loadState();
        const q = { trainNo: st.trainNo || "12302", startDay: st.startDay };
        const res = await getStatus(q, st);
        const a = new Alert(); a.title = "Preview"; ["Small", "Medium", "Large"].forEach((x) => a.addAction(x)); a.addCancelAction("Close");
        const i = await a.presentSheet();
        if (i === 0) await buildWidget(res, "small").presentSmall();
        if (i === 1) await buildWidget(res, "medium").presentMedium();
        if (i === 2) await buildWidget(res, "large").presentLarge();
      });
    };
    render();
    await t.present(true);
  }

  if (config.runsInWidget) {
    const st = loadState();
    const q = parseParam(args.widgetParameter, st.trainNo ? { trainNo: st.trainNo, startDay: st.startDay } : null);
    const res = q ? await getStatus(q, st) : { err: "Set a train number in the app or widget parameter" };
    Script.setWidget(buildWidget(res, config.widgetFamily));
  } else {
    await runApp();
  }
  Script.complete();
 })();
}
