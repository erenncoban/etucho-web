/* Yayınlanacak dosyaların denetimi: npm run build ve npm test içinde çalışır. */
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { KOK, SAYFALAR, uygula } from "../scripts/meta.ts";

const oku = (d: string) => readFileSync(join(KOK, d), "utf8");
function jpegOlcu(b: Buffer): [number, number] {
  for (let i = 2; i < b.length; i += 2 + b.readUInt16BE(i + 2)) if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc2) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
  throw new Error("JPEG ölçüsü okunamadı");
}

test("paylaşım etiketleri her sayfada güncel, görseller 1200x630 ve 300 KB altında", () => {
  for (const s of SAYFALAR) {
    const h = oku(s.dosya); assert.equal(uygula(h, s), h, `${s.dosya}: npm run build çalıştırın`);
    for (const k of ["og:title", "og:description", "og:image", "og:url"]) assert.equal(h.split(`property="${k}"`).length, 2, `${s.dosya} ${k}`);
    assert.equal(h.split("<title>").length, 2); const g = join(KOK, s.gorsel);
    assert.deepEqual(jpegOlcu(readFileSync(g)), [1200, 630]); assert.ok(statSync(g).size < 300 * 1024, s.gorsel);
  }
});

test("her sayfada WhatsApp düğmesi yeni sekmede açılır", () => {
  for (const s of SAYFALAR) assert.match(oku(s.dosya), /<a class="wa" href="https:\/\/wa\.me\/905318313784\?text=Merhaba,%20Etucho%20hakkında%20bilgi%20almak%20istiyorum\." target="_blank" rel="noopener"/, s.dosya);
});

test("bütün WhatsApp bağlantıları aynı numaraya gider", () => {
  const nolar = [...SAYFALAR.map((s) => oku(s.dosya)), oku("assets/js/site.js")].flatMap((h) => [...h.matchAll(/(?:wa\.me\/|whatsapp: ")(\d+)/g)].map((m) => m[1]));
  assert.ok(nolar.length >= 6); assert.deepEqual([...new Set(nolar)], ["905318313784"]);
});

test("bütün formlarda görünmez honeypot var", () => {
  const f = oku("index.html").match(/<form[\s\S]*?<\/form>/g)!; assert.equal(f.length, 2);
  for (const x of f) { assert.match(x, /class="hp" aria-hidden="true"/); assert.match(x, /name="website_url" tabindex="-1" autocomplete="off"/); }
});

test("JavaScript dosyaları ayrıştırılır, yerel dosya bağlantıları ve sayfa içi hedefler vardır", () => {
  for (const d of readdirSync(join(KOK, "assets/js"))) new vm.Script(oku("assets/js/" + d), { filename: d });
  for (const s of SAYFALAR) {
    const h = oku(s.dosya), idler = new Set([...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    for (const [, u] of h.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:|tel:)/.test(u)) continue;
      const [yol, id] = u.split("#"); if (!yol) { assert.ok(idler.has(id), `${s.dosya} #${id}`); continue; }
      const tam = yol.startsWith("/") ? join(KOK, yol) : join(KOK, dirname(s.dosya), yol); assert.ok(existsSync(tam), `${s.dosya} ${u}`);
    }
  }
});
