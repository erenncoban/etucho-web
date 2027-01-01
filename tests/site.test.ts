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

test("her sayfada çerez onayı ve tercihi değiştirme düğmesi var, izinsiz dış betik yok", () => {
  for (const s of SAYFALAR) {
    const h = oku(s.dosya); assert.match(h, /src="[^"]*assets\/js\/cerez\.js" defer/); assert.match(h, /data-cerez-ac/);
    for (const [e] of h.matchAll(/<(?:script|iframe)[^>]*\ssrc="https?:[^>]*>/g)) assert.fail(`${s.dosya}: izinden önce yüklenir: ${e}`);
  }
});

test("JSON-LD geçerli ve sayfadaki bilgilerle aynı", () => {
  const h = oku("index.html"), o = JSON.parse(h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1])["@graph"][0];
  assert.deepEqual(o["@type"], ["ProfessionalService", "LocalBusiness"]); assert.equal(o.name, "Etucho"); assert.equal(o.telephone, "+905318313784");
  assert.equal(o.address.addressLocality, "İzmir"); assert.equal(o.address.addressCountry, "TR");
  const s = o.openingHoursSpecification[0]; assert.ok(h.includes(`Hafta içi ${s.opens.replace(":", ".")} ile ${s.closes.replace(":", ".")} arası`)); assert.equal(s.dayOfWeek.length, 5);
  const hizmet = o.hasOfferCatalog.itemListElement.map((x: { itemOffered: { name: string } }) => x.itemOffered.name); assert.equal(hizmet.length, 7); for (const x of hizmet) assert.ok(h.includes(`<span class="h-ad">${x}</span>`), x);
});

test("aktivite kayıtları: metin dolu, örnekler işaretli", () => {
  for (const k of JSON.parse(oku("assets/data/aktivite.json")).kayitlar) { assert.ok(k.metin.length > 10 && k.metin.length <= 90, k.metin); assert.equal(typeof k.ornek, "boolean"); }
});

test("referanslar: 26 marka, durum geçerli, logo dosyası yerinde", () => {
  const k = JSON.parse(oku("assets/data/referanslar.json")).kayitlar; assert.equal(k.length, 26); assert.equal(new Set(k.map((x: { ad: string }) => x.ad)).size, 26);
  for (const x of k) { assert.ok(["aktif", "tamam", "partner", "yakinda"].includes(x.durum), x.ad); if (x.logo) { assert.ok(oku(x.logo.dosya).length > 500, x.ad); assert.ok(x.logo.en <= 136 && x.logo.boy <= 46, x.ad); } }
});
