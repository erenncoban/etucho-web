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

**Fikir:** beyaz, ferah bir sayfa ve tek bir pencere: sağda İzmir Saat Kulesi sahnesi. Sahne yazının arkasında beyaza karışır, yağmur ve kar başlığa çarpmaya devam eder. Sahne İzmir saatini izlediği için gece koyudur. Renkler marka rehberinden gelir (`etucho-marka-rehberi.pdf`, v1). Mor yalnızca eylemde, seçili durumda ve sonuç sayılarında kullanılır.

### Renk tokenları (`assets/css/site.css`, `:root`)

| Token | Değer | Kullanım |
|---|---|---|
| `--zemin` / `--ton` / `--dip` | `#FFFFFF` / `#F9FAFB` / `#F3F4F6` | Bölüm zeminleri, dönüşümlü; `--zemin` form alanlarının da zemini |
| `--levha` / `--levha-2` | `#F9FAFB` / `#EEE9FC` | Kart / seçili kart ve panel (Lavanta). Gri bölümlerde kartlar beyaza döner |
| `--cizgi` / `--kenarlik` | `#E4DFF2` / `#857DA3` | Kart kenarı ve ayırıcı / form alanı ve düğme kenarı |
| `--metin` / `--soluk` | `#16112B` / `#544D6B` | Yazı (Gece Mürekkebi) / ikincil yazı |
| `--mor` / `--mor-2` | `#7654D8` / `#4B2FB0` | Etucho Moru / Derin Mor: ana düğme dolgusu / üzerine gelme |
| `--vurgu` | `#7654D8` | Yazı, simge ve çizgide mor (beyazda 5,3:1). Lavanta üstünde küçük yazıda `--mor-2` |
| `--hata` | `#B42318` | Form hatası |

Logo rehberdeki yatay logonun kendisidir: mor ikon, koyu yazı, mor nokta. Yeşil (`#C8F169`) açık zeminde yalnızca ikonun içindeki noktadır; düğme, yazı ya da zemin olarak kullanılmaz. `--cizgi`, `--kenarlik` ve `--soluk` rehberde yoktur, Gece ve Lavanta tonlarından türetildi.

### Yazı tokenları

Tek aile: Inter 4 değişken font (OFL, `assets/fonts/LISANS-Inter.txt`), marka rehberindeki gibi. Büyük yazıda Inter Display kesimi kendiliğinden devreye girer (`opsz` ekseni).

| Token | Değer | Satır yüksekliği | Kullanım |
|---|---|---|---|
| `--t-dev` | 42–88 px | 1 | h1 |
| `--t-1` | 31–50 px | 1,08 | h2 |
| `--t-2` / `--t-3` | 20–24 px / 19 px | 1,25–1,35 | h3, kart başlığı |
| `--t-b` | 18–20 px | 1,55 | Bölüm girişi, en çok 38em |
| `--t-g` / `--t-k` | 17 px / 15 px | 1,65 / 1,45 | Gövde / etiket |

### Boşluk, hareket, kırılımlar

- Boşluk: `--b1` 8, `--b2` 16, `--b3` 24, `--b4` 32, `--b5` 56 px; `--bolum` 80–144 px. İçerik en çok 1200 px. Köşe: düğme ve alan `--r1` 8 px, kart `--r2` 14 px.
- Hareket: `--gecis` 200 ms (renk, kenar), 260 ms (kart kalkması, sekme çizgisi), 300 ms (süzgeç ve hizmet kartlarının yer değiştirmesi), eğri `--cik`. Bölümler ekrana girerken soluklaşarak belirir, sayfalar arası geçiş de soluklaşmadır. "Hareketi azalt" tercihi açıksa hepsi durur.

| Genişlik | Değişen |
|---|---|
| 1120 px altı | Menü düğmeye iner, referanslar dört sütun (aktifler iki), sekmeler yana kayar |
| 900 px altı | Bölümler tek sütun, fiyat kartı formun altına iner, alt eylem çubuğu çıkar |
| 600 px altı | Bütün kartlar tek sütun, hava daveti tam genişlik |

### Bileşenler

