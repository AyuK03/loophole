// Turns web/ into a static site in dist/. No packages: Node strips the TypeScript types itself.
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";

process.chdir(import.meta.dirname);
rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");
cpSync("web/engine.wasm", "dist/engine.wasm");
cpSync("web/voice", "dist/voice", { recursive: true });
const files = Object.fromEntries(readdirSync("web/src").map((f) => [f.replace(/\.ts$/, ".js"),
  stripTypeScriptTypes(readFileSync(`web/src/${f}`, "utf8")).replace(/(["']\.\/[\w.-]+)\.ts(["'])/g, "$1.js$2")]));
for (const f of ["index.html", "style.css"]) files[f] = readFileSync(`web/${f}`, "utf8");

// Every address carries the build's version, so a browser never mixes files from two releases.
const hash = createHash("sha256").update(JSON.stringify(files)).update(readFileSync("web/engine.wasm"));
for (const f of readdirSync("web/voice").sort()) hash.update(readFileSync(`web/voice/${f}`));
const v = `?v=${hash.digest("hex").slice(0, 8)}`;
for (const [f, text] of Object.entries(files))
  writeFileSync(`dist/${f}`, text.replace(/(["'](?:\.\/)?[\w-]+\.(?:js|css|wasm))(["'])/g, `$1${v}$2`).replace(".m4a`", `.m4a${v}\``));
