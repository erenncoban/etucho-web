/* Etucho fiyat hesaplayıcı (adım adım). Fiyatlar assets/data/pricing.json içinden gelir (sayfaya gömülü: window.ETUCHO_PRICING).
   Adım 1: hizmet seçimi · Adım 2: hizmet içeriği · Adım 3: iletişim bilgileri (tahmin yanında görünür). */
{
  const P = window.ETUCHO_PRICING;
  const wiz = document.getElementById("hesapla-arac");
  const pick = document.getElementById("svc-pick"), optsBox = document.getElementById("opts"), tabs = document.getElementById("svc-tabs"), out = document.getElementById("result-body");
  if (P && wiz && pick && optsBox && out) {
    const KEY = "etc_calc_v2";
    const fmt = n => "₺" + Math.round(n).toLocaleString("tr-TR");
    const rng = (a, b) => (a === b ? fmt(a) : `${fmt(a)} – ${fmt(b)}`);
    const rnd = n => Math.round(n / P.round_to) * P.round_to;
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const byId = Object.fromEntries(P.services.map(s => [s.id, s]));

    /* durum */
    let state = { on: [], v: {}, cur: null };
    try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && Array.isArray(s.on)) state = Object.assign(state, s); } catch (e) {}
    P.services.forEach(s => {
      state.v[s.id] = state.v[s.id] || {};
      s.options.forEach(o => { if (state.v[s.id][o.id] === undefined) state.v[s.id][o.id] = Array.isArray(o.default) ? o.default.slice() : o.default; });
    });
    let preset = null;
    if (wiz.dataset.preset !== undefined) {
      const h = location.hash.slice(1), q = new URLSearchParams(location.search).get("hizmet");
      preset = byId[h] ? h : byId[q] ? q : null;
      if (preset && !state.on.includes(preset)) state.on.push(preset);
    }
    state.on = state.on.filter(id => byId[id]);
    if (!state.on.length) state.on = ["dijital-reklam"];
    if (!state.on.includes(state.cur)) state.cur = preset || state.on[0];
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };

    /* hesap */
    function calc(s) {
      const v = state.v[s.id], one = [0, 0], mon = [0, 0];
      const add = (src, k = 1) => { if (src.one) { one[0] += src.one[0] * k; one[1] += src.one[1] * k; } if (src.mon) { mon[0] += src.mon[0] * k; mon[1] += src.mon[1] * k; } };
      if (s.base) add(s.base);
      let pct = null;
      s.options.forEach(o => {
        const x = v[o.id];
        if (o.type === "select") { const c = o.choices.find(c => c.v === x); if (c) add(c); }
        else if (o.type === "multi") o.choices.forEach(c => { if (x.includes(c.v)) add(c); });
        else if (o.type === "toggle") { if (x) add(o); }
        else if (o.type === "range") { const n = Number(x) - (o.free_first ? 1 : 0); if (o.pct) pct = [o.pct[0] * n, o.pct[1] * n]; else add(o, n); }
      });
      if (pct) { one[0] *= 1 + pct[0]; one[1] *= 1 + pct[1]; }
      return { one: one.map(rnd), mon: mon.map(rnd) };
    }
    function labelOf(o, x) {
      if (o.type === "select") return (o.choices.find(c => c.v === x) || {}).label || "";
      if (o.type === "multi") return o.choices.filter(c => x.includes(c.v)).map(c => c.label).join(", ") || "Seçilmedi";
      if (o.type === "toggle") return x ? "Evet" : "Hayır";
      return `${x} ${o.unit}`;
    }
    function totals() {
      const t = { one: [0, 0], mon: [0, 0] }, lines = [];
      state.on.forEach(id => { const s = byId[id], r = calc(s); lines.push({ s, r }); [0, 1].forEach(i => { t.one[i] += r.one[i]; t.mon[i] += r.mon[i]; }); });
      const disc = state.on.length >= P.bundle.min_services ? P.bundle.discount : 0;
      if (disc) [0, 1].forEach(i => { t.one[i] = rnd(t.one[i] * (1 - disc)); t.mon[i] = rnd(t.mon[i] * (1 - disc)); });
      return { t, lines, disc };
    }
    const est = r => [r.mon[1] ? rng(r.mon[0], r.mon[1]) + " / ay" : "", r.one[1] ? rng(r.one[0], r.one[1]) + " tek sefer" : ""].filter(Boolean).join(" + ");

    /* çizim */
    function field(s, o) {
      const id = `${s.id}--${o.id}`, x = state.v[s.id][o.id];
      if (o.type === "select") return `<div class="field"><label for="${id}">${esc(o.label)}</label><select id="${id}" data-s="${s.id}" data-o="${o.id}">${o.choices.map(c => `<option value="${c.v}"${c.v === x ? " selected" : ""}>${esc(c.label)}</option>`).join("")}</select></div>`;
      if (o.type === "multi") return `<fieldset class="field" style="border:0;padding:0;margin:16px 0 0"><legend>${esc(o.label)}</legend><div class="chips">${o.choices.map(c => `<label class="chip"><input type="checkbox" data-s="${s.id}" data-o="${o.id}" value="${c.v}"${x.includes(c.v) ? " checked" : ""}><span>${esc(c.label)}</span></label>`).join("")}</div></fieldset>`;
      if (o.type === "toggle") return `<div class="field"><label class="consent" style="color:var(--metin);font-weight:600" for="${id}"><input type="checkbox" id="${id}" data-s="${s.id}" data-o="${o.id}"${x ? " checked" : ""}>${esc(o.label)}</label></div>`;
      return `<div class="field"><label for="${id}">${esc(o.label)}</label><div class="range-row"><input type="range" id="${id}" min="${o.min}" max="${o.max}" step="${o.step}" value="${x}" data-s="${s.id}" data-o="${o.id}"><output for="${id}">${x} ${esc(o.unit)}</output></div></div>`;
    }
    function drawOpts() {
      if (!state.on.length) { tabs.innerHTML = ""; optsBox.innerHTML = `<p class="muted">Önce 1. adımda en az bir hizmet seçin.</p>`; return; }
      tabs.innerHTML = state.on.length > 1 ? state.on.map(id => `<button type="button" class="stab" data-tab="${id}" aria-pressed="${id === state.cur}">${esc(byId[id].name)}</button>`).join("") : "";
      const s = byId[state.cur], r = calc(s);
      optsBox.innerHTML = `<h3 class="opt-h" tabindex="-1">${esc(s.name)} <small data-est="${s.id}">${est(r)}</small></h3>${s.options.map(o => field(s, o)).join("")}`;
      const i = state.on.indexOf(state.cur), nx = wiz.querySelector("[data-next2] .t");
      if (nx) nx.textContent = i < state.on.length - 1 ? `Sonraki: ${byId[state.on[i + 1]].name}` : "İletişim bilgilerine geç";
    }
    function drawResult() {
      const { t, lines, disc } = totals();
      if (!lines.length) { out.innerHTML = `<p class="empty">Hizmet seçtiğinizde tahmini bütçeniz burada görünür.</p>`; return; }
      out.innerHTML = `${t.mon[1] ? `<div class="lbl">Aylık tahmini ücret</div><div class="big">${rng(t.mon[0], t.mon[1])}</div>` : ""}
        ${t.one[1] ? `<div class="lbl" style="margin-top:14px">Tek seferlik proje bedeli</div><div class="big">${rng(t.one[0], t.one[1])}</div>` : ""}
        <div class="sum">${lines.map(l => `<div><span>${esc(l.s.name)}</span><span>${est(l.r)}</span></div>`).join("")}${disc ? `<div><span>${esc(P.bundle.label)}</span><span>uygulandı</span></div>` : ""}</div>`;
      const sm = document.getElementById("lead-summary");
      if (sm) sm.textContent = `${lines.map(l => l.s.name).join(", ")} · ` + (t.mon[1] ? `aylık ${rng(t.mon[0], t.mon[1])}` : "") + (t.mon[1] && t.one[1] ? " + " : "") + (t.one[1] ? `tek seferlik ${rng(t.one[0], t.one[1])}` : "") + " (KDV hariç, tahmini)";
      const e = optsBox.querySelector("[data-est]"); if (e) { const l = lines.find(l => l.s.id === e.dataset.est); if (l) e.textContent = est(l.r); }
    }

    /* adımlar */
    const panels = [...wiz.querySelectorAll("[data-panel]")], steps = [...wiz.querySelectorAll("[data-step]")];
    let step = 1;
    function go(n, focus = true) {
      if (n > 1 && !state.on.length) n = 1;
      step = n;
      panels.forEach(p => (p.hidden = Number(p.dataset.panel) !== n));
      steps.forEach(b => {
        const k = Number(b.dataset.step);
        b.classList.toggle("done", k < n);
        if (k === n) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
        b.disabled = k > 1 && !state.on.length;
      });
      if (n === 2) drawOpts();
      if (focus) {
        const top = wiz.getBoundingClientRect().top;
        if (top < 0 || top > window.innerHeight * 0.5) wiz.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth", block: "start" });
        if (n === 3) setTimeout(() => document.getElementById("full_name")?.focus({ preventScroll: true }), 250);
        else { const h = panels[n - 1].querySelector("h3"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
      }
    }
    wiz.addEventListener("click", e => {
      const b = e.target.closest("[data-go],[data-step],[data-tab],[data-next2]"); if (!b) return;
      e.preventDefault();
      if (b.dataset.tab) { state.cur = b.dataset.tab; save(); drawOpts(); return; }
      if (b.hasAttribute("data-next2")) {
        const i = state.on.indexOf(state.cur);
        if (i < state.on.length - 1) { state.cur = state.on[i + 1]; save(); drawOpts(); optsBox.querySelector("h3")?.focus({ preventScroll: true }); }
        else go(3);
        return;
      }
      go(Number(b.dataset.go || b.dataset.step));
    });

    const next1 = wiz.querySelector("[data-go='2']");
    pick.addEventListener("change", e => {
      const i = e.target; if (i.name !== "svc") return;
      state.on = [...pick.querySelectorAll("input[name=svc]:checked")].map(x => x.value);
      if (i.checked) state.cur = i.value; else if (!state.on.includes(state.cur)) state.cur = state.on[0] || null;
      if (next1) next1.disabled = !state.on.length;
      save(); drawResult(); go(step, false);
    });
    optsBox.addEventListener("input", e => {
      const i = e.target, s = i.dataset.s, o = i.dataset.o; if (!s) return;
      const opt = byId[s].options.find(x => x.id === o);
      if (opt.type === "multi") { const arr = state.v[s][o]; i.checked ? arr.includes(i.value) || arr.push(i.value) : arr.splice(arr.indexOf(i.value), 1); }
      else if (opt.type === "toggle") state.v[s][o] = i.checked;
      else if (opt.type === "range") { state.v[s][o] = Number(i.value); i.nextElementSibling.textContent = `${i.value} ${opt.unit}`; }
      else state.v[s][o] = i.value;
      save(); drawResult();
    });

    pick.querySelectorAll("input[name=svc]").forEach(i => (i.checked = state.on.includes(i.value)));
    drawResult(); go(preset ? 2 : 1, false);

    window.EtuchoCalc = {
      snapshot() {
        const { t, lines, disc } = totals();
        return {
          pricing_version: P.version,
          services: lines.map(({ s, r }) => ({
            id: s.id, name: s.name,
            selections: Object.fromEntries(s.options.map(o => [o.id, { value: state.v[s.id][o.id], label: labelOf(o, state.v[s.id][o.id]) }])),
            estimate: { monthly: { min: r.mon[0], max: r.mon[1] }, one_time: { min: r.one[0], max: r.one[1] } }
          })),
          totals: { currency: P.currency, vat_included: false, bundle_discount: disc, monthly: { min: t.mon[0], max: t.mon[1] }, one_time: { min: t.one[0], max: t.one[1] } }
        };
      }
    };
  }
}
