import { assess, hours, stamp, source, windows } from "./rules.js";
import { example } from "./example.js";

const id = (key) => document.getElementById(key);
const form = document.querySelector("form");
const field = (key) => form.elements.namedItem(key);
const yesNo = { yes: "Yes", no: "No" };
const fields = {
  assignment: [
    [
      "mission",
      "Mission",
      {
        medevac: "Medical evacuation",
        position: "MEDEVAC aircraft positioning",
        other: "Other / mixed duty",
      },
      true,
    ],
    [
      "part",
      "CARs subpart",
      {
        703: "703 · Air taxi",
        704: "704 · Commuter",
        705: "705 · Airline",
        other: "702 or other",
      },
    ],
    ["aircraft", "Aircraft", { plane: "Aeroplane", heli: "Helicopter" }],
    [
      "crew",
      "Flight crew",
      { two: "Two pilots", single: "Single pilot", augmented: "Augmented" },
    ],
    [
      "availability",
      "Availability",
      {
        line: "Scheduled",
        call: "On call · ≤ 1 h",
        reserve: "Reserve · > 1 h",
      },
    ],
    [
      "ordinary",
      "Standard duties only, previous and proposed?",
      { yes: "Yes, standard duties", no: "Special conditions or unsure" },
      true,
      "Exclude standby, delays, split duty, extensions, post-duty positioning, travel across more than four time zones, transoceanic flights, controlled rest and exemptions.",
    ],
  ],
  times: [
    ["released", "Previous duty release", "date", true],
    ["travel", "Total travel for rest", "duration"],
    ["flight", "Planned flight time", "duration"],
    ["start", "Flight duty start", "date", true],
    ["end", "Final engines off / rotors stopped", "date", true],
    [
      "long",
      "Last three flight duties each over 12 hours?",
      {
        no: "No",
        due: "Yes · not both breaks ≥ 24 h",
        both: "Yes · rested ≥ 24 h between each",
      },
      true,
    ],
    ["previousEnd", "Previous engines off / rotors stopped", "date", true],
  ],
  totals: [
    [
      "mode",
      "How are hours reported?",
      { prior: "Totals before duty", peak: "Verified projected peaks" },
      true,
    ],
  ],
  windows: windows.map((w) => [w.key, w.label, "duration"]),
  checks: [
    [
      "timeOff",
      "Qualifying time free from duty · 700.119",
      {
        7: "36 h in each 7-day period",
        17: "3 days in each 17-day period",
        19: "4 days in each 19-day period",
        no: "None satisfied",
      },
      true,
      "Each break must be consecutive and cover the applicable roster requirement.",
    ],
    [
      "notice",
      "Advance notice given for rest, time off and their durations?",
      yesNo,
      true,
    ],
    ["records", "Complete records and rolling windows verified?", yesNo, true],
    [
      "qualified",
      "Licence, medical, ratings, recency and operator rules verified and met?",
      yesNo,
      true,
    ],
    [
      "fit",
      "Fit for duty and expected to remain fit?",
      yesNo,
      true,
      "No disqualifying fatigue, alcohol in the past 12 hours, alcohol influence or impairing drugs. See CARs 602.02–03 and 700.102.",
    ],
  ],
};
for (const [group, items] of Object.entries(fields)) {
  for (const [key, title, type, wide, hint] of items) {
    const label = document.createElement("label");
    if (wide) label.className = "wide";
    label.htmlFor = "in-" + key;
    label.textContent = title;
    let input;
    if (typeof type === "object") {
      input = document.createElement("select");
      input.add(new Option("Select…", ""));
      for (const [code, text] of Object.entries(type))
        input.add(new Option(text, code));
    } else {
      input = document.createElement("input");
      if (type === "date") input.type = "datetime-local";
      else {
        input.placeholder = "H:MM";
        input.maxLength = 7;
        input.spellcheck = false;
        input.autocapitalize = "off";
      }
    }
    input.id = label.htmlFor;
    input.name = key;
    input.required = true;
    if (hint) {
      const tip = document.createElement("span");
      tip.className = "hint";
      tip.id = key + "-hint";
      tip.textContent = hint;
      label.append(tip);
      input.setAttribute("aria-describedby", tip.id);
    }
    label.append(input);
    id(group).append(label);
  }
}

const states = {
  within: [
    "Within checked limits",
    "All entered checks meet the selected limits. The pilot and operator retain the dispatch decision.",
  ],
  stop: [
    "Do not assign",
    "A pilot safety or qualification check failed. Contact the operator.",
  ],
  block: [
    "Limits not met",
    "Do not assign as entered. Advise the operator and revise the plan.",
  ],
  scope: [
    "Outside scope",
    "No duty assessment. Refer this assignment to the operator.",
  ],
  incomplete: [
    "Check incomplete",
    "Complete all applicable fields. Unknown values cannot be treated as zero.",
  ],
  review: [
    "Operator review",
    "No eligibility conclusion. Verify the flagged items against operator records.",
  ],
  invalid: [
    "Check your entries",
    "Correct the highlighted entries to resume the calculation.",
  ],
};
function node(tag, text, cls) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
function link(section, text = "CAR " + section) {
  const el = node("a", text);
  el.href = source(section);
  el.target = "_blank";
  el.rel = "noopener noreferrer";
  return el;
}
for (const section of [
  "101.01",
  "602.02",
  "602.03",
  "700.01",
  "700.19",
  "700.100",
  "700.101",
  "700.102",
  "700.103",
  "700.104",
  "700.116",
  "700.117",
  "700.118",
  "700.119",
  "700.120",
  "700.121",
  "700.131",
  "700.132",
  "700.133",
  "700.134",
  "700.135",
  "700.200",
])
  id("sections").append(link(section, section));

