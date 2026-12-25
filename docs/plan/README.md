# Site plan: portfolio and tool home

This folder is the brief for the coding agent building the next version of the site. It contains decisions, wanted outcomes and acceptance checks. It contains no code. How to implement each part is the agent's choice unless a constraint is stated.

## The aim

One website that is both the portfolio and the working home of the owner's tools.

A visitor should come away feeling three things, and the site must never say them in words:

1. The relief when a manual chore disappears.
2. The satisfaction of a hard problem worked out.
3. That a business is shaped by the decisions its people make together each day.

If a line of copy explains one of these, delete the line and improve the design.

## Who it is for

Two audiences, served by one page:

- **Business owners and operations or finance leaders** who need better systems. They should reach an example of relevant work and a way to talk within a minute.
- **Employers and fellow builders.** They should reach a working tool, a story with real depth, and the résumé.

Write for the first group. Let the tools and stories speak to the second.

## Decisions

| Topic | Decision | Source |
|---|---|---|
| Direction | A, "hand to flow", on the homepage. Moving system routes inside project stories. | Default. The owner skipped this question, so the reviewer's recommendation stands. |
| Client and employer detail | High level only. The client's industry may be named. | Owner |
| Projects without public code or a demo | Keep as placeholders. The tools come later. | Owner |
| Removing entry 11 as a project card | Hide it for now. | Reviewer's suggestion, awaiting the owner |
| Contact | Both a working form and a booking link. | Owner |
| Audience | Both groups above, including any business owner who wants to run more efficiently. | Owner |
| Flight Companion | Pull request 7 is the base. | Owner |

The direction is isolated in [04](./04-homepage.md) and [05](./05-stories.md). If the owner changes their mind, the other parts still stand.

## Order of work

Each part is one pull request unless its document says otherwise.

| Part | Depends on | Can ship alone |
|---|---|---|
| [01 Privacy and honest claims](./01-privacy-and-claims.md) | Nothing. **Do this first.** | Yes |
| [02 Contact](./02-contact.md) | Two values from the owner | Yes |
| [03 Foundations](./03-foundations.md) | 01 | Yes |
| [04 Homepage and the opening scene](./04-homepage.md) | 03, and the web résumé from 07 | Yes |
| [05 Stories and moving routes](./05-stories.md) | 03, and the look settled in 04 | One story at a time |
| [06 Tools](./06-tools.md) | 03 | One tool at a time |
| [07 Résumé and launch checks](./07-resume-and-launch.md) | Web résumé: 03. Final checks: everything. | Web résumé, then PDF |

Page structure: [`diagrams/site-structure.md`](../../diagrams/site-structure.md). Opening scene states: [`diagrams/homepage-scene-states.md`](../../diagrams/homepage-scene-states.md).

## Still needed from the owner

Do not guess these. Build around them as each document describes.

| Needed | Used in | Until it arrives |
|---|---|---|
| Formspree form ID, or another form service | 02 | Leave the form out of the page |
| Exact booking link | 02 | Leave the booking button out |
| Confirmation that entries 1, 3, 4 and 10 are in use today | 01 | Label them "Built" |
| Agreement to remove entry 11 | 01 | Hide the card |
| Confirmation of the list of services | 04 | Leave the list out |
| Résumé PDF approved for public hosting | 01, 07 | See part 01 |
| One true before-and-after per lead story: who did the task, how often, how long, and what happens now | 05 | Describe the changed routine. Show no number. |
| Approval to merge pull request 7 and close pull request 6 | 06 | Leave both open |

## Ground rules

- **Never invent** a result, number, quote, client, date or status.
- **All demo data is made up**, and looks it. Never copy or lightly edit real work data.
- **Never write a client's name** in code, copy, commit messages, pull requests, issues, file names or URLs. This repository is public.
- **Respect the visitor.** Everything works by keyboard and touch. Text contrast is at least 4.5:1. Nothing essential depends on motion.
- **Movement ends.** Anything that starts by itself stops within five seconds. Anything longer needs a visible pause button.
- **Stillness is the default.** Travel motion runs only when the visitor has not asked for reduced motion. The meaning must survive in the still version.
- **No scroll hijacking**, parallax or fade-in on every section.
- **No animation library to begin with.** The homepage may gain at most 10 KB of gzipped script for motion.
- **Kindling keeps its address and its data.** `/kindling/`, its storage name and its backup format must not change. People may have it installed.

## When to stop and ask

Ask the owner before you publish a detail you are unsure is cleared, use a value from the table above that has not arrived, delete a project, merge or close a pull request, or rewrite Git history.
