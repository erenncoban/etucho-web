/* Sayfa bazında başlık, açıklama, canonical ve paylaşım (Open Graph, X) etiketleri.
   WhatsApp ve sosyal ağ botları JavaScript çalıştırmaz; bu yüzden etiketler HTML'e yazılır.
   Yeni sayfa: aşağıya bir satır, sayfanın <head> bölümüne <!-- meta --><!-- /meta --> ekleyin, sonra npm run build. */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const KOK = join(import.meta.dirname, ".."), SITE = "https://etucho.com";

export interface Sayfa { dosya: string; yol: string; baslik: string; aciklama: string; ogBaslik: string; ogAciklama: string; gorsel: string; gorselAlt: string; gizli?: boolean }
const ANA = {
  ogBaslik: "Etucho | Büyümenizi havaya bırakmayın", ogAciklama: "Büyüme stratejisi, dijital reklam, web sitesi ve yazılım. Tahmini bütçenizi üç adımda hesaplayın.",
  gorsel: "assets/img/og-site.jpg", gorselAlt: "Yağmurlu bir akşamda İzmir Saat Kulesi ve “Büyümenizi havaya bırakmayın.” başlığı",
};
export const SAYFALAR: Sayfa[] = [
  { dosya: "index.html", yol: "/", baslik: "Etucho | Büyüme stratejisi, dijital reklam ve yazılım ajansı", aciklama: "Etucho büyüme stratejinizi kurar, reklamlarınızı yönetir, satışınızı hızlandıran siteyi ve yazılımı geliştirir. Tahmini bütçenizi üç adımda hesaplayın.", ...ANA },
  { dosya: "kvkk/index.html", yol: "/kvkk/", baslik: "KVKK aydınlatma metni | Etucho", aciklama: "Etucho’ya formlarla ilettiğiniz kişisel verilerin nasıl işlendiği, saklandığı ve aktarıldığı, KVKK kapsamındaki haklarınız.", ogBaslik: "KVKK aydınlatma metni | Etucho", ogAciklama: "Formlarla paylaştığınız kişisel verilerin nasıl işlendiğini ve haklarınızı anlatır.", gorsel: "assets/img/og-kvkk.jpg", gorselAlt: "Etucho logosu ve “KVKK aydınlatma metni” başlığı" },
  { dosya: "404.html", yol: "/", baslik: "Sayfa bulunamadı | Etucho", aciklama: "Aradığınız sayfa bulunamadı. Etucho ana sayfasına dönün.", ...ANA, gizli: true },
];

const e = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
export function etiketler(s: Sayfa): string {
  const url = SITE + s.yol, gorsel = `${SITE}/${s.gorsel}`, og = (k: string, v: string) => `<meta property="og:${k}" content="${e(v)}">`, ad = (k: string, v: string) => `<meta name="${k}" content="${e(v)}">`;
  return [
    `<title>${e(s.baslik)}</title>`, ad("description", s.aciklama), s.gizli ? ad("robots", "noindex") : `<link rel="canonical" href="${url}">`,
    og("type", "website"), og("locale", "tr_TR"), og("site_name", "Etucho"), og("title", s.ogBaslik), og("description", s.ogAciklama), og("url", url),
    og("image", gorsel), og("image:type", "image/jpeg"), og("image:width", "1200"), og("image:height", "630"), og("image:alt", s.gorselAlt),
    ad("twitter:card", "summary_large_image"), ad("twitter:title", s.ogBaslik), ad("twitter:description", s.ogAciklama), ad("twitter:image", gorsel), ad("twitter:image:alt", s.gorselAlt),
  ].join("\n");
}
export function uygula(html: string, s: Sayfa): string {
  const desen = /<!-- meta -->[\s\S]*?<!-- \/meta -->/;
  if (!desen.test(html)) throw new Error(`${s.dosya}: <!-- meta --> işareti yok`);
  return html.replace(desen, () => `<!-- meta -->\n${etiketler(s)}\n<!-- /meta -->`);
}

if (import.meta.main) for (const s of SAYFALAR) {
  const yol = join(KOK, s.dosya), eski = readFileSync(yol, "utf8"), yeni = uygula(eski, s);
  if (yeni !== eski) writeFileSync(yol, yeni);
  console.log(yeni === eski ? "güncel  " : "yazıldı ", s.dosya);
}
