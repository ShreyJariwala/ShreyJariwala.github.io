# 01 Privacy and honest claims

**Outcome:** every project reads at a high level, and every label on the site is true.

Do this first. The current details are already live, so it should ship before any redesign.

## What the owner decided

- Keep client and employer work high level. The industry may be named.
- Projects without public code or a demo stay on the site as placeholders.

## Rewrite the project entries

Rewrite every entry in `src/data/projects.js` to the replacement copy below. Drop names, codes, figures and internal specifics from every field, and from anywhere else they repeat.

The new `id` values become permanent public addresses in part 03. Rename the matching keys in `src/components/ProjectArt.jsx` too.

Every story is about a method and a changed routine. It is never about what was wrong at a named organisation.

Entries are numbered by their position in the file.

| Entry | New `id` | Place | Title | One line | For | Status |
|---|---|---|---|---|---|---|
| 1 | `payroll-to-ledger` | Lead | Payroll to ledger | Payroll entries arrive in the finance system already matched to the right place. | Finance and payroll teams | In use |
| 2 | `matching-desk` | Lead | The matching desk | Likely matches between two systems line up by themselves. A person settles the close calls. | Finance operations | Built |
| 3 | `project-health` | Lead | Project health at a glance | Field progress, hours and cost in one view for the people deciding what happens next. | A client in oil refining | In use |
| 4 | `team-capacity` | Supporting | Who is busy, and on what | Staffing and pricing conversations start from the same picture. | Leadership and sales | In use |
| 5 | `crew-scheduling` | Placeholder | Crew scheduling under rest rules | Matching crews, aircraft and flight windows when the rest rules can't bend. | Air medical transport | In the workshop |
| 6 | `diamond-reports` | Supporting | Diamond reports in a spreadsheet | Paste report numbers and the grading details fill in. | A diamond trader | Built |
| 7 | `toronto-recreation` | Placeholder | Toronto recreation map | One map for the city's recreation places and programs. | Toronto residents | In the workshop |
| 8 | `immigration-steps` | Placeholder | Immigration step finder | What happens next, and in what order. | Newcomers to Canada | In the workshop |
| 9 | `power-query-helpers` | Supporting | Power Query helpers | Small functions that tidy messy text and email columns. | Analysts | Open source |
| 10 | `watch-shortcuts` | Index | Watch and phone shortcuts | Including one that notices when the car keys get left behind. | Just me | In use |
| 11 | | | Hide the card until the owner agrees to remove it. | | | |

"In use" needs the owner's confirmation. Until then, use "Built" for entries 1, 3, 4 and 10.

Entry 9 links to `https://github.com/ShreyJariwala/PowerQuery`. The current card describes error-handling patterns, but the repository's README documents text and email cleaning. Describe what is there. If the link doesn't work when you check it, change the status to "In the workshop".

Rewrite the longer text for lead, supporting and index entries to the same standard: the kind of task, the approach and the changed routine. Placeholders have no longer text.

## Status labels

| Label | Only when |
|---|---|
| Use it | A visitor can open and use it on this site |
| See it work | A visitor can open an interactive preview here, but the tool itself runs elsewhere |
| Open source | A working public link to the code is shown |
| In use | The owner confirms someone relies on it today |
| Built | It was finished, and isn't publicly available |
| In the workshop | A placeholder. No demo or code yet. |

A placeholder shows its title, one line and label. It isn't clickable, and it promises no date.

## Also change

- Remove the "depth" dots. Visitors never see what they mean.
- Replace "With" with "For". It currently presents intended audiences as collaborators.
- Remove lines that tell the reader what to think of the owner, such as "Empathy-driven building" and "Proof the reflex extends to my own life".
- Replace the example trip in `flight-companion/trips/example.json` with an obviously invented one, and update anything that depends on it.
- Remove "can't leave a manual process alone" from the hero and the page description only when part 04 ships. Until then it does useful work.

## Done when

- [ ] Someone reading the built site can't name a client.
- [ ] A search of `dist/` for each removed name, code and figure finds nothing. Take the search terms from the old file. **Don't commit a list of them.**
- [ ] No project `id` or file name contains a client's name.
- [ ] Every "Open source" label has a link that opens.
- [ ] The owner has confirmed that the résumé PDF linked today meets this standard. If not, remove the viewer and link until an approved one arrives.
- [ ] The owner has read the new text and approved it.
