
/* ============================================================
   OPTIEK — laser, straalverdeler, spiegel, HRTS, schietschijf
   Stap 1: onderdelen + stralen. De stralen worden opnieuw berekend
   zodra er een optisch onderdeel verschuift, draait of verandert.
   Afspraken (lokaal, net als de rest van de werkruimte):
   - de laser straalt langs zijn lokale +X-as;
   - het midden van elk optisch vlak ligt op hoogte h boven de voet;
   - hoek = de hoek tussen de inkomende richting (+X lokaal) en de
     weerkaatste straal, positief = naar +Y lokaal (links), negatief = rechts.
   ============================================================ */
const OPTIEK = ["laser", "verdeler", "spiegel", "hrts", "schijf"];
function isOptiek(o){ return !!o && OPTIEK.includes(o.soort); }
Object.assign(SOORTEN, {
  laser:    {icoon: "🔴", titel: "Laserstraler",            rol: "optiek"},
  verdeler: {icoon: "◈",  titel: "Straalverdeler",          rol: "optiek"},
  spiegel:  {icoon: "🪞", titel: "Spiegel",                 rol: "optiek"},
  hrts:     {icoon: "🛡", titel: "HRTS (gedempte spiegel)", rol: "optiek"},
  schijf:   {icoon: "🎯", titel: "Schietschijf",            rol: "optiek"},
});
Object.assign(STANDAARD, {
  laser:    {b: 200, d: 50, h: 150},
  verdeler: {b: 50, d: 50, h: 150},
  spiegel:  {b: 50, d: 50, h: 150},
  hrts:     {b: 400, d: 400, h: 500},
  schijf:   {b: 120, d: 20, h: 150},
});
/* eigen velden per soort, met standaardwaarden */
const OPT_VELDEN = {
  laser:    {aan: true, golflengte: 1064, coherentie: 200, terugApart: true, terugVerschuif: 12, straalDik: 3, isoAan: false, isoF: 1.5, isoQ: 5},
  verdeler: {optHoek: 90, verhouding: 50, isoAan: false, isoF: 1.5, isoQ: 5},
  spiegel:  {optHoek: 180, fijnNm: 0, isoAan: false, isoF: 1.5, isoQ: 5},
  hrts:     {optHoek: 180, spiegelD: 60, fijnNm: 0, hrtsModel: "echt", hrtsVerberg: [], passief: true, f1: 1.0, f2: 1.8, f3: 3.0, qPassief: 30, actief: true, versterking: 10},
  schijf:   {lens: true, lensAfstand: 250, bundelD: 30, veld: 40, uitVia: [], isoAan: false, isoF: 1.5, isoQ: 5},
};
function optiekStandaard(o){
  const v = OPT_VELDEN[o.soort]; if(!v) return;
  Object.entries(v).forEach(([k, w]) => { if(o[k] === undefined) o[k] = w; });
}
function optiekKopieer(van, naar){
  Object.keys(OPT_VELDEN[van.soort] || {}).forEach(k => { naar[k] = van[k]; });
  bouwMesh(naar); plaats(naar);
}
const optKlem = (w, a, b) => Math.min(b, Math.max(a, w));

/* normaal van het optische vlak (lokaal), zo dat een straal langs +X weerkaatst onder 'hoek' */
function optiekNormaal(hoek){
  const t = (+hoek || 0)*D2R;
  const r = new THREE.Vector3(Math.cos(t), 0, -Math.sin(t)), d = new THREE.Vector3(1, 0, 0);
  const n = r.sub(d);
  return n.lengthSq() < 1e-9 ? new THREE.Vector3(-1, 0, 0) : n.normalize();
}

