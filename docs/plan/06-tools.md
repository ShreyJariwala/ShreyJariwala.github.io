# 06 Tools

**Outcome:** the shelf holds several things people can use or see working, and adding another is routine.

## The shelf

Each card says what a visitor will get: **Use it**, **See it work**, or **In the workshop**. Order: usable tools, previews, placeholders.

Take each tool's "last updated" date from Git during the build, so it can't go out of date. Two things to handle:

- The deploy workflow fetches only the latest commit by default, which would give every tool today's date. Fetch the full history.
- Each catalogue tool lists the folders its date comes from. Kindling uses both `kindling/` and `public/kindling/`.
 Don't add search or filters until there are about ten tools.

The header menu lists only tools with a page. Hide its "All tools" link until there are three.

## Rules for every hosted tool

- Its own folder and address, and its own look.
- A slim bar with a link home and a link to its story, if it has one.
- It opens with a finished example on screen, not an empty form.
- One line on where the visitor's data goes.
- Its own storage name. Tools on this site can read each other's stored data, so **never store a password or API key here**.
- No third-party scripts.
- At most 300 KB on first load, not counting the visitor's own data.
- If it works offline, it tells returning visitors when a new version is ready.

Add these to `AGENTS.md` when the first new tool ships.

## Kindling

- Shrink `public/kindling/covers.png`. It is 2.9 MB of the page's 3.2 MB, and it is only sample art.
- Add the new-version prompt. Returning visitors currently keep the old version until every Kindling tab is closed.
- Keep its address, storage and backups unchanged.

## Flight Companion

The owner chose **pull request 7**. Its description says the useful parts of 6 are already included. That is mostly right, but three gaps remain. They were found by running 6's test cases against 7:

| Situation | What 7 does | What it should do |
|---|---|---|
| The arrival time has passed, with nothing confirming the landing | Shows "landed" | Say the arrival isn't confirmed |
| The next flight leaves from a different airport | Shows a normal connection time | Say it needs an airport transfer, and give no connection time |
| The airport's time zone is unknown | Treats local time as UTC | Say the time is unknown |

Also check a saved trip with no arrival time. New imports get a marked estimate, but a trip that reaches the timeline without one is given a two-hour flight and no "estimated" mark. A departure time skipped by a clock change is also accepted without warning.

Steps:

1. Fix these on 7's branch. Carry over the relevant cases from `timeline.test.js` in 6. Keep 7's 15-minute gate default, which is a deliberate difference.
2. Make every example trip and fixture obviously invented, as part 01 does for the one on main, and update the tests that use them.
3. Ask the owner to try it on an iPhone. The newest features have only run against a stand-in.
4. With the owner's approval, merge 7, then close 6 with a note on what was carried over.
5. Add a **See it work** page at `/flight-companion/`: an interactive preview using an invented trip, then install steps. It runs in an iPhone app called Scriptable, so don't label it "Use it".

## Tiny Lab

Branch `claude/tiny-experiments-app-bjbovw`. Its web demo is the closest unlisted build to being ready: one file that ran without errors.

It needs a complete page head, the slim bar, its own storage name, fonts hosted on this site, and a line saying the full app is for iPhone. Its source includes a link to a third-party drawing project, so check whether credit or a licence notice is due.

Bring over only the web demo at first. Confirm with the owner that they want it public.

## Train Tracker

Branch `claude/clever-archimedes-84i3hi`. Don't list it for now. It stores the visitor's API key in the browser, which breaks the rule above. A version limited to its demo mode would be fine later.

## Placeholders

Crew scheduling, Toronto recreation map and immigration step finder. The owner will add these later. They appear at the end of the shelf and nowhere else, as quiet cards with one line each and no date.

## Other public code

`ShreyJariwala/scriptable-widgets` also has public code. Ask the owner whether to list it, alone or with the watch and phone shortcuts.

## Next useful tools

Suggestions for the owner, not work to start. Small tools from their own field would strengthen this shelf most, because none of the reference sites came from an ERP or Power BI specialist:

- paste a messy column and get a clean one, using the Power Query helpers' rules
- paste two lists and see likely matches, a small public version of the matching desk

## Done when, for each tool

- [ ] It follows every rule above, or its exception is written down.
- [ ] It works on a phone at 360 px wide.
- [ ] Its date stays the same on the live site when another tool is deployed.
- [ ] It is in the catalogue and passes the checks from part 03.
- [ ] A stranger can tell what it does before scrolling.