const mobile = window.matchMedia("(max-width:740px)");
const breakdown = id("breakdown");
breakdown.open = !mobile.matches;
mobile.addEventListener("change", () => {
  breakdown.open = !mobile.matches;
});
let demo = true,
  edited = false;
function toggle(key, visible) {
  const input = field(key);
  input.closest("label").hidden = !visible;
  input.disabled = !visible;
  if (!visible) input.value = "";
}
function render() {
  toggle("previousEnd", field("long").value === "due");
  toggle("h24", field("crew").value === "single");
  const input = Object.fromEntries(new FormData(form));
  const r = assess(input);
  const prior = input.mode === "prior";
  id("basis").textContent = prior
    ? "Enter totals immediately before duty. The tool adds all planned flight time without subtracting hours that may expire. If this exceeds a limit, use verified peaks."
    : input.mode === "peak"
      ? "Enter the highest total reached in each window during this assignment, including planned flight time. Do not enter starting or end-only totals."
      : "Choose starting totals or operator-verified maximum totals during the assignment.";
  id("mode").textContent = demo ? "Fictional example" : "Your check";
  id("example").hidden = demo && !edited;
  id("new").textContent = demo ? "Start new check" : "Clear check";
  id("caption").textContent =
    (demo ? "Example" : "Assessment") +
    " · " +
    (input.part && input.part !== "other" ? "CARs " + input.part : "MEDEVAC");
  id("report").dataset.state = r.state;
  id("verdict").textContent = states[r.state][0];
  id("reason").textContent = states[r.state][1];
  id("bounds").replaceChildren();
  for (const [title, value] of [
    ["Rest minimum reached", r.restReady],
    ["14-hour duty limit", r.latest],
  ]) {
    if (value === undefined) continue;
    const row = node("div", title);
    row.append(node("strong", stamp(value)));
    id("bounds").append(row);
  }
  for (const el of form.elements) el.removeAttribute("aria-invalid");
  const alerts = id("alerts");
  alerts.replaceChildren();
  for (const { text, section } of r.issues) {
    const p = node("p", text + " ", "flag");
    if (section) p.append(link(section));
    alerts.append(p);
  }
  for (const { text, field: key } of r.errors) {
    field(key).setAttribute("aria-invalid", "true");
    const fix = node("button", text, "fix");
    fix.onclick = () => field(key).focus();
    alerts.append(fix);
  }
  if (r.missing.length && !r.issues.some((i) => i.level === "scope")) {
    const next = node(
      "button",
      r.missing.length + " unanswered · Go to next field →",
      "fix",
    );
    next.onclick = () => field(r.missing[0]).focus();
    alerts.append(next);
  }
  breakdown.hidden = !r.limits.length;
  const bars = id("bars");
  bars.replaceChildren();
  let first = true;
  for (const limit of r.limits) {
    const {
      label,
      actual,
      limit: max,
      margin,
      minimum,
      section,
      possible,
    } = limit;
    if (first && section === "700.103") {
      bars.append(
        node(
          "h3",
          prior ? "Flight time · upper bounds" : "Flight time · verified peaks",
        ),
      );
      first = false;
    }
    const row = node("div", "", "metric");
    const head = node("div", label);
    head.append(
      node(
        "strong",
        hours(actual) + " / " + hours(max) + (minimum ? " min." : " max."),
      ),
    );
    const bar = node("div", "", "track");
    const fill = node("span", "");
    fill.style.width = Math.min(100, (100 * actual) / max) + "%";
    bar.append(fill);
    const desc = node(
      "div",
      margin === 0
        ? "At limit"
        : hours(Math.abs(margin)) +
            (margin < 0
              ? minimum
                ? " short"
                : possible
                  ? " potential excess"
                  : " over"
              : minimum
                ? " extra"
                : prior && section === "700.103"
                  ? " margin or more"
                  : " remaining"),
      "sub",
    );
    desc.append(link(section));
    row.classList.toggle("bad", margin < 0);
    row.append(head, bar, desc);
    bars.append(row);
  }
  id("foot").textContent =
    (r.longDuty
      ? "Over 12 hours. Check the next assignment under 700.120. "
      : "") +
    "Times in UTC. Durations in hours and minutes. No dispatch authorization.";
}
function load(sample) {
  demo = sample;
  edited = false;
  for (const input of form.elements)
    if (input.name) input.value = sample ? (example[input.name] ?? "") : "";
  render();
}
form.addEventListener("input", (event) => {
  edited = true;
  const name = event.target.name;
  if (
    name === "mode" ||
    (field("mode").value === "peak" &&
      ["flight", "start", "end"].includes(name))
  ) {
    windows.forEach((w) => (field(w.key).value = ""));
  }
  if (!demo && windows.some((w) => w.key === name)) field("records").value = "";
  if (
    !demo &&
    [
      "start",
      "end",
      "released",
      "flight",
      "part",
      "mission",
      "crew",
      "availability",
      "aircraft",
      "mode",
      "travel",
      "long",
      "previousEnd",
    ].includes(name)
  ) {
    for (const [key] of fields.checks) field(key).value = "";
  }
  render();
});
form.onsubmit = (event) => {
  event.preventDefault();
  render();
  breakdown.open = true;
  id("report").focus();
  id("report").scrollIntoView();
};
id("example").onclick = () => load(true);
id("new").onclick = () => {
  load(false);
  field("mission").focus({ preventScroll: true });
  form.scrollIntoView();
};
load(true);
id("app").hidden = false;
id("loading").hidden = true;