/* ---------------- 3D-vormen ---------------- */
function optPaal(o, hoogte){
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, Math.max(0.002, hoogte/1000), 16), mat("#9aa3b2", {metalness: 0.7, roughness: 0.35}));
  p.position.y = hoogte/2000; o.groep.add(p);
  const voet = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.008, 24), mat("#3a4350", {metalness: 0.5}));
  voet.position.y = 0.004; o.groep.add(voet);
}
/* schijfvormig optisch element (spiegel of verdeler) met zijn as langs de normaal */
function optSchijf(o, diam, kleur, extra, hoogte){
  const n = optiekNormaal(o.optHoek);
  const g = new THREE.Group(); g.position.y = (hoogte !== undefined ? hoogte : o.h)/1000;
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(diam/2000, diam/2000, 0.006, 40), mat(kleur, extra));
  g.add(s);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(diam/2000 + 0.003, 0.003, 8, 40), mat("#2f3742", {metalness: 0.5}));
  ring.rotation.x = Math.PI/2; g.add(ring);
  /* klein pijltje op de voorkant: welke kant kaatst */
  const pijl = new THREE.Mesh(new THREE.ConeGeometry(0.004, 0.012, 8), new THREE.MeshBasicMaterial({color: 0xE6007E}));
  pijl.position.y = 0.01; pijl.userData.geenBbox = true; g.add(pijl);
  o.groep.add(g);
  return g;
}
function bouwOptiek(o){
  optiekStandaard(o);
  const h = o.h;
  if(o.soort === "laser"){
    optPaal(o, h - 22);
    const huis = new THREE.Mesh(new THREE.BoxGeometry(o.b/1000, 0.044, o.d/1000), mat("#1A2B5F", {metalness: 0.3, roughness: 0.5}));
    huis.position.y = h/1000; rand(huis, 0x0b1430); o.groep.add(huis);
    const kop = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 24), mat("#2f3742", {metalness: 0.6}));
    kop.rotation.z = Math.PI/2; kop.position.set(o.b/2000 + 0.01, h/1000, 0); o.groep.add(kop);
    const led = new THREE.Mesh(new THREE.CircleGeometry(0.006, 20), new THREE.MeshBasicMaterial({color: o.aan ? 0xff2a2a : 0x552222}));
    led.rotation.y = Math.PI/2; led.position.set(o.b/2000 + 0.0205, h/1000, 0); led.userData.geenBbox = true; o.groep.add(led);
    o.vis.led = led;
    return h + 30;
  }
  if(o.soort === "verdeler"){
    optPaal(o, h - 20);
    const g = optSchijf(o, Math.max(10, o.b), "#9fd0ff", {transparent: true, opacity: 0.55, metalness: 0.1, roughness: 0.1});
    const kader = new THREE.Mesh(new THREE.BoxGeometry(Math.max(10, o.b)/1000*0.9, 0.007, Math.max(10, o.b)/1000*0.9), mat("#cfe3ff", {transparent: true, opacity: 0.35}));
    g.add(kader);
    return h + o.b/2 + 10;
  }
  if(o.soort === "spiegel"){
    optPaal(o, h - 20);
    optSchijf(o, Math.max(10, o.b), "#e8edf3", {metalness: 0.95, roughness: 0.08});
    return h + o.b/2 + 10;
  }
  if(o.soort === "hrts" && hrtsEcht(o) && bouwHrtsEcht(o)) return 590;
  if(o.soort === "hrts"){
    /* HRTS: grondplaat, passieve trap (veren), tussenplaat, actieve trap (actuatoren), bovenplaat met spiegel */
    const B = o.b/1000, D = o.d/1000, H = h/1000;
    const grond = new THREE.Mesh(new THREE.BoxGeometry(B, 0.02, D), mat("#5b6572", {metalness: 0.4})); grond.position.y = 0.01; o.groep.add(grond);
    const tussenY = H*0.42, bovenY = H - 0.075;
    const tussen = new THREE.Mesh(new THREE.BoxGeometry(B*0.92, 0.018, D*0.92), mat("#8a929c", {metalness: 0.4})); tussen.position.y = tussenY; o.groep.add(tussen);
    const boven = new THREE.Mesh(new THREE.BoxGeometry(B*0.8, 0.02, D*0.8), mat("#c9ced6", {metalness: 0.5})); boven.position.y = bovenY; o.groep.add(boven);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      /* passieve veer: een paar ringen op elkaar */
      const veer = new THREE.Group(); veer.position.set(sx*B*0.36, 0.02, sz*D*0.36);
      const n = 7, hoog = tussenY - 0.03;
      for(let i = 0; i < n; i++){
        const r = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0035, 6, 20), mat("#3ecf8e", {metalness: 0.4}));
        r.rotation.x = Math.PI/2; r.position.y = (i + 0.5)*hoog/n; veer.add(r);
      }
      o.groep.add(veer);
      /* actieve trap: actuator (magenta) tussen tussenplaat en bovenplaat */
      const act = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, bovenY - tussenY - 0.02, 16), mat("#E6007E", {metalness: 0.3}));
      act.position.set(sx*B*0.3, (tussenY + bovenY)/2, sz*D*0.3); o.groep.add(act);
    });
    /* spiegelhouder op de bovenplaat */
    const houder = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, H - bovenY - 0.01, 12), mat("#9aa3b2", {metalness: 0.7}));
    houder.position.y = (H + bovenY)/2; o.groep.add(houder);
    optSchijf(o, Math.max(10, o.spiegelD || 60), "#e8edf3", {metalness: 0.95, roughness: 0.08});
    return h + (o.spiegelD || 60)/2 + 10;
  }
  if(o.soort === "schijf"){
    optPaal(o, h - o.b/2);
    const c = document.createElement("canvas"); c.width = c.height = 384;
    const tex = new THREE.CanvasTexture(c);
    const voor = new THREE.Mesh(new THREE.CircleGeometry(o.b/2000, 48), new THREE.MeshBasicMaterial({map: tex}));
    voor.rotation.y = -Math.PI/2; voor.position.set(-0.0025, h/1000, 0); o.groep.add(voor);
    const achter = new THREE.Mesh(voor.geometry, voor.material); achter.rotation.y = Math.PI/2; achter.position.set(0.0025, h/1000, 0); o.groep.add(achter);
    const lijf = new THREE.Mesh(new THREE.CylinderGeometry(o.b/2000 + 0.003, o.b/2000 + 0.003, 0.004, 48), mat("#2f3742"));
    lijf.rotation.z = Math.PI/2; lijf.position.y = h/1000; o.groep.add(lijf);
    o.vis.canvas = c; o.vis.tex = tex;
    schijfTeken(o);
    return h + o.b/2 + 10;
  }
  return h;
}

