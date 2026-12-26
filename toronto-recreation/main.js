import { createMap } from "./map.js";
import {
  now,
  matches,
  distance,
  dateLabel,
  weekdays,
  schedule,
} from "./schedule.js";

const $ = (s) => document.querySelector(s);
const query = $("#query"),
  activity = $("#activity"),
  district = $("#district"),
  when = $("#when"),
  time = $("#time");
const dialog = $("dialog"),
  detail = $("#detail"),
  results = $("#results"),
  message = $("#message");
const key = "toronto-recreation.saved.v1";
let saved = new Set();
try {
  saved = new Set(JSON.parse(localStorage.getItem(key)));
} catch {
  /* Storage may be disabled. */
}
let savedOnly = false,
  mode = "places",
  here = null,
  area = null,
  places = [],
  map,
  programs,
  updated;
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
function node(tag, text, cls) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
function button(text, click, cls) {
  const b = node("button", text, cls);
  b.onclick = click;
  return b;
}
function link(text, url) {
  const a = node("a", text);
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}
function city(p) {
  const root =
    "https://www.toronto.ca/explore-enjoy/parks-recreation/places-spaces/";
  return (
    root +
    (p.id === 3853
      ? "beaches-gardens-attractions/biidaasige-park/"
      : "parks-and-recreation-facilities/location/?id=" + p.id)
  );
}
async function load(name) {
  const compressed = "DecompressionStream" in window;
  const res = await fetch("./" + name + (compressed ? ".bin" : ".json"));
  if (!res.ok) throw Error("Data unavailable");
  if (!compressed) return res.json();
  return new Response(
    res.body.pipeThrough(new DecompressionStream("gzip")),
  ).json();
}
function loadPrograms() {
  if (!programs)
    programs = load("programs")
      .then((data) => {
        if (data.updated !== updated) throw Error("Schedule changed");
        for (const p of places) {
          p.sessions = data.courses[p.id] || [];
          for (const c of p.sessions) c.search = normalize(c[6] + " " + c[7]);
        }
      })
      .catch((error) => {
        programs = null;
        throw error;
      });
  return programs;
}
const activities = {
  places: {
    Pools: /pool/i,
    Playgrounds: /playground/i,
    Pickleball: /pickleball/i,
    Tennis: /tennis/i,
    Skating: /rink|skating/i,
    "Splash pads": /splash pad/i,
    Basketball: /basketball/i,
    "Dog parks": /off.leash/i,
    "Bike trails": /bike trail/i,
    "Community centres": /community centre/i,
    Washrooms: /washroom/i,
  },
  programs: {
    Swimming: /swim|aquatic|lifesav|waterpolo/,
    Skating: /skat|hockey/,
    Fitness: /fitness|yoga|pilates/,
    Sports: /sports|ball|badminton|tennis/,
    Pickleball: /pickleball/,
    Basketball: /basketball/,
    Yoga: /yoga/,
    Arts: /\barts?\b|dance|music|painting/,
    Camps: /camp/,
    Skiing: /\bski(ing|s)?\b|snowboard/,
  },
};
function fields() {
  const all = mode === "places";
  const options = activities[all ? "places" : "programs"];
  activity.replaceChildren(
    new Option(all ? "All amenities" : "All activities", ""),
    ...Object.keys(options).map((t) => new Option(t, t)),
  );
  time.hidden = when.hidden = all;
  time.value = "";
  when.replaceChildren(
    new Option(mode === "drop" ? "Any date" : "Any day", ""),
  );
  if (mode === "drop") {
    const today = now().day;
    const dates = new Set(
      places.flatMap((p) =>
        p.sessions.filter((c) => !c[4] && c[0] >= today).map((c) => c[0]),
      ),
    );
    for (const day of [...dates].sort((a, b) => a - b))
      when.add(
        new Option(
          (day === today ? "Today · " : "") + dateLabel(day, true),
          day,
        ),
      );
  } else weekdays.forEach((d, i) => when.add(new Option(d, i)));
}
function saveButton(p, full = false) {
  const b = button(
    "",
    () => {
      if (saved.has(p.id)) saved.delete(p.id);
      else saved.add(p.id);
      try {
        localStorage.setItem(key, JSON.stringify([...saved]));
      } catch {
        message.textContent =
          "Storage unavailable. Favourites will only last in this tab.";
      }
      update();
      $("#total").textContent = saved.size;
      if (savedOnly) render(false, true);
      else if (full) {
        const cardSave = results.querySelector('[data-save="' + p.id + '"]');
        cardSave?.replaceWith(saveButton(p));
      }
    },
    "save",
  );
  b.dataset.save = p.id;
  function update() {
    const value = saved.has(p.id);
    b.replaceChildren($(".heart").cloneNode(true));
    if (full) b.append(value ? "Saved" : "Save");
    b.setAttribute("aria-label", (value ? "Unsave " : "Save ") + p.name);
    b.setAttribute("aria-pressed", value);
  }
  update();
  return b;
}
function card(p) {
  const row = node("article");
  const open = button("", () => openPlace(p), "place");
  const meta = p.km == null ? p.district : p.km.toFixed(1) + " km";
  open.append(
    node("small", [p.type, meta].filter(Boolean).join(" · ")),
    node("strong", p.name),
    node("span", p.addr),
  );
  if (p.hits.length) {
    const next = p.hits[0];
    open.append(node("b", next[6]), node("span", schedule(next)));
  } else {
    const amenities = p.amenities.slice();
    const filter = activities.places[activity.value];
    if (filter)
      amenities.sort((a, b) => Number(filter.test(b)) - Number(filter.test(a)));
    if (amenities.length)
      open.append(node("span", amenities.slice(0, 3).join(" · "), "features"));
  }
  if (!p.point) open.append(node("span", "List only · No map location"));
  row.append(open, saveButton(p));
  row.onmouseenter = open.onfocus = () => map?.mark(p);
  row.onmouseleave = open.onblur = () => map?.mark(null);
  return row;
}
function paginate(container, items, make, n) {
  let at = 0;
  function more() {
    const batch = items.slice(at, at + n);
    at += batch.length;
    container.append(...batch.map(make));
    if (at < items.length) {
      const b = button(
        "Show more (" + (items.length - at).toLocaleString("en-CA") + ")",
        () => {
          b.remove();
          more();
        },
        "more",
      );
      container.append(b);
    }
  }
  more();
}
function render(reset = true, preserve = false) {
  if (reset) area = null;
  const all = mode === "places",
    terms = normalize(query.value).split(" ").filter(Boolean);
  const pattern = activities[all ? "places" : "programs"][activity.value];
  const clock = now();
  const list = [];
  for (const p of places) {
    if (
      (savedOnly && !saved.has(p.id)) ||
      (district.value && p.district !== district.value)
    )
      continue;
    if (all && pattern && !pattern.test(p.type + " " + p.amenities.join(" ")))
      continue;
    const missing = terms.filter((t) => !p.search.includes(t));
    p.hits = [];
    if (!all || missing.length) {
      p.hits = p.sessions.filter(
        (c) =>
          (all || Boolean(c[4]) === (mode === "courses")) &&
          matches(c, clock, when.value, time.value) &&
          (!all && pattern ? pattern.test(c.search) : true) &&
          missing.every((t) => c.search.includes(t)),
      );
      if (!p.hits.length) continue;
    }
    p.km = here && p.point ? distance(here, p.point) : null;
    list.push(p);
  }
  const shown = area ? list.filter((p) => area.has(p)) : list;
  shown.sort((a, b) =>
    here
      ? (a.km ?? Infinity) - (b.km ?? Infinity)
      : !all
        ? a.hits[0][0] - b.hits[0][0] || a.hits[0][1] - b.hits[0][1]
        : b.amenities.length - a.amenities.length ||
          a.name.localeCompare(b.name),
  );
  map?.show(list, here, reset);
  $("#total").textContent = saved.size;
  $("#saved").setAttribute("aria-pressed", savedOnly);
  $("#near").setAttribute("aria-pressed", !!here);
  $("#count").textContent =
    shown.length.toLocaleString("en-CA") +
    (shown.length === 1 ? " place" : " places") +
    (area ? " in area" : "");
  $("#sort").textContent = here
    ? "Nearest first"
    : all
      ? "Most amenities"
      : "By start date";
  const scroll = results.scrollTop;
  results.replaceChildren();
  if (!shown.length)
    results.append(
      node(
        "p",
        savedOnly && !saved.size
          ? "Tap the heart on any place to save it here."
          : "No matches. Try another activity or clear your filters.",
      ),
      button("Clear filters", resetAll, "more"),
    );
  else paginate(results, shown, card, 20);
  results.scrollTop = preserve ? scroll : 0;
}
let changeId = 0;
async function change(switchMode = false) {
  const id = ++changeId;
  message.textContent = "";
  if (switchMode) fields();
  for (const b of document.querySelectorAll("[data-mode]"))
    b.setAttribute("aria-pressed", b.dataset.mode === mode);
  if (mode !== "places" || query.value.trim()) {
    $("#count").textContent = "Checking schedules…";
    try {
      await loadPrograms();
    } catch {
      if (id !== changeId) return;
      message.textContent =
        "Schedules unavailable. Reload to retry. Place search still works.";
      if (mode !== "places") {
        mode = "places";
        return changeToPlaces();
      }
    }
    if (id !== changeId) return;
    if (mode === "drop" && when.options.length === 1) {
      // A filter may have changed while the initial schedule was loading.
      const selected = [activity.value, time.value];
      fields();
      [activity.value, time.value] = selected;
    }
  }
  render();
}
function changeToPlaces() {
  fields();
  for (const b of document.querySelectorAll("[data-mode]"))
    b.setAttribute("aria-pressed", b.dataset.mode === "places");
  render();
}
let locationRequest = 0;
function resetAll() {
  locationRequest++;
  $("#near").disabled = false;
  query.value = district.value = "";
  savedOnly = false;
  here = null;
  mode = "places";
  change(true);
}
async function openPlace(p) {
  map?.mark(p);
  $("#title").textContent = p.name;
  const actions = node("div", undefined, "actions");
  actions.append(link("City page ↗", city(p)));
  if (p.addr)
    actions.append(
      link(
        "Directions ↗",
        "https://maps.apple.com/?daddr=" +
          encodeURIComponent(p.addr + ", Toronto, ON"),
      ),
    );
  actions.append(saveButton(p, true));
  detail.replaceChildren(
    node("p", [p.addr, p.district, p.access].filter(Boolean).join(" · ")),
    actions,
  );
  if (p.amenities.length) {
    const amenities = node("details");
    amenities.append(
      node("summary", "Amenities (" + p.amenities.length + ")"),
      node("p", p.amenities.join(" · ")),
    );
    detail.append(amenities);
  }
  const modes = node("div", undefined, "modes");
  const sessions = node("section", "Loading schedules…", "sessions");
  detail.append(
    modes,
    node(
      "p",
      "Toronto time · Confirm times, ages, fees and available spots with the City.",
      "note",
    ),
    sessions,
  );
  dialog.showModal();
  dialog.scrollTop = 0;
  try {
    await loadPrograms();
  } catch {
    sessions.textContent = "No schedule loaded. Check the City page.";
    return;
  }
  const current = now();
  const available = p.sessions.filter((c) => matches(c, current));
  const choices = [];
  const hits = p.hits.filter((c) => matches(c, current));
  if (hits.length) choices.push(["Matches", hits]);
  choices.push(
    ["Drop-ins", available.filter((c) => !c[4])],
    ["Registered", available.filter((c) => c[4])],
  );
  function show(items) {
    sessions.replaceChildren();
    if (!items.length)
      sessions.append(node("p", "No current listings in this City snapshot."));
    else
      paginate(
        sessions,
        items,
        (c) => {
          const row = node("article");
          const url = c[4]
            ? "https://anc.ca.apm.activecommunities.com/toronto/activity/search/detail/" +
              c[5] +
              "?onlineSiteId=0&from_original_cui=true"
            : city(p);
          row.append(
            node("strong", c[6]),
            node("div", schedule(c)),
            link(
              (c[4]
                ? "Course"
                : c[7].includes("Reserve")
                  ? "Reservation"
                  : "Drop-in") +
                " #" +
                c[5] +
                " ↗",
              url,
            ),
          );
          return row;
        },
        10,
      );
    for (const [i, b] of [...modes.children].entries())
      b.setAttribute("aria-pressed", choices[i][1] === items);
  }
  for (const [name, items] of choices)
    modes.append(button(name, () => show(items)));
  show(choices.find(([, items]) => items.length)?.[1] || choices[0][1]);
}
$("#close").onclick = () => dialog.close();
dialog.onclose = () => map?.mark(null);
function locate() {
  if (here) {
    here = null;
    render();
    return;
  }
  const near = $("#near"),
    request = ++locationRequest;
  near.disabled = true;
  message.textContent = "Finding your location…";
  function finish(position) {
    if (request !== locationRequest) return;
    near.disabled = false;
    if (!position) {
      message.textContent =
        "Location unavailable. Search by street or choose a district.";
      return;
    }
    here = [position.coords.longitude, position.coords.latitude];
    message.textContent = "";
    render();
  }
  if (!navigator.geolocation) return finish();
  navigator.geolocation.getCurrentPosition(finish, () => finish(), {
    timeout: 10000,
    maximumAge: 60000,
  });
}
async function init() {
  const data = await load("places");
  updated = data.updated;
  $("#updated").textContent = "Program data from " + updated + ".";
  places = data.places.map(
    ([id, name, addr, district, type, point, amenities, access]) => ({
      id,
      name,
      addr,
      district,
      type,
      point,
      amenities,
      access,
      sessions: [],
      search: normalize([name, addr, district, type, ...amenities].join(" ")),
    }),
  );
  fields();
  query.oninput = () => change();
  for (const el of [activity, district, when, time])
    el.onchange = () => change();
  for (const b of document.querySelectorAll("[data-mode]"))
    b.onclick = () => {
      if (mode === b.dataset.mode) return;
      mode = b.dataset.mode;
      change(true);
    };
  $("#saved").onclick = () => {
    savedOnly = !savedOnly;
    change();
  };
  $("#near").onclick = locate;
  $("#clear").onclick = resetAll;
  await change();
  try {
    map = createMap($("canvas"), await load("map"), openPlace, (subset) => {
      area = subset;
      render(false);
    });
    render();
  } catch {
    $(".map").hidden = true;
    message.textContent = "Map unavailable. Browse the list below.";
  }
}
init().catch(() => {
  $("#count").textContent = "Places unavailable";
  results.append(button("Reload", () => location.reload(), "more"));
});
