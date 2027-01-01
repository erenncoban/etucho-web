import test from "node:test";
import assert from "node:assert/strict";
import { leadsIsle } from "../api/leads.ts";
import type { Ortam } from "../api/leads.ts";
import { HIZMET_ESLEME, IZINLI_HIZMETLER, VARSAYILAN_ARACLAR, butceKurus, leadAdresi, payloadOlustur, telefonNormalize } from "../services/chobiFlowService.ts";
import { sahteChobi, semaHatalari } from "./sahte-chobi.ts";

const SITE = "https://etucho.com";
const FORM = { ref: "ETC-20270102-AB12", form: "fiyat-hesaplama", full_name: "Deniz Kaya", company: "", email: "Deniz@Example.com", phone: "0555 123 45 67", services: [{ id: "dijital-reklam", detay: "Meta, Google" }, { id: "web-tasarim", detay: "" }], tek_sefer: [12000, 20000], aylik: [5200, 8800], start: "hemen", channel: "whatsapp", message: "Merhaba", tracking: { utm_source: "google", kotu: "x" }, page: "https://etucho.com/", kvkk: true, sure_ms: 8000, bilinmeyen: 1 };

async function kur(ek: Partial<Ortam> = {}) {
  const c = await sahteChobi(), loglar: string[] = [], bekleme: number[] = [], kv = new Map<string, string>();
  const env: Ortam = { CHOBI_API_KEY: c.anahtar, CHOBI_API_BASE_URL: c.adres, ALLOWED_ORIGINS: SITE, LEAD_KAYIT: { async put(k, v) { kv.set(k, v); } }, ...ek };
  const gonder = (govde: unknown = FORM, h: Record<string, string> = {}, method = "POST") =>
    leadsIsle(new Request("https://api.test/api/leads", { method, headers: { Origin: SITE, "Content-Type": "application/json", "Idempotency-Key": "anahtar-1", ...h }, body: method === "POST" ? (typeof govde === "string" ? govde : JSON.stringify(govde)) : undefined }), env, { ...VARSAYILAN_ARACLAR, rastgele: () => 0, bekle: async (ms) => { bekleme.push(ms); } }, (s) => loglar.push(s));
  return { c, loglar, bekleme, kv, gonder };
}

test("201: gövde şemaya birebir uyar, data.id yerel kayıtla eşleşir", async () => {
  const { c, gonder, kv } = await kur(), r = await gonder();
  assert.equal(r.status, 201);
  assert.deepEqual(await r.json(), { data: { id: "lead-1", ref: FORM.ref } });
  const g = JSON.parse(c.istekler[0].body);
  assert.deepEqual(Object.keys(g).sort(), ["company", "contact_name", "email", "estimated_budget", "interested_services", "notes", "phone", "source", "status"]);
  assert.equal(g.company, "Deniz Kaya"); assert.equal(g.email, "deniz@example.com"); assert.equal(g.phone, "+905551234567");
  assert.deepEqual(g.interested_services, ["digital_ads", "web"]); assert.equal(g.estimated_budget, 2_300_000);
  assert.match(g.notes, /Merhaba/); assert.match(g.notes, /utm_source=google/); assert.doesNotMatch(g.notes, /kotu/);
  assert.equal(c.istekler[0].key, "anahtar-1"); assert.equal(c.istekler[0].auth, `Bearer ${c.anahtar}`);
  assert.equal(JSON.parse(kv.get("lead:anahtar-1")!).chobi_id, "lead-1");
});

test("500 ve kopan bağlantı: aynı anahtar ve aynı gövde, 0,5 / 1 / 2 sn bekleme", async () => {
  const { c, gonder, bekleme } = await kur(); c.sira.push({ durum: 500 }, { durum: 0, kopar: true }, { durum: 503 });
  assert.equal((await gonder()).status, 201);
  assert.deepEqual(bekleme, [500, 1000, 2000]);
  assert.equal(new Set(c.istekler.map((i) => i.key)).size, 1); assert.equal(new Set(c.istekler.map((i) => i.body)).size, 1);
});

test("kayıt açılıp yanıt kaybolursa ikinci kayıt oluşmaz", async () => {
  const { c, gonder } = await kur(); c.sira.push({ durum: 0, kaydet: true, kopar: true });
  assert.equal((await (await gonder()).json()).data.id, "lead-1"); assert.equal(c.kayitlar.length, 1);
});

test("sürekli 500: dört denemeden sonra 502", async () => {
  const { c, gonder, kv } = await kur(); c.sira.push(...Array(9).fill({ durum: 500 }));
  assert.equal((await gonder()).status, 502); assert.equal(c.istekler.length, 4); assert.equal(JSON.parse(kv.get("lead:anahtar-1")!).chobi_id, null);
});

test("429: Retry-After kadar beklenir; çok uzunsa ziyaretçiye bırakılır", async () => {
  const a = await kur(); a.c.sira.push({ durum: 429, baslik: { "Retry-After": "7" } });
  assert.equal((await a.gonder()).status, 201); assert.deepEqual(a.bekleme, [7000]); assert.equal(a.c.istekler[0].key, a.c.istekler[1].key);
  const b = await kur(); b.c.sira.push({ durum: 429, baslik: { "Retry-After": "900" } });
  const r = await b.gonder(); assert.equal(r.status, 503); assert.equal(r.headers.get("Retry-After"), "900"); assert.equal(b.c.istekler.length, 1);
});

