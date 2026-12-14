// Live train status client.
// IRCTC has no official public API, so this talks to a third-party provider.
// Default: RapidAPI "IRCTC1" (https://rapidapi.com/ — search "IRCTC1").
// Keys are supplied by the user at runtime and kept in localStorage only.

const HOST = "irctc1.p.rapidapi.com";

export class ApiError extends Error {}

async function call(path, params, key) {
  if (!key) throw new ApiError("Add your RapidAPI key in Settings, or use demo mode.");
  const url = `https://${HOST}${path}?${new URLSearchParams(params)}`;
  let res;
  try {
    res = await fetch(url, {
      headers: { "X-RapidAPI-Key": key, "X-RapidAPI-Host": HOST },
    });
  } catch {
    throw new ApiError("Network error — check your connection.");
  }
  if (res.status === 401 || res.status === 403) throw new ApiError("API key rejected (or not subscribed to this API).");
  if (res.status === 429) throw new ApiError("Rate limit hit — wait a bit before refreshing.");
  if (!res.ok) throw new ApiError(`API error ${res.status}.`);
  const json = await res.json();
  if (json.status === false) throw new ApiError(json.message || "No data for that train.");
  return json.data ?? json;
}

const num = (v) => (v === undefined || v === null || v === "" ? null : Number(v));

// Normalise the provider's response into one shape the UI relies on.
export function normalise(d) {
  const list = d.upcoming_stations || d.stations || d.route || [];
  return {
    trainNo: d.train_number || d.train_no || d.trainNo || "",
    name: d.train_name || d.name || "",
    status: d.status || d.status_as_of || d.new_alert_msg || "",
    updatedAt: d.status_as_of || d.update_time || d.updated_time || "",
    currentStation: d.current_station_name || d.current_station || "",
    delayMin: num(d.delay ?? d.current_delay),
    stations: list.map((s) => ({
      code: s.station_code || s.stationCode || "",
      name: s.station_name || s.stationName || "",
      day: s.day ?? null,
      distanceKm: num(s.distance_from_source ?? s.distance),
      platform: s.platform_number || s.platform || "",
      schedArr: s.eta || s.sta || s.arrival_time || s.arrival || "",
      schedDep: s.etd || s.std || s.departure_time || s.departure || "",
      actArr: s.actual_arrival_time || s.ata || "",
      actDep: s.actual_departure_time || s.atd || "",
      delayMin: num(s.arrival_delay ?? s.delay),
      passed: s.has_departed ?? s.passed ?? null,
    })),
  };
}

export async function liveStatus({ trainNo, startDay = 1, key }) {
  return normalise(await call("/api/v1/liveTrainStatus", { trainNo, startDay }, key));
}

export async function searchTrain({ query, key }) {
  const d = await call("/api/v1/searchTrain", { query }, key);
  return (Array.isArray(d) ? d : []).map((t) => ({
    no: t.train_number || t.number || "",
    name: t.train_name || t.name || "",
  }));
}

// ---- demo data so the UI works without a key ----
export function demoStatus(trainNo) {
  const rows = [
    ["NDLS", "New Delhi", "—", "16:55", 0, 0],
    ["CNB", "Kanpur Central", "21:45", "21:50", 5, 441],
    ["PRYJ", "Prayagraj Jn", "00:15", "00:25", 12, 635],
    ["DDU", "Pt Deen Dayal Upadhyaya Jn", "02:50", "03:00", 18, 760],
    ["PNBE", "Patna Jn", "05:25", "05:35", 22, 1000],
    ["HWH", "Howrah Jn", "10:05", "—", 22, 1450],
  ];
  return {
    trainNo: trainNo || "12302",
    name: "Howrah Rajdhani Express (demo)",
    status: "Demo data — not a live train",
    updatedAt: new Date().toLocaleTimeString(),
    currentStation: "Prayagraj Jn",
    delayMin: 12,
    stations: rows.map(([code, name, a, d, delay, km], i) => ({
      code, name, day: i < 2 ? 1 : 2, distanceKm: km, platform: "",
      schedArr: a, schedDep: d, actArr: "", actDep: "", delayMin: delay, passed: i < 3,
    })),
  };
}
