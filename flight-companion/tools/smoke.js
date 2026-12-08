// Smoke test: runs the Scriptable half of FlightCompanion.js against stub Scriptable classes.
// Catches typos / ReferenceErrors / bad calls in OUR code (not real iOS rendering). Run: node tools/smoke.js
const fs = require("fs"), os = require("os"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "FlightCompanion.js"), "utf8");
const docs = fs.mkdtempSync(path.join(os.tmpdir(), "fc-"));
fs.copyFileSync(path.join(__dirname, "..", "trips", "example.json"), path.join(docs, "flight-companion-trip.json"));

const log = [];
const stub = (name) => new Proxy(function () {}, {
  get: (t, k) => (k === "then" ? undefined : k === Symbol.toPrimitive ? () => name : stub(`${name}.${String(k)}`)),
  apply: () => stub(`${name}()`),
  construct: () => stub(`new ${name}`),
  set: () => true,
});
const texts = [];
class ListWidget { constructor() { return new Proxy(this, { get: (t, k) => (k in t ? t[k] : stub("w." + String(k))), set: () => true }); }
  addText(s) { texts.push(String(s)); return stub("text"); } addStack() { return stub("stack"); } }
const Stack = ListWidget;
const mkStack = () => new Proxy({}, { get: (t, k) => k === "then" ? undefined : k === "addText" ? (s) => { texts.push(String(s)); return stub("t"); } : k === "addStack" ? mkStack : k === "addDate" ? () => stub("d") : () => stub("x"), set: () => true });
ListWidget = undefined;
const fm = { documentsDirectory: () => docs, joinPath: (a, b) => path.join(a, b), fileExists: (p) => fs.existsSync(p), readString: (p) => fs.readFileSync(p, "utf8"), writeString: (p, s) => fs.writeFileSync(p, s), remove: (p) => fs.unlinkSync(p) };
const mkWidget = () => new Proxy({}, { get: (t, k) => k === "then" ? undefined : k === "addText" ? (s) => { texts.push(String(s)); return stub("t"); } : k === "addStack" ? mkStack : () => stub("w." + String(k)), set: () => true });
const G = {
  args: {}, config: { runsInWidget: true, widgetFamily: process.argv[2] || "medium" },
  Script: { setShortcutOutput: (v) => log.push('out=' + v), setWidget: (w) => log.push("setWidget"), complete: () => log.push("complete") },
  ListWidget: function () { return mkWidget(); },
  FileManager: { local: () => fm, iCloud: () => fm },
  Keychain: { contains: () => false, get: () => null, set: () => {} },
  Color: Object.assign(function (h, a) { return { h, a }; }, { dynamic: (l, d) => ({ l, d }) }),
  Font: new Proxy({}, { get: () => () => ({}) }),
  SFSymbol: { named: () => ({ applyFont() {}, image: {} }) },
  Point: function () {}, Rect: function () {}, Path: function () { return stub("path"); }, LinearGradient: function () { return {}; },
  DrawContext: function () { return { getImage: () => ({}), addPath() {}, setFillColor() {}, fillPath() {} }; },
  Size: function (w, h) { this.w = w; this.h = h; },
  URLScheme: { forRunningScript: () => "scriptable:///run" },
  UITable: function () { const rows = []; return { rows, showSeparators: true, addRow: (r) => rows.push(r), removeAllRows() { rows.length = 0; }, reload() {}, present: async () => log.push("table rows=" + rows.length) }; },
  UITableRow: function () { return { addText: (t, s) => { texts.push(t + (s ? " | " + s : "")); return stub("cell"); }, set onSelect(v) {}, set height(v) {}, set dismissOnSelect(v) {} }; },
  Alert: function () { return { addAction() {}, addCancelAction() {}, addTextField() {}, addSecureTextField() {}, present: async () => 0, presentSheet: async () => 0, textFieldValue: () => '' }; }, Pasteboard: { paste: () => '' }, Photos: {}, Camera: {}, Data: {}, Request: function () {},
};
const names = Object.keys(G);
const run = new (Object.getPrototypeOf(async function () {}).constructor)(...names, src);
(async () => {
  for (const [label, cfg] of [["small", { runsInWidget: true, widgetFamily: "small" }], ["medium", { runsInWidget: true, widgetFamily: "medium" }], ["large", { runsInWidget: true, widgetFamily: "large" }], ["accessoryRectangular", { runsInWidget: true, widgetFamily: "accessoryRectangular" }], ["accessoryInline", { runsInWidget: true, widgetFamily: "accessoryInline" }], ["accessoryCircular", { runsInWidget: true, widgetFamily: "accessoryCircular" }], ["app", { runsInWidget: false }]]) {
    log.length = 0; texts.length = 0;
    G.config = cfg;
    await run(...names.map((n) => G[n]));
    console.log(label.padEnd(22), log.join(", "), "|", texts.slice(0, 40).join(" / ").slice(0, 150));
  }
  // Import path: OCR text handed over like a Shortcut would (passes + bag tag), starting from an empty file.
  fs.unlinkSync(path.join(docs, 'flight-companion-trip.json'));
  const fx = (n) => fs.readFileSync(path.join(__dirname, 'fixtures', n), 'utf8');
  log.length = 0; texts.length = 0;
  G.config = { runsInWidget: false };
  G.args = { shortcutParameter: fx('two-passes-one-photo.txt') + '\n---\n' + fx('bag-tag.txt') };
  await run(...names.map((n) => G[n]));
  const saved = JSON.parse(fs.readFileSync(path.join(docs, 'flight-companion-trip.json'), 'utf8'));
  if (saved.legs.length !== 3 || saved.pnr !== 'ABC123') throw new Error('import did not save the expected trip');
  console.log('import'.padEnd(22), log.join(', '), '| saved legs:', saved.legs.map((l) => l.flight + ':' + (l.gate || '-')).join(' '));
})().catch((e) => { console.error("FAILED:", e); process.exit(1); });