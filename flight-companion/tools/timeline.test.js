const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("./load-logic")();
const a={flight:"AC1",from:"YYZ",to:"LHR",date:"2026-12-10",depart:"18:00"},b={flight:"AI1",from:"LHR",to:"BOM",date:"2026-12-11",depart:"10:00"};
const now=Date.parse("2026-12-11T02:00Z");
const t=(x={},y={})=>L.buildTimeline({legs:[{...a,...x},{...b,...y}]},now).legs[0];
const cases=[
["missing arrival",()=>t().arr===null&&t().phase==="arrivalUnknown"&&t().layover.level==="unknown"],
["duration estimate",()=>t({durationMin:420}).arrivalStatus==="estimated"&&t({durationMin:420}).layover.minutes===240],
["overnight arrival",()=>t({arrive:"2026-12-11T06:30"}).arr===Date.parse("2026-12-11T06:30Z")],
["international connection",()=>t({arrive:"2026-12-11T06:30"},{gateCloseMin:30}).layover.toGateClose===180],
["explicit gate close",()=>t({arrive:"2026-12-11T06:30"},{gateClose:"09:20",gateCloseMin:15}).layover.toGateClose===170],
["unknown gate close",()=>t({arrive:"2026-12-11T06:30"}).layover.toGateClose===null],
["India half hour",()=>L.prepareLeg({...b,arrive:"2026-12-12T00:30"}).arr===Date.parse("2026-12-11T19:00Z")],
["DST summer",()=>L.parseLocal("2026-07-01T18:00","America/Toronto")===Date.parse("2026-07-01T22:00Z")],
["DST gap",()=>L.parseLocal("2026-03-08T02:30","America/Toronto")===null],
["DST overlap",()=>L.parseLocal("2026-11-01T01:30","America/Toronto")===null],
["unknown zone",()=>L.prepareLeg({...a,from:"ZZZ"}).dep===null],
["invalid date",()=>L.parseLocal("2026-02-30T18:00","Europe/London")===null],
["zero duration",()=>t({durationMin:0}).arr===null],
["negative connection",()=>t({arrive:"2026-12-11T11:00"}).layover.level==="conflict"],
["airport mismatch",()=>t({arrive:"2026-12-11T06:30"},{from:"FRA"}).layover.minutes===null],
["estimated arrival elapsed",()=>t({durationMin:120}).phase==="estimatedArrivalPassed"],
["scheduled arrival elapsed",()=>t({arrive:"2026-12-11T01:00"}).phase==="scheduledArrivalPassed"],
["overnight gate close",()=>L.prepareLeg({...b,depart:"00:10",gateClose:"23:40"}).gateClose===Date.parse("2026-12-10T23:40Z")],
["unknown display",()=>L.describeLayover(t().layover)==="Connection time unknown at LHR"&&L.fmtTime(null,"Europe/London")==="TBD"],
["estimated display",()=>L.arrivalText(t({durationMin:420})).includes("estimated")&&L.describeLayover(t({durationMin:420}).layover).includes("Estimated")],
["missing boarding",()=>t().brd===null&&t().layover.toBoarding===null],
["gate close before estimated arrival",()=>t({durationMin:650},{gateCloseMin:30}).layover.level==="tight"],
["unverified earlier arrival warning",()=>{const tl=L.buildTimeline({legs:[a,{...b,boarding:"09:00"}]},Date.parse("2026-12-11T09:10Z"));return tl.focus===1&&L.connectionWarning(tl).includes("AC1")}],
["unknown arrival keeps focus",()=>L.buildTimeline({legs:[a,b]},now).focus===0],
["no trip",()=>L.buildTimeline({},now).focus===-1]
];

for (const [name, check] of cases) test(name, () => assert.ok(check()));
