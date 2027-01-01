/* Referanslar. Veri: assets/data/referanslar.json. Örnek kayıtlar (ornek:true) etucho.com'da gösterilmez. */
{
  const bolum = document.getElementById("isler"), liste = document.getElementById("is-liste"), suzgec = document.getElementById("is-suzgec"), sektor = document.getElementById("is-sektor"), sayi = document.getElementById("is-sayi"), hepsiD = document.getElementById("is-hepsi");
  const AD = { "dijital-reklam": "Dijital reklam", "sosyal-medya": "Sosyal medya", "web-tasarim": "Web sitesi", seo: "SEO", "buyume-stratejisi": "Büyüme stratejisi", "marka-kimligi": "Marka kimliği", "yazilim-otomasyon": "Yazılım ve otomasyon" };
  const CANLI = /(^|\.)etucho\.com$/.test(location.hostname);
  const el = (etiket, sinif, metin) => { const e = document.createElement(etiket); if (sinif) e.className = sinif; if (metin) e.textContent = metin; return e; };
  const gizle = () => { bolum.hidden = true; document.querySelectorAll('a[href="#isler"]').forEach(a => (a.hidden = true)); };

  /* Satır başına 2 ve 3 blok; son satırda tek başına blok kalmaz. */
  function genislikler(n) {
    const g = []; let sira = 0;
    while (n > 0) { const r = n === 1 ? [12] : n === 3 ? [4, 4, 4] : n === 2 || n === 4 || sira % 2 === 0 ? (sira % 4 ? [5, 7] : [7, 5]) : [4, 4, 4]; g.push(...r); n -= r.length; sira++; }
    return g;
  }
  function kart(k) {
    const a = el("article", "is"), bas = el("header");
    bas.append(el("h3", "", k.musteri), el("p", "is-yer", `${k.sektor}, ${k.konum}`)); if (k.ornek) bas.append(el("span", "ornek", "Örnek kayıt"));
    const s = el("p", "is-sonuc"); s.append(el("strong", "", k.sonuc.deger), el("span", "", k.sonuc.aciklama));
    const d = el("dl"); [["Sorun", k.sorun], ["Yaptığımız", k.cozum], ["Hizmet", k.hizmetler.map(h => AD[h] || h).join(", ")]].forEach(([t, m]) => { const g = el("div"); g.append(el("dt", "", t), el("dd", "", m)); d.append(g); });
    a.append(bas, s, d);
    if (/^https:\/\//.test(k.baglanti || "")) { const l = el("a", "", "Siteyi aç"); l.href = k.baglanti; l.rel = "noopener"; l.setAttribute("aria-label", `${k.musteri} sitesini aç`); a.append(l); }
    return a;
  }
  function kur(veri) {
    const hepsi = (veri.kayitlar || []).filter(k => k.musteri && k.sonuc && (!k.ornek || !CANLI || veri.canliSitedeOrnekGoster));
    if (!hepsi.length) return gizle();
    document.getElementById("is-ornek-not").hidden = !hepsi.some(k => k.ornek);
    const kartlar = hepsi.map(k => ({ k, e: kart(k) })), durum = { h: "", s: "" }; liste.replaceChildren(...kartlar.map(x => x.e));
    const say = h => hepsi.filter(k => k.hizmetler.includes(h)).length;
    suzgec.replaceChildren(...["", ...Object.keys(AD).filter(say)].map(h => { const b = el("button", "", h ? AD[h] : "Tüm işler"); b.type = "button"; b.dataset.h = h; b.append(el("span", "", String(h ? say(h) : hepsi.length))); return b; }));
    [...new Set(hepsi.map(k => k.sektor))].sort((a, b) => a.localeCompare(b, "tr")).forEach(s => sektor.append(new Option(s, s)));
    const ciz = () => {
      const gor = kartlar.filter(({ k }) => (!durum.h || k.hizmetler.includes(durum.h)) && (!durum.s || k.sektor === durum.s)), g = genislikler(gor.length);
      kartlar.forEach(x => (x.e.hidden = !gor.includes(x))); gor.forEach((x, i) => { x.e.style.setProperty("--g", g[i]); x.e.classList.toggle("bas", i === 0); x.e.classList.toggle("fazla", i > 3); });
      liste.classList.toggle("kisa", gor.length > 4); hepsiD.textContent = `Kalan ${gor.length - 4} işi de göster`;
      suzgec.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.h === durum.h));
      sayi.textContent = gor.length ? `${hepsi.length} işten ${gor.length} tanesi gösteriliyor.` : "Bu iki seçime uyan iş yok. Sektörü değiştirin ya da tüm işlere dönün.";
    };
    hepsiD.addEventListener("click", () => { const ilk = liste.querySelector(".fazla:not([hidden]) h3"); liste.classList.remove("kisa"); ilk.tabIndex = -1; ilk.focus(); });
    const degis = () => document.startViewTransition && !matchMedia("(prefers-reduced-motion:reduce)").matches ? document.startViewTransition(ciz) : ciz();
    suzgec.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { durum.h = b.dataset.h; degis(); } });
    sektor.addEventListener("change", () => { durum.s = sektor.value; degis(); });
    kartlar.forEach((x, i) => (x.e.style.viewTransitionName = "is-" + i)); ciz();
  }
  const gomulu = document.getElementById("referans-veri");
  (gomulu ? Promise.resolve(JSON.parse(gomulu.textContent)) : fetch("assets/data/referanslar.json").then(r => { if (!r.ok) throw r.status; return r.json(); })).then(kur).catch(e => { console.error("referanslar.json okunamadı:", e); gizle(); });
}
