# Pilot duty check

[Open the tool](https://shreyjariwala.github.io/crew-scheduling/)

## Plan and scope

1. Identify which Canadian fatigue provisions cover the mission. Check the consolidated regulation and the original amendment separately.
2. For one pilot, calculate standard MEDEVAC duty, rest and cumulative flight-time limits. Keep company records, fitness and time-off confirmations explicit. Separate the rule engine from the form.
3. Test limit boundaries, invalid records, special cases and the browser workflow. Repeat the tests after publishing.
4. Before any operational use, have an operator’s qualified flight-operations and regulatory specialists verify applicability, the current rules and exemptions, the company manual and representative duty histories. Keep the operator’s required monitoring system and release process.

This is a planning prototype. It cannot issue a dispatch release, validate a licence or medical certificate, determine fitness, reconstruct a roster, or establish regulatory compliance. No entries are sent to a server or stored by the application. Reloading opens a fictional example.

## Evidence and interpretation

[Justice Canada, SOR/96-433](https://laws-lois.justice.gc.ca/eng/regulations/SOR-96-433/FullText.html) is the controlling text. The [reviewed XML](https://github.com/justicecanada/laws-lois-xml/blob/37bd482b1bbcff2da542853f6b14c7cf5b6f836f/eng/regulations/SOR-96-433.xml) reports a current date of 2026-11-29. The [Canada Gazette, SOR/2018-269](https://gazette.gc.ca/rp-pr/p2/2018/2018-12-12/html/sor-dors269-eng.html) supplies the original Division IV text and the rationale under “Applicability — Medevac”. Recheck the consolidation, operator exemptions and notice requirements before revising these limits.

| CARs | Handling |
|---|---|
| 101.01, 700.01, 700.19 and 700.100 | Medical assistance missions and aircraft positioning immediately related to them, Subparts 703–705. Other operations stop for review. Use the earliest applicable duty start and final engines off or rotors stopped. |
| 602.02–03, 700.101–102 | Pilot and operator attestations. Any reported unfitness or failed qualification check takes priority. Report concerns to the air operator. |
| 700.103 | Sum flight time from all operations including entire augmented flights. Single pilot 8 h/24 h. For 703 or helicopter 60 h/7 days, otherwise 40. On call 100 h/30 days, otherwise 120. All profiles 300 h/90 days and 1,200 h/365 days. |
| 700.104 | Standard maximum flight duty of 14 hours. |
| 700.116 and 700.120 | Uninterrupted off-duty interval from release must cover 10 hours plus total travel. When required after three consecutive duties each over 12 hours, also check 24 hours free of flight duty since the previous flight duty ended. Use the later threshold. |
| 700.119 | Operator verifies all applicable periods under one of three alternatives. The tool asks which one is satisfied and separately checks advance notice for rest and time off. |
| 700.117–118, 700.121, 700.131–135 and 700.200 onward | Refer special cases to the operator. The tool gives no credit for an extension, extra crew, a split, reserve rest, controlled rest or an exemption. A previous special duty can also change the required rest. |

The operator supplies flight totals for each applicable window. In starting totals mode each previous total plus all planned flight minutes is a conservative upper bound. If that bound exceeds the cap, hours may expire before a breach. Require review unless the planned flight alone exceeds the cap. For precise comparisons supply the verified highest total in each window across the entire assignment, including the plan once. The calculator does not infer a peak from the end-of-duty total. Changing the reporting mode clears the fields. Do not round elapsed time down or rest up.

## Validation

Use Node 22.12+ and run `node crew-scheduling/rules.test.js`. Run `npm run lint`, `npm run build` and `npm test` for browser integration. Tests include missing records, one-minute boundaries, time-zone-independent UTC math, on-call status, role changes, short rest, rolling windows, transfers between calendar years and excluded operations. CI runs the tests on pull requests.

Independent hand calculations for regression checks use fictional data.

| Case | Expected |
|---|---|
| Release 21:00Z, start next day 07:30Z, 1 h travel | 10 h 30 off vs 11 h required. Short 30 min. The rest threshold is 08:00Z. |
| 08:00Z start, 22:00Z end, then 22:01Z | First duty exactly meets the cap. Second exceeds it by one minute. |
| 703 helicopter, single pilot on call, 3:30 prior flight time in 24 h and 4:30 planned | Upper bound 8 h. A prior total of 3:31 requires peak review. |
| 704 aeroplane, verified peak of 40:01 in 7 days | One minute over. A 704 helicopter has a 60 h limit. |
| Reserve, mixed duty or unknown answers | No positive assessment. |
