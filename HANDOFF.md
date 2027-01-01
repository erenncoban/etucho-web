# Etucho sitesi: teslim belgesi

Ocak 2027. Site derleme adımı olmayan HTML, CSS ve JavaScript'tir; GitHub Pages `main` dalından yayınlar. Form köprüsü Cloudflare Workers'ta ayrı çalışır.

```
ziyaretçi → etucho.com (GitHub Pages) → etucho-api (Cloudflare Worker) → Chobi Flow
             anahtar yok                  CHOBI_API_KEY burada            POST /api/v1/leads
```

## 1. Yayına alma sırası

Form adresi boş olduğu sürece site WhatsApp'a yönlendirir. Yani siteyi önce, köprüyü sonra açabilirsiniz.

1. Pull request'i birleştirin. `etucho.com` yeni siteye döner.
2. [Cloudflare hesabı](https://dash.cloudflare.com/sign-up) açın (ücretsiz plan yeter, günde 100.000 istek).
3. Bilgisayarınızda, depo klasöründe (Node 22.18 veya üstü):
   ```
   npx wrangler@4 login
   npx wrangler@4 deploy
   npx wrangler@4 secret put CHOBI_API_KEY
   ```
   Son komut anahtarı sorar. Anahtarı yalnızca oraya yapıştırın; dosyaya, sohbete ya da Git'e yazmayın.
4. `deploy` çıktısındaki adresi (`https://etucho-api.….workers.dev`) `index.html` ikinci satırına yazın:
   `data-lead-endpoint="https://etucho-api.….workers.dev/api/leads"`
5. Bölüm 4'teki kabul testini yapın, sonra bu değişikliği yayınlayın.

İsteğe bağlı işlem kaydı: `npx wrangler@4 kv namespace create LEAD_KAYIT` çıktısındaki satırı `wrangler.jsonc` içine `"kv_namespaces"` olarak ekleyip yeniden `deploy` edin. Her gönderimin talep numarası, Idempotency-Key'i ve Chobi Flow `data.id` değeri 180 gün saklanır. Kurulmazsa aynı eşleşme yalnızca Worker loglarında durur. İkisinde de ad, telefon, e-posta ve mesaj yoktur.

## 2. Tasarım

**Fikir:** sayfa kesilmiş levhalardan oluşur, İzmir'e açılan tek bir pencere vardır. Hava yalnızca pencerede belirgindir; sayfa zemininde soluk bir doku olarak kalır, başlığa çarpar, yazıların arkasından geçer.

### Renk tokenları (`assets/css/site.css`, `:root`)

| Token | Gündüz | Gece | Kullanım |
|---|---|---|---|
| `--mor` | `#7654D8` | aynı | Ana düğme, seçili durum, hesap bölümü zemini |
| `--derin` | `#4B2FB0` | aynı | Düğme üzerine gelince, teşhis levhası |
| `--gece` | `#16112B` | aynı | Fiyat sonuç kartı |
| `--lime` | `#C8F169` | aynı | Yalnızca logo noktası ve fiyat sayısı |
| `--zemin` / `--ton` | havaya göre | `#1B1534` / `#241D43` | Bölüm zeminleri, dönüşümlü |
| `--metin` / `--soluk` | `#16112B` / `#453F63` | `#F3F1FC` / `#C0B8E0` | Yazı |
| `--kuyu` / `--kuyu-2` | `#16112B` / `#261E49` | `#0E0A1F` / `#1F183B` | Referanslar ve iletişim |
| `--vurgu`, `--hata`, `--cizgi` | `#4B2FB0`, `#A11822`, `#9B9BB6` | `#C3B3FA`, `#FFA3A8`, `#574D82` | Bağlantı, hata, ayırıcı |

Zemin tonları `[data-hava=…]` satırlarında, gece renkleri `[data-zaman=gece]` satırında değişir.

### Yazı tokenları

| Token | Değer | Kullanım |
|---|---|---|
| `--fd` | Special Gothic Expanded | Büyük başlıklar, sayılar |
| `--fs` | Special Gothic 500, 700 | Düğme, form, menü, alt başlık |
| `--ff` | Literata 400, 600 | Gövde metni |
| `--t-dev` / `--t-1` / `--t-2` | 44–126 px / 30–66 px / 21–28 px | h1 / h2 / h3 |
| `--t-g` / `--t-k` | 18 px / 16 px | Gövde / etiket |

Fontlar `assets/fonts` içindedir, ücretsiz OFL lisanslıdır (`LISANS.txt`). Dosyalarda yalnızca Türkçe ve Batı Avrupa karakterleri vardır.

### Boşluk, hareket, kırılımlar

- Boşluk: `--b1` 8, `--b2` 16, `--b3` 24, `--b4` 40, `--b5` 64 px; `--b6` bölüm boşluğu 80–160 px. Sayfa en çok 1360 px, sütun arası `--sutun`. Köşe yuvarlaklığı, gölge ve süs gradyanı yoktur.
- Hareket: `--hizli` 140 ms (renk), `--orta` 260 ms (açılma, seçim kayması). Süzgeç geçişi 320 ms. "Hareketi azalt" tercihi açıksa hepsi durur.

| Genişlik | Değişen |
|---|---|
| 1120 px altı | Menü düğmeye iner, hizmet fiyatı alta geçer |
| 900 px altı | Tek sütun, pencere yazının altına iner, alt eylem çubuğu çıkar, referanslarda ilk 4 iş görünür |
| 600 px altı | Küçük başlık ölçeği, süzgeç yana kayar |

### Bileşenler

| Bileşen | Yer | Durumlar ve davranış |
|---|---|---|
| Düğme `.btn` | `-ana`, `-cizgi`, `-acik`, `-ghost`, `-sm` | Üzerine gelme, odak, basılı, pasif, gönderiliyor |
| Açılış `#acilis` | `sahne.js`, `hava.js` | 7 hava, gündüz/gece. Veri yoksa bulutlu. WebGL yoksa düz gökyüzü. Yıldırım 12–24 saniyede bir, yalnızca pencerede. Ses ancak ziyaretçi açarsa |
| Teşhis | `data-cevap`, `data-sec` | Seçilen cümle hesaplayıcıda hizmeti işaretler |
| Referanslar `#isler` | `referanslar.js` | Hizmet ve sektör süzgeci, boş sonuç iletisi, veri yoksa bölüm ve menü bağlantısı gizlenir |
| Hesap cümlesi `#kacak` | `site.js` | Yazılabilir sayılar; boş ya da sınır dışı değer düzeltilir |
| Fiyat hesaplayıcı | `hesap.js`, `fiyatlar.js` | 3 adım. Sonuç kartının rengi ve yapısı sizin kararınızla sabittir |
| Formlar `form[data-lead]` | `site.js` | Alan hatası, gönderiliyor, 6 saniye sonra "Hâlâ deniyoruz", yoğunluk, başarısız (yazılanlar durur, WhatsApp seçeneği), başarılı |

**Erişilebilirlik:** odak sırası sayfa sırasıdır; Esc menüyü ve hava panelini kapatıp odağı geri verir; form hatasında odak ilk hatalı alana gider; süzgeç sonucu ve form iletileri ekran okuyucuya duyurulur. Yedi hava görünümünde otomatik WCAG 2.2 AA taraması ihlalsizdir.

## 3. İçerik güncelleme

### Referanslar: `assets/data/referanslar.json`

Dosyadaki dokuz kayıt **uydurma örnektir**. `"ornek": true` olan kayıtlar `etucho.com` üzerinde gösterilmez; gerçek iş yoksa bölüm de, menüdeki bağlantısı da gizlenir. Gerçek iş eklemek için:

```json
{
  "ornek": false,
  "musteri": "Müşterinin yazılı onay verdiği ad",
  "sektor": "Gıda",
  "konum": "İzmir",
  "hizmetler": ["dijital-reklam", "seo"],
  "sorun": "Bir ya da iki cümle.",
  "cozum": "Bir ya da iki cümle.",
  "sonuc": { "deger": "%24", "aciklama": "neyin, ne kadar sürede değiştiği" },
  "baglanti": "https://ornek-site.com"
}
```

- `hizmetler` değerleri: `dijital-reklam`, `sosyal-medya`, `web-tasarim`, `seo`, `buyume-stratejisi`, `marka-kimligi`, `yazilim-otomasyon`.
- `deger` en çok 14, `musteri` en çok 45, `sorun` ve `cozum` en çok 160 karakter olsun. `baglanti` isteğe bağlıdır.
- İlk kayıt mor vitrin bloğudur. Süzgeçler, sektör listesi ve sayılar kendiliğinden güncellenir.
- Sayıyı panelden aldığınız rapora dayandırın ve müşterinin yazılı onayını saklayın.
- Örneklerin canlıda da görünmesini isterseniz `canliSitedeOrnekGoster` değerini `true` yapın; üzerlerinde "Örnek kayıt" yazmaya devam eder. Önermiyoruz.

### Diğerleri

Metinler `index.html` içindedir. Fiyatlar `assets/js/fiyatlar.js` ve `assets/data/pricing.json` dosyalarında birlikte değişir; "başlar" fiyatları `index.html` hizmet satırlarındadır. Belirli bir havayı görmek için adrese `?hava=firtina-gece` ekleyin.

## 4. Chobi Flow köprüsü

| Dosya | Görev |
|---|---|
| `services/chobiFlowService.ts` | Gövdeyi kurar, istek atar, tekrar dener |
| `api/leads.ts` | `POST /api/leads`: köken, boyut, KVKK onayı ve alan denetimi, işlem kaydı |
| `worker.ts`, `wrangler.jsonc` | Cloudflare girişi ve ayarları |
| `tests/` | Testler ve Chobi Flow'un yerel taklidi |

### Ortam değişkenleri

| Ad | Yer | Değer |
|---|---|---|
| `CHOBI_API_KEY` | Cloudflare secret | `leads:write` kapsamlı anahtar |
| `CHOBI_API_BASE_URL` | `wrangler.jsonc` | `https://chobiflow.chobidigital.tr` |
| `ALLOWED_ORIGINS` | `wrangler.jsonc` | `https://etucho.com,https://www.etucho.com` |

**Adres notu:** İstekte `https://chobidigital.tr` yazıyordu. 1 Ocak 2027'de bu adres hem ana sayfada hem `/api/v1/openapi.json` yolunda 404 döndürdü. Chobi Flow'un kendi OpenAPI belgesi sunucuyu `https://chobiflow.chobidigital.tr/api/v1` olarak veriyor, varsayılan bu yüzden odur. Adres değişirse yalnızca `CHOBI_API_BASE_URL` değişir.

### Alan eşlemesi

| Chobi Flow | Kaynak |
|---|---|
| `company` | Firma; boşsa ad soyad |
| `contact_name` | Ad soyad |
| `source`, `status` | Sabit `web_form`, `new` |
| `email`, `phone` | Küçük harfli e-posta; `+905…` biçiminde telefon; boşsa `null` |
| `interested_services` | Site kimliği → enum (`HIZMET_ESLEME`) |
| `estimated_budget` | Tek seferlik iş + ilk ay ücreti, aralığın **orta noktası**, kuruş. Hesaplayıcı kullanılmadıysa `null` |
| `notes` | Talep no, başlangıç zamanı, iletişim tercihi, bütçe aralıkları, seçilen içerikler, mesaj, kampanya bilgisi (en çok 8000 karakter) |

OpenAPI belgesi `notes` için `null` kabul etmiyor. Formdan gelen her talepte talep numarası olduğu için alan hiç boş kalmaz.

### Hata davranışı

| Chobi Flow yanıtı | Köprü |
|---|---|
| `201` ve geçerli `data.id` | Başarılı, `data.id` işlem kaydına yazılır |
| Ağ hatası, zaman aşımı (10 sn), `5xx`, `data.id` içermeyen `201` | Aynı anahtar ve aynı gövdeyle en çok 4 deneme; 0,5, 1, 2 sn bekleme ve küçük rastgele pay |
| `429` | `Retry-After` kadar bekler. Toplam 60 saniyeyi aşarsa ziyaretçiye süreyi söyler |
| Diğer `4xx` | Tekrar denenmez, hata kodu loga yazılır |

Ziyaretçi aynı içeriği yeniden gönderirse tarayıcı da aynı `Idempotency-Key` değerini yollar. Böylece yanıt yolda kaybolsa bile ikinci kayıt açılmaz.

### Doğrulama

**A. Kayıt açmadan (bilgisayarınızda):**
```
npm test          # 12 test, yerel sahte Chobi Flow ile
npm run dev       # http://localhost:8130, formlar sahte Chobi Flow'a gider
```

**B. Gerçek API ile, test anahtarıyla.** Bu adım Chobi Flow'da "TEST Kaydı" adlı gerçek bir kayıt açar.
```
cp .dev.vars.example .dev.vars      # CHOBI_API_KEY satırına test anahtarını yazın
npm run dogrula                     # yalnızca gövdeyi gösterir
npm run dogrula -- --kayit-ac       # aynı anahtarla iki kez gönderir
```

**C. Yayındaki Worker:** sitedeki formdan bir talep gönderin.

| Kabul ölçütü | Nerede | Beklenen |
|---|---|---|
| Kayıt oluşuyor | B | `201`, dolu `data.id` |
| Çift kayıt yok | B | İki gönderimde aynı `data.id`, panelde tek kayıt |
| Alanlar doğru | B, panel | Bütçe 50.000 TL, hizmet SEO, kaynak web formu |
| 500, kopma, 429 | A | Testler geçer |
| Yetkisiz anahtar | B, yanlış anahtarla | `401`, tek deneme |
| Anahtar tarayıcıda yok | C, geliştirici araçları → Ağ | İstekte `Authorization` başlığı yok |
| Loglar temiz | C, Cloudflare → Workers → Logs | Ad, telefon, e-posta ve anahtar yok |

Bitince panelden test kaydını silin, test anahtarını iptal edin, `.dev.vars` dosyasını silin.

## 5. Geri alma

| Sorun | Yapılacak |
|---|---|
| Talepler Chobi Flow'a düşmüyor | `index.html` içinde `data-lead-endpoint=""` yapıp yayınlayın. Formlar WhatsApp'a döner |
| Köprünün yeni sürümü bozuk | `npx wrangler@4 rollback` |
| Anahtar sızdı | Chobi Flow panelinden iptal edin, yenisini `secret put` ile girin. Siteyi yeniden yayınlamak gerekmez |
| Site bozuk | GitHub'da birleştirilen pull request sayfasında "Revert". Önceki "yapım aşamasında" sayfası geri gelir |
| Referanslarda yanlış kayıt | `"ornek": true` yapın; canlıdan hemen kalkar |

Kesintide kaybolan talep olmaması için ziyaretçi her başarısız gönderimde hazır WhatsApp mesajını görür.

## 6. Onayınızı bekleyenler

- "Biz kimiz" bölümündeki taahhütler: tek sayfalık aylık rapor, her ay tek ana öncelik, kimlerle çalışmadığınız.
- KVKK metni bir hukukçuya okutulmadı. Cloudflare üzerinden yurt dışına aktarım ihtimali metne eklendi.
- Gerçek bir telefonda hız ölçülmedi.
- Köprü gerçek Chobi Flow'a karşı çalıştırılmadı; bölüm 4'teki B adımı sizde.
