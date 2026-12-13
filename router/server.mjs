import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TECH_POC_URL } from "./config.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(root, "public");
const siteDir = path.join(root, "site");
const teamDir = path.join(root, "team");
const host = "127.0.0.1";
const port = Number.parseInt(process.env.PORT ?? "8787", 10);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("PORT trebuie să fie un număr între 1 și 65535.");
  process.exit(1);
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
  ".json": "application/json",
  ".map": "application/json",
  ".txt": "text/plain; charset=utf-8",
};

function escapeAttr(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;");
}

function cardHref(value) {
  if (typeof value !== "string") return "/tech-poc/";
  const trimmed = value.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.includes("\\")) return trimmed;
  try {
    const url = new URL(trimmed);
    if (url.protocol === "https:" || url.protocol === "http:") return trimmed;
  } catch {
    /* keep the local demo path */
  }
  return "/tech-poc/";
}

function renderIndex() {
  const template = fs.readFileSync(path.join(siteDir, "index.html"), "utf8");
  return template.replaceAll("__TECH_POC_URL__", escapeAttr(cardHref(TECH_POC_URL)));
}

function send(req, res, status, body, contentType) {
  const payload = Buffer.from(body);
  const headers = {
    "Content-Type": contentType,
    "Content-Length": payload.length,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-cache",
  };
  res.writeHead(status, headers);
  res.end(req.method === "HEAD" ? undefined : payload);
}

function sendFile(req, res, filePath) {
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    send(req, res, 404, "Nu am găsit pagina.", "text/plain; charset=utf-8");
    return;
  }
  if (stat.isDirectory()) {
    sendFile(req, res, path.join(filePath, "index.html"));
    return;
  }
  if (!stat.isFile()) {
    send(req, res, 404, "Nu am găsit pagina.", "text/plain; charset=utf-8");
    return;
  }
  const headers = {
    "Content-Type": MIME[path.extname(filePath).toLowerCase()] ?? "application/octet-stream",
    "Content-Length": stat.size,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": filePath.endsWith(".html") ? "no-cache" : "public, max-age=3600",
  };
  res.writeHead(200, headers);
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
}

function resolveInside(baseDir, urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (!decoded.startsWith("/") || decoded.includes("\0") || decoded.includes("\\")) return null;
  const normalized = path.posix.normalize(decoded);
  if (!normalized.startsWith("/") || normalized.includes("\0")) return null;
  const relative = normalized.replace(/^\/+/, "");
  const full = path.resolve(baseDir, relative);
  const base = path.resolve(baseDir);
  if (full !== base && !full.startsWith(base + path.sep)) return null;
  return full;
}

function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD", "Content-Type": "text/plain; charset=utf-8" });
    res.end(req.method === "HEAD" ? undefined : "Metodă neacceptată.");
    return;
  }

  const rawPath = (req.url ?? "/").split("?")[0];
  if (rawPath === "/tech-poc" || rawPath.startsWith("/tech-poc/")) {
    const destination = cardHref(TECH_POC_URL);
    if (destination.startsWith("http://") || destination.startsWith("https://")) {
      res.writeHead(302, { Location: destination });
      res.end();
      return;
    }
    const localRoot = path.join(publicDir, "tech-poc");
    if (!fs.existsSync(localRoot)) {
      send(req, res, 404, "Nu am găsit pagina.", "text/plain; charset=utf-8");
      return;
    }
    if (rawPath === "/tech-poc") {
      res.writeHead(308, { Location: "/tech-poc/" });
      res.end();
      return;
    }
  }

  if (rawPath === "/" || rawPath === "/index.html") {
    send(req, res, 200, renderIndex(), "text/html; charset=utf-8");
    return;
  }
  if (rawPath === "/styles.css") {
    sendFile(req, res, path.join(siteDir, "styles.css"));
    return;
  }
  if (rawPath === "/favicon.svg" || rawPath === "/favicon.ico") {
    sendFile(req, res, path.join(siteDir, "favicon.svg"));
    return;
  }
  if (rawPath === "/team" || rawPath.startsWith("/team/")) {
    const teamPath = rawPath === "/team" ? "/" : rawPath.slice("/team".length);
    const photo = resolveInside(teamDir, teamPath.startsWith("/") ? teamPath : `/${teamPath}`);
    if (!photo || photo === path.resolve(teamDir)) {
      send(req, res, 404, "Nu am găsit pagina.", "text/plain; charset=utf-8");
      return;
    }
    sendFile(req, res, photo);
    return;
  }

  const filePath = resolveInside(publicDir, rawPath);
  if (!filePath) {
    send(req, res, 400, "Cerere invalidă.", "text/plain; charset=utf-8");
    return;
  }
  sendFile(req, res, filePath);
}

const server = http.createServer(handler);
server.listen(port, host, () => {
  console.log(`SlowNib router http://${host}:${port}`);
});
