// Renders ten fake boarding passes / a bag tag to PNG (fake names, fake PNRs). Usage: node gen.js <outdir>
const { chromium } = require("playwright");
const fs = require("fs");
const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });

const css = `body{margin:0;background:#8a8a8a;padding:30px;font-family:Helvetica,Arial,sans-serif}
.p{background:#fff;width:900px;padding:22px 28px;box-sizing:border-box;border-top:14px solid var(--c,#c8102e);margin-bottom:24px;position:relative}
.mono{font-family:"Courier New",monospace}.row{display:flex;gap:40px;margin-top:10px}.l{font-size:11px;color:#444}.v{font-size:30px;font-weight:700}
.s{font-size:15px}.big{font-size:44px;font-weight:700}`;
const page = (body) => `<html><head><style>${css}</style></head><body>${body}</body></html>`;

const acPass = (o) => `<div class="p mono" style="--c:#d6001c"><div class="s">${o.name}<br>${o.fare}<br>ETKT ${o.etkt}</div><div class="l" style="margin-top:8px">Frequent flyer/Voyageur assidu &nbsp; Aeroplan</div>
<div class="row"><div><div class="l">Flight/Vol &nbsp; Date</div><div class="s">${o.fl} ${o.date}</div></div><div><div class="l">From/De</div><div class="s">${o.from}</div></div><div><div class="l">Destination</div><div class="s">${o.to}</div></div></div>
<div class="l" style="margin-top:6px">${o.oper || ""}</div><hr>
<div class="row" style="align-items:flex-end"><div><div class="l">Boarding time<br>Heure d'embarquement</div></div><div class="big">${o.board}</div><div><div class="l">Gate<br>Porte</div></div><div class="big">${o.gate}</div><div><div class="l">Seat<br>Place</div></div><div class="big">${o.seat}</div></div><hr>
<div class="l">GATE CLOSES 15MIN PRIOR TO DEPARTURE/LA PORTE FERME 15MIN AVANT LE DEPART</div><div class="s" style="margin-top:8px">Departure time/Heure de depart &nbsp; ${o.dep}</div>
<div class="l" style="margin-top:14px">Cabin Cabine &nbsp; Y &nbsp; Zone ${o.zone} &nbsp;&nbsp; Flight Vol ${o.fl.replace(" ", "")} &nbsp; Seat Place ${o.seat} &nbsp; Remarks/Observations ${o.rem || ""}</div>
<div class="s" style="margin-top:14px"><b>Boarding Pass</b> | Carte d'acces a bord</div></div>`;

