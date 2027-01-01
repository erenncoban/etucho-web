/* Etucho: menü, hava paneli, teşhis, kaçak hesabı ve talep formu.
   Talepler leadEndpoint adresine JSON olarak gider (etucho.lead.v1). Adres boşken talep, hazır bir WhatsApp mesajı olarak açılır. */
{
  const CONFIG = { leadEndpoint: document.documentElement.dataset.leadEndpoint || "", whatsapp: "905462299422", schema: "etucho.lead.v1", consentVersion: "2027-01" };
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
  const NOT = { acik: "İzmir’de hava açık. Sayfa da açık.", parcali: "İzmir parçalı bulutlu. Sayfa da öyle.", bulutlu: "İzmir bulutlu. Yağmur başlarsa burada da başlar.", sis: "İzmir sisli. Körfez zor seçiliyor.", yagmur: "İzmir’de yağmur var. Bu başlık da ıslanıyor.", firtina: "İzmir’de gök gürültülü yağış var. Şimşekler buraya da düşüyor.", kar: "İzmir’e kar yağıyor. Başlığın üstü de tutuyor." };
  function havaYaz(d) {
    const canli = d.kaynak === "canli", sec = d.kaynak === "secim", koyu = d.gunduz < .5 || ["yagmur", "firtina"].includes(d.tur), derece = canli ? `${Math.round(d.derece)}°` : "";
    kok.dataset.hava = d.tur; kok.dataset.zaman = d.gunduz < .5 ? "gece" : "gunduz"; kok.dataset.gok = koyu ? "koyu" : "acik";
    $("#hava-simge").setAttribute("href", "#h-" + d.tur);
    $("#hava-kisa").textContent = canli ? `İzmir ${derece}` : sec ? d.baslik : "İzmir";
    hd.setAttribute("aria-label", canli ? `İzmir şimdi ${derece}, ${d.ad}. Hava ayarları` : sec ? `${d.baslik} görünümü seçili. Hava ayarları` : "Hava ayarları");
    $("#hava-uzun").textContent = canli ? `İzmir şimdi ${derece}, ${d.ad}` : sec ? `${d.baslik} görünümündesiniz` : d.kaynak === "yok" ? "İzmir’in hava durumu alınamadı" : "İzmir’in hava durumu yükleniyor";
    $("#hava-alt").textContent = canli ? `Rüzgâr saatte ${Math.round(d.ruzgar)} km. Sayfanın gökyüzü bu veriye göre değişir.` : sec ? "Bu, seçtiğiniz bir örnek. İzmir’in şu anki havası değil." : d.kaynak === "yok" ? "Veri gelene kadar bulutlu gökyüzü gösteriliyor. Yarım saatte bir yeniden denenir." : "";
    $("#hava-not").textContent = canli ? NOT[d.tur] : sec ? `${d.baslik} görünümü seçili. Normalde sayfa İzmir’in havasını izler.` : "";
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

  /* başlık zemini ve mobil eylem çubuğu */
  const dolu = $(".dolu"), hes = $("#hesapla"), son = $("#iletisim"), mc = $("#mobil-cta");
  let bekle = 0;
  function kaydir() {
    bekle = 0; const d = dolu.getBoundingClientRect(), h = hes.getBoundingClientRect(), s = son.getBoundingClientRect(), v = innerHeight;
    ust.classList.toggle("kati", d.top < 64 && d.bottom > 64);
    mc.classList.toggle("acik", d.top < v * .4 && !(h.top < v * .8 && h.bottom > v * .3) && s.top > v * .8);
  }
  addEventListener("scroll", () => { if (!bekle) bekle = requestAnimationFrame(kaydir); }, { passive: true }); addEventListener("resize", kaydir); kaydir();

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

  /* kaçak hesabı */
  const K = [1, 2, 3, 4].map(n => $("#k" + n)), damla = $$("#damlalar .damla"), bin = n => Math.round(n).toLocaleString("tr-TR");
  const sira = damla.map((_, i) => i).sort((a, b) => ((a * 37 + 11) % 101) - ((b * 37 + 11) % 101));
  function kacak() {
    const [z, t, s, o] = K.map(k => +k.value), yaz = (i, m) => (K[i].previousElementSibling.querySelector("output").textContent = m);
    yaz(0, bin(z)); yaz(1, `${t} kişi`); yaz(2, `${s} kişi`); yaz(3, `${bin(o)} TL`);
    K.forEach(k => k.style.setProperty("--d", (k.value - k.min) / (k.max - k.min) * 100 + "%"));
    $("#k-kayip").textContent = 100 - t; sira.forEach((d, i) => damla[d].classList.toggle("tut", i < t));
    const c = x => z * x / 100 * s / 100 * o, ad = z * t / 100;
    $("#k-bugun").textContent = `${bin(ad)} talep, ${bin(c(t))} TL satış`; $("#k-artis").textContent = `+${bin(c(t + 1) - c(t))} TL`;
  }
  K.forEach(k => k.addEventListener("input", kacak)); kacak();

  const gb = $("[data-gonder]"); if (gb && !CONFIG.leadEndpoint) gb.textContent = "WhatsApp’ta aç";

  /* UTM / tıklama kimliği yakalama (oturum boyunca saklanır) */
  const store = (() => { try { return window.sessionStorage; } catch (e) { return null; } })();
  const qs = new URLSearchParams(location.search);
  const track = {};
  ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid", "ttclid"].forEach(k => { if (qs.get(k)) track[k] = qs.get(k).slice(0, 200); });
  try {
    if (store) {
      if (Object.keys(track).length) store.setItem("etc_track", JSON.stringify(track));
      if (!store.getItem("etc_landing")) store.setItem("etc_landing", location.href.split("#")[0]);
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

  function buildPayload(form) {
    const f = form.elements, val = n => (f[n] && f[n].value ? f[n].value.trim() : "");
    const services = [...form.querySelectorAll("input[name=ilgi]:checked")].map(i => i.value);
    const calc = form.dataset.lead === "fiyat-hesaplama" && window.EtuchoCalc ? window.EtuchoCalc.snapshot() : null;
    return {
      schema: CONFIG.schema,
      id: refId(),
      created_at: new Date().toISOString(),
      source: {
        form: form.dataset.lead || "iletisim",
        page: location.href.split("#")[0],
        landing_page: (store && store.getItem("etc_landing")) || "",
        referrer: document.referrer || "",
        tracking: getTrack()
      },
      contact: {
        full_name: val("full_name"),
        company: val("company"),
        email: val("email").toLowerCase(),
        phone: normPhone(val("phone")),
        website: val("website"),
        preferred_channel: val("channel") || "telefon"
      },
      request: {
        services: calc ? calc.services : services.map(id => ({ id })),
        totals: calc ? calc.totals : null,
        start: val("start") || "belirsiz",
        message: val("message").slice(0, 2000)
      },
      consent: { kvkk: !!(f.kvkk && f.kvkk.checked), marketing: !!(f.marketing && f.marketing.checked), text_version: CONFIG.consentVersion },
      meta: { locale: "tr-TR", pricing_version: calc ? calc.pricing_version : null, user_agent: navigator.userAgent.slice(0, 300) }
    };
  }

  const tl = (a, b) => a === b ? `${a.toLocaleString("tr-TR")} TL` : `${a.toLocaleString("tr-TR")} – ${b.toLocaleString("tr-TR")} TL`;
  function waText(p) {
    const lines = [`Merhaba Etucho, talep no: ${p.id}`, `Ad: ${p.contact.full_name}`];
    if (p.contact.company) lines.push(`Firma: ${p.contact.company}`);
    if (p.request.services.length) lines.push("Hizmetler: " + p.request.services.map(s => s.name || s.id).join(", "));
    const t = p.request.totals;
    if (t && t.monthly.max) lines.push("Aylık tahmin: " + tl(t.monthly.min, t.monthly.max));
    if (t && t.one_time.max) lines.push("Tek seferlik tahmin: " + tl(t.one_time.min, t.one_time.max));
    lines.push(`Telefon: ${p.contact.phone}`, `E-posta: ${p.contact.email}`, `İletişim tercihi: ${p.contact.preferred_channel}`);
    if (p.request.message) lines.push("Not: " + p.request.message);
    return `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(lines.join("\n").slice(0, 1800))}`;
  }

  function done(form, p, wa) {
    const box = document.createElement("div");
    box.className = "tamam"; box.setAttribute("role", "status"); box.tabIndex = -1;
    box.innerHTML = wa
      ? `<h3>Son adım: mesajı WhatsApp’ta gönderin</h3><p>Talebiniz (${esc(p.id)}) hazır bir mesaj olarak açıldı. Siz gönderene kadar bize ulaşmaz.</p><p><a class="btn btn-ana" href="${esc(waText(p))}" target="_blank" rel="noopener">WhatsApp’ı aç</a></p><p>WhatsApp kullanmıyorsanız <a href="tel:+905318313784">0531 831 37 84</a> numarasını arayın.</p>`
      : `<h3>Talebiniz bize ulaştı</h3><p>Talep numaranız <b>${esc(p.id)}</b>. Mesai saatlerinde 24 saat içinde, seçtiğiniz kanaldan dönüyoruz.</p><p>Beklemek istemezseniz <a href="tel:+905318313784">0531 831 37 84</a> numarasını arayın.</p>`;
    form.hidden = true; form.after(box); box.focus();
    window.dataLayer && window.dataLayer.push({ event: wa ? "lead_whatsapp_open" : "generate_lead", lead_source: p.source.form, lead_id: p.id });
  }

  document.querySelectorAll("form[data-lead]").forEach(form => {
    form.addEventListener("submit", async e => {
      e.preventDefault();
      if (form.elements.website_url && form.elements.website_url.value) return; // bot tuzağı
      if (!validate(form)) return;
      const p = buildPayload(form);
      if (!CONFIG.leadEndpoint) { window.open(waText(p), "_blank", "noopener"); done(form, p, true); return; }
      const b = form.querySelector("[type=submit]"); b.disabled = true; const t = b.textContent; b.textContent = "Gönderiliyor…";
      try {
        const r = await fetch(CONFIG.leadEndpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) });
        if (!r.ok) throw new Error(r.status);
        done(form, p, false);
      } catch (err) {
        b.disabled = false; b.textContent = t;
        const box = form.querySelector(".form-err");
        if (box) box.innerHTML = `Bağlantı sorunu oluştu. Lütfen tekrar deneyin veya <a href="${esc(waText(p))}" target="_blank" rel="noopener">WhatsApp’tan</a> yazın.`;
      }
    });
    form.addEventListener("input", e => { if (e.target.getAttribute("aria-invalid")) { e.target.removeAttribute("aria-invalid"); const box = form.querySelector(`[data-err="${e.target.name}"]`); if (box) box.textContent = ""; } });
  });

}
