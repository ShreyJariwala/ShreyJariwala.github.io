# Shrey Jariwala · Portfolio and tools

[Home](https://shreyjariwala.github.io/) · [Work](https://shreyjariwala.github.io/#work) · [Kindling](https://shreyjariwala.github.io/kindling/) · [Pilot duty check](https://shreyjariwala.github.io/crew-scheduling/) · [Toronto recreation](https://shreyjariwala.github.io/toronto-recreation/) · [Résumé](https://shreyjariwala.github.io/resume/)

GitHub Pages publishes `dist/` from main. Vite builds the browser assets, then `scripts/build.jsx` renders the React pages, header, share images, sitemap and contact card. Finally `scripts/offline.mjs` versions the offline Kindling files. Public pages and navigation work without JavaScript. The homepage has a static introduction. The three lead stories have interactive illustrations on their own pages.

## Run locally

Use Node 22.12+ and a checkout with Git history. Run `npm ci`, then `npm run dev` to build and preview. After edits, run `npm run build` again and refresh. To serve an existing build, use `npm run preview`.

Run `npm run lint`, `npm run build`, `npx playwright install chromium` and `npm test`. The tests check the built pages, internal links, menus, keyboard controls, small screens, offline storage and the sample flight timeline. Add tests for new tools to the test command. [Kindling usage and backups](KINDLING.md).

## Update the portfolio

- Edit `src/data/catalogue.js` for project content, status, placement, artwork and URLs. Keep IDs stable. Lead and supporting stories get addresses at `/work/<id>/`. Supporting stories use a fictional example table. Index entries and workshop ideas have no page.
- Roles and skills live in `src/components/Experience.jsx` and `src/components/Toolbelt.jsx`. Store marks and credits under `public/marks/`.
- Only enter a verified public Formspree ID or booking URL in `src/data/contact.js`. Empty fields hide those contact options. LinkedIn remains available. Leave any résumé PDF off the site until approved.
- The [planning branch](https://github.com/ShreyJariwala/ShreyJariwala.github.io/tree/a66781f/docs/plan) records the original brief. The homepage scene is deferred.

## Add a hosted tool

1. Create `<id>/index.html` with charset, viewport and its own content. Include the following shared navigation. The build supplies metadata.

   ```html
   <div id="site-header"><!--navigation--></div>
   <script type="module" src="/src/site-header.jsx"></script>
   ```

2. Add an entry like Kindling in the catalogue with a unique `id` matching the folder, `kind: "tool"`, title, audience, summary, status, icon, screenshot, tech and source folders. Use “Use it” for a working app or “See it work” for an interactive preview. Optional `story` and `tool` fields link the two pages. The menu, build and homepage pick up the record automatically.
3. Keep static assets in `public/<id>/`. Commit the new folder before checking its Git-derived date. Test its URLs directly and follow the [hosting rules](AGENTS.md).

## Add an app page

Pages for apps published elsewhere, such as an App Store privacy policy, live at `<app>/<page>/index.html` with the same shared navigation as a tool. List each one in `appPages` in `src/data/catalogue.js`. The build, sitemap, tests and footer link pick it up from there. They stay out of the Tools menu.

[MEDEVAC calculator scope, references and validation](crew-scheduling/README.md)

[Toronto recreation data, refresh and validation](toronto-recreation/README.md)
