# etucho.com

Etucho'nun tek sayfalık sitesi. Açılış sahnesi İzmir'in havasını izler: yağmur, fırtına, kar, sis, bulut, açık hava; gece ve gündüz. Paket derlemesi yok, dosyalar olduğu gibi yayınlanır (GitHub Pages, alan adı `CNAME`).

| Dosya | Görev |
|---|---|
| `index.html` | Bütün metinler ve bölümler |
| `assets/css/site.css` | Görünüm. Hava ve gece renkleri en üstteki değişkenlerde |
| `assets/js/hava.js` | İzmir havası (MET Norway, CC BY 4.0, anahtar gerekmez), önbellek, gündüz/gece hesabı |
| `assets/js/sahne.js` | Gökyüzü, yıldırım, yağmur, kar, ses |
| `assets/js/site.js` | Menü, teşhis, hesap cümlesi, talep formları |
| `assets/js/referanslar.js`, `assets/data/referanslar.json` | Referanslar |
| `scripts/meta.ts` | Sayfa başlıkları ve paylaşım etiketleri; `npm run build` HTML'e yazar |
| `assets/js/cerez.js` | Çerez onayı, izinli betikler |
| `assets/js/bildirim.js`, `assets/data/aktivite.json` | Çıkış teklifi ve aktivite bildirimleri |
| `assets/js/hesap.js` | Fiyat hesaplayıcı |
| `assets/js/fiyatlar.js`, `assets/data/pricing.json` | Fiyatlar. İkisini birlikte değiştirin; hizmet listesindeki "başlar" fiyatları `index.html` içindedir |

## Denemek

`npm run dev` ile açın (Node 22.18+, paket kurulmaz). Belirli bir hava için adrese `?hava=firtina-gece` ekleyin. Değerler: `acik parcali bulutlu sis yagmur firtina kar`, sonuna `-gunduz` veya `-gece`.

## Talep formu ve teslim belgesi

Formlar `data-lead-endpoint` adresindeki sunucu köprüsüne gider (`api/leads.ts`, Cloudflare Workers). Adres boşken doldurulmuş bir WhatsApp mesajı açılır. API anahtarını bu depoya koymayın. Kurulum, tasarım tokenları, referans ekleme, doğrulama ve geri alma: [HANDOFF.md](HANDOFF.md).

Saat Kulesi görselleri Blender ile üretildi.
