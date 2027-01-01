/**
 * POST /api/leads: site formu ile Chobi Flow arasındaki sunucu katmanı.
 * Web standardı Request/Response kullanır; Cloudflare Workers'ta ve Node 22+ üzerinde aynı kod çalışır.
 */
import { DogrulamaHatasi, IDEMPOTENCY_DESENI, VARSAYILAN_ARACLAR, leadGonder, payloadOlustur } from "../services/chobiFlowService.ts";
import type { Araclar, FormGirdisi } from "../services/chobiFlowService.ts";

export interface Ortam {
  CHOBI_API_KEY?: string;
  CHOBI_API_BASE_URL?: string;
  /** Virgülle ayrılmış site adresleri, ör. https://etucho.com,https://www.etucho.com */
  ALLOWED_ORIGINS?: string;
  /** İsteğe bağlı Cloudflare KV: talep no, idempotency anahtarı ve Chobi kayıt kimliği eşleşmesi */
  LEAD_KAYIT?: { put(k: string, v: string, o?: { expirationTtl?: number }): Promise<void> };
  /** İsteğe bağlı Cloudflare hız sınırı */
  LEAD_LIMIT?: { limit(o: { key: string }): Promise<{ success: boolean }> };
}

const GIRDI_SINIRI = 64 * 1024;
/** site.js içindeki EN_AZ_MS ile aynı */
const EN_AZ_MS = 2000;
const KAYIT_SURESI = 60 * 60 * 24 * 180;
const IZ = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid", "ttclid"];

const metin = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
function cift(v: unknown): [number, number] | null {
  if (!Array.isArray(v) || v.length !== 2 || !v.every((n) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 1e9)) return null;
  return v[0] <= v[1] ? [v[0], v[1]] : [v[1], v[0]];
}
/** Bilinmeyen alanlar burada düşer; Chobi Flow'a yalnızca servis katmanının kurduğu gövde gider. */
export function girdiOku(j: Record<string, unknown>): FormGirdisi {
  const iz = (j.tracking && typeof j.tracking === "object" ? j.tracking : {}) as Record<string, unknown>;
  const ref = metin(j.ref, 40);
  return {
    ref: /^[A-Z0-9-]{1,40}$/.test(ref) ? ref : "",
    form: metin(j.form, 60),
    full_name: metin(j.full_name, 400),
    company: metin(j.company, 400),
    email: metin(j.email, 300),
    phone: metin(j.phone, 40),
    services: (Array.isArray(j.services) ? j.services : []).slice(0, 7).map((h) => ({ id: metin(h?.id, 60), detay: metin(h?.detay, 900) })),
    tek_sefer: cift(j.tek_sefer),
    aylik: cift(j.aylik),
    start: metin(j.start, 20),
    channel: metin(j.channel, 20),
    message: metin(j.message, 2000),
    tracking: Object.fromEntries(IZ.filter((k) => typeof iz[k] === "string" && iz[k]).map((k) => [k, metin(iz[k], 200)])),
    page: metin(j.page, 300),
  };
}

