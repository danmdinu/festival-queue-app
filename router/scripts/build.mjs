import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TECH_POC_URL } from "../config.js";

const routerRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const techPocRoot = path.resolve(routerRoot, "../tech-poc");
const publicDir = path.join(routerRoot, "public");
const fontsDir = path.join(publicDir, "fonts");

const FONT_PACKAGES = {
  "@fontsource/space-grotesk": [400, 500, 600],
  "@fontsource/inter-tight": [600, 700],
  "@fontsource/archivo": [700, 800],
};

function escapeAttr(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;");
}

function copyFonts() {
  fs.mkdirSync(fontsDir, { recursive: true });
  const roots = [path.join(routerRoot, "node_modules"), path.join(techPocRoot, "node_modules")];
  for (const [pkg, weights] of Object.entries(FONT_PACKAGES)) {
    const filesDir = roots.map((dir) => path.join(dir, pkg, "files")).find((dir) => fs.existsSync(dir));
    const family = pkg.split("/")[1];
    for (const weight of weights) {
      for (const subset of ["latin", "latin-ext"]) {
        const filename = `${family}-${subset}-${weight}-normal.woff2`;
        const destination = path.join(fontsDir, filename);
        if (!filesDir) {
          if (!fs.existsSync(destination)) {
            console.error(`Lipsește fontul ${filename}. Rulează npm install în router/.`);
            process.exit(1);
          }
          continue;
        }
        fs.copyFileSync(path.join(filesDir, filename), destination);
      }
    }
  }
}

function writeStaticLanding() {
  const template = fs.readFileSync(path.join(routerRoot, "site", "index.html"), "utf8");
  const href = typeof TECH_POC_URL === "string" ? TECH_POC_URL : "https://slow-nib.apps.grok.bot";
  fs.mkdirSync(publicDir, { recursive: true });
  fs.writeFileSync(path.join(publicDir, "index.html"), template.replaceAll("__TECH_POC_URL__", escapeAttr(href)));
  fs.copyFileSync(path.join(routerRoot, "site", "styles.css"), path.join(publicDir, "styles.css"));
  fs.copyFileSync(path.join(routerRoot, "site", "favicon.svg"), path.join(publicDir, "favicon.svg"));
}

function removeUnusedCopies() {
  fs.rmSync(path.join(publicDir, "tech-poc"), { recursive: true, force: true });
  fs.rmSync(path.join(publicDir, "scenes"), { recursive: true, force: true });
}

removeUnusedCopies();
copyFonts();
writeStaticLanding();
console.log(`Router build gata. TECH_POC_URL = ${TECH_POC_URL}`);
