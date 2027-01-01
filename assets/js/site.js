/* Etucho: menü, hava paneli, teşhis, kaçak hesabı ve talep formu.
   Talepler leadEndpoint adresindeki sunucu köprüsüne gider (api/leads.ts). Chobi Flow'a tarayıcıdan istek atılmaz, anahtar burada yoktur.
   Adres boşken talep, hazır bir WhatsApp mesajı olarak açılır. */
{
  const CONFIG = { leadEndpoint: document.documentElement.dataset.leadEndpoint || "", whatsapp: "905462299422" };
  const kok = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const sakin = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
  const ust = $("#ust");

  /* menü */
  const md = $(".menu-dugme"), menu = $("#menu"), menuAc = v => { ust.classList.toggle("menu-acik", v); md.setAttribute("aria-expanded", v); };
  md.addEventListener("click", () => { panelAc(false); menuAc(!ust.classList.contains("menu-acik")); });
  menu.addEventListener("click", e => { if (e.target.closest("a")) menuAc(false); });

  /* hava paneli */
  const hd = $("#hava-dugme"), hp = $("#hava-panel"), panelAc = v => { hp.hidden = !v; hd.setAttribute("aria-expanded", v); };
  hd.addEventListener("click", () => { menuAc(false); panelAc(hp.hidden); });
  document.addEventListener("keydown", e => { if (e.key !== "Escape") return; if (!hp.hidden) { panelAc(false); hd.focus(); } if (ust.classList.contains("menu-acik")) { menuAc(false); md.focus(); } });
  document.addEventListener("pointerdown", e => { if (!hp.hidden && !hp.contains(e.target) && !hd.contains(e.target)) panelAc(false); });
  const NOT = { acik: "İzmir’de hava açık.", parcali: "İzmir parçalı bulutlu.", bulutlu: "İzmir bulutlu. Yağmur başlarsa burada da başlar.", sis: "İzmir sisli. Körfez zor seçiliyor.", yagmur: "İzmir’de yağmur var, bu başlık da ıslanıyor.", firtina: "İzmir’de gök gürültülü yağış var.", kar: "İzmir’e kar yağıyor, başlığın üstü de tutuyor." };
  function havaYaz(d) {
    const canli = d.kaynak === "canli", sec = d.kaynak === "secim", derece = canli ? `${Math.round(d.derece)}°` : "";
    kok.dataset.hava = d.tur; kok.dataset.zaman = d.gunduz < .5 ? "gece" : "gunduz";
    ["#hava-simge", "#gs-simge"].forEach(s => $(s).setAttribute("href", "#h-" + d.tur));
    $("#gs-derece").textContent = derece; $("#gs-ad").textContent = canli ? `İzmir şimdi ${d.ad}` : sec ? `${d.baslik} görünümü seçili` : "İzmir";
    $("#hava-kisa").textContent = canli ? `İzmir ${derece}` : sec ? d.baslik : "İzmir";
    hd.setAttribute("aria-label", canli ? `İzmir şimdi ${derece}, ${d.ad}. Hava ayarları` : sec ? `${d.baslik} görünümü seçili. Hava ayarları` : "Hava ayarları");
    $("#hava-uzun").textContent = canli ? `İzmir şimdi ${derece}, ${d.ad}` : sec ? `${d.baslik} görünümündesiniz` : d.kaynak === "yok" ? "İzmir’in hava durumu alınamadı" : "İzmir’in hava durumu yükleniyor";
    $("#hava-alt").textContent = canli ? `Rüzgâr saatte ${Math.round(d.ruzgar)} km. Sayfanın gökyüzü bu veriye göre değişir.` : sec ? "Bu, seçtiğiniz bir örnek. İzmir’in şu anki havası değil." : d.kaynak === "yok" ? "Veri gelene kadar bulutlu gökyüzü gösteriliyor. Yarım saatte bir yeniden denenir." : "";
    $("#hava-not").textContent = canli ? NOT[d.tur] : sec ? "Bu alan normalde İzmir’in şu anki havasını gösterir." : d.kaynak === "yok" ? "Hava durumu alınamadı." : "Hava durumu yükleniyor.";
    $("#canli").hidden = !(sec && window.EtuchoHava.canliVar);
    $$("input[name=hv]").forEach(i => (i.checked = i.value === d.tur));
    const z = window.EtuchoHava.secili; $$("input[name=zm]").forEach(i => (i.checked = i.value === (z ? z.zaman : "simdi")));
  }
  document.addEventListener("hava", e => havaYaz(e.detail)); if (window.EtuchoHava.simdi) havaYaz(EtuchoHava.simdi);
  hp.addEventListener("change", e => { if (e.target.name === "hv") EtuchoHava.sec(e.target.value); if (e.target.name === "zm") EtuchoHava.sec(EtuchoHava.simdi.tur, e.target.value); });
  $("#canli").addEventListener("click", () => { EtuchoHava.canliyaDon(); hd.focus(); });
  const ses = $("#ses"), hrk = $("#hareket"), dugmeler = () => { const S = window.EtuchoSahne; if (!S) return; ses.setAttribute("aria-pressed", S.ses); ses.textContent = S.ses ? "Sesi kapat" : "Sesi aç"; hrk.setAttribute("aria-pressed", !S.hareket); hrk.textContent = S.hareket ? "Hareketi durdur" : "Hareketi başlat"; };
  ses.addEventListener("click", () => { EtuchoSahne.sesAyar(!EtuchoSahne.ses); dugmeler(); });
  hrk.addEventListener("click", () => { EtuchoSahne.hareketAyar(!EtuchoSahne.hareket); dugmeler(); });
  document.addEventListener("sahne-ayar", dugmeler); dugmeler();

  /* mobil eylem çubuğu: açılış bittikten sonra görünür, formların üstünü örtmez */
  const acilis = $("#acilis"), hes = $("#hesapla"), son = $("#iletisim"), mc = $("#mobil-cta");
  let bekle = 0;
  function kaydir() {
    bekle = 0; ust.classList.toggle("kati", scrollY > 24); const a = acilis.getBoundingClientRect(), h = hes.getBoundingClientRect(), s = son.getBoundingClientRect(), v = innerHeight;
    mc.classList.toggle("acik", a.bottom < v * .5 && !(h.top < v * .8 && h.bottom > v * .3) && s.top > v * .8);
  }
  addEventListener("scroll", () => { if (!bekle) bekle = requestAnimationFrame(kaydir); }, { passive: true }); addEventListener("resize", kaydir); kaydir();

  /* hizmet kartı açılırken komşuları yumuşakça yer değiştirir */
  const gecis = f => document.startViewTransition && !sakin() ? document.startViewTransition(f) : f();
  $$(".hizmet").forEach((d, i) => {
    d.style.viewTransitionName = "hz-" + i;
    d.firstElementChild.addEventListener("click", e => { e.preventDefault(); gecis(() => { const v = !d.open; $$(".hizmet[open]").forEach(x => (x.open = false)); d.open = v; }); });
  });

  /* teşhis */
  $$("input[name=dert]").forEach(i => i.addEventListener("change", () => $$("[data-cevap]").forEach(c => (c.hidden = c.dataset.cevap !== i.value))));

  /* hizmet seçip hesaplayıcıya geçiş */
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-sec]"); if (!b) return;
    const ids = b.dataset.sec.split(","), pick = $("#svc-pick"), box = [...pick.querySelectorAll("input[name=svc]")];
    box.forEach(i => (i.checked = false)); ids.forEach(id => { const i = box.find(x => x.value === id); i.checked = true; i.dispatchEvent(new Event("change", { bubbles: true })); });
    const sek = $(`[data-tab="${ids[0]}"]`); $("[data-panel='1'] [data-go='2']").click(); (sek || $(`[data-tab="${ids[0]}"]`) || { click() {} }).click();
    hes.scrollIntoView({ behavior: sakin() ? "auto" : "smooth", block: "start" });
  });

  /* hesap cümlesi */
  const K = [1, 2, 3, 4].map(n => $("#k" + n)), bin = n => Math.round(n).toLocaleString("tr-TR");
  function kacak() {
    K.forEach(k => k.style.setProperty("--n", Math.max(2, k.value.length)));
    const [z, t, s, o] = K.map(k => Math.min(+k.max, Math.max(+k.min, +k.value || 0))), c = x => z * x / 100 * s / 100 * o;
    $("#k-bugun").textContent = `ayda ${bin(z * t / 100)} talep, ${bin(c(t))} TL satış`; $("#k-artis").textContent = `+${bin(c(t + 1) - c(t))} TL`;
  }
  K.forEach(k => { k.addEventListener("input", kacak); k.addEventListener("change", () => { k.value = Math.round(Math.min(+k.max, Math.max(+k.min, +k.value || 0))); kacak(); }); }); kacak();
  $$("[data-k]").forEach(b => b.addEventListener("click", () => { const k = $("#" + b.dataset.k), a = +k.step; k.value = Math.min(+k.max, Math.max(+k.min, (Math.round(+k.value / a) + +b.dataset.y) * a)); kacak(); }));

  if (!CONFIG.leadEndpoint) $$("[data-gonder]").forEach(g => (g.textContent = "WhatsApp’ta aç"));

  /* UTM / tıklama kimliği yakalama (oturum boyunca saklanır) */
  const store = (() => { try { return window.sessionStorage; } catch (e) { return null; } })();
  const qs = new URLSearchParams(location.search);
  const track = {};
  ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid", "ttclid"].forEach(k => { if (qs.get(k)) track[k] = qs.get(k).slice(0, 200); });
  try {
    if (store) {
      if (Object.keys(track).length) store.setItem("etc_track", JSON.stringify(track));
    }
  } catch (e) {}
  const getTrack = () => { try { return JSON.parse((store && store.getItem("etc_track")) || "{}"); } catch (e) { return {}; } };

  /* yardımcılar */
  const refId = () => {
    const d = new Date(), p = n => String(n).padStart(2, "0");
    const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `ETC-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${rnd}`;
  };
  const normPhone = v => {
    let d = (v || "").replace(/\D/g, "");
    if (d.startsWith("00")) d = d.slice(2);
    if (d.startsWith("0")) d = "90" + d.slice(1);
    if (d.length === 10 && d.startsWith("5")) d = "90" + d;
    return d ? "+" + d : "";
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const rules = {
    full_name: v => v.trim().length >= 3 || "Lütfen adınızı ve soyadınızı yazın.",
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || "Geçerli bir e-posta adresi yazın.",
    phone: v => normPhone(v).replace(/\D/g, "").length >= 11 || "Telefon numaranızı başında 0 ile yazın (ör. 0532 000 00 00).",
    kvkk: (v, el) => el.checked || "Devam etmek için aydınlatma metnini onaylayın."
  };

  function validate(form) {
    let first = null;
    Object.keys(rules).forEach(name => {
      const el = form.elements[name]; if (!el) return;
      const res = rules[name](el.value || "", el);
      const box = form.querySelector(`[data-err="${name}"]`);
      if (res !== true) { el.setAttribute("aria-invalid", "true"); if (box) box.textContent = res; first = first || el; }
      else { el.removeAttribute("aria-invalid"); if (box) box.textContent = ""; }
    });
    if (first) first.focus();
    return !first;
  }

  /* api/leads.ts içindeki FormGirdisi ile aynı alanlar. Chobi Flow gövdesini sunucu kurar. */
  function buildPayload(form) {
    const f = form.elements, val = n => (f[n] && f[n].value ? f[n].value.trim() : "");
    const calc = form.dataset.lead === "fiyat-hesaplama" && window.EtuchoCalc ? window.EtuchoCalc.snapshot() : null, cift = t => (calc && t.max ? [t.min, t.max] : null);
    return {
      ref: refId(), form: form.dataset.lead,
      full_name: val("full_name"), company: val("company"), email: val("email").toLowerCase(), phone: normPhone(val("phone")),
      services: calc ? calc.services.map(s => ({ id: s.id, detay: Object.values(s.selections).map(x => x.label).filter(x => x && x !== "Hayır" && x !== "Seçilmedi").join(", ") })) : [],
      tek_sefer: calc && cift(calc.totals.one_time), aylik: calc && cift(calc.totals.monthly),
      start: val("start"), channel: val("channel"), message: val("message").slice(0, 2000),
      tracking: getTrack(), page: location.origin + location.pathname, kvkk: !!(f.kvkk && f.kvkk.checked), website_url: val("website_url")
    };
  }
  const HIZMET = Object.fromEntries(((window.ETUCHO_PRICING || {}).services || []).map(s => [s.id, s.name]));

  const tl = (a, b) => a === b ? `${a.toLocaleString("tr-TR")} TL` : `${a.toLocaleString("tr-TR")} – ${b.toLocaleString("tr-TR")} TL`;
  function waText(p) {
    const lines = [`Merhaba Etucho, talep no: ${p.ref}`, `Ad: ${p.full_name}`];
    if (p.company) lines.push(`Firma: ${p.company}`);
    if (p.services.length) lines.push("Hizmetler: " + p.services.map(s => HIZMET[s.id] || s.id).join(", "));
    if (p.aylik) lines.push("Aylık tahmin: " + tl(...p.aylik));
    if (p.tek_sefer) lines.push("Tek seferlik tahmin: " + tl(...p.tek_sefer));
    lines.push(`Telefon: ${p.phone}`, `E-posta: ${p.email}`); if (p.channel) lines.push(`İletişim tercihi: ${p.channel}`);
    if (p.message) lines.push("Not: " + p.message);
    return `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(lines.join("\n").slice(0, 1800))}`;
  }

  function done(form, p, wa) {
    const box = document.createElement("div");
    box.className = "tamam"; box.setAttribute("role", "status"); box.tabIndex = -1;
    box.innerHTML = wa
      ? `<h3>Son adım: mesajı WhatsApp’ta gönderin</h3><p>Talebiniz (${esc(p.ref)}) hazır bir mesaj olarak açıldı. Siz gönderene kadar bize ulaşmaz.</p><p><a class="btn btn-ana" href="${esc(waText(p))}" target="_blank" rel="noopener">WhatsApp’ı aç</a></p><p>WhatsApp kullanmıyorsanız <a href="tel:+905318313784">0531 831 37 84</a> numarasını arayın.</p>`
      : `<h3>Talebiniz bize ulaştı</h3><p>Talep numaranız <b>${esc(p.ref)}</b>. Mesai saatlerinde 24 saat içinde, seçtiğiniz kanaldan dönüyoruz.</p><p>Beklemek istemezseniz <a href="tel:+905318313784">0531 831 37 84</a> numarasını arayın.</p>`;
    form.hidden = true; form.after(box); box.focus();
    window.dataLayer && window.dataLayer.push({ event: wa ? "lead_whatsapp_open" : "generate_lead", lead_source: p.form, lead_id: p.ref });
  }

  /* Aynı içerik yeniden gönderilirse aynı talep no ve aynı Idempotency-Key kullanılır; böylece çift kayıt açılmaz. */
  const yeniAnahtar = () => "etucho-web-" + (crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, "0")).join(""));
  const ALAN_MESAJ = { full_name: "Adınızı ve soyadınızı", email: "E-posta adresinizi", phone: "Telefon numaranızı", kvkk: "Aydınlatma metni onayını" };

  $$("form[data-lead]").forEach(form => {
    let onceki = null;
    form.addEventListener("submit", async e => {
      e.preventDefault(); if (!validate(form)) return;
      const p = buildPayload(form), iz = JSON.stringify({ ...p, ref: "" });
      if (onceki && onceki.iz === iz) p.ref = onceki.p.ref; else onceki = { iz, p, key: yeniAnahtar() };
      if (!CONFIG.leadEndpoint) { if (p.website_url) return; window.open(waText(p), "_blank", "noopener"); done(form, p, true); return; }
      const b = form.querySelector("[type=submit]"), t = b.textContent, kutu = form.querySelector(".form-err"); b.disabled = true; b.textContent = "Gönderiliyor…"; kutu.textContent = "";
      const uzun = setTimeout(() => (b.textContent = "Hâlâ deniyoruz…"), 6000);
      let yanit = null, j = null;
      try {
        yanit = await fetch(CONFIG.leadEndpoint, { method: "POST", credentials: "omit", headers: { "Content-Type": "application/json", "Idempotency-Key": onceki.key }, body: JSON.stringify(p), signal: AbortSignal.timeout(100e3) });
        j = await yanit.json();
      } catch (err) { j = null; }
      clearTimeout(uzun); b.textContent = t; b.disabled = false;
      if (yanit && yanit.status === 201 && j && j.data && typeof j.data.id === "string" && j.data.id) {
        try { store && store.setItem("etc_talep", JSON.stringify({ ref: p.ref, id: j.data.id })); } catch (err) {}
        onceki = null; return done(form, p, false);
      }
      const wa = `<a href="${esc(waText(p))}" target="_blank" rel="noopener">WhatsApp’tan gönderin</a>`, alanlar = j && j.error && j.error.fields;
      if (yanit && yanit.status === 422 && alanlar) kutu.textContent = `${alanlar.map(a => ALAN_MESAJ[a] || "Hizmet seçimini").join(", ")} kontrol edip yeniden gönderin.`;
      else if (yanit && (yanit.status === 429 || (yanit.status === 503 && yanit.headers.get("Retry-After")))) { const sn = Math.min(600, +yanit.headers.get("Retry-After") || 60); kutu.innerHTML = `Şu an yoğunluk var, talebiniz henüz ulaşmadı. ${sn > 90 ? Math.ceil(sn / 60) + " dakika" : sn + " saniye"} sonra yeniden gönderin ya da ${wa}.`; b.disabled = true; setTimeout(() => (b.disabled = false), sn * 1000); }
      else kutu.innerHTML = `Talebiniz bize ulaşmadı. Yazdıklarınız duruyor; yeniden gönderin ya da ${wa}.`;
    });
    form.addEventListener("input", e => { if (e.target.getAttribute("aria-invalid")) { e.target.removeAttribute("aria-invalid"); const box = form.querySelector(`[data-err="${e.target.name}"]`); if (box) box.textContent = ""; } });
  });
}
