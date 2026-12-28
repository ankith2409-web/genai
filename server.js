const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const { Readable } = require("node:stream");
const ai = require("./ai");
const speech = require("./speech");

const port = Number(process.env.PORT || 4173);
const publicHost = process.env.RENDER_EXTERNAL_HOSTNAME;
const types = {
  html: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  mjs: "text/javascript; charset=utf-8",
  woff2: "font/woff2",
  svg: "image/svg+xml",
  png: "image/png",
  webp: "image/webp",
};
const files = new Set([
  "/index.html", "/style.css", "/app.js", "/engine.js", "/assets/folio.svg",
  "/assets/water-atlas.webp", "/assets/lora.woff2", "/assets/dm-sans.woff2",
  "/assets/pdf/pdf.min.mjs", "/assets/pdf/pdf.worker.min.mjs",
]);
let busy = false;
const budgets = {
  "/api/guide": { limit: 120, count: 0, until: 0 },
  "/api/speech": { limit: 240, count: 0, until: 0 },
};
function claimRequest(route) {
  if (!publicHost) return true;
  const budget = budgets[route];
  const now = Date.now();
  if (now >= budget.until) {
    budget.count = 0;
    budget.until = now + 24 * 60 * 60 * 1000;
  }
  if (budget.count >= budget.limit) return false;
  budget.count++;
  return true;
}

http.createServer(async (req, res) => {
  const send = (status, obj) => res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  }).end(JSON.stringify(obj));
  const route = req.url.split("?")[0];
  if (route === "/healthz") return send(200, { status:"ok" });
  const host = req.headers.host;
  const origin = publicHost ? "https://" + publicHost : "http://" + host;
  if (!["localhost:" + port, "127.0.0.1:" + port, publicHost].filter(Boolean).includes(host)) return send(403, {});
  try {
    if (route === "/api/config") return send(200, {
      enabled: ai.enabled, speech: speech.enabled,
      nliModel: ai.enabled ? ai.nliModel : null,
    });
    if (route === "/api/guide" || route === "/api/speech") {
      const contentType = String(req.headers["content-type"] || "").split(";")[0].trim().toLowerCase();
      if (req.method !== "POST" || req.headers.origin !== origin || contentType !== "application/json") return send(403, {});
      const isGuide = route === "/api/guide";
      if (!(isGuide ? ai.enabled : speech.enabled)) return send(503, {});
      if (busy) return send(429, { error:"Try again in a moment." });
      busy = true;
      try {
        let body = "";
        req.setEncoding("utf8");
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 100000) return send(413, {});
        }
        let text;
        try { ({text} = JSON.parse(body)); }
        catch { return send(400, {}); }
        if (typeof text !== "string" || !text.trim() || text.length > (isGuide ? 24000 : 800)) return send(400, {});
        if (!claimRequest(route)) return send(429, { error:"The hosted daily limit has been reached. Local mode is available." });
        if (isGuide) return send(200, { items: await ai.generate(text) });
        const audio = await speech.speak(text);
        if (!audio.ok || !audio.body) {
          console.error("Speech provider returned", audio.status);
          return send(502, {});
        }
        res.writeHead(200, { "Content-Type":"audio/mpeg", "Cache-Control":"no-store" });
        const stream = Readable.fromWeb(audio.body);
        res.on("close", () => stream.destroy());
        await require("node:stream/promises").pipeline(stream, res);
        return;
      } finally { busy = false; }
    }
    const file = route === "/" ? "/index.html" : route;
    if (!files.has(file)) return send(404, {});
    const data = await fs.readFile(path.join(__dirname, file));
    res.writeHead(200, {
      "Content-Type": types[file.split(".").pop()],
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    }).end(data);
  } catch (error) {
    console.error(route, error.message);
    if (!res.headersSent) send(502, { error:"Could not complete the request." });
  }
}).listen(port, publicHost ? "0.0.0.0" : "127.0.0.1", () => console.log("Folio listening on port " + port));
