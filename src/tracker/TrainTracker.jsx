import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, demoStatus, liveStatus, searchTrain } from "./api";

const LS_KEY = "tracker.rapidapi.key";
const REFRESH_MS = 60_000;

function Delay({ min }) {
  if (min === null || min === undefined) return null;
  const cls = min <= 0 ? "text-green-700" : min < 30 ? "text-amber-700" : "text-red-700";
  return <span className={`font-mono text-sm ${cls}`}>{min <= 0 ? "On time" : `${min} min late`}</span>;
}

export default function TrainTracker() {
  const [key, setKey] = useState(() => localStorage.getItem(LS_KEY) || "");
  const [demo, setDemo] = useState(() => !localStorage.getItem(LS_KEY));
  const [trainNo, setTrainNo] = useState("");
  const [startDay, setStartDay] = useState(1);
  const [suggestions, setSuggestions] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [auto, setAuto] = useState(false);
  const queryRef = useRef({});

  const saveKey = (v) => {
    setKey(v);
    if (v) localStorage.setItem(LS_KEY, v);
    else localStorage.removeItem(LS_KEY);
  };

  const fetchStatus = useCallback(async (q) => {
    setLoading(true);
    setError("");
    try {
      setData(demo ? demoStatus(q.trainNo) : await liveStatus({ ...q, key }));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [demo, key]);

  const submit = (e) => {
    e?.preventDefault();
    if (!/^\d{5}$/.test(trainNo)) return setError("Enter a 5-digit train number.");
    queryRef.current = { trainNo, startDay };
    setSuggestions([]);
    fetchStatus(queryRef.current);
  };

  // auto-refresh
  useEffect(() => {
    if (!auto || !data) return;
    const id = setInterval(() => fetchStatus(queryRef.current), REFRESH_MS);
    return () => clearInterval(id);
  }, [auto, data, fetchStatus]);

  // debounced name search (live mode only)
  useEffect(() => {
    if (demo || !key || trainNo.length < 3 || /^\d{5}$/.test(trainNo)) return setSuggestions([]);
    const id = setTimeout(() => searchTrain({ query: trainNo, key }).then(setSuggestions).catch(() => setSuggestions([])), 400);
    return () => clearTimeout(id);
  }, [trainNo, key, demo]);

  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <a href="/" className="text-sm text-blue hover:underline">← Portfolio</a>
      <h1 className="mt-3 font-display text-3xl">Train Tracker</h1>
      <p className="mt-1 text-ink-mute">Live running status for Indian Railways trains.</p>

      <form onSubmit={submit} className="mt-6 flex flex-wrap items-end gap-3 rounded-lg border border-line bg-card p-4">
        <label className="flex-1 min-w-48 text-sm">
          Train number or name
          <input
            value={trainNo}
            onChange={(e) => setTrainNo(e.target.value.trim())}
            placeholder="12302"
            className="mt-1 w-full rounded border border-line px-3 py-2 font-mono"
          />
        </label>
        <label className="text-sm">
          Started
          <select value={startDay} onChange={(e) => setStartDay(+e.target.value)} className="mt-1 block rounded border border-line px-3 py-2">
            <option value={0}>Today</option>
            <option value={1}>Yesterday</option>
            <option value={2}>2 days ago</option>
          </select>
        </label>
        <button className="rounded bg-blue px-4 py-2 text-white hover:bg-blue-dark disabled:opacity-50" disabled={loading}>
          {loading ? "Fetching…" : "Track"}
        </button>
        {suggestions.length > 0 && (
          <ul className="w-full rounded border border-line bg-white text-sm">
            {suggestions.map((s) => (
              <li key={s.no}>
                <button type="button" className="w-full px-3 py-2 text-left hover:bg-blue-tint" onClick={() => { setTrainNo(s.no); setSuggestions([]); }}>
                  <span className="font-mono">{s.no}</span> · {s.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </form>

      <details className="mt-3 text-sm" open={!demo && !key}>
        <summary className="cursor-pointer text-label">Settings · API source</summary>
        <div className="mt-2 space-y-2 rounded-lg border border-line bg-card p-4">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} /> Demo mode (sample data, no API call)
          </label>
          <label className="block">
            RapidAPI key (IRCTC1) — stored only in this browser
            <input
              type="password"
              value={key}
              onChange={(e) => saveKey(e.target.value.trim())}
              className="mt-1 w-full rounded border border-line px-3 py-2 font-mono"
              autoComplete="off"
            />
          </label>
          <p className="text-label">
            IRCTC has no official public API; this uses a third-party one. A key typed here is visible to your browser's
            network tab — use a free-tier key, not a shared one.
          </p>
        </div>
      </details>

      {error && <p role="alert" className="mt-4 rounded border border-red-300 bg-red-50 px-4 py-3 text-red-800">{error}</p>}

      {data && (
        <section className="mt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-xl">{data.trainNo} · {data.name}</h2>
            <label className="text-sm">
              <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> Auto-refresh (60s)
            </label>
          </div>
          <p className="mt-1 text-ink-soft">
            {data.currentStation && <>Last at <b>{data.currentStation}</b> · </>}
            <Delay min={data.delayMin} />
          </p>
          {data.status && <p className="text-sm text-label">{data.status}</p>}

          <div className="mt-4 overflow-x-auto rounded-lg border border-line bg-card">
            <table className="w-full text-sm">
              <thead className="bg-blue-tint text-left">
                <tr><th className="p-2">Station</th><th className="p-2">Arr</th><th className="p-2">Dep</th><th className="p-2">PF</th><th className="p-2">Delay</th></tr>
              </thead>
              <tbody>
                {data.stations.map((s, i) => (
                  <tr key={s.code + i} className={`border-t border-line-3 ${s.passed ? "text-label" : ""} ${s.name === data.currentStation ? "bg-blue-tint font-medium" : ""}`}>
                    <td className="p-2">{s.name} <span className="font-mono text-xs text-label-2">{s.code}</span></td>
                    <td className="p-2 font-mono">{s.actArr || s.schedArr || "—"}</td>
                    <td className="p-2 font-mono">{s.actDep || s.schedDep || "—"}</td>
                    <td className="p-2 font-mono">{s.platform || "—"}</td>
                    <td className="p-2"><Delay min={s.delayMin} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-label-2">Updated {data.updatedAt || "just now"}</p>
        </section>
      )}
    </main>
  );
}
