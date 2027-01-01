/* Referanslar. Veri: assets/data/referanslar.json. Logosu olmayan markanın adı yazıyla görünür. */
{
  const bolum = document.getElementById("isler"), liste = document.getElementById("is-liste"), suzgec = document.getElementById("is-suzgec"), sayi = document.getElementById("is-sayi");
  const DURUM = { aktif: "Aktif müşteriler", partner: "Partner ajansıyız", tamam: "Tamamlanan işler", yakinda: "Yakında başlıyor" };
  const NOT = { partner: "İhtiyaç doğdukça birlikte çalıştığımız, ajans olarak yalnızca bizi tercih eden kurumlar." };
  const el = (etiket, sinif, metin) => { const e = document.createElement(etiket); if (sinif) e.className = sinif; if (metin) e.textContent = metin; return e; };
  const gizle = () => { bolum.hidden = true; document.querySelectorAll('a[href="#isler"]').forEach(a => (a.hidden = true)); };

  function marka(k) {
    const li = el("li", "ref" + (k.logo ? "" : " yazili"));
    if (k.logo) { const k1 = el("span", "ref-l"), i = new Image(k.logo.en, k.logo.boy); i.alt = ""; i.loading = "lazy"; i.decoding = "async"; i.src = k.logo.dosya; k1.append(i); li.append(k1); }
    li.append(el("h4", "", k.ad)); if (k.hizmet) li.append(el("p", "", k.hizmet));
    return li;
  }
  function kur(veri) {
    const hepsi = (veri.kayitlar || []).filter(k => k.ad && DURUM[k.durum]); if (!hepsi.length) return gizle();
    const gruplar = Object.keys(DURUM).map(d => ({ d, k: hepsi.filter(x => x.durum === d) })).filter(g => g.k.length).map(({ d, k }) => {
      const e = el("section", "ref-g d-" + d), h = el("h3", "", DURUM[d]), u = el("ul"); h.id = "ref-" + d; e.setAttribute("aria-labelledby", h.id); e.dataset.d = d; u.append(...k.map(marka)); e.append(h); if (NOT[d]) e.append(el("p", "ref-not", NOT[d])); e.append(u); return { d, e, n: k.length };
    });
    liste.replaceChildren(...gruplar.map(g => g.e)); let secili = "";
    suzgec.replaceChildren(...[{ d: "", n: hepsi.length }, ...gruplar].map(({ d, n }) => { const b = el("button", "", DURUM[d] || "Tümü"); b.type = "button"; b.dataset.d = d; b.append(el("span", "", String(n))); return b; }));
    const ciz = () => {
      gruplar.forEach(g => (g.e.hidden = !!secili && g.d !== secili));
      suzgec.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.d === secili));
    };
    suzgec.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return; secili = b.dataset.d;
      document.startViewTransition && !matchMedia("(prefers-reduced-motion:reduce)").matches ? document.startViewTransition(ciz) : ciz();
      sayi.textContent = secili ? `${DURUM[secili]}: ${gruplar.find(g => g.d === secili).n} marka` : `${hepsi.length} marka gösteriliyor`;
    });
    ciz();
  }
  const gomulu = document.getElementById("referans-veri");
  (gomulu ? Promise.resolve(JSON.parse(gomulu.textContent)) : fetch("assets/data/referanslar.json").then(r => { if (!r.ok) throw r.status; return r.json(); })).then(kur).catch(e => { console.error("referanslar.json okunamadı:", e); gizle(); });
}
