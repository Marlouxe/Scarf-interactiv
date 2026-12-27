// Petit serveur privé : il ne répond qu'à cet ordinateur.
const http = require("http"), fs = require("fs"), path = require("path");
const PORT = Number(process.env.PORT) || 5178, SITE = __dirname;
const CONFIG = process.env.CONFIG_FIREBASE || path.join(__dirname, "firebase-config.json");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml" };
const hotes = [`localhost:${PORT}`, `127.0.0.1:${PORT}`];

http.createServer((req, res) => {
  const repondre = (code, type, corps) => { res.writeHead(code, { "Content-Type": type + "; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "strict-origin-when-cross-origin" }); res.end(corps); };
  if (!hotes.includes(req.headers.host)) return repondre(403, "text/plain", "Interdit");
  const url = new URL(req.url, "http://localhost").pathname;
  if (url === "/config") {
    if (req.method === "GET") return repondre(200, "application/json", fs.existsSync(CONFIG) ? fs.readFileSync(CONFIG) : "null");
    if (req.method !== "POST" || !hotes.some((h) => req.headers.origin === "http://" + h)) return repondre(403, "text/plain", "Interdit");
    let corps = "";
    req.on("data", (c) => { corps += c; if (corps.length > 5000) req.destroy(); });
    req.on("end", () => {
      try {
        const c = JSON.parse(corps);
        if (!c.apiKey || !c.projectId) throw 0;
        fs.writeFileSync(CONFIG, JSON.stringify(c, null, 2));
        repondre(200, "application/json", "true");
      } catch { repondre(400, "text/plain", "Configuration incomplète"); }
    });
    return;
  }
  let nom; try { nom = decodeURIComponent(url); } catch { return repondre(400, "text/plain", "?"); }
  if (nom === "/") nom = "/index.html";
  const f = path.join(SITE, nom);
  if (!/^\/[\w-]+\.(html|js|css|svg)$/.test(nom) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return repondre(404, "text/plain", "Introuvable");
  repondre(200, TYPES[path.extname(f)] || "application/octet-stream", fs.readFileSync(f));
}).on("error", (e) => { console.log(e.code === "EADDRINUSE" ? "Le site est deja ouvert." : e.message); process.exit(e.code === "EADDRINUSE" ? 0 : 1); })
  .listen(PORT, "127.0.0.1", () => console.log(`Le tricot de Lola : http://localhost:${PORT}\nGarde cette fenetre ouverte pendant que tu tricotes.`));
