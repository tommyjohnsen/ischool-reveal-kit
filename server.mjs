import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
const origin = new URL(process.argv[2] || "http://localhost:8787").origin;
const secret = randomBytes(24).toString("hex");
const choices = ["Restrict access", "Verify outputs", "Limit sensitive data"];
const themes = ["light", "dark", "purple", "gold", "hacker", "ascii", "synthwave"];
const deck = await readFile(join(root, "deck/index.html"), "utf8");
// Quarto uses sections for both slides and vertical stack wrappers.
const total = (deck.match(/<section\b[^>]*(?:id="title-slide"|class="[^"]*\bslide\b[^"]*")/g) || []).length;
if (!total) throw new Error("No slides found. Run quarto render first.");
const votes = new Map();
const state = { version: 0, slide: 1, theme: "light", poll: "closed" };
let qr;
try { qr = execFileSync("qrencode", ["-t", "SVG", "-o", "-", origin + "/vote"]); }
catch { console.log("QR unavailable. Share the voter URL directly."); }

const mime = {
  ".html": "text/html", ".css": "text/css", ".js": "text/javascript",
  ".woff": "font/woff", ".woff2": "font/woff2", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json"
};
const send = (res, status, type, value) => res.writeHead(status, {
  "Content-Type": type, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff"
}).end(value);
const json = (res, status, value) => send(res, status, "application/json", JSON.stringify(value));

const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, origin).pathname;
    if (req.method === "GET") {
      if (path === "/api/state") {
        const results = state.poll === "results"
          ? Object.fromEntries(choices.map(choice => [choice, [...votes.values()].filter(v => v === choice).length]))
          : {};
        return json(res, 200, { ...state, total, choices, results });
      }
      if (path === "/vote-qr.svg" && qr) return send(res, 200, "image/svg+xml", qr);
      let file = { "/remote": "remote.html", "/vote": "remote.html", "/": "deck/index.html",
        "/deck/": "deck/index.html" }[path];
      if (path.startsWith("/deck/") && !file) {
        const target = resolve(root, decodeURIComponent(path.slice(1)));
        if (target.startsWith(join(root, "deck") + "/")) file = target;
      }
      if (!file || !mime[extname(file)]) return json(res, 404, { error: "Page not found" });
      const data = await readFile(resolve(root, file));
      return send(res, 200, mime[extname(file)], data);
    }
    if (req.method !== "POST" || !["/api/control", "/api/vote"].includes(path))
      return json(res, 404, { error: "Page not found" });
    if (req.headers.origin && req.headers.origin !== origin)
      return json(res, 403, { error: "Open the session using its advertised URL" });
    if (path === "/api/control" && req.headers.authorization !== "Bearer " + secret)
      return json(res, 401, { error: "Presenter link required" });
    let body = "";
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 2048) return json(res, 413, { error: "Request too large" });
    }
    const input = JSON.parse(body);
    if (path === "/api/vote") {
      if (state.poll !== "open") return json(res, 409, { error: "Voting is closed" });
      if (!choices.includes(input.choice) || !/^[a-f0-9]{32}$/.test(input.id))
        return json(res, 400, { error: "Invalid ballot" });
      votes.set(input.id, input.choice);
    } else {
      if (input.version !== state.version)
        return json(res, 409, { error: "Another presenter changed the session. Check the screen and try again." });
      if (Number.isInteger(input.slide) && input.slide >= 1 && input.slide <= total) state.slide = input.slide;
      else if (themes.includes(input.theme)) state.theme = input.theme;
      else if (["open", "closed", "results"].includes(input.poll)) {
        if (input.poll === "open") votes.clear();
        state.poll = input.poll;
      } else return json(res, 400, { error: "Invalid control" });
      state.version++;
    }
    return json(res, 200, { ok: true });
  } catch (error) {
    return json(res, error.code === "ENOENT" ? 404 : 400, { error: "Could not serve the request" });
  }
});
server.listen(Number(process.env.PRESENTATION_PORT || 8787), process.env.PRESENTATION_BIND || "127.0.0.1", () => {
  console.log("Projector  " + origin + "/deck/");
  console.log("Presenters " + origin + "/remote#" + secret);
  console.log("Audience   " + origin + "/vote");
});
