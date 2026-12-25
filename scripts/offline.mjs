// Include Vite's versioned navigation assets without caching unrelated pages.
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";

const html = await readFile("dist/kindling/index.html", "utf8");
const paths = [
  ...(await readdir("dist/kindling")).map(file => "/kindling/" + file),
  ...Array.from(html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g), match => match[1]),
];
const worker = await readFile("kindling/sw.js", "utf8");
const hash = createHash("sha256").update(worker);
for (const path of paths) hash.update(path).update(await readFile("dist" + path));
const version = hash.digest("hex").slice(0, 16);
await writeFile("dist/kindling/sw.js",
  worker.replace("__VERSION__", version).replace('["__FILES__"]', JSON.stringify(paths))
);
