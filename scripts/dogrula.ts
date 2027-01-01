/* Kabul testi: gerçek Chobi Flow adresine açıkça işaretli BİR deneme kaydı açar, aynı anahtarla
   tekrar yollar ve aynı data.id değerinin döndüğünü denetler. Test anahtarı kullanın.
   node scripts/dogrula.ts --kayit-ac */
import { randomUUID } from "node:crypto";
import { leadGonder, payloadOlustur } from "../services/chobiFlowService.ts";
import { ayarOku } from "./ayar.ts";

const env = ayarOku();
if (!env.CHOBI_API_KEY || !env.CHOBI_API_BASE_URL) { console.error(".dev.vars içinde CHOBI_API_KEY ve CHOBI_API_BASE_URL gerekli."); process.exit(1); }
const p = payloadOlustur({ ref: "ETC-TEST-0001", form: "kabul-testi", full_name: "TEST Kaydı", company: "TEST Silinebilir", email: "test@example.com", phone: "0555 000 00 00", services: [{ id: "seo", detay: "" }], tek_sefer: null, aylik: [40000, 60000], start: "belirsiz", channel: "e-posta", message: "Kabul testi. Silinebilir.", tracking: {}, page: "" });
console.log("Adres:", env.CHOBI_API_BASE_URL); console.log("Gövde:", JSON.stringify(p, null, 2));
if (!process.argv.includes("--kayit-ac")) { console.log("\nKuru çalışma: istek gönderilmedi. Kayıt açmak için --kayit-ac ekleyin."); process.exit(0); }
const ayar = { apiKey: env.CHOBI_API_KEY, tabanUrl: env.CHOBI_API_BASE_URL }, k = `etucho-kabul-${randomUUID()}`;
const a = await leadGonder(p, k, ayar), b = a.tamam ? await leadGonder(p, k, ayar) : null;
console.log("1. gönderim:", a); console.log("2. gönderim (aynı anahtar):", b);
const gecti = a.tamam && b?.tamam && a.leadId === b.leadId;
console.log(gecti ? `GEÇTİ: tek kayıt, data.id = ${a.leadId}. Panelden silin.` : "KALDI"); process.exit(gecti ? 0 : 1);
