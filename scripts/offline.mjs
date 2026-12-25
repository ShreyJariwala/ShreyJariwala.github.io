import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";

// Follow the generated HTML, CSS and module references after prerendering.
const paths = new Set(
  (await readdir("dist/kindling")).map((file) => "/kindling/" + file),
);
const worker = await readFile("kindling/sw.js", "utf8");
const hash = createHash("sha256").update(worker);
let size = 0;
for (const path of paths) {
  const data = await readFile("dist" + path);
  size += data.length;
  hash.update(path).update(data);
  if (!/\.(html|css|js)$/.test(path)) continue;
  for (const [, ref] of data
    .toString()
    .matchAll(
      /(?:src=|href=|url\(|from\s*|import\s*)["']?((?:\/assets\/|\.\/|\/)[\w./-]+\.(?:js|css|woff2|png|webp|svg))/g,
    )) {
    paths.add(new URL(ref, "https://local" + path).pathname);
  }
}
console.log("Kindling offline assets:", size, "bytes");
if (size > 300000) throw Error("Kindling exceeds its offline size budget");
await writeFile(
  "dist/kindling/sw.js",
  worker
    .replace("__VERSION__", hash.digest("hex").slice(0, 16))
    .replace('["__FILES__"]', JSON.stringify([...paths])),
);
