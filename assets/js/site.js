/* Etucho: menü, hava paneli, teşhis, kaçak hesabı ve talep formu.
   Talepler leadEndpoint adresindeki sunucu köprüsüne gider (api/leads.ts). Chobi Flow'a tarayıcıdan istek atılmaz, anahtar burada yoktur.
   Adres boşken talep, hazır bir WhatsApp mesajı olarak açılır. */
{
  const CONFIG = { leadEndpoint: document.documentElement.dataset.leadEndpoint || "", whatsapp: "905318313784" };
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
  /* ana düğmenin üstündeki davet: kötü havada online, güzel havada kahve */
  const SICAK = 30;
  const DAVET = {
    yagmur: ["online", "Islanmayın, online tanışalım."], firtina: ["online", "Bu havada yola çıkmayın, online tanışalım."], kar: ["online", "Yollar karlı, online tanışalım."],
    sicak: ["online", "Bu sıcakta yola çıkmayın, online tanışalım."], acik: ["kahve", "Hava güzel, bir kahve içip tanışalım."], parcali: ["kahve", "Tam kahve havası, gelin tanışalım."],
    bulutlu: ["kahve", "Tam kahve havası, gelin tanışalım."], sis: ["kahve", "Sis dağılana kadar bir kahve içelim."], yok: ["kahve", "Kahve eşliğinde ya da online, 30 dakikada tanışalım."]
  };
  function davetYaz(d, derece) {
    const canli = d.kaynak === "canli", kuru = ["acik", "parcali", "bulutlu"].includes(d.tur), sicak = canli && kuru && d.derece >= SICAK;
    const k = sicak ? "sicak" : canli || d.kaynak === "secim" ? d.tur : "yok", [tip, soz] = DAVET[k];
    $("#mesaj").dataset.davet = k; $("#ms-simge").setAttribute("href", "#h-" + (k === "yok" ? "kahve" : k));
    $("#ms-derece").textContent = derece; $("#ms-ad").textContent = sicak ? "İzmir şimdi çok sıcak" : canli ? `İzmir şimdi ${d.ad}` : k === "yok" ? "İzmir’den merhaba" : `${d.baslik} görünümü seçili`;
    $("#ms-soz").textContent = soz; $("#ms-tip").setAttribute("href", "#h-" + tip);
  }
  function havaYaz(d) {
    const canli = d.kaynak === "canli", sec = d.kaynak === "secim", derece = canli ? `${Math.round(d.derece)}°` : "";
    kok.dataset.hava = d.tur; kok.dataset.zaman = d.gunduz < .5 ? "gece" : "gunduz";
    $("#hava-simge").setAttribute("href", "#h-" + d.tur); davetYaz(d, derece);
    $("#hava-kisa").textContent = canli ? `İzmir ${derece}` : sec ? d.baslik : "İzmir";
    hd.setAttribute("aria-label", canli ? `İzmir şimdi ${derece}, ${d.ad}. Hava ayarları` : sec ? `${d.baslik} görünümü seçili. Hava ayarları` : "Hava ayarları");
    $("#hava-uzun").textContent = canli ? `İzmir şimdi ${derece}, ${d.ad}` : sec ? `${d.baslik} görünümündesiniz` : d.kaynak === "yok" ? "İzmir’in hava durumu alınamadı" : "İzmir’in hava durumu yükleniyor";
    $("#hava-alt").textContent = canli ? `Rüzgâr saatte ${Math.round(d.ruzgar)} km. Sayfanın gökyüzü bu veriye göre değişir.` : sec ? "Bu, seçtiğiniz bir örnek. İzmir’in şu anki havası değil." : d.kaynak === "yok" ? "Veri gelene kadar bulutlu gökyüzü gösteriliyor. Yarım saatte bir yeniden denenir." : "";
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
  const acilis = $("#acilis"), hes = $("#hesapla"), son = $("#randevu"), mc = $("#mobil-cta");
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

  /* UTM / tıklama kimliği yakalama */
  const store = (() => { try { return window.sessionStorage; } catch (e) { return null; } })();
  const qs = new URLSearchParams(location.search);
  const track = {};
  ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid", "ttclid"].forEach(k => { if (qs.get(k)) track[k] = qs.get(k).slice(0, 200); });
  /* Kampanya bilgisi yalnızca çerez izni varsa oturumda saklanır; izin yoksa bu sayfadan öteye taşınmaz. */
  const izin = () => !!(window.EtuchoCerez && EtuchoCerez.izin);
  const izYaz = () => { try { if (!store) return; if (!izin()) store.removeItem("etc_track"); else if (Object.keys(track).length) store.setItem("etc_track", JSON.stringify(track)); } catch (e) {} };
  const getTrack = () => { try { return { ...JSON.parse((store && store.getItem("etc_track")) || "{}"), ...track }; } catch (e) { return track; } };
  izYaz(); document.addEventListener("cerez", izYaz);

  /* randevu takvimi: Google çerez yerleştirdiği için izinle ya da düğmeyle yüklenir */
  const tk = $(".ran-t iframe"), tkOn = $("#ran-o"), takvim = () => { if (tk.src) return; tkOn.hidden = true; tk.hidden = false; tk.src = tk.dataset.src; };
  $("#takvim-ac").addEventListener("click", () => { takvim(); tk.focus(); }); if (izin()) takvim(); document.addEventListener("cerez", e => { if (e.detail.izin) takvim(); });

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

  /* Form doldurma süresi: ilk dokunuştan göndermeye kadar. İnsan için görünmez, aynı eşik api/leads.ts içinde de denetlenir. */
  const EN_AZ_MS = 2000, basla = new WeakMap(), gecen = form => (basla.has(form) ? Math.round(performance.now() - basla.get(form)) : 0);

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
      tracking: getTrack(), page: location.origin + location.pathname, kvkk: !!(f.kvkk && f.kvkk.checked), website_url: val("website_url"), sure_ms: gecen(form)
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
    ["focusin", "input"].forEach(t => form.addEventListener(t, () => { if (!basla.has(form)) basla.set(form, performance.now()); }));
    form.addEventListener("submit", async e => {
      e.preventDefault(); if (!validate(form)) return;
      if (gecen(form) < EN_AZ_MS) { form.querySelector(".form-err").textContent = "Form çok hızlı gönderildi. Bilgilerinize göz atıp yeniden gönderin."; return; }
      let p = buildPayload(form); const iz = JSON.stringify({ ...p, ref: "", sure_ms: 0 });
      if (onceki && onceki.iz === iz) p = onceki.p; else onceki = { iz, p, key: yeniAnahtar() };
      if (!CONFIG.leadEndpoint) { if (p.website_url) return; form.querySelector(".form-err").textContent = ""; window.open(waText(p), "_blank", "noopener"); done(form, p, true); return; }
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
