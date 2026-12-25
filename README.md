# Shrey Jariwala · Portfolio and tools

[Portfolio](https://shreyjariwala.github.io/) · [Kindling](https://shreyjariwala.github.io/kindling/) · [Résumé](https://shreyjariwala.github.io/resume/)

The site uses React and Vite. GitHub Pages publishes `dist/` when changes land on main. All three pages use `src/components/Header.jsx`. The homepage lists tools separately from project stories and professional skills.

## Run locally

Use Node 20.19+ or 22.12+. Run `npm ci`, then `npm run dev`. Run `npm run lint` and `npm run build` before publishing. Use `npm run preview` to test the production build including offline support. Service workers require HTTPS or localhost.

## Add a tool

1. Create a folder at the repository root with an `index.html`, for example `timer/index.html`. Include a viewport meta tag and mount the site navigation above the tool.

   ```html
   <div id="site-header"></div>
   <script type="module" src="/src/site-header.jsx"></script>
   ```

2. Add the HTML path to `build.rolldownOptions.input` in `vite.config.js`. Use folder URLs such as `/timer/` so direct links and refreshes work on Pages.
3. Append a record to `src/data/tools.js` with `name`, `href`, `icon`, `tagline` and `summary`. Put static icons under `public/`. The list drives the homepage and the Tools menu. The first entry gets the large feature, with optional Kindling collage artwork.
4. Keep styles scoped to the tool. Use a distinct storage name and limit any service worker to that tool’s directory. Pages on this origin can access the same site data, so only deploy trusted code.

## Smoke test

Open the homepage on desktop and mobile. Check the Tools menu, project stories and résumé. Open Kindling, add a note, navigate to Work and return using Tools. Confirm the note remains. Reopen the library offline once its service worker is active. [Kindling details and backups](KINDLING.md).

## Update the portfolio

Edit roles in `src/components/Experience.jsx` and the skill groups in `src/components/Toolbelt.jsx`. The shared mark lookup in `src/components/Mark.jsx` also supplies the project pages. Keep visual assets under `public/marks/` and record their sources in `credits.txt`.
