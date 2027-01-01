/* Yerel sunucu: siteyi ve /api/leads köprüsünü aynı adreste açar.
   node scripts/yerel.ts          → sahte Chobi Flow ile, hiçbir yere kayıt gitmez
   node scripts/yerel.ts --canli  → .dev.vars içindeki adres ve anahtarla, GERÇEK kayıt açar */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { leadsIsle } from "../api/leads.ts";
import { ayarOku } from "./ayar.ts";
import { sahteChobi } from "../tests/sahte-chobi.ts";

const KOK = join(import.meta.dirname, ".."), PORT = Number(process.env.PORT ?? 8130);
const TUR: Record<string, string> = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".txt": "text/plain", ".xml": "application/xml" };
const canli = process.argv.includes("--canli");
let env = ayarOku();
if (!canli) { const s = await sahteChobi(); env = { CHOBI_API_KEY: s.anahtar, CHOBI_API_BASE_URL: s.adres, ALLOWED_ORIGINS: "" }; }

createServer(async (q, r) => {
  const url = new URL(q.url ?? "/", `http://localhost:${PORT}`);
  if (url.pathname === "/api/leads") {
    const p: Buffer[] = []; for await (const k of q) p.push(k as Buffer);
    const y = await leadsIsle(new Request(`http://${q.headers.host}${url.pathname}`, { method: q.method, headers: q.headers as Record<string, string>, body: p.length ? Buffer.concat(p) : undefined }), env);
    r.writeHead(y.status, Object.fromEntries(y.headers)); r.end(await y.text()); return;
  }
  let yol = normalize(decodeURIComponent(url.pathname)); if (yol.endsWith("/")) yol += "index.html";
  const tam = join(KOK, yol);
  if (!tam.startsWith(KOK + sep) || yol.split(sep).some((x) => x.startsWith("."))) { r.writeHead(404).end(); return; }
  try {
    let b: Buffer | string = await readFile(tam);
    if (extname(tam) === ".html") b = b.toString().replace('data-lead-endpoint=""', 'data-lead-endpoint="/api/leads"');
    r.writeHead(200, { "Content-Type": TUR[extname(tam)] ?? "application/octet-stream", "Cache-Control": "no-store" }); r.end(b);
  } catch { r.writeHead(404, { "Content-Type": "text/html; charset=utf-8" }); r.end(await readFile(join(KOK, "404.html"))); }
}).listen(PORT, () => console.log(`http://localhost:${PORT} (${canli ? "GERÇEK Chobi Flow: " + env.CHOBI_API_BASE_URL : "sahte Chobi Flow"})`));