/* ---------------- stralen volgen ---------------- */
const STRAAL_KLEUR = {heen: 0xff2a2a, terug: 0xff9a1a, samen: 0xE6007E};
const straalGroep = new THREE.Group(); straalGroep.userData.geenBbox = true; scene.add(straalGroep);
const _straalGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
const _straalMat = {};
function straalMat(fase, p){
  const k = fase + "|" + Math.round(p*4);
  return _straalMat[k] || (_straalMat[k] = new THREE.MeshBasicMaterial({color: STRAAL_KLEUR[fase], transparent: true, opacity: 0.35 + 0.65*Math.round(p*4)/4, depthWrite: false}));
}
let optiekHandtekening = "", optiekRaak = {};      // raak: schijfId → [{u, v, p, fase}]

function optiekElementen(){
  const lijst = [];
  for(const o of werk.objecten){
    if(!isOptiek(o)) continue;
    o.groep.updateMatrixWorld(true);
    const q = o.groep.getWorldQuaternion(new THREE.Quaternion());
    let c, n, r;
    if(o.soort === "laser"){ c = o.groep.localToWorld(new THREE.Vector3(o.b/2000, o.h/1000, 0)); n = new THREE.Vector3(1, 0, 0); r = 0.03; }
    else if(o.soort === "schijf"){ c = o.groep.localToWorld(new THREE.Vector3(0, o.h/1000, 0)); n = new THREE.Vector3(1, 0, 0); r = o.b/2000; }
    else if(hrtsEcht(o)){ const tm = HRTS_MODEL_KOP.testmassa; c = o.groep.localToWorld(new THREE.Vector3(-tm.dikte/2000, tm.midden[1]/1000, 0)); n = optiekNormaal(o.optHoek); r = Math.min(tm.breed, tm.hoog)/2000; }
    else { c = o.groep.localToWorld(new THREE.Vector3(0, o.h/1000, 0)); n = optiekNormaal(o.optHoek); r = (o.soort === "hrts" ? (o.spiegelD || 60) : o.b)/2000; }
    n.applyQuaternion(q).normalize();
    if(o.fijnNm) c.addScaledVector(n, -(+o.fijnNm)*1e-9);
    if(TRIL.actief) c.add(trilVerplaatsing(o, o.soort === "hrts" ? 3 : 0));       // trilling: echte verplaatsing in meter          // positief = spiegel schuift weg van de inkomende straal
    lijst.push({o, c, n, r});
  }
  return lijst;
}
/* volgt alle stralen van alle lasers; geeft segmenten [{a, b, fase, p}] */
function optiekVolg(){
  const el = optiekElementen(), segs = [], raak = {};
  const rij = [];
  el.filter(e => e.o.soort === "laser" && e.o.aan).forEach(e => {
    const dir = new THREE.Vector3(1, 0, 0).applyQuaternion(e.o.groep.getWorldQuaternion(new THREE.Quaternion())).normalize();
    rij.push({p: e.c.clone(), dir, P: 1, fase: "heen", van: e.o.id, diepte: 0, L: 0, refl: 0, via: [], laser: e.o});
  });
  const MAX_SEG = 400, MIN_P = 0.03, MAX_L = 4;
  while(rij.length && segs.length < MAX_SEG){
    const s = rij.shift();
    let best = null, bestT = Infinity;
    for(const e of el){
      if(e.o.id === s.van) continue;
      const den = s.dir.dot(e.n);
      if(Math.abs(den) < 1e-6) continue;
      const t = e.c.clone().sub(s.p).dot(e.n)/den;
      if(t <= 1e-4 || t >= bestT || t > MAX_L) continue;
      const h = s.p.clone().addScaledVector(s.dir, t);
      if(h.distanceTo(e.c) <= e.r){ best = {e, h}; bestT = t; }
    }
    const eind = best ? best.h : s.p.clone().addScaledVector(s.dir, 0.3);
    segs.push({a: s.p.clone(), b: eind, fase: best && best.e.o.soort === "schijf" ? "samen" : s.fase, p: s.P, open: !best});
    if(!best || s.diepte > 24) continue;
    const o = best.e.o, n = best.e.n;
    const weerkaats = s.dir.clone().addScaledVector(n, -2*s.dir.dot(n)).normalize();
    const L = s.L + bestT, verder = {van: o.id, diepte: s.diepte + 1, L, laser: s.laser};
    if(o.soort === "verdeler"){
      const R = optKlem(+o.verhouding, 0, 100)/100;
      const fase = s.fase;
      if(s.P*(1 - R) >= MIN_P) rij.push(Object.assign({p: best.h, dir: s.dir.clone(), P: s.P*(1 - R), fase, refl: s.refl, via: s.via}, verder));
      if(s.P*R >= MIN_P) rij.push(Object.assign({p: best.h, dir: weerkaats, P: s.P*R, fase, refl: s.refl + 1, via: s.via}, verder));
    } else if(o.soort === "spiegel" || o.soort === "hrts"){
      rij.push(Object.assign({p: best.h, dir: weerkaats, P: s.P, fase: s.fase === "heen" ? "terug" : s.fase, refl: s.refl + 1, via: s.via.concat(o.naam)}, verder));
    } else if(o.soort === "schijf"){
      const l = o.groep.worldToLocal(best.h.clone());
      const dl = s.dir.clone().applyQuaternion(o.groep.getWorldQuaternion(new THREE.Quaternion()).invert());
      (raak[o.id] = raak[o.id] || []).push({u: l.z*1000, v: (l.y*1000 - o.h), p: s.P, fase: s.fase === "heen" ? "heen" : "samen",
        L, refl: s.refl, via: s.via.length ? s.via.join(" + ") : "rechtstreeks", du: dl.z, dv: dl.y,
        lambda: optKlem(+s.laser.golflengte || 1064, 200, 2000)*1e-9, coh: Math.max(0.001, (+s.laser.coherentie || 200)/1000)});
    }
  }
  return {segs, raak};
}
function optiekTeken(segs){
  const laser = werk.objecten.find(o => o.soort === "laser");
  const apart = laser ? laser.terugApart !== false : true, versch = laser ? optKlem(+laser.terugVerschuif || 0, 0, 50)/1000 : 0.008;
  while(straalGroep.children.length > segs.length) straalGroep.remove(straalGroep.children[straalGroep.children.length - 1]);
  const omhoog = new THREE.Vector3(0, 1, 0);
  segs.forEach((s, i) => {
    let m = straalGroep.children[i];
    if(!m){ m = new THREE.Mesh(_straalGeo, straalMat("heen", 1)); m.userData.geenBbox = true; m.renderOrder = 3; straalGroep.add(m); }
    const a = s.a.clone(), b = s.b.clone(), d = b.clone().sub(a), L = d.length();
    if(apart && s.fase === "terug" && L > 1e-6){
      const zij = d.clone().cross(omhoog).normalize().multiplyScalar(versch);
      a.add(zij); b.add(zij);
    }
    m.material = straalMat(s.fase, s.open ? s.p*0.6 : s.p);
    const dik = (s.fase === "samen" ? 1.4 : 1)*optKlem(+(laser && laser.straalDik) || 3, 1, 10)/1000;
    m.scale.set(dik, Math.max(L, 1e-5), dik);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(omhoog, d.lengthSq() > 1e-12 ? d.clone().normalize() : omhoog);
  });
}
/* ---------------- interferogram ----------------
   Elke straal op de schijf is een golf met amplitude √P, fase k·L (+π per weerkaatsing),
   een kanteling (richting t.o.v. de schijf) en, met lens, een bolvormig golffront met straal R.
   Twee stralen interfereren alleen als hun weglengteverschil kleiner is dan de coherentielengte. */
