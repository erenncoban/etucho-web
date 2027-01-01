/* Çerez onayı. Seçim localStorage "etc_cerez_v1" içinde 180 gün durur, alt bilgideki "Çerez tercihleri" ile değişir.
   Ölçüm ya da reklam etiketi eklerken şu biçimi kullanın; yalnızca "Tümünü Kabul Et" seçilince çalışır:
     <script type="text/plain" data-cerez data-src="https://…"></script>   veya   <script type="text/plain" data-cerez>…</script>
   Diğer dosyalar window.EtuchoCerez.izin değerini okur ve document üzerindeki "cerez" olayını dinler. */
{
  const KEY = "etc_cerez_v1", SURE = 180 * 864e5, KVKK = new URL("../../kvkk/", document.currentScript.src) + "#cerezler";
  const oku = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && ["kabul", "red"].includes(v.secim) && Date.now() - v.t < SURE ? v.secim : ""; } catch (e) { return ""; } };
  let secim = oku(), kutu = null, calisti = false;

  function etiketler() {
    document.querySelectorAll('script[type="text/plain"][data-cerez]').forEach(s => {
      const y = document.createElement("script"); [...s.attributes].forEach(a => { if (!["type", "data-cerez", "data-src"].includes(a.name)) y.setAttribute(a.name, a.value); });
      if (s.dataset.src) y.src = s.dataset.src; else y.textContent = s.textContent; s.replaceWith(y); calisti = true;
    });
  }
  const pay = () => document.documentElement.style.setProperty("--cerez-h", kutu ? kutu.offsetHeight + "px" : "0px");
  const olcer = window.ResizeObserver && new ResizeObserver(pay);
  function kapat() { if (!kutu) return; olcer && olcer.disconnect(); kutu.remove(); kutu = null; document.documentElement.classList.remove("cerez-acik"); pay(); }
  function sec(s) {
    const once = secim; secim = s; try { localStorage.setItem(KEY, JSON.stringify({ secim: s, t: Date.now() })); } catch (e) {}
    kapat(); if (s === "kabul") etiketler();
    document.dispatchEvent(new CustomEvent("cerez", { detail: { izin: s === "kabul" } }));
    if (once === "kabul" && s === "red" && calisti) location.reload(); /* çalışmış bir etiketi durdurmanın güvenli yolu */
  }
  function ac(odak) {
    if (!kutu) {
      kutu = document.createElement("section"); kutu.className = "cerez"; kutu.setAttribute("aria-label", "Çerez tercihi");
      kutu.innerHTML = `<div class="sar"><p>Siteyi çalıştırmak için zorunlu kayıtlar kullanıyoruz. İzin verirseniz kampanya ölçümü yapar ve Google Takvim’i kendiliğinden açarız. <a href="${KVKK}">KVKK ve çerez metni</a></p><div class="cerez-d"><button type="button" class="btn btn-acik btn-sm" data-s="red">Reddet (Sadece Zorunlu)</button><button type="button" class="btn btn-acik btn-sm" data-s="kabul">Tümünü Kabul Et</button></div></div>`;
      kutu.addEventListener("click", e => { const b = e.target.closest("[data-s]"); if (b) sec(b.dataset.s); });
      const atla = document.querySelector(".atla"); atla ? atla.after(kutu) : document.body.prepend(kutu);
      document.documentElement.classList.add("cerez-acik"); pay(); olcer && olcer.observe(kutu);
    }
    if (odak) kutu.querySelector("button").focus();
  }
  window.EtuchoCerez = { get izin() { return secim === "kabul"; }, get secildi() { return !!secim; }, sec, ac };
  document.addEventListener("click", e => { if (e.target.closest("[data-cerez-ac]")) ac(true); });
  if (secim === "kabul") etiketler(); if (!secim) ac();
}
