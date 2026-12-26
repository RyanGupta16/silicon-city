// Measures the source files the city is built from: npm run city
//
// One building per file, one floor per ten lines, so this only needs each file's folder, language and line count.
// - Where the projects live is in city-sources.json, which stays out of git: it names folders on my computer.
// - Files get a name only when their repository is public. Private work is a size and a language, nothing else.
// - In shared repositories only the lines I wrote are counted (git blame).

import { execFile } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const sh = async (cmd, args, cwd) => (await run(cmd, args, { cwd, maxBuffer: 1 << 28 })).stdout;

// kind: 0 TypeScript and JavaScript, 1 Python, 2 SQL, 3 stylesheets, 4 everything else
const KIND = { ts: 0, tsx: 0, js: 0, jsx: 0, mjs: 0, py: 1, sql: 2, css: 3, html: 4, sh: 4, swift: 4, command: 4 };
const ext = (f) => f.slice(f.lastIndexOf(".") + 1);
// written by a tool, copied from a library, or data rather than code
const SKIP = /(^|\/)(node_modules|dist|out|\.next|\.temp|ort)\/|\.fld\/|\.d\.ts$|_Report\.html$|seed_test_data|next-env/;

// Runs a slow job on many files, a few at a time.
async function each(list, job, lanes = 8) {
  const out = [];
  const next = list.entries();
  await Promise.all(
    Array.from({ length: lanes }, async () => {
      for (const [i, x] of next) out[i] = await job(x);
    }),
  );
  return out;
}

async function measure({ dir, github, blame, include }) {
  const cwd = dir?.replace(/^~/, homedir());
  let files;
  if (github) {
    const tree = JSON.parse(await sh("gh", ["api", `repos/${github}/git/trees/HEAD?recursive=1`])).tree;
    files = tree.filter((t) => t.type === "blob").map((t) => t.path);
  } else {
    files = await sh("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], cwd).then(
      (s) => s.split("\0"),
      () => sh("find", [".", "-type", "f", "-not", "-path", "*/.*"], cwd).then((s) => s.split("\n").map((f) => f.slice(2))),
    );
  }
  files = files.filter((f) => ext(f) in KIND && !SKIP.test(f) && (!include || include.some((d) => f.startsWith(d))));

  const base = blame?.not && new Set((await Promise.all(blame.not.map((c) => sh("git", ["rev-parse", c], cwd)))).map((s) => s.trim()));
  const lines = await each(files, async (f) => {
    if (github) return (await sh("gh", ["api", "-H", "Accept: application/vnd.github.raw", `repos/${github}/contents/${encodeURI(f)}`])).split("\n").length - 1;
    if (!blame) return readFile(path.join(cwd, f), "utf8").then((s) => s.split("\n").length - 1, () => 0);
    let mine = 0;
    let commit = "";
    const ignore = blame.ignore ? ["--ignore-rev", blame.ignore] : [];
    for (const l of (await sh("git", ["blame", "-w", "--line-porcelain", ...ignore, "HEAD", "--", f], cwd)).split("\n")) {
      if (/^[0-9a-f]{40} /.test(l)) commit = l.slice(0, 40);
      else if (l.startsWith("author ") && (base ? !base.has(commit) : blame.authors.includes(l.slice(7)))) mine++;
    }
    return mine;
  });
  return files.map((f, i) => ({ f, lines: lines[i] })).filter((x) => x.lines >= 5);
}

const sources = JSON.parse(await readFile("city-sources.json", "utf8"));
const projects = await Promise.all(
  sources.map(async ({ slug, parts, ...one }) => {
    const folders = [];
    const files = [];
    for (const [n, part] of (parts ?? [one]).entries()) {
      const list = await measure(part);
      list.sort((a, b) => (path.dirname(a.f) < path.dirname(b.f) ? -1 : path.dirname(a.f) > path.dirname(b.f) ? 1 : b.lines - a.lines));
      let last = null;
      for (const { f, lines } of list) {
        const folder = path.dirname(f);
        if (folder !== last) folders.push(part.public ? (folder === "." ? "/" : folder) : n);
        last = folder;
        files.push([folders.length - 1, KIND[ext(f)], lines, ...(part.public ? [path.basename(f)] : [])]);
      }
    }
    return { slug, folders, files };
  }),
);

await writeFile("src/content/city.json", `${JSON.stringify({ measured: new Date().toISOString().slice(0, 10), projects }).replaceAll('{"slug"', '\n{"slug"')}\n`);
for (const p of projects) {
  const total = p.files.reduce((s, f) => s + f[2], 0);
  const top = [...p.files].sort((a, b) => b[2] - a[2])[0];
  console.log(p.slug.padEnd(16), String(p.files.length).padStart(4), "files", String(total).padStart(7), "lines, tallest", top[2], top[3] ?? "(private)");
}
