// CARs Part VII Division IV, ordinary medical evacuation assignments only.
// All arithmetic uses whole minutes and absolute UTC timestamps.
export const source = (section) =>
  "https://laws-lois.justice.gc.ca/eng/regulations/SOR-96-433/section-" +
  section +
  ".html";

export function parseDuration(value) {
  const match = /^(\d{1,4}):([0-5]\d)$/.exec(value);
  return match ? +match[1] * 60 + +match[2] : null;
}
export function utc(value) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value)) return null;
  const ms = Date.parse(value + ":00Z");
  return Number.isFinite(ms) &&
    new Date(ms).toISOString().slice(0, 16) === value
    ? ms / 60000
    : null;
}
export function hours(m) {
  return Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
}
export function stamp(m) {
  return new Date(m * 60000).toISOString().slice(0, 16).replace("T", " ") + "Z";
}
export const windows = [
  { key: "h24", label: "24 hours", days: 1, cap: 8 },
  { key: "d7", label: "7 days", days: 7 },
  { key: "d30", label: "30 days", days: 30 },
  { key: "d90", label: "90 days", days: 90, cap: 300 },
  { key: "d365", label: "365 days", days: 365, cap: 1200 },
];

const yesNo = ["yes", "no"];
const choices = {
  mission: ["medevac", "position", "other"],
  part: ["703", "704", "705", "other"],
  aircraft: ["plane", "heli"],
  crew: ["single", "two", "augmented"],
  availability: ["line", "call", "reserve"],
  ordinary: yesNo,
  long: ["no", "both", "due"],
  mode: ["prior", "peak"],
  timeOff: ["7", "17", "19", "no"],
  notice: yesNo,
  fit: yesNo,
  records: yesNo,
  qualified: yesNo,
};