test("401 ve 422 tekrar denenmez", async () => {
  const { c, gonder } = await kur({ CHOBI_API_KEY: "cf_live_yanlis" });
  assert.equal((await gonder()).status, 502); assert.equal(c.istekler.length, 1);
});

test("anahtar ve kişisel veri loga, kayda ve yanıta yazılmaz", async () => {
  const { c, gonder, loglar, kv } = await kur(); c.sira.push({ durum: 500 });
  const r = await gonder(), hepsi = loglar.join() + [...kv.values()].join() + (await r.text()) + JSON.stringify([...r.headers]);
  for (const gizli of [c.anahtar, "Deniz", "deniz@", "5551234567", "Merhaba"]) assert.ok(!hepsi.includes(gizli), gizli);
});

test("geçersiz istekler Chobi Flow'a hiç gitmez", async () => {
  const { c, gonder } = await kur(), durum = async (...a: Parameters<typeof gonder>) => (await gonder(...a)).status;
  assert.equal(await durum(FORM, { Origin: "https://baska.example" }), 403);
  assert.equal(await durum({ ...FORM, kvkk: false }), 422);
  assert.equal(await durum({ ...FORM, email: "yanlis" }), 422);
  assert.equal(await durum({ ...FORM, phone: "12" }), 422);
  assert.equal(await durum({ ...FORM, email: "", phone: "" }), 422);
  assert.equal(await durum({ ...FORM, services: [{ id: "yok" }] }), 422);
  assert.equal(await durum({ ...FORM, full_name: " " }), 422);
  assert.equal(await durum(FORM, { "Idempotency-Key": "a b" }), 400);
  assert.equal(await durum(FORM, { "Idempotency-Key": "x".repeat(129) }), 400);
  assert.equal(await durum("{"), 400); assert.equal(await durum("null"), 400);
  assert.equal(await durum({ ...FORM, message: "x".repeat(70_000) }), 413);
  assert.equal(await durum(FORM, { "Content-Type": "text/plain" }), 415);
  assert.equal(await durum(FORM, {}, "GET"), 405);
  assert.equal(await durum({ ...FORM, website_url: "bot" }), 202);
  assert.equal(c.istekler.length, 0);
});

test("CORS ön isteği yalnızca izinli siteye açılır", async () => {
  const { gonder } = await kur(), r = await gonder(null, {}, "OPTIONS");
  assert.equal(r.status, 204); assert.equal(r.headers.get("Access-Control-Allow-Origin"), SITE); assert.match(r.headers.get("Access-Control-Allow-Headers")!, /Idempotency-Key/);
  assert.equal((await gonder(null, { Origin: "https://baska.example" }, "OPTIONS")).status, 403);
});

test("anahtar tarayıcıdan gelmezse sunucu üretir; ayar eksikse 503", async () => {
  const a = await kur(); await a.gonder(FORM, { "Idempotency-Key": "" }); assert.match(a.c.istekler[0].key, /^[\x21-\x7e]{1,128}$/);
  const b = await kur({ CHOBI_API_KEY: undefined }); assert.equal((await b.gonder()).status, 503);
});

test("uç değerler şemayı bozmaz", () => {
  const g = { ...FORM, tek_sefer: null, aylik: null, tracking: {}, services: [] as { id: string; detay: string }[] };
  const uzun = payloadOlustur({ ...g, full_name: "ş".repeat(400), company: "😀".repeat(300), message: "ğ".repeat(9000) });
  assert.deepEqual(semaHatalari(uzun as never), []); assert.ok(uzun.notes!.length <= 8000); assert.ok(uzun.company.length <= 200);
  assert.equal(uzun.estimated_budget, null);
  const az = payloadOlustur({ ...g, email: "", phone: "+49 151 2345 6789" }); assert.equal(az.email, null); assert.equal(az.phone, "+4915123456789"); assert.deepEqual(semaHatalari(az as never), []);
});

test("telefon, bütçe, eşleme ve adres", () => {
  for (const t of ["0555 123 45 67", "5551234567", "+90 555 123 45 67", "00905551234567", "905551234567"]) assert.equal(telefonNormalize(t), "+905551234567", t);
  assert.equal(telefonNormalize("123"), null);
  assert.equal(butceKurus([50000, 50000], null), 5_000_000); assert.equal(butceKurus(null, null), null);
  assert.deepEqual(Object.values(HIZMET_ESLEME).sort(), [...IZINLI_HIZMETLER].sort());
  assert.equal(leadAdresi("https://x.test/api/v1/"), "https://x.test/api/v1/leads"); assert.throws(() => leadAdresi("http://x.test"));
});

test("bot tuzağı: gizli alan dolu ya da 2 saniyeden hızlıysa kayıt açılmaz, logda kişisel veri yok", async () => {
  const { c, gonder, loglar } = await kur();
  for (const ek of [{ website_url: "http://spam.example" }, { sure_ms: 1999 }, { sure_ms: undefined }, { sure_ms: "9000" }, { sure_ms: -1 }]) {
    const r = await gonder({ ...FORM, ...ek }); assert.equal(r.status, 202); assert.deepEqual(await r.json(), { data: null });
  }
  assert.equal(c.istekler.length, 0); assert.match(loglar.join(), /honeypot/); assert.match(loglar.join(), /too_fast/); assert.doesNotMatch(loglar.join(), /Deniz|spam/);
  assert.equal((await gonder({ ...FORM, sure_ms: 2000 })).status, 201); assert.doesNotMatch(c.istekler[0].body, /sure_ms/);
});
