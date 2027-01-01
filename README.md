# etucho.com

Etucho'nun tek sayfalık sitesi. Gökyüzü İzmir'in havasını izler: yağmur, fırtına, kar, sis, bulut, açık hava; gece ve gündüz. Derleme adımı yok, dosyalar olduğu gibi yayınlanır (GitHub Pages, alan adı `CNAME`).

| Dosya | Görev |
|---|---|
| `index.html` | Bütün metinler ve bölümler |
| `assets/css/site.css` | Görünüm. Hava ve gece renkleri en üstteki değişkenlerde |
| `assets/js/hava.js` | İzmir havası (MET Norway, CC BY 4.0, anahtar gerekmez), önbellek, gündüz/gece hesabı |
| `assets/js/sahne.js` | Gökyüzü, yıldırım, yağmur, kar, ses |
| `assets/js/site.js` | Menü, teşhis, kayıp hesabı, talep formu |
| `assets/js/hesap.js` | Fiyat hesaplayıcı |
| `assets/js/fiyatlar.js`, `assets/data/pricing.json` | Fiyatlar. İkisini birlikte değiştirin; hizmet listesindeki "başlar" fiyatları `index.html` içindedir |

## Denemek

`python3 -m http.server` ile açın. Belirli bir hava için adrese `?hava=firtina-gece` ekleyin. Değerler: `acik parcali bulutlu sis yagmur firtina kar`, sonuna `-gunduz` veya `-gece`.

## Talep formu

`index.html` içindeki `data-lead-endpoint` boşken form, doldurulmuş bir WhatsApp mesajı açar. Chobi Flow'a bağlamak için buraya sunucu fonksiyonunun adresini yazın; form `etucho.lead.v1` JSON'unu oraya gönderir. GitHub Pages sunucu kodu çalıştırmaz, fonksiyon başka bir yerde durmalıdır. API anahtarını bu depoya koymayın.

Saat Kulesi görselleri Blender ile üretildi.
