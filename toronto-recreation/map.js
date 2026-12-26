// Coordinates are 1/10000° from 80° W, 44° N. Correct longitude at Toronto's latitude.
const project = ([lon, lat]) => [(lon + 80) * 10000, (44 - lat) * 10000];
const aspect = Math.cos((43.7 * Math.PI) / 180);
const centre = [6230, 2830];
function geometry(lines) {
  const path = new Path2D();
  for (const [[x, y], ...rest] of lines) {
    path.moveTo(x, y);
    for (const p of rest) path.lineTo(...p);
  }
  return path;
}

export function createMap(canvas, layers, select, limit) {
  const [land, rivers, roads, highways] = layers.map(geometry);
  const ctx = canvas.getContext("2d");
  let width,
    height,
    scale,
    zoom = 1,
    focus = centre,
    results = [],
    markers = [],
    location,
    highlight;
  const screen = ([x, y]) => [
    (x - focus[0]) * scale * aspect + width / 2,
    (y - focus[1]) * scale + height / 2,
  ];
  const world = (x, y) => [
    focus[0] + x / (scale * aspect),
    focus[1] + y / scale,
  ];
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const visible = (x, y) => x >= 0 && y >= 0 && x <= width && y <= height;
  const area = document.querySelector("#area");
  function paint() {
    if (!width || !height) return;
    scale = Math.min((width - 48) / 3850, (height - 64) / 2800) * zoom;
    const dpr = canvas.width / width;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#b6dfe7";
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate(...screen([0, 0]));
    ctx.scale(aspect * scale, scale);
    // Surrounding land is schematic. The detailed shoreline follows City polygons.
    ctx.fillStyle = "#eeece1";
    ctx.fill(
      geometry([
        [
          [-1e5, -1e5],
          [1e5, -1e5],
          [1e5, 1300],
          [8720, 1990],
          [7600, 2330],
          [5600, 3000],
          [4500, 3960],
          [4190, 4130],
          [-1e5, 1e5],
        ],
      ]),
    );
    ctx.fillStyle = "#d4e8cf";
    ctx.fill(land);
    function stroke(p, color, w) {
      ctx.strokeStyle = color;
      ctx.lineWidth = w / scale;
      ctx.stroke(p);
    }
    stroke(land, "#9ebea8", 1.4);
    ctx.clip(land);
    stroke(roads, "#fffef6", Math.min(4, 1.35 + zoom * 0.18));
    stroke(rivers, "#8ec8dc", 2.4);
    stroke(highways, "#fffcf0", 4);
    stroke(highways, "#efbf72", 2.1);
    ctx.restore();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    function label(t, p, color, size) {
      ctx.font = "600 " + size + "px Plex, sans-serif";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#ffffffa8";
      ctx.strokeText(t, ...screen(p));
      ctx.fillStyle = color;
      ctx.fillText(t, ...screen(p));
    }
    label("Lake Ontario", [8100, 3630], "#35778c", width < 500 ? 11 : 16);
    markers = [];
    const radius = width < 500 ? 45 : 57;
    for (const place of results) {
      if (!place.point) continue;
      const [x, y] = screen(place.xy);
      if (!visible(x, y)) continue;
      let group,
        closest = radius;
      for (const candidate of markers) {
        const dist = Math.hypot(candidate.x - x, candidate.y - y);
        if (dist < closest) {
          group = candidate;
          closest = dist;
        }
      }
      if (group) group.places.push(place);
      else markers.push({ x, y, places: [place] });
    }
    for (const [t, x, y] of [
      ["ETOBICOKE", 4430, 3260],
      ["NORTH YORK", 5900, 2190],
      ["SCARBOROUGH", 7870, 2230],
      ["TORONTO", 6170, 3390],
      ["EAST YORK", 6760, 2980],
    ]) {
      const [px, py] = screen([x, y]);
      if (
        !markers.some(
          (g) =>
            Math.abs(g.x - px) < (width < 500 ? 55 : 70) &&
            Math.abs(g.y - py) < 26,
        )
      )
        label(t, [x, y], "#416253", width < 500 ? 10 : 13);
    }
    function dot(x, y, r, fill) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2.3;
      ctx.stroke();
    }
    for (const group of markers) {
      const { x, y, places } = group,
        n = places.length;
      const active = highlight && places.includes(highlight);
      const r = n === 1 ? 9 : width < 500 ? 15 : 18;
      ctx.shadowColor = "#12372d45";
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 2;
      dot(x, y, r, active ? "#ba431d" : n === 1 ? "#e65a27" : "#056455");
      ctx.shadowBlur = ctx.shadowOffsetY = 0;
      if (n > 1) {
        ctx.font = "bold " + (width < 500 ? 12 : 14) + "px Plex, sans-serif";
        ctx.fillStyle = "white";
        ctx.fillText(n, x, y + 0.5);
      }
    }
    if (location) dot(...screen(project(location)), 6, "#1968da");
  }
  function view(position, factor) {
    zoom = clamp(factor, 1, 48);
    focus =
      zoom === 1
        ? centre
        : [clamp(position[0], 3600, 8850), clamp(position[1], 1440, 4200)];
    canvas.style.touchAction = zoom === 1 ? "pan-y" : "none";
    area.hidden = zoom === 1;
    paint();
  }
  document.querySelector("#plus").onclick = () => view(focus, zoom * 2);
  document.querySelector("#minus").onclick = () => view(focus, zoom / 2);
  document.querySelector("#fit").onclick = () => {
    view(centre, 1);
    limit(null);
  };
  area.onclick = () => {
    limit(new Set(results.filter((p) => p.xy && visible(...screen(p.xy)))));
    area.hidden = true;
  };
  const hit = (x, y) => markers.find((g) => Math.hypot(g.x - x, g.y - y) < 22);
  canvas.onkeydown = (e) => {
    const movement = {
      ArrowLeft: [-80, 0],
      ArrowRight: [80, 0],
      ArrowUp: [0, -80],
      ArrowDown: [0, 80],
    }[e.key];
    if (movement && zoom > 1) {
      e.preventDefault();
      view(world(...movement), zoom);
    } else if (["+", "="].includes(e.key)) view(focus, zoom * 2);
    else if (e.key === "-") view(focus, zoom / 2);
  };
  let drag;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.offsetX, y: e.offsetY, origin: focus, moved: false };
  };
  canvas.onpointermove = (e) => {
    if (!e.isPrimary) return;
    if (!drag) {
      canvas.style.cursor = hit(e.offsetX, e.offsetY)
        ? "pointer"
        : zoom > 1
          ? "grab"
          : "default";
      return;
    }
    const dx = drag.x - e.offsetX,
      dy = drag.y - e.offsetY;
    if (Math.hypot(dx, dy) > 5) drag.moved = true;
    if (drag.moved && zoom > 1) {
      focus = drag.origin;
      view(world(dx, dy), zoom);
    }
  };
  canvas.onpointercancel = () => {
    drag = null;
  };
  canvas.onpointerup = (e) => {
    if (!drag || !e.isPrimary) return;
    const click = !drag.moved;
    drag = null;
    const g = click && hit(e.offsetX, e.offsetY);
    if (!g) return;
    if (g.places.length === 1) select(g.places[0]);
    else if (zoom >= 48) {
      limit(new Set(g.places));
      area.hidden = true;
    } else view(g.places[0].xy, zoom * 2.6);
  };
  new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * devicePixelRatio;
    canvas.height = height * devicePixelRatio;
    paint();
  }).observe(canvas);
  return {
    show(places, here, reset) {
      results = places;
      location = here;
      highlight = null;
      for (const p of results) if (p.point) p.xy = project(p.point);
      if (reset) {
        const close =
          here &&
          here[0] > -79.64 &&
          here[0] < -79.12 &&
          here[1] > 43.58 &&
          here[1] < 43.86;
        view(close ? project(here) : centre, close ? 6 : 1);
      } else paint();
    },
    mark(place) {
      highlight = place;
      paint();
    },
  };
}
