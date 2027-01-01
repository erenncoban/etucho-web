/**
 * Chobi Flow lead servisi. Yalnızca sunucuda çalışır; tarayıcı paketine girmez.
 * Sözleşme: POST {taban}/api/v1/leads (OpenAPI 1.0.0, additionalProperties: false).
 * Kişisel veri ve API anahtarı hiçbir hata mesajına ya da log satırına yazılmaz.
 */

export const IZINLI_HIZMETLER = ["social_media", "digital_ads", "web", "seo", "branding", "software", "strategy"] as const;
export type ChobiHizmet = (typeof IZINLI_HIZMETLER)[number];

/** Sitedeki hizmet kimliği ile Chobi Flow enum değeri. Yeni hizmet eklenirse buraya da yazılır. */
export const HIZMET_ESLEME: Record<string, ChobiHizmet> = {
  "sosyal-medya": "social_media",
  "dijital-reklam": "digital_ads",
  "web-tasarim": "web",
  seo: "seo",
  "marka-kimligi": "branding",
  "yazilim-otomasyon": "software",
  "buyume-stratejisi": "strategy",
};
const HIZMET_ADI: Record<string, string> = {
  "sosyal-medya": "Sosyal medya yönetimi",
  "dijital-reklam": "Dijital reklam yönetimi",
  "web-tasarim": "Web sitesi",
  seo: "SEO",
  "marka-kimligi": "Marka kimliği",
  "yazilim-otomasyon": "Yazılım ve otomasyon",
  "buyume-stratejisi": "Büyüme stratejisi",
};

export interface LeadPayload {
  company: string;
  contact_name: string;
  source: "web_form";
  email: string | null;
  phone: string | null;
  interested_services: ChobiHizmet[];
  estimated_budget: number | null;
  notes: string | null;
  status: "new";
}

/** Tarayıcının /api/leads adresine gönderdiği gövde. Tutarlar TL, KDV hariç. */
export interface FormGirdisi {
  ref: string;
  form: string;
  full_name: string;
  company: string;
  email: string;
  phone: string;
  services: { id: string; detay: string }[];
  tek_sefer: [number, number] | null;
  aylik: [number, number] | null;
  start: string;
  channel: string;
  message: string;
  tracking: Record<string, string>;
  page: string;
}

export const IDEMPOTENCY_DESENI = /^[\x21-\x7e]{1,128}$/;
const TELEFON_DESENI = /^\+?[1-9]\d{7,14}$/;
const EPOSTA_DESENI = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const GOVDE_SINIRI = 128 * 1024;
const NOT_SINIRI = 8000;
const BUTCE_UST = 100_000_000_000;

export class DogrulamaHatasi extends Error {
  alanlar: string[];
  constructor(alanlar: string[]) {
    super("Form alanları geçersiz: " + alanlar.join(", "));
    this.alanlar = alanlar;
  }
}

/* ------------------------------------------------------------------ payload */

export function telefonNormalize(ham: string): string | null {
  const arti = ham.trim().startsWith("+");
  let d = ham.replace(/\D/g, "");
  if (!d) return null;
  if (!arti) {
    if (d.startsWith("00")) d = d.slice(2);
    else if (d.startsWith("0")) d = "90" + d.slice(1);
    else if (d.length === 10) d = "90" + d;
  }
  const t = "+" + d;
  return TELEFON_DESENI.test(t) ? t : null;
}

/** Karakter sayar, emoji gibi çift birimli karakterleri ortadan bölmez. */
const kes = (s: string, n: number) => (s.length <= n ? s : [...s].reduce((a, k) => (a.length + k.length > n ? a : a + k), ""));
const tekSatir = (s: string) => s.replace(/\s+/g, " ").trim();
const tl = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ".") + " TL";
const aralik = ([a, b]: [number, number]) => (a === b ? tl(a) : `${tl(a)} ile ${tl(b)} arası`);
const dolu = (r: [number, number] | null): r is [number, number] => !!r && r[1] > 0;

/**
 * Hesaplayıcı aralık verir, Chobi Flow tek tamsayı ister. Kural: tek seferlik işler + ilk ayın
 * ücreti, aralığın orta noktası, kuruşa çevrilmiş. Aralıkların kendisi notes alanındadır.
 */
