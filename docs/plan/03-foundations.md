# 03 Foundations

**Outcome:** every story and tool has its own address, adding one is easy, and pages contain their content before scripts run.

This part should look almost unchanged to a visitor. Suggested split: catalogue, then built pages, then checks.

## One catalogue

Tools live in `src/data/tools.js` and projects in `src/data/projects.js`, with nothing linking them. Replace both with one catalogue. Each item has:

- a permanent `id`, title, one-line description and who it is for
- a kind: tool, story, or placeholder
- a status from the table in [part 01](./01-privacy-and-claims.md)
- a place in the order: lead, supporting, index or placeholder
- optional links: use it, source code, related story, related tool
- its own preview artwork
- tools used, and a year if known

The header menu, homepage, story pages, sitemap and share previews all read from it. Today the hero and `Tools.jsx` are written around Kindling, so a second tool with artwork would show Kindling's picture. Remove that dependency.

## A page for each story

- Address: `/work/<id>/`. Lead and supporting entries get one. Index entries and placeholders are a single line with no page.
- A normal page load, not a pop-up. This also fixes the current pop-up, which has no link, traps keyboard users behind it and makes Back leave the page.
- Each page links back to Work and on to the related tool, if there is one.
- Remove `ProjectModal.jsx` when the pages replace it.

## Content without scripts

The homepage is an empty `<div>` until React runs. That leaves it blank if a script fails, and it breaks smooth transitions between pages.

- Build the homepage, the story pages and the shared header as real HTML, then let React take over where interaction is needed.
- Do this **before** `scripts/offline.mjs` runs. That script records Kindling's files for offline use, so later changes would leave it out of date.
- The script only finds files named directly in Kindling's HTML. Extend it to include fonts and any other files loaded by the shared styles and scripts, or the header will lose its font offline.
- Menus may need scripts. The links in them must be reachable without scripts.

## Page details

Each page has its own title, description, permanent address and share image. Add a sitemap, a `robots.txt` and a `404.html` that points to the tools and work.

Share images must follow part 01: no client names.

## Page transitions

Add these only after pages contain real HTML. Use the browser's built-in cross-page view transitions, and match only three things: the header, the Kindling icon, and a lead story's artwork. Keep them under 350 ms. Browsers without support, and visitors who prefer reduced motion, get a normal page load.

## Style tokens

`--color-blue` is a green, several tokens hold the same colour, and an old blue shadow remains. Rename tokens by role (surface, text, line, accent) and share them across the homepage, stories, header and résumé. Kindling keeps its own look.

- Smallest text: 13 px. The page has 65 pieces of text below 12 px.
- Host the fonts on the site, with fewer families and weights.

## Checks on every pull request

There are none today. Add one workflow that runs lint, the build and a short browser test:

- every catalogue page opens without console errors
- every internal link works
- every catalogue tool has a page, and every tool page is in the catalogue
- a Kindling note survives a reload, and Kindling opens offline with the shared header, its font and no failed requests
- no page scrolls sideways at 360 px wide
- the tests of any tool changed in that pull request pass

Local preview currently returns the homepage for unknown addresses, which hides broken links. The test must treat an unknown address as an error.

## Tidy up

Remove `IndianFlag.jsx`, the unused `thumb` field, and `autoprefixer` and `postcss` if the build works without them. Update the README's "Add a tool" steps to match the catalogue.

## Done when

- [ ] With scripts turned off, the homepage and every story can be read and navigated.
- [ ] Opening, sharing and refreshing a story address all work on GitHub Pages.
- [ ] Back from a story returns to the same place on the homepage.
- [ ] A test tool can be added through the catalogue and its own folder, without editing shared components.
- [ ] A Kindling library made before the change still opens after it.
- [ ] A pull request with a broken link fails its checks.
