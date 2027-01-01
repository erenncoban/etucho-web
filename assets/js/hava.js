/* İzmir'in hava durumu.
   Kaynaklar sırayla denenir: Open-Meteo, yanıt vermezse MET Norway. İkisi de CC BY 4.0, anahtar gerekmez.
   DİKKAT: Open-Meteo'nun ücretsiz adresi yalnızca ticari olmayan kullanım içindir (open-meteo.com/en/terms).
   Ücretli plana geçilmezse SIRA listesinden "openmeteo" çıkarılır; sayfanın kalanı aynı çalışır.
   Dışarıya window.EtuchoHava verir ve her değişimde document üzerinde "hava" olayı yayınlar. */
{
  const KONUM = { lat: 38.42, lon: 27.14 };
  const SIRA = ["openmeteo", "metno"];
  const ADRES = {
    openmeteo: "https://api.open-meteo.com/v1/forecast?latitude=38.4237&longitude=27.1428&current_weather=true",
    metno: `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${KONUM.lat}&lon=${KONUM.lon}`
  };
  const KEY = "etc_hava_v2", ARA = 30 * 60e3;
  const ADLAR = {
    acik: ["açık", "Açık"], parcali: ["parçalı bulutlu", "Parçalı bulutlu"], bulutlu: ["bulutlu", "Bulutlu"], sis: ["sisli", "Sisli"],
    yagmur: ["yağmurlu", "Yağmur"], firtina: ["gök gürültülü", "Fırtına"], kar: ["karlı", "Kar"]
  };

  /* Güneşin İzmir'deki yüksekliği (derece). Gece ve gündüz bundan gelir. */
  function gunes(t) {
    const r = Math.PI / 180, g = (t / 864e5) + 2440587.5 - 2451545;
    const M = (357.529 + .98560028 * g) * r, L = (280.459 + .98564736 * g) * r + (1.915 * Math.sin(M) + .02 * Math.sin(2 * M)) * r;
    const e = 23.439 * r, dek = Math.asin(Math.sin(e) * Math.sin(L)), ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
    const sa = ((18.697374558 + 24.06570982441908 * g) % 24) * 15 * r + KONUM.lon * r - ra, en = KONUM.lat * r;
    return Math.asin(Math.sin(en) * Math.sin(dek) + Math.cos(en) * Math.cos(dek) * Math.cos(sa)) / r;
  }

  function cevir(kod) {
    const k = String(kod || ""), guc = /light/.test(k) ? .4 : /heavy/.test(k) ? 1 : .7;
    if (/thunder/.test(k)) return { tur: "firtina", guc: Math.max(.75, guc) };
    if (/snow|sleet/.test(k)) return { tur: "kar", guc };
    if (/rain/.test(k)) return { tur: "yagmur", guc };
    if (/fog/.test(k)) return { tur: "sis", guc: .6 };
    if (/partlycloudy|fair/.test(k)) return { tur: "parcali", guc: .4 };
    if (/clearsky/.test(k)) return { tur: "acik", guc: 0 };
    return { tur: "bulutlu", guc: .6 };
  }

  /* Open-Meteo'nun WMO hava kodları */
  function cevirWmo(k) {
    if (k >= 95) return { tur: "firtina", guc: k === 95 ? .8 : 1 };
    if ((k >= 71 && k <= 77) || k === 85 || k === 86) return { tur: "kar", guc: k === 75 || k === 86 ? 1 : k === 73 ? .7 : .4 };
    if (k >= 51 && k <= 82) return { tur: "yagmur", guc: [65, 67, 82].includes(k) ? 1 : [55, 57, 63, 81].includes(k) ? .7 : .4 };
    if (k === 45 || k === 48) return { tur: "sis", guc: .6 };
    if (k === 1 || k === 2) return { tur: "parcali", guc: .4 };
    if (k === 0) return { tur: "acik", guc: 0 };
    return { tur: "bulutlu", guc: .6 };
  }

  const oku = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } };
  const yaz = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };

  function seridenSec(seri, t) {
    let s = seri[0];
    for (const x of seri) { if (x.t <= t) s = x; else break; }
    return s;
  }
  const iste = async u => { const r = await fetch(u, { credentials: "omit", signal: AbortSignal.timeout(8e3) }); if (!r.ok) throw new Error(r.status); return r; };
  const sayi = n => { if (typeof n !== "number" || !isFinite(n)) throw new Error("eksik veri"); return n; };
  const CEK = {
    async openmeteo(t) {
      const c = (await (await iste(ADRES.openmeteo)).json()).current_weather;
      return { bitis: t + ARA, seri: [{ t, derece: sayi(c.temperature), ruzgar: sayi(c.windspeed), yon: sayi(c.winddirection), ...cevirWmo(sayi(c.weathercode)) }] };
    },
    async metno(t) {
      const r = await iste(ADRES.metno), j = await r.json(), exp = Date.parse(r.headers.get("Expires") || "");
      const seri = j.properties.timeseries.slice(0, 12).filter(x => x.data.next_1_hours).map(x => ({
        t: Date.parse(x.time), derece: sayi(x.data.instant.details.air_temperature), ruzgar: x.data.instant.details.wind_speed * 3.6,
        yon: x.data.instant.details.wind_from_direction, ...cevir(x.data.next_1_hours.summary.symbol_code)
      }));
      return { bitis: Math.max(t + 10 * 60e3, isNaN(exp) ? 0 : exp), seri };
    }
  };
  async function getir() {
    const t = Date.now(), c = oku();
    if (c && c.bitis > t && c.seri && c.seri.length && SIRA.includes(c.veren)) return c;
    for (const veren of SIRA) {
      try { const v = { ...(await CEK[veren](t)), veren }; if (v.seri.length) { yaz(v); return v; } } catch (e) {}
    }
    throw new Error("hava verisi alınamadı");
  }

  let canli = null, secim = null, hata = false;
  const param = new URLSearchParams(location.search).get("hava");
  function durum() {
    const t = Date.now(), y = gunes(t);
    const gunduz = Math.max(0, Math.min(1, (y + 5) / 9));
    if (secim) {
      const g = secim.zaman === "gece" ? 0 : secim.zaman === "gunduz" ? 1 : gunduz;
      return { ...(canli || {}), tur: secim.tur, guc: { firtina: 1, yagmur: .8, kar: .8 }[secim.tur] ?? .5, gunduz: g, kaynak: "secim", ruzgar: { firtina: 42, yagmur: 20, kar: 10 }[secim.tur] ?? 8, yon: 200 };
    }
    if (canli) return { ...canli, gunduz, kaynak: "canli" };
    return { tur: "bulutlu", guc: .5, gunduz, ruzgar: 12, yon: 200, kaynak: hata ? "yok" : "bekliyor" };
  }
  function yayinla() {
    const d = durum(); d.ad = ADLAR[d.tur][0]; d.baslik = ADLAR[d.tur][1];
    window.EtuchoHava.simdi = d;
    document.dispatchEvent(new CustomEvent("hava", { detail: d }));
  }
  async function yenile() {
    try {
      const v = await getir(), s = seridenSec(v.seri, Date.now());
      canli = { ...s, veren: v.veren }; hata = false;
    } catch (e) { hata = true; }
    yayinla();
  }

  window.EtuchoHava = {
    ADLAR, simdi: null,
    sec(tur, zaman) { secim = { tur, zaman: zaman || (secim && secim.zaman) || "simdi" }; yayinla(); },
    canliyaDon() { secim = null; yayinla(); },
    get secili() { return secim; }, get canliVar() { return !!canli; },
    cevir, cevirWmo, gunes
  };
  const ilk = (param && param.split("-")) || (window.ETUCHO_ORNEK_HAVA || "").split("-");
  if (ADLAR[ilk[0]]) secim = { tur: ilk[0], zaman: ilk[1] || "simdi" };
  yayinla(); yenile();
  setInterval(() => { if (!document.hidden) yenile(); }, ARA);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) yenile(); });
}