export function butceKurus(tek: [number, number] | null, ay: [number, number] | null): number | null {
  const toplam = [tek, ay].filter(dolu).reduce((t, [a, b]) => t + (a + b) / 2, 0);
  const kurus = Math.round(toplam * 100);
  return kurus > 0 && kurus <= BUTCE_UST ? kurus : null;
}

const KANAL: Record<string, string> = { telefon: "Telefon", whatsapp: "WhatsApp", "e-posta": "E-posta" };
const BASLANGIC: Record<string, string> = { hemen: "Hemen", "1-ay": "1 ay içinde", "3-ay": "1 ile 3 ay içinde", belirsiz: "Henüz araştırıyor" };

/** Aynı girdi her zaman aynı metni verir; saat gibi değişen bilgi eklenmez (idempotency şartı). */
export function notOlustur(g: FormGirdisi): string | null {
  const s: string[] = [];
  if (g.ref) s.push(`Talep no: ${g.ref}`);
  if (g.form) s.push(`Form: ${g.form}`);
  if (BASLANGIC[g.start]) s.push(`Başlangıç: ${BASLANGIC[g.start]}`);
  if (KANAL[g.channel]) s.push(`İletişim tercihi: ${KANAL[g.channel]}`);
  if (dolu(g.tek_sefer)) s.push(`Tek seferlik tahmin: ${aralik(g.tek_sefer)} (KDV hariç)`);
  if (dolu(g.aylik)) s.push(`Aylık tahmin: ${aralik(g.aylik)} (KDV hariç)`);
  for (const h of g.services) s.push(`${HIZMET_ADI[h.id] ?? h.id}${h.detay ? ": " + tekSatir(h.detay) : ""}`);
  if (g.message.trim()) s.push("", "Mesaj:", g.message.trim());
  const iz = Object.entries(g.tracking).map(([k, v]) => `${k}=${tekSatir(v)}`).join(", ");
  if (iz || g.page) s.push("");
  if (g.page) s.push(`Sayfa: ${g.page}`);
  if (iz) s.push(`Kampanya: ${iz}`);
  return kes(s.join("\n").trim(), NOT_SINIRI) || null;
}

export function payloadOlustur(g: FormGirdisi): LeadPayload {
  const hatali: string[] = [];
  const ad = kes(tekSatir(g.full_name), 200);
  if (!ad) hatali.push("full_name");
  const eposta = g.email.trim().toLowerCase();
  if (eposta && (!EPOSTA_DESENI.test(eposta) || eposta.length > 254)) hatali.push("email");
  const tel = g.phone.trim() ? telefonNormalize(g.phone) : null;
  if (g.phone.trim() && !tel) hatali.push("phone");
  if (!eposta && !g.phone.trim()) hatali.push("email", "phone");
  const hizmetler: ChobiHizmet[] = [];
  for (const h of g.services) {
    const e = HIZMET_ESLEME[h.id];
    if (!e) { hatali.push("services"); continue; }
    if (!hizmetler.includes(e)) hizmetler.push(e);
  }
  if (hatali.length) throw new DogrulamaHatasi([...new Set(hatali)]);

  return {
    company: kes(tekSatir(g.company), 200) || ad || "Bireysel Başvuru",
    contact_name: ad,
    source: "web_form",
    email: eposta || null,
    phone: tel,
    interested_services: hizmetler,
    estimated_budget: butceKurus(g.tek_sefer, g.aylik),
    notes: notOlustur(g),
    status: "new",
  };
}

/* ------------------------------------------------------------------ istek */

export interface ChobiAyar { apiKey: string; tabanUrl: string }
export interface Araclar {
  fetch: typeof fetch;
  bekle: (ms: number) => Promise<void>;
  rastgele: () => number;
}
export const VARSAYILAN_ARACLAR: Araclar = {
  fetch: (...a) => fetch(...a),
  bekle: (ms) => new Promise((c) => setTimeout(c, ms)),
  rastgele: Math.random,
};
export const DENEME = { enCok: 4, ilkBekleme: 500, istekSuresi: 10_000, enUzunRetryAfter: 60 };

