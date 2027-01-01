/** Chobi Flow'un POST /api/v1/leads ucunun yerel taklidi. Kurallar OpenAPI 1.0.0 belgesinden alındı. */
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { IZINLI_HIZMETLER } from "../services/chobiFlowService.ts";

type Nesne = Record<string, unknown>;
const metin = (a: number, b: number) => (v: unknown) => typeof v === "string" && [...v].length >= a && [...v].length <= b;
const bos = (f: (v: unknown) => boolean) => (v: unknown) => v === null || f(v);
const SEMA: Record<string, (v: unknown) => boolean> = {
  company: metin(1, 200), contact_name: metin(1, 200),
  email: bos((v) => typeof v === "string" && v.length <= 254 && /^\S+@\S+\.\S+$/.test(v)),
  phone: bos((v) => typeof v === "string" && /^\+?[1-9]\d{7,14}$/.test(v)),
  source: (v) => ["web_form", "referral", "outbound", "social_media"].includes(v as string),
  interested_services: (v) => Array.isArray(v) && v.length <= 7 && v.every((x) => (IZINLI_HIZMETLER as readonly string[]).includes(x)),
  estimated_budget: bos((v) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 1e11),
  status: (v) => ["new", "contacted", "meeting", "proposal", "won", "lost"].includes(v as string),
  notes: metin(0, 8000), // belgede null yok
  last_contact_at: bos((v) => typeof v === "string"), archived: (v) => typeof v === "boolean",
};
export function semaHatalari(j: Nesne): string[] {
  return [...["company", "contact_name", "source"].filter((k) => !(k in j)), ...Object.keys(j).filter((k) => !SEMA[k] || !SEMA[k](j[k]))];
}

export interface Ayar { durum: number; baslik?: Record<string, string>; kaydet?: boolean; kopar?: boolean }
export async function sahteChobi() {
  const anahtar = "cf_live_yerel_sahte_anahtar", kayitlar: Nesne[] = [], istekler: { key: string; body: string; auth: string; zaman: number }[] = [], oncekiler = new Map<string, { body: string; yanit: string }>();
  const sira: Ayar[] = []; // sıradaki isteklere zorla verilecek yanıtlar
  const s = createServer(async (q, r) => {
    let b = ""; for await (const k of q) b += k;
    const ver = (d: number, j: unknown, h = {}) => { r.writeHead(d, { "Content-Type": "application/json", ...h }); r.end(typeof j === "string" ? j : JSON.stringify(j)); };
    const hata = (d: number, code: string, details: unknown = {}, h = {}) => ver(d, { error: { code, message: code, details } }, h);
    if (q.method !== "POST" || q.url !== "/api/v1/leads") return hata(404, "not_found");
    const key = String(q.headers["idempotency-key"] ?? ""); istekler.push({ key, body: b, auth: String(q.headers.authorization), zaman: Date.now() });
    const z = sira.shift();
    const olustur = () => { const id = `lead-${kayitlar.length + 1}`, j = JSON.parse(b); kayitlar.push({ id, ...j }); const y = JSON.stringify({ data: { id, ...j, created_at: null, updated_at: null, created_by: null } }); if (key) oncekiler.set(key, { body: b, yanit: y }); return y; };
    if (z) { if (z.kaydet) olustur(); if (z.kopar) return q.socket.destroy(); return hata(z.durum, z.durum === 429 ? "rate_limited" : "internal_error", {}, z.baslik); }
    if (q.headers.authorization !== `Bearer ${anahtar}`) return hata(401, "invalid_api_key");
    const o = oncekiler.get(key); if (o) return o.body === b ? ver(201, o.yanit) : hata(409, "idempotency_conflict");
    const h = semaHatalari(JSON.parse(b)); if (h.length) return hata(422, "validation_error", Object.fromEntries(h.map((k) => [k, "invalid"])));
    ver(201, olustur());
  });
  await new Promise<void>((c) => s.listen(0, "127.0.0.1", c)); s.unref();
  return { anahtar, adres: `http://127.0.0.1:${(s.address() as AddressInfo).port}`, kayitlar, istekler, sira, kapat: () => s.close() };
}