| Bileşen | Yer | Durumlar ve davranış |
|---|---|---|
| Düğme `.btn` | `-ana`, `-cizgi`, `-cam`, `-acik`, `-ghost`, `-sm` | Üzerine gelme, odak, basılı, pasif, gönderiliyor |
| Açılış `#acilis` | `sahne.js`, `hava.js` | 7 hava, gündüz/gece. Veri yoksa bulutlu. WebGL yoksa düz gökyüzü. Yıldırım 12–24 saniyede bir. Ses ancak ziyaretçi açarsa |
| Hava daveti `#mesaj` | `site.js` `DAVET`, `SICAK` | Ana düğmenin üstünde. Yağmur, fırtına, kar ve 30 derece üstünde online görüşmeye, diğer havalarda kahveye çağırır. Veri yoksa "Kahve eşliğinde ya da online, 15 dakikada tanışalım." |
| WhatsApp düğmesi `.wa` | Üç sayfanın sonunda | Sağ altta sabit, `0531 831 37 84`. 900 px altında alt eylem çubuğunun sağında durur |
| Randevu kartı `#randevu` | `index.html` | Google Takvim iframe'i. Google çerez (NID) yerleştirdiği için çerez izni varsa kendiliğinden, yoksa "Takvimi göster" düğmesiyle yüklenir. Ayrıca yeni sekme bağlantısı vardır |
| Çıkış teklifi `#cikis` | `bildirim.js` | Masaüstünde imleç pencerenin üstünden çıkınca (ilk 4 saniye hariç), mobilde 20 saniyeden sonra parmakla hızlı yukarı kaydırınca. Oturumda bir kez. Form doldurulurken, talep gönderildikten sonra ve randevu bölümü ekrandayken çıkmaz |
| Aktivite bildirimi `#aktivite` | `bildirim.js`, `aktivite.json` | Sol altta; 7. saniyede belirir, 7 saniye kalır, 20 saniye ara verir. Çarpı oturum boyunca kapatır |
| Çerez onayı `.cerez` | `cerez.js`, her sayfa | İki eşit düğme. Seçim 180 gün saklanır, alt bilgideki "Çerez tercihleri" ile değişir |
| Teşhis | `data-cevap`, `data-sec` | Seçilen cümle hesaplayıcıda hizmeti işaretler |
| Hizmet kartı `.hizmet` | `site.js` | Tıklanınca satırı kaplar ve içeriği açar; aynı anda tek kart açık kalır |
| Referanslar `#isler` | `referanslar.js` | Duruma göre dört grup ve sekme; veri yoksa bölüm ve menü bağlantısı gizlenir |
| Hesap cümlesi `#kacak` | `site.js` | Yazılabilir sayılar; boş ya da sınır dışı değer düzeltilir |
| Fiyat hesaplayıcı | `hesap.js`, `fiyatlar.js` | 3 adım. Sonuç kartının yapısı ilk sürümdeki gibidir, rengi yeni palete uyar |
| Formlar `form[data-lead]` | `site.js` | Alan hatası, gönderiliyor, 6 saniye sonra "Hâlâ deniyoruz", yoğunluk, başarısız (yazılanlar durur, WhatsApp seçeneği), başarılı |

**Erişilebilirlik:** odak sırası sayfa sırasıdır; Esc menüyü ve hava panelini kapatıp odağı geri verir; form hatasında odak ilk hatalı alana gider; süzgeç sonucu ve form iletileri ekran okuyucuya duyurulur. Yedi hava görünümünde otomatik WCAG 2.2 AA taraması ihlalsizdir.

## 3. İçerik güncelleme

### Referanslar: `assets/data/referanslar.json`

Kayıtlar ajansın verdiği gerçek marka listesidir (2 Ocak 2027). Yeni marka eklemek için:

```json
{ "ad": "Marka adı", "durum": "aktif", "hizmet": "Web tasarım", "logo": { "dosya": "assets/img/referans/marka.webp", "en": 120, "boy": 30 } }
```

- `durum`: `aktif`, `tamam`, `partner` (aylık sözleşme yok; kurum ihtiyaç doğdukça yalnızca Etucho ile çalışır) ya da `yakinda`. Sekmeler ve sayılar kendiliğinden güncellenir.
- `hizmet` ve `logo` isteğe bağlıdır. Logo yoksa marka adı yazıyla görünür.
- Logo saydam zeminli ve kenarları kırpılmış olsun. Ekranda en çok 136 x 46 px görünür; dosyayı üç kat büyük kaydedin.
- Logolar markaların kendi sitelerinden alındı (Southwind: Wikipedia, Ozzan: müşteri dosyası). Beyaz olan dördü (İzmir Büyükşehir, Dokuz Eylül, Özgörkey, Genx) açık zeminde görünsün diye koyuya çevrildi.
- Logosu eksik olanlar: Kara Kuvvetleri 2. Ordu, Promotrop, Ülker, Anadolu Efes, Bamboo Hotel, Dalyan Boutique Hotel.
- Sonuç ya da sayı yazacaksanız rapora dayandırın ve müşterinin yazılı onayını saklayın.