function schijfStralen(o){ return (optiekRaak[o.id] || []).filter(r => !(o.uitVia || []).includes(r.via)); }
function interferogram(o, N, veldMm){
  const raak = schijfStralen(o), I = new Float32Array(N*N);
  if(!raak.length) return {I, raak, contrast: 0};
  const lensR = o.lens ? Math.max(0.01, (+o.lensAfstand || 250)/1000) : 0;
  const w = Math.max(0.2, +o.bundelD || 30)/2000;
  const Lmin = Math.min(...raak.map(r => r.L));
  const B = raak.map(r => { const k = 2*Math.PI/r.lambda;
    return {k, A: Math.sqrt(r.p), u: r.u/1000, v: r.v/1000, du: r.du, dv: r.dv, f0: k*r.L + Math.PI*r.refl, R: lensR ? lensR + (r.L - Lmin) : 0, L: r.L, coh: r.coh}; });
  const n = B.length, V = new Float32Array(n*n);
  for(let i = 0; i < n; i++) for(let j = i + 1; j < n; j++){ const c = Math.min(B[i].coh, B[j].coh), d = (B[i].L - B[j].L)/c; V[i*n + j] = Math.exp(-d*d); }
  const piek = Math.pow(B.reduce((a, b) => a + b.A, 0), 2) || 1;
  const a = new Float64Array(n), f = new Float64Array(n), veld = veldMm/1000;
  let mx = 0, mn = Infinity;
  for(let py = 0; py < N; py++){
    const y = (0.5 - (py + 0.5)/N)*veld;
    for(let px = 0; px < N; px++){
      const x = ((px + 0.5)/N - 0.5)*veld;
      for(let i = 0; i < n; i++){
        const b = B[i], dx = x - b.u, dy = y - b.v, r2 = dx*dx + dy*dy;
        a[i] = b.A*Math.exp(-r2/(w*w));
        f[i] = b.f0 + b.k*(b.du*dx + b.dv*dy) + (b.R ? b.k*r2/(2*b.R) : 0);
      }
      let s = 0;
      for(let i = 0; i < n; i++){ s += a[i]*a[i]; for(let j = i + 1; j < n; j++) s += 2*a[i]*a[j]*V[i*n + j]*Math.cos(f[i] - f[j]); }
      s = Math.max(0, s/piek); I[py*N + px] = s;
      if(x*x + y*y < w*w/4){ mx = Math.max(mx, s); mn = Math.min(mn, s); }
    }
  }
  return {I, raak, contrast: mx + mn > 1e-9 ? (mx - mn)/(mx + mn) : 0, midden: I[Math.floor(N/2)*N + Math.floor(N/2)]};
}
/* rood licht op een wit doek: donker = wit, fel = rood */
function kleurPixel(d, k, i){ const g = Math.round(255*(1 - 0.92*Math.min(1, i))); d[k] = 255; d[k + 1] = g; d[k + 2] = g; d[k + 3] = 255; }
function tekenInterferogram(cv, I, N, rondje){
  const g = cv.getContext("2d"), img = g.createImageData(N, N), d = img.data;
  for(let p = 0; p < N*N; p++) kleurPixel(d, p*4, I[p]);
  if(rondje) for(let py = 0; py < N; py++) for(let px = 0; px < N; px++){ const dx = px - N/2 + 0.5, dy = py - N/2 + 0.5; if(dx*dx + dy*dy > N*N/4){ const k = (py*N + px)*4; d[k] = d[k + 1] = d[k + 2] = 235; } }
  g.putImageData(img, 0, 0);
}
function schijfTeken(o){
  const c = o.vis && o.vis.canvas; if(!c) return;
  const N = c.width, {I} = interferogram(o, N, o.b);
  tekenInterferogram(c, I, N, true);
  const g = c.getContext("2d"); g.strokeStyle = "rgba(26,43,95,0.25)"; g.lineWidth = 1;
  g.beginPath(); g.moveTo(N/2, N*0.44); g.lineTo(N/2, N*0.56); g.moveTo(N*0.44, N/2); g.lineTo(N*0.56, N/2); g.stroke();
  g.beginPath(); g.arc(N/2, N/2, N/2 - 1, 0, 2*Math.PI); g.strokeStyle = "#9AA3B2"; g.lineWidth = 2; g.stroke();
  o.vis.tex.needsUpdate = true;
}
function optiekHandtekeningNu(){
  let s = "";
  for(const o of werk.objecten){
    if(!isOptiek(o)) continue;
    o.groep.updateMatrixWorld(true);
    s += o.id + ":" + o.groep.matrixWorld.elements.map(x => Math.round(x*1e5)).join(",") + "|" + o.h + "|" + o.b + "|" + Object.keys(OPT_VELDEN[o.soort]).map(k => JSON.stringify(o[k])).join("|") + "|" + o.naam + ";";
  }
  return s;
}
let optiekInfoEl = null;
let _optTel = 0;
function tickOptiek(){
  tickTrilling();
  const hs = optiekHandtekeningNu(), live = TRIL.actief;
  if(hs === optiekHandtekening && !live) return;
  optiekHandtekening = hs;
  const {segs, raak} = optiekVolg();
  optiekRaak = raak;
  optiekTeken(segs);
  _optTel++;
  werk.objecten.forEach(o => { if(o.soort === "schijf" && (!live || _optTel % 3 === 0)) schijfTeken(o); });
  if(optiekInfoEl && optiekInfoEl.isConnected && (!live || _optTel % 20 === 0)) schijfInfoVul(optiekInfoEl, objById(optiekInfoEl.dataset.id));
  ifVensterTeken(true);
}
function optiekVernieuw(){ optiekHandtekening = ""; }

