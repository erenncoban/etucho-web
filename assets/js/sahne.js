/* İzmir sahnesi. Katmanlar: gökyüzü ve körfez (WebGL) > yıldırım (2D) > Saat Kulesi görselleri > yağış (2D).
   Yağmur ve kar, .pencere içindeki [data-carp] yazılara ve [data-yuzey] kutularına gerçekten çarpar.
   Hareketi azalt tercihi açıksa tek kare çizilir, çakma ve ses olmaz. */
{
  const $ = s => document.querySelector(s), sahne = $("#sahne");
  const gok = $("#gok"), simsekC = $("#simsek"), yagisC = $("#yagis"), fon = $("#sahne-fon"), perde = $("#perde");
  const sx = simsekC.getContext("2d"), yx = yagisC.getContext("2d");
  const azalt = matchMedia("(prefers-reduced-motion:reduce)");
  const UFUK = .25768, KULE = .7223, TEPE = .872, SAAT = { y: .6145, r: .0233 }, ORAN = 16 / 9;
  const kis = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), kar_ = (a, b, t) => a + (b - a) * t, rast = (a, b) => a + Math.random() * (b - a);
  let hareket = !azalt.matches;
  try { const h = localStorage.getItem("etc_hareket"); if (h) hareket = h === "1"; } catch (e) {}

  /* ---------- yerleşim: S = sahne görselinin ekrandaki yeri */
  let VW = 1, VH = 1, DPR = 1, kalite = 1, yavas = 0; const S = { x: 0, b: 0, w: 1, h: 1 };
  const X = u => S.x + u * S.w, Y = v => VH - (S.b + v * S.h);
  function yerles() {
    VW = sahne.clientWidth; VH = sahne.clientHeight; DPR = Math.min(2, devicePixelRatio || 1);
    const a = VW / VH, k = kis((a - .6) / .9);
    S.h = Math.max(VH * kar_(.5, 1, k), VW / ORAN); S.w = S.h * ORAN;
    S.b = -kis(.9 * S.h - .9 * VH, 0, .11 * S.h);
    S.x = kis(VW * kar_(.66, .7223, k) - KULE * S.w, VW - S.w, 0);
    Object.assign(fon.style, { left: S.x + "px", bottom: S.b + "px", width: S.w + "px", height: S.h + "px" });
    for (const c of [simsekC, yagisC]) { c.width = VW * DPR; c.height = VH * DPR; c.getContext("2d").setTransform(DPR, 0, 0, DPR, 0, 0); }
    const q = Math.min(.75, 1000 / VW) * kalite; gok.width = Math.max(2, VW * q | 0); gok.height = Math.max(2, VH * q | 0);
    yuzeyler();
  }

  /* ---------- renkler: [gündüz, gece] */
  const H = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const P = {
    acik:    { zen: ["#6FA6E8", "#0F0C2A"], ufk: ["#DCEBFA", "#3B2F78"], ac: ["#FFFFFF", "#4A4288"], ko: ["#B9CDE8", "#1D1746"], dnz: ["#3E7FB4", "#14113A"], ort: .12, pus: .1 },
    parcali: { zen: ["#7FA9E0", "#110D30"], ufk: ["#E4ECF8", "#3D3276"], ac: ["#FFFFFF", "#564D96"], ko: ["#A3B4D2", "#1B1642"], dnz: ["#4A7FAE", "#151238"], ort: .45, pus: .15 },
    bulutlu: { zen: ["#A9B2CC", "#17122F"], ufk: ["#DCDFEC", "#41386F"], ac: ["#EEF0F7", "#4B427F"], ko: ["#8D95B3", "#191434"], dnz: ["#7E8BA8", "#171333"], ort: .85, pus: .3 },
    sis:     { zen: ["#C3C7D6", "#211B3C"], ufk: ["#E3E5EC", "#4A4272"], ac: ["#E9EBF1", "#494170"], ko: ["#B5BACB", "#29224A"], dnz: ["#A9B0C2", "#201B3C"], ort: .7, pus: .95 },
    yagmur:  { zen: ["#4C4F78", "#120E29"], ufk: ["#9C9DC0", "#37325C"], ac: ["#9A9AC0", "#3C3766"], ko: ["#35365A", "#120E2A"], dnz: ["#50567D", "#120F2D"], ort: .96, pus: .5 },
    firtina: { zen: ["#2F2C55", "#0D0922"], ufk: ["#7A74A6", "#35305E"], ac: ["#7B74AE", "#413B76"], ko: ["#1F1C40", "#0C0820"], dnz: ["#363660", "#0F0B28"], ort: 1, pus: .45 },
    kar:     { zen: ["#B7C2DC", "#1E1A44"], ufk: ["#E9EDF7", "#5A5192"], ac: ["#F4F6FC", "#625A9C"], ko: ["#9EA9C6", "#26214E"], dnz: ["#8C9BBB", "#201C46"], ort: .92, pus: .6 }
  };
  const ALAN = ["zen", "ufk", "ac", "ko", "dnz"];
  const hedefUret = d => { const p = P[d.tur], o = { ort: p.ort, pus: p.pus, gun: d.gunduz, yagis: ["yagmur", "firtina"].includes(d.tur) ? d.guc : 0, kar: d.tur === "kar" ? d.guc : 0 }; ALAN.forEach(a => { const g = H(p[a][0]), n = H(p[a][1]); o[a] = g.map((v, i) => kar_(n[i], v, d.gunduz)); }); return o; };
  let hava = null, hedef = null, su = null;

  /* ---------- gökyüzü + körfez gölgelendiricisi */
  const FS = `precision highp float;uniform vec2 R,Spos,Sdim;uniform float T,ort,pus,gun,yel,cak,sulu;uniform vec3 zen,ufk,ac,ko,dnz;uniform vec2 cakP;uniform vec2 gok_;
  float h1(float n){return fract(sin(n)*43758.5453);}float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
  float fb(vec2 p){float a=.5,s=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){s+=a*no(p);p=m*p;a*=.5;}return s;}
  void main(){vec2 px=gl_FragCoord.xy/R;vec2 p=(px*gok_-Spos)/Sdim.y;float hy=${UFUK};float d=p.y-hy;vec3 c;
  float night=1.-gun;
  if(d>0.){float g=pow(clamp(d/.8,0.,1.),.6);c=mix(ufk,zen,g);
    float st=step(.9975,h2(floor(p*260.)))*night*(1.-ort)*smoothstep(.1,.4,d);c+=st*(.5+.5*sin(T*2.+p.x*90.))*.8;
    vec2 gp=vec2(.42,.80);float gd=length((p-gp));
    c+=(1.-ort)*gun*(vec3(1.,.9,.72)*(.9*exp(-gd*gd*900.)+.28*exp(-gd*3.2)));
    c+=(1.-ort)*night*(vec3(.86,.86,1.)*(smoothstep(.032,.029,gd)*.8*(.75+.25*no(p*60.))+.16*exp(-gd*7.)));
    vec2 q=vec2((p.x-1.2)/(d+.24),1.15/(d+.24));q.x+=T*(.008+yel*.03);q.y+=T*.004;q*=1.25;
    float n=fb(q+.35*fb(q*1.7+T*.01));float e=fb(q+vec2(.22,-.18)+.35*fb(q*1.7+T*.01));
    float k=1.-ort*.92;float w=smoothstep(k,k+.34,n+.12);float l=clamp((n-e)*2.6+.5,0.,1.);
    vec3 cl=mix(ko,ac,l*.75+.25*(1.-n));cl=mix(cl,ufk,exp(-d*9.)*.75);
    float cd=length((p-cakP)*vec2(1.,1.25));cl+=vec3(.78,.74,1.)*cak*(.95*exp(-cd*2.6)+.16)*(.35+l);c+=vec3(.5,.46,.8)*cak*.22*exp(-cd*2.2);
    c=mix(c,cl,w);c=mix(c,ufk,pus*exp(-d*5.)*.7);
    float a1=hy+.028+.075*fb(vec2(p.x*1.5+3.,1.))+.012*no(vec2(p.x*9.,2.));float a2=hy+.008+.05*fb(vec2(p.x*2.6+11.,4.))+.006*no(vec2(p.x*22.,2.));
    vec3 dag=mix(ko*.8,dnz,.35);
    c=mix(c,mix(dag,ufk,.5+pus*.35),smoothstep(.002,-.002,p.y-a1));c=mix(c,mix(dag*.85,ufk,.22+pus*.4),smoothstep(.0015,-.0015,p.y-a2));
    vec2 lc=vec2(p.x*230.,(p.y-hy)*210.);vec2 li=floor(lc),lf=fract(lc)-.5;float yk=exp(-(p.y-hy)*62.);float on=step(1.-.5*yk,h2(li+3.))*step(p.y,a2-.002);
    c+=on*smoothstep(.45,.05,length(lf))*mix(vec3(1.,.68,.36),vec3(.95,.9,1.),step(.72,h2(li)))*night*(.95-.6*pus)*(.75+.25*sin(T*1.3+h2(li)*40.));
  }else{float t=clamp(-d/.095,0.,1.);c=mix(mix(ufk,dnz,.35),dnz,pow(t,.55));
    float z=1./(-d+.006);float wv=fb(vec2(p.x*z*.5,z*1.7-T*.35))-.5;c+=wv*mix(.06,.16,t)*mix(vec3(.55,.5,.9),vec3(1.),gun);
    float col=floor(p.x*150.);float lr=step(.45,h1(col+5.))*h1(col+1.);float rp=.5+.5*sin(z*2.6+T*1.6+h1(col)*20.);
    c+=night*lr*rp*exp(-t*3.2)*mix(vec3(1.,.62,.3),vec3(.8,.8,1.),step(.75,h1(col+9.)))*(.42-.2*pus)*smoothstep(.5,.1,abs(fract(p.x*150.)-.5));
    c+=(1.-ort)*gun*.5*exp(-pow((p.x-.42)*4.,2.))*step(.62,no(vec2(p.x*140.,z*3.-T)));
    c+=vec3(.66,.6,1.)*cak*.4*(.4+wv+exp(-abs(p.x-cakP.x)*3.));c=mix(c,ufk,pus*.35);}
  c+=(h2(gl_FragCoord.xy+fract(T))-.5)*.014;gl_FragColor=vec4(c,1.);}`;
  let gl = null, U = {};
  function glKur() {
    gl = gok.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power", preserveDrawingBuffer: false }); if (!gl) return;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}")); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { gl = null; return; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, "a"); gl.vertexAttribPointer(gl.getAttribLocation(pr, "a"), 2, gl.FLOAT, false, 0, 0);
    ["R", "Spos", "Sdim", "T", "ort", "pus", "gun", "yel", "cak", "sulu", "zen", "ufk", "ac", "ko", "dnz", "cakP", "gok_"].forEach(n => U[n] = gl.getUniformLocation(pr, n));
  }
  gok.addEventListener("webglcontextlost", e => { e.preventDefault(); gl = null; });
  gok.addEventListener("webglcontextrestored", glKur);
  function gokCiz(t) {
    if (!gl) { const r = v => `rgb(${v.map(x => x * 255 | 0)})`; sahne.style.background = `linear-gradient(${r(su.zen)},${r(su.ufk)} 74%,${r(su.dnz)} 75%)`; return; }
    gl.viewport(0, 0, gok.width, gok.height); gl.uniform2f(U.R, gok.width, gok.height); gl.uniform2f(U.gok_, VW, VH); gl.uniform2f(U.Spos, S.x, S.b); gl.uniform2f(U.Sdim, S.w, S.h);
    gl.uniform1f(U.T, t); gl.uniform1f(U.yel, kis((hava.ruzgar || 8) / 50)); gl.uniform1f(U.cak, cak.v); gl.uniform2f(U.cakP, cak.x, cak.y);
    for (const a of ["ort", "pus", "gun"]) gl.uniform1f(U[a], su[a]); for (const a of ALAN) gl.uniform3fv(U[a], su[a]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ---------- kule görselleri */
  const KOK = sahne.dataset.kok || "assets/img/sahne/", img = {};
  function katman(ad) {
    if (img[ad]) return img[ad];
    const i = new Image(); i.alt = ""; i.decoding = "async"; i.dataset.k = ad; i.src = KOK + ad + ".webp"; i.style.opacity = 0; fon.append(i); return (img[ad] = i);
  }
  function fonSec() {
    const g = hava.gunduz, tur = hava.tur, kr = tur === "kar";
    const gd = kr ? "kar" : ["acik", "parcali"].includes(tur) ? "gunes" : "bulutlu", gc = kr ? "kargece" : "gece";
    const ac = { [gc]: g < 1 ? 1 : 0, [gd]: g };
    Object.keys(ac).forEach(k => { if (ac[k] > 0) katman(k); });
    Object.keys(img).forEach(k => { if (k !== "simsek") img[k].style.opacity = ac[k] || 0; });
    if (img[gd]) { img[gd].style.zIndex = 2; img[gd].style.filter = tur === "firtina" ? "brightness(.58) sepia(.28) hue-rotate(208deg) saturate(1.25)" : tur === "yagmur" ? "brightness(.74) sepia(.25) hue-rotate(205deg) saturate(1.2)" : tur === "sis" ? "contrast(.7) brightness(1.12)" : ""; }
    if (img[gc]) img[gc].style.zIndex = 1;
    if (tur === "firtina") katman("simsek").style.zIndex = 3; else if (img.simsek) img.simsek.style.opacity = 0;
  }

  /* ---------- yıldırım */
  const cak = { v: 0, x: 1.28, y: .8, t0: -9, vur: 0, son: null, sonraki: 1.4 };
  function dal(x0, y0, x1, y1, ek, dep, out, w) {
    let p = [[x0, y0], [x1, y1]];
    for (let s = Math.hypot(x1 - x0, y1 - y0) * ek; s > 2.5; s *= .54) { const q = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, o = rast(-s, s); q.push([(a[0] + b[0]) / 2 - dy / L * o, (a[1] + b[1]) / 2 + dx / L * o], b); } p = q; }
    out.push({ p, w });
    if (dep > 0) { const n = dep > 1 ? 7 : 2; for (let i = 0; i < n; i++) { const k = p[(rast(.12, .82) * p.length) | 0], L = rast(.1, .32) * Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0) + rast(-.95, .95); dal(k[0], k[1], k[0] + Math.cos(a) * L, k[1] + Math.sin(a) * L, .17, dep - 1, out, w * .45); } }
  }
  function carp_(t) {
    const kule = Math.random() < .5 || !cak.son, tx = kule ? X(KULE) : X(rast(.05, .55)), ty = kule ? Y(TEPE + .012) : Y(UFUK + .004);
    const bx = kule ? kis(tx - rast(.16, .34) * Math.max(VW, 700), 10, VW) : kis(tx + rast(-.14, .2) * VW, 20, VW - 20), out = []; dal(bx, -20, tx, ty, .15, 2, out, kule ? 3.8 : 2.8);
    cak.son = out; cak.t0 = t; cak.x = (bx - S.x) / S.h; cak.y = (VH * .9 - S.b) / S.h; cak.yakin = kule; cak.sonraki = t + rast(6.5, 13);
    gurle(kule ? .35 : 1.5, kule ? 1 : .55);
  }
  function cakZaman(t) {
    /* En çok iki çakma, aralarında 0,45 sn: saniyede üç çakma sınırının altında kalır. */
    const d = t - cak.t0, k = cak.yakin ? 1 : .6; cak.v = d < 0 ? 0 : k * (Math.exp(-d / .13) + (d > .45 ? .6 * Math.exp(-(d - .45) / .24) : 0));
    if (cak.v < .004) cak.v = 0;
    sx.clearRect(0, 0, VW, VH);
    const iz = d < 0 ? 0 : Math.max(Math.exp(-Math.pow(d / .34, 2)), d > .45 ? .75 * Math.exp(-(d - .45) / .2) : 0);
    if (cak.son && iz > .02) {
      const a = kis(iz * 1.15); sx.lineCap = sx.lineJoin = "round";
      for (const [mw, r, al] of [[9, "146,124,255", .13], [3.6, "190,178,255", .4], [1, "255,255,255", 1]]) for (const b of cak.son) { sx.beginPath(); b.p.forEach((q, i) => i ? sx.lineTo(q[0], q[1]) : sx.moveTo(q[0], q[1])); sx.lineWidth = Math.max(.6, b.w * mw); sx.strokeStyle = `rgba(${r},${al * a * (b.w > 1.5 ? 1 : .7)})`; sx.stroke(); }
    }
    if (img.simsek) img.simsek.style.opacity = kis(cak.v * .95, 0, .95);
    perde.style.opacity = kis(cak.v * .14, 0, .14);
  }

  /* ---------- çarpma yüzeyleri (sayfa koordinatında) */
  let yazilar = [], kutular = [], pencereler = [];
  function yuzeyler() {
    const sy = scrollY; yazilar = []; kutular = [];
    pencereler = [...document.querySelectorAll(".pencere")].map(e => { const r = e.getBoundingClientRect(); return { ust: r.top + sy, alt: r.bottom + sy }; });
    pencereler.slice(0, 1).forEach(p => kutular.push({ x0: 0, x1: VW, y: p.alt, kar: new Float32Array(Math.ceil(VW / 2) + 1), cok: 12 }));
    document.querySelectorAll(".pencere [data-yuzey]").forEach(e => { const r = e.getBoundingClientRect(); if (!r.width) return; const rad = Math.min(r.height / 2, parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0) * .6; kutular.push({ x0: r.left + rad, x1: r.right - rad, y: r.top + sy, kar: new Float32Array(Math.ceil((r.width - 2 * rad) / 2) + 1), cok: 7 }); });
    document.querySelectorAll(".pencere [data-carp]").forEach(el => {
      const r = el.getBoundingClientRect(); if (!r.width) return;
      const c = document.createElement("canvas"), w = c.width = Math.ceil(r.width) + 4, h = c.height = Math.ceil(r.height) + 20, x = c.getContext("2d", { willReadFrequently: true }), cs = getComputedStyle(el);
      x.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; if ("letterSpacing" in x) x.letterSpacing = cs.letterSpacing; x.textBaseline = "alphabetic";
      const fm = x.measureText("H"), asc = fm.fontBoundingBoxAscent ?? parseFloat(cs.fontSize) * .95, des = fm.fontBoundingBoxDescent ?? parseFloat(cs.fontSize) * .25;
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), rg = document.createRange();
      for (let n; (n = tw.nextNode());) for (const m of n.data.matchAll(/\S+/g)) { rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); const b = rg.getClientRects()[0]; if (b) x.fillText(m[0], b.left - r.left, b.top - r.top + (b.height - (asc + des)) / 2 + asc + 10); }
      const px = x.getImageData(0, 0, w, h).data, ust = new Float32Array(w).fill(-1);
      for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (px[(j * w + i) * 4 + 3] > 120) { ust[i] = j; break; }
      yazilar.push({ x: r.left, y: r.top + sy - 10, w, ust, kar: new Float32Array(w), cok: Math.min(9, parseFloat(cs.fontSize) * .11) });
    });
    if (hava && hava.tur === "kar") onKar();
  }
  const onKar = () => [...yazilar, ...kutular].forEach(o => { for (let i = 0; i < o.kar.length; i++) o.kar[i] = Math.max(o.kar[i], o.cok * (.55 + .2 * Math.sin(i * .11) + .1 * Math.sin(i * .37))); });
  function carpma(x, y0, y1, sy) {
    for (const o of yazilar) { const i = (x - o.x) | 0; if (i < 0 || i >= o.w || o.ust[i] < 0) continue; const y = o.y - sy + o.ust[i] - o.kar[i]; if (y0 <= y && y1 >= y) return { o, i, y }; }
    for (const o of kutular) { if (x < o.x0 || x > o.x1) continue; const i = ((x - o.x0) / 2) | 0, y = o.y - sy - o.kar[i]; if (y0 <= y && y1 >= y) return { o, i, y }; }
    return null;
  }

  /* ---------- yağış */
  const DAM = [], SIC = [], HAL = [], KAR = [];
  const yeniDamla = o => { const z = Math.random(); o.z = z; o.x = rast(-.25, 1.1) * VW; o.y = rast(-VH * .3, 0); o.h = kar_(900, 1750, z); o.L = kar_(11, 30, z); o.gec = z < .45 || Math.random() < .3; o.yer = Y(kar_(.15, .01, Math.random())); return o; };
  const yeniTane = o => { const z = Math.random(); o.z = z; o.x = rast(-.1, 1.1) * VW; o.y = rast(-40, 0); o.r = kar_(.8, 3.3, z * z); o.h = kar_(26, 78, z); o.f = rast(0, 6.3); o.gec = z < .35 || Math.random() < .3; o.yer = Y(kar_(.16, 0, Math.random())); return o; };
  function yagis(dt, t, sy) {
    yx.clearRect(0, 0, VW, VH);
    const alan = kis(VW * VH / 1.3e6, .35, 1.4), nD = Math.round(su.yagis * 430 * alan), nK = Math.round(su.kar * 330 * alan);
    while (DAM.length < nD) { const d = yeniDamla({}); d.y = rast(-VH * .3, VH); DAM.push(d); } if (DAM.length > nD) DAM.length = nD;
    while (KAR.length < nK) { const d = yeniTane({}); d.y = rast(0, VH); KAR.push(d); } if (KAR.length > nK) KAR.length = nK;
    const gor = pencereler.filter(p => p.alt - sy > 0 && p.ust - sy < VH), altlar = gor.length ? Math.max(...gor.map(p => p.alt - sy)) : 0;
    const yel = kis((hava.ruzgar || 8) / 60, 0, .75) * (Math.sin((hava.yon || 200) * Math.PI / 180) > 0 ? -1 : 1), eg = yel * .42 + .03;
    if (nD) {
      const kat = [[], [], []];
      for (const d of DAM) {
        const y0 = d.y, dy = d.h * dt; d.y += dy; d.x += dy * eg;
        let c = !d.gec && dt ? carpma(d.x, y0, d.y, sy) : null;
        if (c) { const n = 2 + (Math.random() * 2 | 0); for (let i = 0; i < n && SIC.length < 260; i++) SIC.push({ x: d.x, y: c.y - 1, vx: rast(-70, 70) + eg * 60, vy: rast(-150, -50), o: rast(.16, .3), r: rast(.7, 1.5) }); yeniDamla(d); continue; }
        if (d.y > d.yer) { if (d.yer < altlar && HAL.length < 90) HAL.push({ x: d.x, y: d.yer, o: 0, b: kar_(5, 15, (d.yer - Y(.15)) / (S.h * .15)) }); yeniDamla(d); continue; }
        kat[d.z < .4 ? 0 : d.z < .8 ? 1 : 2].push(d);
      }
      const acik = su.gun > .5 ? "226,230,255" : "190,186,240";
      kat.forEach((k, i) => { yx.beginPath(); for (const d of k) { yx.moveTo(d.x, d.y); yx.lineTo(d.x - d.L * eg, d.y - d.L); } yx.strokeStyle = `rgba(${acik},${[.16, .27, .42][i] + cak.v * .3})`; yx.lineWidth = [.8, 1.1, 1.5][i]; yx.stroke(); });
    }
    yx.fillStyle = `rgba(226,226,255,${su.gun > .5 ? .8 : .7})`;
    for (let i = SIC.length; i--;) { const p = SIC[i]; p.o -= dt; if (p.o < 0) { SIC.splice(i, 1); continue; } p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; yx.fillRect(p.x, p.y, p.r, p.r); }
    yx.lineWidth = 1;
    for (let i = HAL.length; i--;) { const p = HAL[i]; p.o += dt * 2.6; if (p.o > 1) { HAL.splice(i, 1); continue; } yx.strokeStyle = `rgba(214,210,255,${.42 * (1 - p.o)})`; yx.beginPath(); yx.ellipse(p.x, p.y, p.b * p.o + 1, (p.b * p.o + 1) * .27, 0, 0, 6.3); yx.stroke(); }
    if (nK) {
      yx.fillStyle = su.gun > .5 ? "rgba(255,255,255,.95)" : "rgba(236,234,255,.9)"; yx.beginPath();
      for (const d of KAR) {
        const y0 = d.y; d.y += d.h * dt; d.x += (Math.sin(t * .9 + d.f) * 14 + yel * 70 * (.4 + d.z)) * dt;
        const c = !d.gec && dt ? carpma(d.x, y0, d.y, sy) : null;
        if (c) { for (let k = -4; k <= 4; k++) { const j = c.i + k; if (j >= 0 && j < c.o.kar.length && c.o.kar[j] < c.o.cok) c.o.kar[j] += .34 * (1 - Math.abs(k) / 5); } yeniTane(d); continue; }
        if (d.y > d.yer) { yeniTane(d); continue; }
        yx.moveTo(d.x + d.r, d.y); yx.arc(d.x, d.y, d.r, 0, 6.3);
      }
      yx.fill();
    } else if (dt) for (const o of [...yazilar, ...kutular]) for (let i = 0; i < o.kar.length; i++) if (o.kar[i] > 0) o.kar[i] = Math.max(0, o.kar[i] - dt * 2.4);
    birikinti(sy);
  }
  function birikinti(sy) {
    yx.fillStyle = su.gun > .5 ? "#fff" : "#E6E4FA";
    const serit = (n, px, yAt, k) => { let a = -1; for (let i = 0; i <= n; i++) { const y = i < n ? yAt(i) : -1, kop = y < 0 || (a >= 0 && Math.abs(y - yAt(i - 1)) > 3.2); if (a >= 0 && kop) { ciz(a, i - 1, px, yAt, k); a = -1; } if (a < 0 && y >= 0) a = i; } };
    const ciz = (a, b, px, yAt, k) => { if (b - a < 2) return; let var_ = 0; yx.beginPath(); yx.moveTo(px(a), yAt(a) + 1.5); for (let i = a; i <= b; i++) { const u = Math.min(i - a, b - i) * (px(1) - px(0)), f = Math.sqrt(kis(u / 7)), v = k[i] * f * kis((b - a) * (px(1) - px(0)) / 22, .25); var_ = Math.max(var_, v); yx.lineTo(px(i), yAt(i) - v); } for (let i = b; i >= a; i--) yx.lineTo(px(i), yAt(i) + 1.5); if (var_ > .3) yx.fill(); };
    for (const o of yazilar) { if (o.y - sy > VH || o.y - sy < -900) continue; serit(o.w, i => o.x + i, i => o.ust[i] < 0 ? -1 : Math.max(0, o.y - sy + o.ust[i]), o.kar); }
    for (const o of kutular) { const y = o.y - sy; if (y < 0 || y > VH + 20) continue; serit(o.kar.length, i => o.x0 + i * 2, () => y, o.kar); }
  }

  /* ---------- Saat Kulesi'nin saati: İzmir saati */
  const ak = $("#akrep"), ye = $("#yelkovan");
  function saat() { const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date()).split(":").map(Number); ak.setAttribute("transform", `rotate(${h % 12 * 30 + m / 2})`); ye.setAttribute("transform", `rotate(${m * 6})`); }
  saat(); setInterval(saat, 15e3);

  /* ---------- ses (yalnızca ziyaretçi açarsa) */
  let ac = null, ana = null, yagmurG = null, sesAcik = false, gurultu = null;
  function sesKur() {
    ac = new (window.AudioContext || window.webkitAudioContext)(); ana = ac.createGain(); ana.gain.value = 0; ana.connect(ac.destination);
    gurultu = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate); const d = gurultu.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = (b + .03 * w) / 1.03; d[i] = w * .35 + b * 2.2; }
    const s = ac.createBufferSource(); s.buffer = gurultu; s.loop = true; const hp = ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 500; const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 7200;
    yagmurG = ac.createGain(); yagmurG.gain.value = 0; s.connect(hp).connect(lp).connect(yagmurG).connect(ana); s.start();
  }
  function gurle(gec, guc) {
    if (!ac || !sesAcik) return; const t = ac.currentTime + gec, s = ac.createBufferSource(); s.buffer = gurultu; s.loop = true; s.playbackRate.value = .5;
    const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = "lowpass"; f.frequency.setValueAtTime(guc > .8 ? 1500 : 420, t); f.frequency.exponentialRampToValueAtTime(70, t + 3.6);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.5 * guc, t + (guc > .8 ? .03 : .35)); let z = t + .25; while (z < t + 3) { g.gain.linearRampToValueAtTime(rast(.35, 1.2) * guc * (1 - (z - t) / 4), z); z += rast(.12, .38); } g.gain.linearRampToValueAtTime(0, t + 5);
    s.connect(f).connect(g).connect(ana); s.start(t, rast(0, 3)); s.stop(t + 5.2);
  }
  const sesAyar = () => { if (!ac) return; const t = ac.currentTime; ana.gain.setTargetAtTime(sesAcik && !document.hidden ? .5 : 0, t, .25); yagmurG.gain.setTargetAtTime(hedef ? hedef.yagis * .32 : 0, t, .8); };

  /* ---------- döngü */
  let son = 0, T0 = 0, raf = 0, gorunur = true;
  function kare(ms) {
    raf = 0; if (!su) return; const t = ms / 1e3, dt = Math.min(.05, son ? t - son : .016); son = t; T0 += dt;
    const k = 1 - Math.exp(-dt * 1.9); for (const a of ALAN) for (let i = 0; i < 3; i++) su[a][i] += (hedef[a][i] - su[a][i]) * k; for (const a of ["ort", "pus", "gun", "yagis", "kar"]) su[a] += (hedef[a] - su[a]) * k;
    const sy = scrollY; gorunur = pencereler.some(p => p.alt - sy > 0 && p.ust - sy < VH);
    if (hava.tur === "firtina") { if (T0 > cak.sonraki) carp_(T0); }
    if (gorunur || cak.v > 0 || T0 - cak.t0 < 2) cakZaman(T0);
    if (gorunur) { gokCiz(T0); yagis(dt, T0, sy); }
    /* Zayıf cihazda gökyüzünün çözünürlüğü düşürülür; yazı ve yağış keskin kalır. */
    if (gorunur && gl) { yavas = dt > .03 ? yavas + 1 : Math.max(0, yavas - 1); if (yavas > 45 && kalite > .36) { kalite *= .7; yavas = 0; const q = Math.min(.75, 1000 / VW) * kalite; gok.width = Math.max(2, VW * q | 0); gok.height = Math.max(2, VH * q | 0); } }
    dongu();
  }
  function dongu() { if (hareket && !document.hidden && !raf) raf = requestAnimationFrame(kare); }
  function durgun() {
    if (!su) return; cancelAnimationFrame(raf); raf = 0; su = JSON.parse(JSON.stringify(hedef)); cak.v = 0; cak.son = null; cakZaman(T0 || 3);
    gokCiz(T0 || 3); SIC.length = HAL.length = 0; yagis(0, T0, scrollY);
  }
  const guncelle = () => hareket ? (son = 0, dongu()) : durgun();
  document.addEventListener("visibilitychange", () => { son = 0; sesAyar(); dongu(); });
  addEventListener("scroll", () => { if (!hareket) requestAnimationFrame(() => yagis(0, T0, scrollY)); }, { passive: true });
  let bz; const boyut = () => { clearTimeout(bz); bz = setTimeout(() => { if (sahne.clientWidth !== VW || sahne.clientHeight !== VH) yerles(); else yuzeyler(); guncelle(); }, 120); };
  addEventListener("resize", boyut); new ResizeObserver(boyut).observe(document.querySelector("main"));
  azalt.addEventListener("change", () => { hareket = !azalt.matches; guncelle(); document.dispatchEvent(new Event("sahne-ayar")); });

  function havaGeldi(d) {
    const ayni = hava && hava.tur === d.tur; hava = d; hedef = hedefUret(d); if (!su) su = JSON.parse(JSON.stringify(hedef));
    fonSec(); sesAyar(); if (d.tur === "kar" && !ayni) onKar(); if (d.tur === "firtina" && !ayni) cak.sonraki = T0 + 1.1;
    if (d.tur !== "firtina") { cak.t0 = -9; cak.son = null; }
    guncelle();
  }
  glKur(); hava = null; yerles();
  document.addEventListener("hava", e => havaGeldi(e.detail)); if (window.EtuchoHava && EtuchoHava.simdi) havaGeldi(EtuchoHava.simdi);
  document.fonts && document.fonts.ready.then(() => { yuzeyler(); guncelle(); });

  window.EtuchoSahne = {
    get hareket() { return hareket; }, get ses() { return sesAcik; },
    hareketAyar(v) { hareket = v; try { localStorage.setItem("etc_hareket", v ? "1" : "0"); } catch (e) {} guncelle(); },
    sesAyar(v) { sesAcik = v; if (v && !ac) { try { sesKur(); } catch (e) { sesAcik = false; return false; } } if (ac) { ac.resume(); sesAyar(); if (v && hava.tur === "firtina") gurle(.1, .7); } return sesAcik; },
    yildirim() { if (hareket) carp_(T0); }
  };
}