const cases = {
  "01-air-canada": () => acPass({ name: "TESTER ALEX MARIE", fare: "ECO FLEX", etkt: "0141234500001", fl: "AC 0407", date: "09DEC", from: "YUL MONTREAL", to: "YYZ TORONTO", board: "08:15", gate: "24", seat: "6A", dep: "08:45", zone: "3", rem: "SIXF" }),
  "02-united-12h": () => `<div class="p" style="--c:#0a3d91"><div style="font-size:26px;font-weight:700;color:#0a3d91">UNITED</div><div class="s" style="margin-top:6px">TESTER/ALEX MS</div>
<div class="row"><div><div class="l">FLIGHT</div><div class="v">UA 1234</div></div><div><div class="l">DATE</div><div class="v" style="font-size:22px">Tue, Dec 8</div></div></div>
<div class="row"><div><div class="l">FROM</div><div class="v">ORD</div><div class="s">Chicago</div></div><div><div class="l">TO</div><div class="v">SFO</div><div class="s">San Francisco</div></div></div>
<div class="row"><div><div class="l">TERMINAL</div><div class="v">1</div></div><div><div class="l">GATE</div><div class="v">C12</div></div><div><div class="l">SEAT</div><div class="v">24B</div></div><div><div class="l">BOARDING</div><div class="v">5:55 PM</div></div><div><div class="l">DEPARTS</div><div class="v">6:25 PM</div></div></div></div>`,
  "03-british-airways": () => `<div class="p" style="--c:#1c3f94"><div class="s" style="font-weight:700">BRITISH AIRWAYS &nbsp; BOARDING PASS</div><div class="s" style="margin-top:6px">MS ALEX TESTER</div>
<div class="row"><div><div class="l">From</div><div class="v">LHR</div><div class="s">London Heathrow</div></div><div><div class="l">To</div><div class="v">JFK</div><div class="s">New York JFK</div></div><div><div class="l">Flight</div><div class="v">BA 0117</div></div><div><div class="l">Date</div><div class="v" style="font-size:22px">11 DEC 2026</div></div></div>
<div class="row"><div><div class="l">Terminal</div><div class="v">5</div></div><div><div class="l">Gate</div><div class="v">B36</div></div><div><div class="l">Seat</div><div class="v">23A</div></div><div><div class="l">Boarding time</div><div class="v">09:25</div></div><div><div class="l">Departs</div><div class="v">10:00</div></div></div><div class="l" style="margin-top:8px">Gate closes 20 minutes before departure</div></div>`,
  "04-lufthansa": () => `<div class="p" style="--c:#05164d"><div class="s" style="font-weight:700">Lufthansa &nbsp; Boarding Pass / Bordkarte</div><div class="s" style="margin-top:6px">TESTER/ALEX</div>
<div class="row"><div><div class="l">Flight/Flug</div><div class="v">LH 400</div></div><div><div class="l">Date/Datum</div><div class="v" style="font-size:22px">08DEC</div></div><div><div class="l">From/Von</div><div class="v">FRA</div></div><div><div class="l">To/Nach</div><div class="v">JFK</div></div></div>
<div class="row"><div><div class="l">Terminal</div><div class="v">1</div></div><div><div class="l">Gate/Gate</div><div class="v">A26</div></div><div><div class="l">Boarding/Boarding</div><div class="v">10:15</div></div><div><div class="l">Seat/Sitz</div><div class="v">31K</div></div><div><div class="l">Departure/Abflug</div><div class="v">10:55</div></div></div></div>`,
  "05-emirates": () => `<div class="p" style="--c:#d71921"><div class="s" style="font-weight:700">Emirates &nbsp; BOARDING PASS</div><div class="s" style="margin-top:6px">TESTER/ALEX MR</div>
<div class="row"><div><div class="l">FLIGHT</div><div class="v">EK 202</div></div><div><div class="l">DATE</div><div class="v" style="font-size:22px">10DEC</div></div><div><div class="l">FROM</div><div class="v">DXB</div><div class="s">DUBAI</div></div><div><div class="l">TO</div><div class="v">JFK</div><div class="s">NEW YORK</div></div></div>
<div class="row"><div><div class="l">TERMINAL</div><div class="v">3</div></div><div><div class="l">GATE</div><div class="v">B14</div></div><div><div class="l">BOARDING TIME</div><div class="v">02:20</div></div><div><div class="l">SEAT</div><div class="v">45A</div></div><div><div class="l">DEPARTURE</div><div class="v">03:00</div></div></div></div>`,
  "06-air-india": () => `<div class="p" style="--c:#c8102e"><div class="s" style="font-weight:700">AIR INDIA &nbsp; BOARDING PASS</div><div class="s" style="margin-top:6px">TESTER/ALEX MR</div>
<div class="row"><div><div class="l">Flight</div><div class="v">AI 144</div></div><div><div class="l">Date</div><div class="v" style="font-size:22px">09DEC</div></div><div><div class="l">From</div><div class="v">DEL</div><div class="s">DELHI</div></div><div><div class="l">To</div><div class="v">BOM</div><div class="s">MUMBAI</div></div></div>
<div class="row"><div><div class="l">Gate</div><div class="v">54</div></div><div><div class="l">Boarding Time</div><div class="v">18:35</div></div><div><div class="l">Seat</div><div class="v">12C</div></div><div><div class="l">Dep. Time</div><div class="v">19:20</div></div><div><div class="l">Group</div><div class="v">2</div></div></div></div>`,
  "07-westjet": () => `<div class="p" style="--c:#00a0af"><div class="s" style="font-weight:700">WESTJET &nbsp; Boarding pass</div><div class="s" style="margin-top:6px">TESTER ALEX</div>
<div class="row"><div><div class="l">Flight</div><div class="v">WS 123</div></div><div><div class="l">Date</div><div class="v" style="font-size:22px">08DEC</div></div><div><div class="l">From</div><div class="v">YYC</div><div class="s">CALGARY</div></div><div><div class="l">To</div><div class="v">YVR</div><div class="s">VANCOUVER</div></div></div>
<div class="row"><div><div class="l">Boarding</div><div class="v">07:10</div></div><div><div class="l">Gate</div><div class="v">52</div></div><div><div class="l">Seat</div><div class="v">14E</div></div><div><div class="l">Departs</div><div class="v">07:40</div></div></div></div>`,
  "08-wallet-12h": () => `<div class="p" style="--c:#c01933;width:520px"><div class="s" style="font-weight:700">DELTA</div>
<div class="big" style="margin-top:10px">ATL &nbsp;&rarr;&nbsp; LHR</div><div class="s">Atlanta to London</div>
<div class="row" style="gap:28px"><div><div class="l">FLIGHT</div><div class="v" style="font-size:24px">DL 30</div></div><div><div class="l">DATE</div><div class="v" style="font-size:24px">Dec 8</div></div></div>
<div class="row" style="gap:28px"><div><div class="l">GATE</div><div class="v" style="font-size:24px">F12</div></div><div><div class="l">BOARDS</div><div class="v" style="font-size:24px">7:55 PM</div></div><div><div class="l">SEAT</div><div class="v" style="font-size:24px">34J</div></div></div>
<div class="s" style="margin-top:10px">Departs 8:40 PM &nbsp; TESTER/ALEX</div></div>`,
  "09-air-canada-two-stacked": () =>
    acPass({ name: "TESTER ALEX MARIE", fare: "ECO STANDARD", etkt: "0141234500002", fl: "AC 8776", date: "07DEC", from: "DTW DETROIT", to: "YYZ TORONTO", oper: "OPER BY/EXPL PAR:AIR CANADA EXPRESS - JAZZ", board: "17:55", gate: "D24", seat: "17F", dep: "18:20", zone: "4", rem: "SIXF VDOC" }) +
    acPass({ name: "TESTER ALEX MARIE", fare: "ECO STANDARD", etkt: "0141234500002", fl: "AC 858", date: "07DEC", from: "YYZ TORONTO", to: "LHR LONDON", board: "22:10", gate: "E", seat: "40K", dep: "23:00", zone: "4", rem: "SIXF VDOC HNML" }),
  "10-bag-tag": () => `<div class="p mono" style="width:420px;border-top:6px solid #999"><div style="font-size:26px">TESTER ALEX MAR</div><div style="font-size:26px">K7Q2ZD &nbsp;1/KG</div><div style="font-size:26px">MUMBAI</div>
<div style="font-size:26px">BOM &nbsp;&nbsp; AI128 &nbsp;&nbsp; 08DEC 13:30</div><div style="font-size:26px">LHR &nbsp;&nbsp; AC858 &nbsp;&nbsp; 07DEC 23:00</div><div style="font-size:26px">YYZ &nbsp;&nbsp; AC8776 &nbsp; 07DEC 18:20</div><div style="font-size:22px;margin-top:16px">0 014 &nbsp;&nbsp; AC &nbsp;&nbsp; 654321</div></div>`,
};
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 2 });
  for (const [id, f] of Object.entries(cases)) {
    await pg.setContent(page(f()));
    await pg.screenshot({ path: `${out}/${id}.png`, fullPage: true });
  }
  await b.close();
  console.log("rendered", Object.keys(cases).length);
})();
