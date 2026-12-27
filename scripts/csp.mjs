// Runs after `next build`: gives every page a Content-Security-Policy that allows the site's own files and the exact
// inline scripts Next.js wrote into that page, by their hashes, and nothing else. A static site has no server to hand out
// one-time keys, so this is the strict version for it. The rules a page can't set for itself are headers in vercel.json.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = new URL("../out/", import.meta.url).pathname.replace(/%20/g, " ");
const FRAMES = "https://ryangupta16.github.io"; // the live demo on ECHO's page

const pages = readdirSync(OUT, { recursive: true }).filter((f) => f.endsWith(".html"));
for (const page of pages) {
  const html = readFileSync(join(OUT, page), "utf8");
  if (html.includes("http-equiv=\"Content-Security-Policy\"")) continue;
  const inline = [...html.matchAll(/<script(?![^>]*\ssrc=)([^>]*)>([\s\S]*?)<\/script>/g)].filter(([, attributes]) => !attributes.includes("ld+json"));
  const hashes = [...new Set(inline.map(([, , code]) => `'sha256-${createHash("sha256").update(code).digest("base64")}'`))];
  const policy = [
    "default-src 'none'",
    `script-src 'self' ${hashes.join(" ")}`,
    "style-src 'self' 'unsafe-inline'", // positions and project colours are style attributes
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "manifest-src 'self'",
    `frame-src ${FRAMES}`,
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
  const head = html.match(/<head[^>]*>(<meta charSet="utf-8"\/>)?/i);
  if (!head) throw new Error(`${page}: no <head> to put the policy in`);
  const at = head.index + head[0].length;
  writeFileSync(join(OUT, page), `${html.slice(0, at)}<meta http-equiv="Content-Security-Policy" content="${policy}"/>${html.slice(at)}`);
}
console.log(`Content-Security-Policy written into ${pages.length} pages`);
