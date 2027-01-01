import { gunzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { renderToStaticMarkup as render } from "react-dom/server";
import { Resvg } from "@resvg/resvg-js";
import woff from "wawoff2";
import QRCode from "qrcode";
import App from "../src/App.jsx";
import Header from "../src/components/Header.jsx";
import { tools, stories, appPages } from "../src/data/catalogue.js";
import { SITE_URL, buildVCard } from "../src/lib/vcard.js";

const template = await readFile("dist/index.html", "utf8");
const absolute = (path) => new URL(path, SITE_URL).href;
const dates = {};
for (const tool of tools) {
  const date = execFileSync(
    "git",
    ["log", "-1", "--format=%cs", "--", ...tool.folders],
    { encoding: "utf8" },
  ).trim();
  if (!date) throw Error("Missing Git history for " + tool.id);
  dates[tool.id] = new Date(date).toLocaleDateString("en-CA", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

const pages = [
  {
    href: "/",
    title: "Business systems & automation",
    summary:
      "Shrey Jariwala builds ERP integrations, Power BI reports and automation in Toronto. Explore tools, case studies and experience.",
  },
  {
    href: "/resume/",
    title: "Résumé",
    summary:
      "Shrey Jariwala’s experience, technical skills and professional certifications.",
  },
  ...tools,
  ...stories,
  ...appPages,
  {
    href: "/404.html",
    title: "Page not found",
    summary: "Explore Shrey Jariwala’s work and tools.",
  },
];
const font = await woff.decompress(
  await readFile(
    "node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff2",
  ),
);
await mkdir("dist/share", { recursive: true });
async function shareImage(item, image) {
  const svg = render(
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
      <rect width="1200" height="630" fill="#e9f7f0" />
      <rect x="70" y="70" width="86" height="86" rx="43" fill="#14211b" />
      <g fontFamily="Plex" fontWeight="600" fontSize="36" fill="#14211b">
        <text x="92" y="126" fill="white">
          SJ
        </text>
        <text x="184" y="125">
          Shrey Jariwala
        </text>
        <text x="70" y="342" fontSize={Math.min(90, 1750 / item.title.length)}>
          {item.title}
        </text>
        <text x="70" y="535" fill="#006948">
          {item.audience || "Toronto, Canada"}
        </text>
      </g>
      <path
        d="M900 490h200m-30-30 30 30-30 30"
        stroke="#006948"
        strokeWidth="10"
        fill="none"
      />
    </svg>,
  );
  const card = new Resvg(svg, {
    font: {
      loadSystemFonts: false,
      fontBuffers: [Buffer.from(font)],
      defaultFontFamily: "IBM Plex Sans SemiBold",
    },
  });
  await writeFile("dist" + image, card.render().asPng());
}
for (const item of pages) {
  const path = item.href;
  // Tools and app pages bring their own HTML. Everything else is rendered by React.
  const isTool = item.kind === "tool" || item.kind === "page";
  const file = "dist" + path + (path.endsWith("/") ? "index.html" : "");
  const image = "/share/" + (item.id || path.split("/")[1] || "home") + ".png";
  await shareImage(item, image);
  const title =
    path === "/"
      ? "Shrey Jariwala · " + item.title
      : item.title + " · Shrey Jariwala";
  const head = render(
    <>
      <title>{title}</title>
      <meta name="description" content={item.summary} />
      <link rel="canonical" href={absolute(path)} />
      <meta property="og:title" content={title} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={absolute(path)} />
      <meta property="og:description" content={item.summary} />
      <meta property="og:image" content={absolute(image)} />
      <meta name="twitter:card" content="summary_large_image" />
    </>,
  );
  let html = isTool ? await readFile(file, "utf8") : template;
  html = html.replace("</head>", head + "</head>");
  if (isTool) {
    html = html.replace("<!--navigation-->", render(<Header path={path} />));
    if (!html.includes('class="site-nav"'))
      throw Error("Missing tool navigation in " + file);
  } else {
    const content = render(
      <App
        path={path}
        dates={dates}
        item={item.kind === "story" ? item : null}
      />,
    );
    html = html.replace(
      '<div id="root"></div>',
      () => '<div id="root">' + content + "</div>",
    );
  }
  if (/YOUR_FORM_ID|onedrive\.live\.com/i.test(html))
    throw Error("Invalid contact or résumé configuration");
  await mkdir("dist" + path.slice(0, path.lastIndexOf("/") + 1), {
    recursive: true,
  });
  await writeFile(file, html);
}
const urls = pages
  .filter((item) => item.href !== "/404.html")
  .map((item) => `<url><loc>${absolute(item.href)}</loc></url>`);
await writeFile(
  "dist/sitemap.xml",
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("\n")}</urlset>`,
);
await writeFile(
  "dist/robots.txt",
  "User-agent: *\nAllow: /\nSitemap: " + absolute("/sitemap.xml") + "\n",
);
await writeFile("dist/shrey.vcf", buildVCard());
await writeFile(
  "dist/contact.svg",
  await QRCode.toString(buildVCard(), { type: "svg" }),
);

// Older iOS versions lack DecompressionStream. Offer the same data as JSON.
for (const file of ["places", "programs", "map"]) {
  const path = "dist/toronto-recreation/" + file;
  await writeFile(path + ".json", gunzipSync(await readFile(path + ".bin")));
}
