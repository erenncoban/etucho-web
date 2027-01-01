/* Fiyat listesi. Kaynak: assets/data/pricing.json (değişirse bu dosyayı da güncelleyin, bkz. README). */
window.ETUCHO_PRICING = {
 "version": "2026-12",
 "currency": "TRY",
 "vat_note": "Fiyatlar KDV hariçtir. Aralık 2026 için piyasa ortalamasına göre hazırlanmış tahmini aralıklardır; kesin teklif ön görüşmeden sonra verilir.",
 "bundle": {
  "min_services": 3,
  "discount": 0.1,
  "label": "3+ hizmet paket avantajı (%10)"
 },
 "round_to": 500,
 "services": [
  {
   "id": "dijital-reklam",
   "name": "Dijital reklam yönetimi",
   "short": "Meta, Google, TikTok ve LinkedIn reklamları",
   "billing": "mon",
   "base": {
    "mon": [
     2400,
     3200
    ]
   },
   "options": [
    {
     "id": "platformlar",
     "type": "multi",
     "label": "Hangi platformlarda reklam vereceksiniz?",
     "default": [
      "meta",
      "google"
     ],
     "choices": [
      {
       "v": "meta",
       "label": "Meta (Instagram + Facebook)",
       "mon": [
        5500,
        7000
       ]
      },
      {
       "v": "google",
       "label": "Google Ads (Arama + Performance Max)",
       "mon": [
        4800,
        6500
       ]
      },
      {
       "v": "tiktok",
       "label": "TikTok Ads",
       "mon": [
        3600,
        4800
       ]
      },
      {
       "v": "linkedin",
       "label": "LinkedIn Ads",
       "mon": [
        3600,
        4800
       ]
      },
      {
       "v": "youtube",
       "label": "YouTube",
       "mon": [
        2800,
        4000
       ]
      }
     ]
    },
    {
     "id": "butce",
     "type": "select",
     "label": "Aylık reklam bütçeniz (platformlara ödenen)",
     "default": "b2",
     "choices": [
      {
       "v": "b1",
       "label": "25.000 ₺ altı",
       "mon": [
        0,
        0
       ]
      },
      {
       "v": "b2",
       "label": "25.000 – 75.000 ₺",
       "mon": [
        1600,
        3200
       ]
      },
      {
       "v": "b3",
       "label": "75.000 – 200.000 ₺",
       "mon": [
        4800,
        8000
       ]
      },
      {
       "v": "b4",
       "label": "200.000 ₺ üzeri",
       "mon": [
        10000,
        16000
       ]
      }
     ]
    },
    {
     "id": "kreatif",
     "type": "toggle",
     "label": "Reklam görselleri ve kısa videolar da bizden olsun",
     "default": true,
     "mon": [
      3200,
      5500
     ]
    }
   ]
  },
  {
   "id": "sosyal-medya",
   "name": "Sosyal medya yönetimi",
   "short": "İçerik planı, tasarım, Reels, topluluk yönetimi",
   "billing": "mon",
   "base": {
    "mon": [
     3200,
     4400
    ]
   },
   "options": [
    {
     "id": "gonderi",
     "type": "range",
     "label": "Aylık gönderi sayısı (post + story seti)",
     "min": 4,
     "max": 30,
     "step": 2,
     "default": 12,
     "unit": "gönderi",
     "mon": [
      350,
      500
     ]
    },
    {
     "id": "reels",
     "type": "range",
     "label": "Aylık Reels / kısa video",
     "min": 0,
     "max": 12,
     "step": 1,
     "default": 4,
     "unit": "video",
     "mon": [
      800,
      1400
     ]
    },
    {
     "id": "hesap",
     "type": "range",
     "label": "Yönetilecek hesap sayısı",
     "min": 1,
     "max": 4,
     "step": 1,
     "default": 1,
     "unit": "hesap",
     "free_first": true,
     "mon": [
      1200,
      2000
     ]
    },
    {
     "id": "topluluk",
     "type": "toggle",
     "label": "Yorum ve DM yanıtlama (topluluk yönetimi)",
     "default": false,
     "mon": [
      2000,
      3200
     ]
    }
   ]
  },
  {
   "id": "web-tasarim",
   "name": "Web sitesi",
   "short": "Kurumsal site, landing page, e-ticaret",
   "billing": "one",
   "options": [
    {
     "id": "tur",
     "type": "select",
     "label": "Ne tür bir site?",
     "default": "kurumsal",
     "choices": [
      {
       "v": "landing",
       "label": "Tek sayfa / kampanya sayfası",
       "one": [
        12000,
        22000
       ]
      },
      {
       "v": "kurumsal",
       "label": "Kurumsal site (5–10 sayfa)",
       "one": [
        26000,
        48000
       ]
      },
      {
       "v": "eticaret",
       "label": "E-ticaret sitesi",
       "one": [
        56000,
        112000
       ]
      },
      {
       "v": "uygulama",
       "label": "Özel web uygulaması / portal",
       "one": [
        88000,
        200000
       ]
      }
     ]
    },
    {
     "id": "ek-sayfa",
     "type": "range",
     "label": "Pakete ek sayfa",
     "min": 0,
     "max": 20,
     "step": 1,
     "default": 0,
     "unit": "sayfa",
     "one": [
      1200,
      2000
     ]
    },
    {
     "id": "dil",
     "type": "range",
     "label": "Dil sayısı",
     "min": 1,
     "max": 4,
     "step": 1,
     "default": 1,
     "unit": "dil",
     "free_first": true,
     "pct": [
      0.15,
      0.25
     ]
    },
    {
     "id": "metin",
     "type": "toggle",
     "label": "Satış odaklı metin yazarlığı bizden olsun",
     "default": true,
     "one": [
      4800,
      10000
     ]
    },
    {
     "id": "bakim",
     "type": "toggle",
     "label": "Aylık bakım, güvenlik ve güncelleme",
     "default": false,
     "mon": [
      1400,
      2800
     ]
    }
   ]
  },
  {
   "id": "seo",
   "name": "SEO",
   "short": "Teknik SEO, içerik ve yerel görünürlük",
   "billing": "mon",
   "options": [
    {
     "id": "kapsam",
     "type": "select",
     "label": "Hedeflediğiniz alan",
     "default": "ulusal",
     "choices": [
      {
       "v": "yerel",
       "label": "Yerel (şehir / ilçe, Google Haritalar)",
       "mon": [
        5500,
        9000
       ]
      },
      {
       "v": "ulusal",
       "label": "Türkiye geneli",
       "mon": [
        9500,
        15000
       ]
      },
      {
       "v": "eticaret",
       "label": "E-ticaret (kategori + ürün sayfaları)",
       "mon": [
        13000,
        22000
       ]
      }
     ]
    },
    {
     "id": "icerik",
     "type": "range",
     "label": "Aylık SEO içeriği (blog / rehber)",
     "min": 0,
     "max": 12,
     "step": 1,
     "default": 4,
     "unit": "içerik",
     "mon": [
      700,
      1200
     ]
    }
   ]
  },
  {
   "id": "buyume-stratejisi",
   "name": "Büyüme stratejisi",
   "short": "Pazar, rakip, funnel analizi ve 90 günlük plan",
   "billing": "one",
   "options": [
    {
     "id": "kapsam",
     "type": "select",
     "label": "Kapsam",
     "default": "kapsamli",
     "choices": [
      {
       "v": "hizli",
       "label": "Hızlı yol haritası (2 hafta)",
       "one": [
        10000,
        16000
       ]
      },
      {
       "v": "kapsamli",
       "label": "Kapsamlı strateji + 90 günlük plan",
       "one": [
        22000,
        36000
       ]
      }
     ]
    },
    {
     "id": "eslik",
     "type": "toggle",
     "label": "Aylık strateji eşliği (her ay ölçüm ve yön toplantısı)",
     "default": false,
     "mon": [
      6000,
      10000
     ]
    }
   ]
  },
  {
   "id": "marka-kimligi",
   "name": "Marka kimliği",
   "short": "Logo, renk, tipografi ve kurumsal kimlik",
   "billing": "one",
   "options": [
    {
     "id": "kapsam",
     "type": "select",
     "label": "Kapsam",
     "default": "tam",
     "choices": [
      {
       "v": "logo",
       "label": "Logo + mini kullanım rehberi",
       "one": [
        10000,
        18000
       ]
      },
      {
       "v": "tam",
       "label": "Tam kurumsal kimlik ve marka rehberi",
       "one": [
        24000,
        44000
       ]
      }
     ]
    },
    {
     "id": "materyal",
     "type": "range",
     "label": "Ek basılı / dijital materyal (ambalaj, broşür, sunum)",
     "min": 0,
     "max": 10,
     "step": 1,
     "default": 0,
     "unit": "adet",
     "one": [
      2400,
      4800
     ]
    }
   ]
  },
  {
   "id": "yazilim-otomasyon",
   "name": "Yazılım ve otomasyon",
   "short": "CRM entegrasyonu, panel, mobil uygulama",
   "billing": "one",
   "options": [
    {
     "id": "tur",
     "type": "select",
     "label": "Ne geliştirelim?",
     "default": "entegrasyon",
     "choices": [
      {
       "v": "entegrasyon",
       "label": "CRM / form / WhatsApp otomasyonu ve entegrasyon",
       "one": [
        18000,
        36000
       ]
      },
      {
       "v": "panel",
       "label": "Özel yönetim paneli veya iş uygulaması",
       "one": [
        60000,
        160000
       ]
      },
      {
       "v": "mobil",
       "label": "Mobil uygulama (iOS + Android)",
       "one": [
        120000,
        300000
       ]
      }
     ]
    },
    {
     "id": "destek",
     "type": "toggle",
     "label": "Aylık teknik destek ve geliştirme saatleri",
     "default": false,
     "mon": [
      2400,
      6000
     ]
    }
   ]
  }
 ]
};