/* ---------------- zijbalk ---------------- */
const FASE_TEKST = {heen: "heenstraal", terug: "terugstraal", samen: "samengevoegd"};
const getal = (w, dec) => (Math.round(w*Math.pow(10, dec))/Math.pow(10, dec)).toFixed(dec).replace(".", ",");
const mmTekst = w => getal(w, 2) + " mm";
const lengteTekst = m => Math.abs(m) < 1e-3 ? getal(m*1e9, 0) + " nm" : getal(m*1000, 3) + " mm";
const IF_N = 240;
function schijfInfoVul(box, o){
  if(!o) return;
  box.innerHTML = "";
  const alle = optiekRaak[o.id] || [];
  if(!alle.length){ box.append(el("div", {class: "leeg-tekst"}, "Geen straal op de schijf.")); return; }
  const veld = optKlem(+o.veld || 40, 1, 600);
  const res = interferogram(o, IF_N, veld);
  /* groot beeld met schaalbalk */
  const cv = el("canvas", {width: IF_N, height: IF_N, style: "width:100%;max-width:320px;aspect-ratio:1;display:block;margin:0 auto;border:1px solid #9AA3B2;border-radius:6px;image-rendering:pixelated"});
  tekenInterferogram(cv, res.I, IF_N, false);
  const g = cv.getContext("2d");
  g.strokeStyle = "rgba(26,43,95,0.35)"; g.beginPath(); g.moveTo(IF_N/2, 0); g.lineTo(IF_N/2, IF_N); g.moveTo(0, IF_N/2); g.lineTo(IF_N, IF_N/2); g.stroke();
  const balk = Math.pow(10, Math.floor(Math.log10(veld/4))), bpx = balk/veld*IF_N;
  g.fillStyle = "#1A2B5F"; g.fillRect(8, IF_N - 12, bpx, 3); g.font = "11px Arial"; g.fillText(getal(balk, balk < 1 ? 1 : 0) + " mm", 8, IF_N - 16);
  /* lijnprofiel door het midden (horizontaal) */
  const PW = 320, PH = 70, pf = el("canvas", {width: PW, height: PH, style: "width:100%;max-width:320px;display:block;margin:6px auto 0;background:#fff;border:1px solid #9AA3B2;border-radius:6px"});
  const pg = pf.getContext("2d"), rijY = Math.floor(IF_N/2);
  pg.strokeStyle = "#e3e6ec"; pg.beginPath(); pg.moveTo(0, PH - 6); pg.lineTo(PW, PH - 6); pg.moveTo(0, 6); pg.lineTo(PW, 6); pg.stroke();
  pg.strokeStyle = "#E6007E"; pg.lineWidth = 2; pg.beginPath();
  for(let px = 0; px < IF_N; px++){ const x = px/(IF_N - 1)*PW, y = PH - 6 - Math.min(1, res.I[rijY*IF_N + px])*(PH - 12); px ? pg.lineTo(x, y) : pg.moveTo(x, y); }
  pg.stroke(); pg.fillStyle = "#555"; pg.font = "10px Arial"; pg.fillText(vert("helderheid langs de horizontale lijn"), 4, 16);
  const veldSel = el("select", {onchange: e => { o.veld = +e.target.value; bewaarAuto(); }},
    ...[2, 5, 10, 20, 40, 80, 120].map(v => el("option", {value: v, selected: v === veld}, v + " mm")));
  box.append(cv, pf, rij("Beeldveld", veldSel));
  box.append(el("div", {class: "if-kerngetallen", style: "display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0"},
    el("div", {class: "notitie", style: "margin:0"}, el("b", {}, getal(res.midden*100, 0) + " %"), el("br"), "helderheid in het midden"),
    el("div", {class: "notitie", style: "margin:0"}, el("b", {}, getal(res.contrast*100, 0) + " %"), el("br"), "contrast van de strepen")));
  /* tabel per straal */
  const ref = res.raak[0];
  const tab = el("table", {class: "tabel", style: "width:100%;font-size:12px"},
    el("tr", {}, el("th", {}, "Mee"), el("th", {}, "Straal via"), el("th", {}, "Plek (mm)"), el("th", {}, "Weglengte t.o.v. 1e"), el("th", {}, "P")));
  alle.forEach(r => {
    const mee = !(o.uitVia || []).includes(r.via);
    const dL = ref && mee ? r.L - ref.L : null;
    tab.append(el("tr", {},
      el("td", {}, el("input", {type: "checkbox", checked: mee, onchange: e => { const s = new Set(o.uitVia || []); if(e.target.checked) s.delete(r.via); else s.add(r.via); o.uitVia = [...s]; bewaarAuto(); }})),
      el("td", {}, r.via),
      el("td", {}, getal(r.u, 2) + " / " + getal(r.v, 2)),
      el("td", {}, dL === null ? "—" : lengteTekst(dL) + (Math.abs(dL) < 1e-3 ? " (" + getal(dL/r.lambda, 2) + " λ)" : "")),
      el("td", {}, Math.round(r.p*100) + "%")));
  });
  box.append(tab);
  box.append(el("div", {class: "notitie"}, "Weglengte t.o.v. 1e: hoeveel verder deze straal reisde dan de eerste aangevinkte straal. Elke golflengte (λ) verschil is één streep of ring verder. Een spiegel die λ/4 opschuift, maakt de weg λ/2 langer: licht wordt donker."));
}
/* het interferogram staat bovenaan bij de schietschijf, direct onder Algemeen */
function schijfBovenaan(c, o){
  const box = el("div", {"data-id": o.id});
  optiekInfoEl = box; schijfInfoVul(box, o);
  c.append(blok("Interferogram (wat de schijf ziet)", box,
    el("div", {class: "knoppen"}, el("button", {class: "btn klein", onclick: () => zweefZet("ifVenster", true)}, "◎ Open als zwevend venster"), el("button", {class: "btn klein ghost", onclick: () => zweefZet("trilVenster", true)}, "〰 Aardschok"))));
}
function optiekEigenschappen(c, o){
  const her = fn => w => { fn(w); bouwMesh(o); plaats(o); bewaarAuto(); };
  const hoogteRij = rij("Hoogte straal", getalVeld(o.h, her(w => { o.h = optKlem(w, 30, 2000); }), {min: 30, stap: 5}), el("span", {class: "eenheid"}, "mm"));
  const hoogteUitleg = el("div", {class: "notitie"}, "Hoogte van het midden van de straal boven de voet. Zet alle onderdelen op dezelfde hoogte, anders mist de straal.");
  if(o.soort === "laser"){
    c.append(blok("Laser",
      el("label", {class: "rij", style: "display:flex;gap:8px;align-items:center"},
        el("input", {type: "checkbox", checked: !!o.aan, onchange: e => { o.aan = e.target.checked; bouwMesh(o); plaats(o); bewaarAuto(); }}), el("span", {}, "Laser aan")),
      rij("Golflengte", getalVeld(o.golflengte, w => { o.golflengte = optKlem(w, 200, 2000); bewaarAuto(); }, {min: 200, stap: 1}), el("span", {class: "eenheid"}, "nm")),
      rij("Coherentielengte", getalVeld(o.coherentie, w => { o.coherentie = optKlem(w, 0.01, 1e7); bewaarAuto(); }, {min: 0.01, stap: 10}), el("span", {class: "eenheid"}, "mm")),
      el("div", {class: "notitie"}, "Stralen waarvan de weglengte meer verschilt dan de coherentielengte, geven geen strepen meer. Ze tellen dan alleen als licht op elkaar op."),
      hoogteRij, hoogteUitleg,
      el("div", {class: "notitie"}, "De laser straalt langs zijn lokale X-as (de kop). Draai hem met Rz.")));
    c.append(blok("Stralen tonen",
      el("label", {class: "rij", style: "display:flex;gap:8px;align-items:center"},
        el("input", {type: "checkbox", checked: o.terugApart !== false, onchange: e => { o.terugApart = e.target.checked; bewaarAuto(); }}), el("span", {}, "Terugstraal apart tekenen")),
      rij("Verschuiving", getalVeld(o.terugVerschuif, w => { o.terugVerschuif = optKlem(w, 0, 50); bewaarAuto(); }, {min: 0, max: 50}), el("span", {class: "eenheid"}, "mm")),
      rij("Dikte getekende straal", getalVeld(o.straalDik, w => { o.straalDik = optKlem(w, 1, 10); bewaarAuto(); }, {min: 1, max: 10}), el("span", {class: "eenheid"}, "mm")),
      el("div", {class: "notitie"}, "Rood = heenstraal. Oranje = terugstraal (na een spiegel of HRTS), iets opzij getekend. Magenta = samengevoegde straal op de schietschijf. In het echt lopen heen- en terugstraal over elkaar. De getekende dikte is alleen voor het zicht.")));
  } else if(o.soort === "verdeler"){
    c.append(blok("Straalverdeler",
      rij("Splitshoek", getalVeld(o.optHoek, her(w => { o.optHoek = optKlem(w, -170, 170); }), {min: -170, max: 170, stap: 5}), el("span", {class: "eenheid"}, "°")),
      rij("Weerkaatst", getalVeld(o.verhouding, w => { o.verhouding = optKlem(w, 0, 100); bewaarAuto(); }, {min: 0, max: 100, stap: 5}), el("span", {class: "eenheid"}, "%")),
      rij("Diameter", getalVeld(o.b, her(w => { o.b = optKlem(w, 10, 200); o.d = o.b; }), {min: 10}), el("span", {class: "eenheid"}, "mm")),
      hoogteRij, hoogteUitleg,
      el("div", {class: "notitie"}, "Een straal langs de lokale X-as gaat voor een deel rechtdoor. De rest kaatst af onder de splitshoek: positief naar links (+Y), negatief naar rechts. Michelson: 90°. Einstein Telescoop (driehoek): 60°. Komt de straal van een andere kant, dan geldt de spiegelwet. Draai de verdeler met Rz.")));
  } else if(o.soort === "spiegel" || o.soort === "hrts"){
    c.append(blok(o.soort === "hrts" ? "HRTS-spiegel" : "Spiegel",
      rij("Kaatshoek", getalVeld(o.optHoek, her(w => { o.optHoek = optKlem(w, -180, 180); }), {min: -180, max: 180, stap: 5}), el("span", {class: "eenheid"}, "°")),
      hrtsEcht(o) ? null : o.soort === "hrts"
        ? rij("Diameter spiegel", getalVeld(o.spiegelD, her(w => { o.spiegelD = optKlem(w, 10, 200); }), {min: 10}), el("span", {class: "eenheid"}, "mm"))
        : rij("Diameter", getalVeld(o.b, her(w => { o.b = optKlem(w, 10, 200); o.d = o.b; }), {min: 10}), el("span", {class: "eenheid"}, "mm")),
      ...(hrtsEcht(o) ? [el("div", {class: "notitie"}, "De straal raakt de testmassa op " + Math.round(hrtsStraalHoogte(o)) + " mm boven de voet van de HRTS. Zet de andere onderdelen op dezelfde hoogte.")] : [hoogteRij, hoogteUitleg]),
      rij("Fijnverschuiving", getalVeld(o.fijnNm, w => { o.fijnNm = optKlem(w, -1e6, 1e6); bewaarAuto(); }, {stap: 10}), el("span", {class: "eenheid"}, "nm")),
      el("div", {class: "knoppen"},
        el("button", {class: "btn klein ghost", onclick: () => { o.fijnNm = (+o.fijnNm || 0) - 133; bewaarAuto(); herhaalAlles(true); }}, "−133 nm"),
        el("button", {class: "btn klein ghost", onclick: () => { o.fijnNm = 0; bewaarAuto(); herhaalAlles(true); }}, "0"),
        el("button", {class: "btn klein ghost", onclick: () => { o.fijnNm = (+o.fijnNm || 0) + 133; bewaarAuto(); herhaalAlles(true); }}, "+133 nm")),
      el("div", {class: "notitie"}, "Schuift alleen het spiegelvlak, in nanometer, langs de straal. Positief = verder weg. Bij 1064 nm is 133 nm een achtste golflengte: de weg wordt een kwart golflengte langer. Zo test je wat een heel kleine trilling op de schijf doet."),
      el("div", {class: "notitie"}, "180° = de straal gaat recht terug naar waar hij vandaan kwam. Het magenta pijltje wijst naar de spiegelende kant. Draai met Rz om te richten.")));
    if(o.soort === "hrts"){
      const weerg = el("select", {onchange: e => { o.hrtsModel = e.target.value; bouwMesh(o); plaats(o); bewaarAuto(); herhaalAlles(true); }},
        el("option", {value: "echt", selected: o.hrtsModel !== "simpel"}, "Echt model (LIGO HRTS)"),
        el("option", {value: "simpel", selected: o.hrtsModel === "simpel"}, "Eenvoudig blok"));
      if(hrtsEcht(o)){
        const verberg = new Set(o.hrtsVerberg || []);
        c.append(blok("HRTS-opbouw", rij("Weergave", weerg),
          ...Object.entries(HRTS_TRAPPEN).map(([t, d]) => el("label", {class: "rij", style: "display:flex;gap:8px;align-items:center"},
            el("input", {type: "checkbox", checked: !verberg.has(t), onchange: e => { const v = new Set(o.hrtsVerberg || []); if(e.target.checked) v.delete(t); else v.add(t); o.hrtsVerberg = [...v]; if(o.vis.trap && o.vis.trap[t]) o.vis.trap[t].visible = e.target.checked; bewaarAuto(); }}),
            el("span", {class: "kleurpunt", style: "background:" + d.kleur}), el("span", {}, d.naam))),
          el("div", {class: "notitie"}, "Zet een trap uit om erin te kijken. Passieve demping: de drie massa's hangen als slingers onder elkaar (bovenste massa aan bladveren). Boven ongeveer 1 Hz wordt elke slinger stiller, samen ongeveer 1/f⁶. Actieve demping: de BOSEMs meten en duwen de bovenste massa en dempen zo het slingeren."),
          el("div", {class: "notitie"}, "Model: LIGO D1900449 (HAM Relay Triple Suspension), zonder boutjes en ringen.")));
      } else c.append(blok("HRTS-opbouw", rij("Weergave", weerg),
        rij("Breedte", getalVeld(o.b, her(w => { o.b = optKlem(w, 150, 1500); }), {min: 150}), el("span", {class: "eenheid"}, "mm")),
        rij("Diepte", getalVeld(o.d, her(w => { o.d = optKlem(w, 150, 1500); }), {min: 150}), el("span", {class: "eenheid"}, "mm")),
        el("div", {class: "notitie"}, "Groen = passieve demping (veren). Magenta = actieve demping (actuatoren). De spiegel staat bovenop.")));
      hrtsDempingBlok(c, o);
    }
  } else if(o.soort === "schijf"){
    c.append(blok("Schietschijf (wit doek)",
      rij("Diameter", getalVeld(o.b, her(w => { o.b = optKlem(w, 20, 600); }), {min: 20}), el("span", {class: "eenheid"}, "mm")),
      hoogteRij, hoogteUitleg,
      el("label", {class: "rij", style: "display:flex;gap:8px;align-items:center"},
        el("input", {type: "checkbox", checked: !!o.lens, onchange: e => { o.lens = e.target.checked; bewaarAuto(); }}), el("span", {}, "Lens voor de schijf (bundel wijder, ringen zichtbaar)")),
      rij("Afstand lens tot schijf", getalVeld(o.lensAfstand, w => { o.lensAfstand = optKlem(w, 10, 5000); bewaarAuto(); }, {min: 10, stap: 10}), el("span", {class: "eenheid"}, "mm")),
      rij("Bundeldiameter op de schijf", getalVeld(o.bundelD, w => { o.bundelD = optKlem(w, 0.5, 600); bewaarAuto(); }, {min: 0.5, stap: 1}), el("span", {class: "eenheid"}, "mm")),
      el("div", {class: "notitie"}, "Zonder lens zie je rechte strepen als de stralen een klein beetje scheef op elkaar staan. Met lens zie je ringen als de armen niet precies even lang zijn. Hoe groter het lengteverschil, hoe meer ringen.")));
  }
}