export type ChobiSonuc =
  | { tamam: true; leadId: string; deneme: number }
  | { tamam: false; kod: string; http: number | null; deneme: number; retryAfter?: number; alanlar?: string[] };

function retryAfterSaniye(r: Response): number {
  const h = r.headers.get("Retry-After");
  if (h && /^\d+$/.test(h.trim())) return Number(h.trim());
  const t = h ? Date.parse(h) : NaN;
  return Number.isNaN(t) ? 5 : Math.max(0, Math.ceil((t - Date.now()) / 1000));
}

export function leadAdresi(tabanUrl: string): string {
  const u = new URL(tabanUrl);
  const yerel = ["localhost", "127.0.0.1"].includes(u.hostname);
  if (u.protocol !== "https:" && !yerel) throw new Error("CHOBI_API_BASE_URL https olmalı");
  return u.origin + "/api/v1/leads";
}

/**
 * Ağ hatası, zaman aşımı ve 5xx: aynı anahtar ve aynı gövdeyle 0,5 / 1 / 2 sn artan bekleme.
 * 429: Retry-After kadar bekler; toplam süre enUzunRetryAfter değerini aşarsa beklemeyi çağırana bırakır.
 * Diğer 4xx: gövde ya da yetki hatasıdır, tekrar denenmez.
 */
export async function leadGonder(payload: LeadPayload, idempotencyKey: string, ayar: ChobiAyar, a: Araclar = VARSAYILAN_ARACLAR): Promise<ChobiSonuc> {
  if (!IDEMPOTENCY_DESENI.test(idempotencyKey)) return { tamam: false, kod: "invalid_idempotency_key", http: null, deneme: 0 };
  if (!/^\S+$/.test(ayar.apiKey)) return { tamam: false, kod: "missing_api_key", http: null, deneme: 0 };
  const govde = JSON.stringify(payload);
  if (new TextEncoder().encode(govde).length > GOVDE_SINIRI) return { tamam: false, kod: "body_too_large", http: null, deneme: 0 };
  const adres = leadAdresi(ayar.tabanUrl);

  let toplam429 = 0;
  let son: ChobiSonuc = { tamam: false, kod: "network_error", http: null, deneme: 0 };
  for (let n = 1; n <= DENEME.enCok; n++) {
    let ms = DENEME.ilkBekleme * 2 ** (n - 1) * (1 + a.rastgele() * 0.25);
    try {
      const r = await a.fetch(adres, {
        method: "POST",
        redirect: "manual", // anahtar başka bir adrese taşınmaz
        signal: AbortSignal.timeout(DENEME.istekSuresi),
        headers: { Authorization: `Bearer ${ayar.apiKey}`, "Content-Type": "application/json", Accept: "application/json", "Idempotency-Key": idempotencyKey },
        body: govde,
      });
      if (r.status === 201) {
        const j = (await r.json().catch(() => null)) as { data?: { id?: unknown } } | null;
        const id = j?.data?.id;
        if (typeof id === "string" && id.trim()) return { tamam: true, leadId: id, deneme: n };
        // Kayıt oluşmuş olabilir; aynı anahtarla tekrar, ilk yanıtı geri getirir.
        son = { tamam: false, kod: "invalid_response", http: 201, deneme: n };
      } else if (r.status === 429) {
        const sn = retryAfterSaniye(r);
        son = { tamam: false, kod: "rate_limited", http: 429, deneme: n, retryAfter: sn };
        if ((toplam429 += sn) > DENEME.enUzunRetryAfter) return son;
        ms = sn * 1000;
      } else {
        const j = (await r.json().catch(() => null)) as { error?: { code?: unknown; details?: unknown } } | null;
        const kod = typeof j?.error?.code === "string" && /^[a-z0-9_]{1,64}$/.test(j.error.code) ? j.error.code : `http_${r.status}`;
        const d = j?.error?.details;
        son = { tamam: false, kod, http: r.status, deneme: n, alanlar: d && typeof d === "object" ? Object.keys(d).slice(0, 10) : undefined };
        if (r.status < 500) return son;
      }
    } catch {
      son = { tamam: false, kod: "network_error", http: null, deneme: n };
    }
    if (n < DENEME.enCok) await a.bekle(ms);
  }
  return son;
}
