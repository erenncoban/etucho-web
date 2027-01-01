/* Köşe kartları: sağda çıkış teklifi, sol altta aktivite bildirimi. İkisi de sayfayı karartmaz, odağı almaz. */
{
  const $ = s => document.querySelector(s), CANLI = /(^|\.)etucho\.com$/.test(location.hostname);
  const depo = { al: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, yaz: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} } };
  const dar = () => innerWidth <= 900, kok = document.documentElement;
  const yaziyor = () => !!(document.activeElement && document.activeElement.closest("form,.randevu")), gonderildi = () => !!$(".tamam");
  const gorunur = s => { const r = $(s).getBoundingClientRect(); return r.top < innerHeight * .8 && r.bottom > innerHeight * .2; };

  /* ---------- çıkış teklifi: oturumda bir kez */
  const cikis = $("#cikis"), CK = "etc_cikis", acilis = Date.now(); let acik = false;
  const uygun = () => !depo.al(CK) && !acik && !yaziyor() && !gonderildi() && !gorunur("#randevu") && !(dar() && kok.classList.contains("cerez-acik"));
  function cikisAc() { if (!uygun()) return; acik = true; depo.yaz(CK, "1"); gizle(); cikis.hidden = false; }
  function cikisKapat() { if (!acik) return; const ic = cikis.contains(document.activeElement); acik = false; cikis.hidden = true; if (ic) { const h = $("#icerik"); h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  /* masaüstü: imleç sekmelere doğru pencerenin üstünden çıkar */
  kok.addEventListener("mouseleave", e => { if (e.clientY <= 0 && !dar() && Date.now() - acilis > 4000) cikisAc(); });
  /* mobil: en az 20 saniye sonra, parmakla hızlı yukarı kaydırma. Sayfa içi bağlantıların kaydırması sayılmaz */
  let iz = [], tik = 0, dokun = 0;
  addEventListener("click", () => { tik = Date.now(); }, true); addEventListener("touchmove", () => { dokun = Date.now(); }, { passive: true });
  addEventListener("scroll", () => {
    const t = Date.now(); iz.push([t, scrollY]); iz = iz.filter(x => t - x[0] < 300); const yol = iz[0][1] - scrollY;
    if (yol > 350 && t - acilis > 20000 && t - dokun < 1200 && t - tik > 1500) cikisAc();
  }, { passive: true });
  cikis.addEventListener("click", e => { if (e.target.closest("a,button")) cikisKapat(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") cikisKapat(); });

  /* ---------- aktivite bildirimi: assets/data/aktivite.json. Örnek kayıtlar etucho.com'da gösterilmez */
  const ak = $("#aktivite"), AK = "etc_aktivite"; let zaman = 0, kayit = [], sira = 0, sure = { ilk: 7, goster: 7, ara: 20 };
  const sonra = (f, sn) => { clearTimeout(zaman); zaman = setTimeout(f, sn * 1000); };
  function gizle() { if (ak.hidden) return; ak.hidden = true; sonra(goster, sure.ara); }
  function goster() {
    if (depo.al(AK)) return;
    if (document.hidden || acik || yaziyor() || (dar() && kok.classList.contains("cerez-acik"))) return sonra(goster, 3);
    const k = kayit[sira++ % kayit.length]; $("#ak-metin").textContent = k.metin; $("#ak-alt").textContent = k.ornek ? "Örnek bildirim" : k.tarih || ""; ak.hidden = false; sonra(bitir, sure.goster);
  }
  const bitir = () => ak.matches(":hover,:focus-within") ? sonra(bitir, 2) : gizle();
  $("#ak-kapat").addEventListener("click", () => { depo.yaz(AK, "kapali"); clearTimeout(zaman); ak.hidden = true; });
  const gomulu = $("#aktivite-veri");
  if (!depo.al(AK)) (gomulu ? Promise.resolve(JSON.parse(gomulu.textContent)) : fetch("assets/data/aktivite.json").then(r => { if (!r.ok) throw r.status; return r.json(); })).then(v => {
    kayit = (v.kayitlar || []).filter(k => k.metin && (!k.ornek || !CANLI)); Object.assign(sure, v.saniye); if (kayit.length) sonra(goster, Math.max(0, sure.ilk - performance.now() / 1000));
  }).catch(e => console.error("aktivite.json okunamadı:", e));
}