### Diğerleri

Metinler `index.html` içindedir. Fiyatlar `assets/js/fiyatlar.js` ve `assets/data/pricing.json` dosyalarında birlikte değişir; "başlar" fiyatları `index.html` hizmet satırlarındadır. Belirli bir havayı görmek için adrese `?hava=firtina-gece` ekleyin.

### Aktivite bildirimleri: `assets/data/aktivite.json`

Dosyadaki dört kayıt **uydurma örnektir** ve `etucho.com` üzerinde gösterilmez; gerçek kayıt yoksa kutu hiç çıkmaz. Gerçekleşen bir iş için `{ "ornek": false, "metin": "…", "tarih": "Ocak 2027" }` ekleyin. Olmamış bir olayı olmuş gibi yazmayın: yanıltıcı reklam sayılabilir. Metin en çok 90 karakter olsun, firma adı için yazılı onay alın. Süreler aynı dosyadaki `saniye` alanındadır.

### Analitik ya da reklam etiketi eklemek

Şu anda sitede böyle bir etiket yok. Eklerken yalnızca "Tümünü Kabul Et" seçilince çalışması için normal `<script src>` yerine şunu yazın ve `kvkk/index.html` içindeki çerez listesine ekleyin:

```html
<script type="text/plain" data-cerez data-src="https://…"></script>
```

### Google için işletme bilgisi (JSON-LD)

`index.html` başındaki şema ad, konum, telefon, çalışma saatleri ve yedi hizmeti içerir. Telefon, saat ya da hizmet adı değişirse ikisini birlikte değiştirin; `npm run build` farkı yakalar. Yayından sonra [Zengin Sonuçlar Testi](https://search.google.com/test/rich-results) ile bakın.

### Paylaşım etiketleri (`scripts/meta.ts`)

Her sayfanın başlığı, açıklaması, canonical adresi ve `og:` / `twitter:` etiketleri bu dosyadaki listeden gelir. WhatsApp ve sosyal ağ botları JavaScript çalıştırmadığı için etiketler HTML'e yazılır. Listeyi değiştirince `npm run build` çalıştırın; HTML içindeki `<!-- meta -->` bloğunu elle düzenlemeyin. Görseller 1200x630 JPG ve 300 KB altında olmalı. Yayından sonra eski önizleme görünürse [Facebook Paylaşım Hata Ayıklayıcı](https://developers.facebook.com/tools/debug/) ile yenileyin.

### Hava kaynağı (`assets/js/hava.js`)

Veri MET Norway'den gelir: ücretsizdir, anahtar istemez ve kaynak belirtmek koşuluyla ticari sitede kullanılabilir (CC BY 4.0). Kaynak adı hava panelinde yazar, kaldırmayın.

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

### Spam koruması

İki formda da görünmez `website_url` alanı (honeypot) ve doldurma süresi denetimi vardır. Süre forma ilk dokunuştan göndermeye kadar ölçülür. 2 saniyeden kısaysa tarayıcı göndermez ve yeniden denemesini söyler; yazılanlar durur. Sunucu iki kuralı ayrıca denetler: takılan isteğe `202` döner, Chobi Flow'a gitmez, loga yalnızca `honeypot` ya da `too_fast` yazılır. Eşik `site.js` ve `api/leads.ts` içindeki `EN_AZ_MS` değeridir.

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
npm run build     # paylaşım etiketlerini yazar, 21 testi çalıştırır
npm test          # yalnızca testler, yerel sahte Chobi Flow ile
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
| Referanslarda yanlış kayıt | Satırı `referanslar.json` dosyasından silip yayınlayın |

Kesintide kaybolan talep olmaması için ziyaretçi her başarısız gönderimde hazır WhatsApp mesajını görür.

## 6. Onayınızı bekleyenler

- "Biz kimiz" bölümündeki taahhütler: tek sayfalık aylık rapor, her ay tek ana öncelik, kimlerle çalışmadığınız.
- KVKK metni bir hukukçuya okutulmadı. Cloudflare üzerinden yurt dışına aktarım ihtimali metne eklendi.
- Google Takvim randevu sayfası 60 dakikalık; sitede görüşme 15 dakika yazıyor. Takvimde süreyi 15 dakika yapın.
- Referans logolarının kullanım izni: özellikle Kara Kuvvetleri, İzmir Büyükşehir Belediyesi, Dokuz Eylül Üniversitesi, dernekler ve Anadolu Efes.
- Gerçek bir telefonda hız ölçülmedi.
- Köprü gerçek Chobi Flow'a karşı çalıştırılmadı; bölüm 4'teki B adımı sizde.