export function assess(input) {
  const missing = [],
    errors = [],
    limits = [],
    issues = [];
  const issue = (level, text, section) => issues.push({ level, text, section });
  const invalid = (field, text) => errors.push({ field, text });
  for (const [key, values] of Object.entries(choices)) {
    if (!values.includes(input[key])) missing.push(key);
  }
  if (input.fit === "no")
    issue(
      "stop",
      "Unfit or impaired. Do not fly. Notify the operator.",
      "700.102",
    );
  if (input.qualified === "no")
    issue("stop", "Pilot or operator requirements are not met. Do not assign.");
  const out = [
    [
      "mission",
      "other",
      "Only medical evacuation and related aircraft positioning are covered.",
      "700.100",
    ],
    [
      "part",
      "other",
      "Only Subparts 703, 704 and 705 are supported.",
      "700.100",
    ],
    [
      "crew",
      "augmented",
      "Additional crew require separate rest-facility and duty checks.",
      "700.131",
    ],
    [
      "availability",
      "reserve",
      "Reserve requires a separate rest and notification assessment.",
      "700.134",
    ],
    [
      "ordinary",
      "no",
      "Special rules or exemptions require an operator assessment.",
      "700.100",
    ],
  ];
  for (const [key, value, reason, section] of out) {
    if (input[key] === value) issue("scope", reason, section);
  }
  const result = (times = {}) => {
    const has = (level) => issues.some((i) => i.level === level);
    const state = has("stop")
      ? "stop"
      : has("scope")
        ? "scope"
        : errors.length
          ? "invalid"
          : has("block")
            ? "block"
            : has("review")
              ? "review"
              : missing.length
                ? "incomplete"
                : "within";
    return { state, issues, errors, missing, limits, ...times };
  };
  if (issues.some((i) => i.level === "scope")) return result();
  const read = (key, parser = parseDuration) => {
    const value = input[key];
    if (!value) {
      missing.push(key);
      return null;
    }
    const n = parser(value);
    if (n === null)
      invalid(
        key,
        parser === utc
          ? "Enter a valid UTC date and time."
          : "Use hours and two digits for minutes, e.g. 6:05.",
      );
    return n;
  };
  const released = read("released", utc),
    start = read("start", utc),
    end = read("end", utc);
  const travel = read("travel"),
    flight = read("flight");
  const previousEnd = input.long === "due" ? read("previousEnd", utc) : null;
  if (flight === 0) invalid("flight", "Enter a positive planned flight time.");
  if (released !== null && start !== null && released > start)
    invalid("start", "Start must follow release from previous duty.");
  if (previousEnd !== null && released !== null && previousEnd > released)
    invalid("previousEnd", "The previous flight must end by duty release.");
  const duty = start !== null && end !== null ? end - start : null;
  if (duty !== null && duty <= 0)
    invalid(
      "end",
      "End must follow start. Check the date for overnight duties.",
    );
  if (duty > 0 && flight > duty)
    invalid("flight", "Flight time cannot exceed the flight duty period.");
  if (input.records === "no")
    issue(
      "review",
      "Reconcile the pilot’s complete records before relying on these totals.",
      "700.101",
    );
  if (input.notice === "no")
    issue(
      "block",
      "Advance notice of rest and time off is required (also see CAR 700.119).",
      "700.116",
    );
  if (input.timeOff === "no")
    issue(
      "block",
      "No qualifying period free from duty. Advise the operator.",
      "700.119",
    );
  const periods = windows.filter(
    (w) => w.key !== "h24" || input.crew === "single",
  );
  const logged = periods.map((w) => read(w.key));
  logged.forEach((n, index) => {
    if (n === null) return;
    const { key, days } = periods[index];
    if (n > days * 1440) invalid(key, "Hours cannot exceed the entire window.");
    else if (index && logged[index - 1] !== null && n < logged[index - 1])
      invalid(key, "A longer window cannot have fewer hours.");
    else if (
      input.mode === "peak" &&
      flight !== null &&
      duty <= 1440 &&
      n < flight
    )
      invalid(key, "Projected peaks must include the proposed flight time.");
    else if (
      input.mode === "prior" &&
      key === "h24" &&
      start !== null &&
      released !== null &&
      n > Math.max(0, 1440 - (start - released))
    )
      invalid(key, "Prior flight time overlaps the stated time off duty.");
  });
  if (
    errors.length ||
    ["mission", "part", "aircraft", "crew", "availability", "ordinary"].some(
      (k) => missing.includes(k),
    )
  )
    return result();
  const times = {};
  function check(
    label,
    actual,
    limit,
    section,
    minimum = false,
    possible = false,
  ) {
    const margin = minimum ? actual - limit : limit - actual;
    limits.push({
      label,
      actual,
      limit,
      section,
      minimum,
      margin,
      possible: possible && margin < 0,
    });
    if (margin < 0) {
      const reason = minimum ? " short" : " over";
      issue(
        possible ? "review" : "block",
        label +
          " · " +
          hours(-margin) +
          reason +
          (possible ? " before roll-off. Verify projected peaks." : "."),
        section,
      );
    }
  }
  if (start !== null && duty !== null) {
    times.latest = start + 14 * 60;
    check("Flight duty", duty, 14 * 60, "700.104");
    if (duty > 12 * 60) times.longDuty = true;
  }
  if (released !== null && start !== null && travel !== null) {
    times.restReady = released + 600 + travel;
    check(
      "Time off incl. travel",
      start - released,
      600 + travel,
      "700.116",
      true,
    );
    if (previousEnd !== null) {
      check(
        "After three long duties",
        start - previousEnd,
        1440,
        "700.120",
        true,
      );
      times.restReady = Math.max(times.restReady, previousEnd + 1440);
    }
  }
  if (missing.includes("mode") || flight === null) return result(times);
  const caps = {
    d7: input.part === "703" || input.aircraft === "heli" ? 60 : 40,
    d30: input.availability === "call" ? 100 : 120,
  };
  periods.forEach((w, i) => {
    if (logged[i] === null) return;
    const cap = (w.cap ?? caps[w.key]) * 60;
    const estimate = input.mode === "prior";
    const total = logged[i] + (estimate ? flight : 0);
    // Adding the full assignment to a pre-duty total gives an upper bound.
    // Exceeding it alone cannot establish a breach if prior time ages out.
    check(w.label, total, cap, "700.103", false, estimate && flight <= cap);
  });
  return result(times);
}