export async function leadsIsle(req: Request, env: Ortam, araclar: Araclar = VARSAYILAN_ARACLAR, log: (s: string) => void = console.log): Promise<Response> {
  const koken = req.headers.get("Origin");
  const izinli = (env.ALLOWED_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const kokenTamam = !!koken && (koken === new URL(req.url).origin || izinli.includes(koken));
  const ust: Record<string, string> = { "Cache-Control": "no-store", Vary: "Origin", "X-Content-Type-Options": "nosniff" };
  if (kokenTamam) Object.assign(ust, { "Access-Control-Allow-Origin": koken, "Access-Control-Expose-Headers": "Retry-After" });
  const yanit = (durum: number, j: unknown, ek: Record<string, string> = {}) => Response.json(j, { status: durum, headers: { ...ust, ...ek } });
  const hata = (durum: number, code: string, ek: Record<string, unknown> = {}, baslik = {}) => yanit(durum, { error: { code, ...ek } }, baslik);

  if (req.method === "OPTIONS") {
    return new Response(null, { status: kokenTamam ? 204 : 403, headers: kokenTamam ? { ...ust, "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type, Idempotency-Key", "Access-Control-Max-Age": "86400" } : ust });
  }
  if (req.method !== "POST") return hata(405, "method_not_allowed", {}, { Allow: "POST, OPTIONS" });
  if (!kokenTamam) return hata(403, "origin_not_allowed");
  if (!/^application\/json\b/i.test(req.headers.get("Content-Type") ?? "")) return hata(415, "unsupported_media_type");
  if (env.LEAD_LIMIT) {
    const { success } = await env.LEAD_LIMIT.limit({ key: req.headers.get("CF-Connecting-IP") ?? "bilinmiyor" });
    if (!success) return hata(429, "rate_limited", {}, { "Retry-After": "60" });
  }
  if (Number(req.headers.get("Content-Length") ?? 0) > GIRDI_SINIRI) return hata(413, "body_too_large");
  const ham = await req.text();
  if (new TextEncoder().encode(ham).length > GIRDI_SINIRI) return hata(413, "body_too_large");
  let j: Record<string, unknown>;
  try {
    j = JSON.parse(ham);
    if (!j || typeof j !== "object" || Array.isArray(j)) throw 0;
  } catch { return hata(400, "invalid_json"); }

  // Bot tuzağı: gizli alan doluysa ya da form 2 saniyeden hızlı gönderildiyse bota başarı görünür, kayıt açılmaz.
  const tuzak = j.website_url ? "honeypot" : !(typeof j.sure_ms === "number" && j.sure_ms >= EN_AZ_MS) ? "too_fast" : "";
  if (tuzak) { log(JSON.stringify({ olay: "lead", sonuc: tuzak })); return yanit(202, { data: null }); }
  if (j.kvkk !== true) return hata(422, "validation_error", { fields: ["kvkk"] });

  const girdi = girdiOku(j);
  let payload;
  try { payload = payloadOlustur(girdi); }
  catch (e) { if (e instanceof DogrulamaHatasi) return hata(422, "validation_error", { fields: e.alanlar }); throw e; }

  // Tarayıcı aynı gönderimi tekrarlarken aynı anahtarı yollar; yoksa burada üretilir.
  const gelen = req.headers.get("Idempotency-Key") ?? "";
  if (gelen && !IDEMPOTENCY_DESENI.test(gelen)) return hata(400, "invalid_idempotency_key");
  const anahtar = gelen || `etucho-web-${crypto.randomUUID()}`;

  if (!env.CHOBI_API_KEY || !env.CHOBI_API_BASE_URL) { log(JSON.stringify({ olay: "lead", sonuc: "missing_configuration", ref: girdi.ref })); return hata(503, "not_configured"); }
  const s = await leadGonder(payload, anahtar, { apiKey: env.CHOBI_API_KEY, tabanUrl: env.CHOBI_API_BASE_URL }, araclar);

  // Yerel işlem kaydı: kişisel veri yok, yalnızca eşleştirme.
  const kayit = { olay: "lead", ref: girdi.ref, idempotency_key: anahtar, chobi_id: s.tamam ? s.leadId : null, sonuc: s.tamam ? "created" : s.kod, http: s.tamam ? 201 : s.http, deneme: s.deneme, alanlar: s.tamam ? undefined : s.alanlar, zaman: new Date().toISOString() };
  log(JSON.stringify(kayit));
  if (env.LEAD_KAYIT) await env.LEAD_KAYIT.put(`lead:${anahtar}`, JSON.stringify(kayit), { expirationTtl: KAYIT_SURESI }).catch(() => log(JSON.stringify({ olay: "lead_kayit", sonuc: "kv_error", ref: girdi.ref })));

  if (s.tamam) return yanit(201, { data: { id: s.leadId, ref: girdi.ref } });
  if (s.kod === "rate_limited") return hata(503, "busy", {}, { "Retry-After": String(s.retryAfter ?? 60) });
  return hata(502, "upstream_error");
}
