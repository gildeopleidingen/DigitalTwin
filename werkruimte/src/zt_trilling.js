/* ============================================================
   TRILLING — aardschok, HRTS-demping en het interferogram live
   - Grondtrilling: som van sinussen (24 frequenties) in een gekozen band.
     Sterkte 0–10 op een log-schaal: 1 ≈ 0,6 nm, 5 ≈ 0,6 µm, 10 ≈ 3 mm (RMS).
   - Overal (hele werkruimte) of rond een aangeklikte plek (valt af met de afstand).
   - Alles wat op de tafel staat beweegt mee met de grond. De testmassa van een HRTS
     krijgt de grond door drie slingers (passief) en de BOSEM-demping (actief).
   - De stralen en het interferogram rekenen met de echte verplaatsing (nm).
     Het 3D-beeld toont de beweging vergroot en, als je wilt, vertraagd.
   ============================================================ */
const TRIL_BANDEN = {
  hoog:  {naam: "Hoogfrequent (20–500 Hz)", f: [20, 500]},
  breed: {naam: "Breed (1–500 Hz)", f: [1, 500]},
  laag:  {naam: "Laagfrequent, aardbeving (0,5–10 Hz)", f: [0.5, 10]},
};
/* Instellingen (bewaard) + toestand. Elke schok is een "bron": hele werkruimte of een aangeklikte plek,
   met eigen sterkte, lengte en straal. Meerdere bronnen tegelijk tellen op. */
const TRIL = Object.assign({intensiteit: 3, soort: "hoog", lengte: 2, aanhoudend: false, gebied: "alles", straal: 500, vertraging: 1, vergroot: true},
  (() => { try{ return JSON.parse(localStorage.getItem("robolab_tril") || "{}"); } catch(e){ return {}; } })(),
  {actief: false, bronnen: [], tSim: 0, kiesPlek: false, rust: null, iso: new Map()});
const trilBewaar = () => { try{ localStorage.setItem("robolab_tril", JSON.stringify({intensiteit: TRIL.intensiteit, soort: TRIL.soort, lengte: TRIL.lengte, aanhoudend: TRIL.aanhoudend, gebied: TRIL.gebied, straal: TRIL.straal, vertraging: TRIL.vertraging, vergroot: TRIL.vergroot})); } catch(e){} };
const trilAmplitude = i => (+i > 0 ? 1e-10*Math.pow(10, 0.75*optKlem(+i, 0, 10)) : 0);    // m, RMS
const trilActief = () => TRIL.actief;
/* snelheid van de golf door vloer en tafel (m/s). Daardoor beweegt elk onderdeel net anders:
   bij 300 Hz is één golf ongeveer 0,8 m lang, dus de onderdelen van de driehoek bewegen niet samen. */
const GOLF_SNELHEID = 250;
function lengteKort(m){
  const a = Math.abs(m);
  if(a < 1e-12) return a === 0 ? "0" : vert("minder dan 1 pm");
  if(a < 1e-9) return getal(m*1e12, 0) + " pm";
  if(a < 1e-6) return getal(m*1e9, a < 1e-8 ? 2 : 1) + " nm";
  if(a < 1e-3) return getal(m*1e6, a < 1e-5 ? 2 : 1) + " µm";
  return getal(m*1e3, 2) + " mm";
}

/* ---------------- isolatie: tafel en optiek op luchtveren ---------------- */
/* Eén veer-demper: H(f) = 1/(1 − (f/f0)² + j·(f/f0)/Q). Staat een onderdeel op een geïsoleerde tafel,
   dan krijgt het de trilling van de tafel (dus al gedempt). Heeft het zelf ook isolatie, dan komt die erbij. */
const ISO_SOORTEN = ["tafel", "laser", "verdeler", "spiegel", "schijf"];
const isoKan = o => ISO_SOORTEN.includes(o.soort);
const ISO_STANDAARD = {isoF: 1.5, isoQ: 5};
function isoTrap(o){ return {f0: Math.max(0.05, +o.isoF || ISO_STANDAARD.isoF), Q: Math.max(0.3, +o.isoQ || ISO_STANDAARD.isoQ)}; }
function enkelH(f, t){ const x = f/t.f0, a = 1 - x*x, b = x/t.Q, n = a*a + b*b; return [a/n, -b/n]; }
const cMaal = (p, q) => [p[0]*q[0] - p[1]*q[1], p[0]*q[1] + p[1]*q[0]];
/* staat o op tafel a? (voet binnen het blad en niet lager dan het blad) */
function trilOpTafel(o, a){
  if(o === a || !a.groep || !o.groep) return false;
  const p = o.groep.getWorldPosition(new THREE.Vector3());
  a.groep.updateMatrixWorld(true);
  const l = a.groep.worldToLocal(p.clone());
  return Math.abs(l.x) <= a.b/2000 + 0.005 && Math.abs(l.z) <= a.d/2000 + 0.005 && l.y >= a.h/1000 - 0.03;
}
/* lijst met isolatie-trappen tussen de grond en object o */
function isoKetting(o){
  const k = [];
  const tafel = werk.objecten.find(a => a.soort === "tafel" && a.isoAan && trilOpTafel(o, a));
  if(tafel) k.push(isoTrap(tafel));
  if(isoKan(o) && o.isoAan) k.push(isoTrap(o));
  return k;
}
function trilIsoBij(){
  TRIL.iso.clear();
  werk.objecten.forEach(o => { if(isOptiek(o) || o.soort === "tafel") TRIL.iso.set(o.id, isoKetting(o)); });
}
const isoSleutel = o => (TRIL.iso.get(o.id) || []).map(t => t.f0 + "/" + t.Q).join(",");

/* ---------------- HRTS: overdracht van grond naar massa ---------------- */
/* H_i(f) = 1 / (1 − (f/f0)² + j·(f/f0)/Q). Drie slingers achter elkaar. Actief: de BOSEMs maken Q kleiner. */
function hrtsTrappen(o){
  const f0 = [+o.f1 || 1, +o.f2 || 1.8, +o.f3 || 3], Q = Math.max(0.5, +o.qPassief || 30);
  const Qe = o.actief !== false ? Math.max(0.5, Q/(1 + Math.max(0, +o.versterking || 0))) : Q;
  return f0.map(f => ({f0: Math.max(0.05, f), Q: Qe}));
}
/* complexe overdracht na elke trap: [[re, im] trap 1, trap 1·2, trap 1·2·3] */
function hrtsH(o, f){
  if(o.passief === false) return [[1, 0], [1, 0], [1, 0]];
  const uit = []; let h = [1, 0];
  for(const t of hrtsTrappen(o)){ h = cMaal(h, enkelH(f, t)); uit.push(h); }
  return uit;
}
const hrtsSleutel = o => [o.passief, o.actief, o.f1, o.f2, o.f3, o.qPassief, o.versterking].join("|");
/* overdracht per frequentie: [grond onder het object, massa 1, 2, 3] */
function trilOverdracht(o, f){
  let g = [1, 0];
  (TRIL.iso.get(o.id) || []).forEach(t => { g = cMaal(g, enkelH(f, t)); });
  if(o.soort !== "hrts") return [g];
  return [g, ...hrtsH(o, f).map(h => cMaal(g, h))];
}

/* ---------------- grondtrilling maken ---------------- */
function trilMaakComps(sterkte, soort){
  const band = (TRIL_BANDEN[soort] || TRIL_BANDEN.hoog).f, K = 24, A = trilAmplitude(sterkte);
  const a = A*Math.sqrt(2/K), comps = [];
  for(let k = 0; k < K; k++){
    const f = band[0]*Math.pow(band[1]/band[0], (k + 0.2 + 0.6*Math.random())/K);
    const hoek = Math.random()*Math.PI*2;
    const dir = new THREE.Vector3(Math.cos(hoek), 0.35*(Math.random()*2 - 1), Math.sin(hoek)).normalize();
    const kh = Math.random()*Math.PI*2;            // richting waarin de golf door de grond loopt
    comps.push({f, a, fase: Math.random()*Math.PI*2, dir, kx: Math.cos(kh), kz: Math.sin(kh)});
  }
  return comps;
}
let _bronNr = 0;
/* nieuwe bron: plek = null voor de hele werkruimte, anders een punt in de wereld */
function trilBron(plek){
  const eerste = !TRIL.bronnen.length;
  if(!plek) TRIL.bronnen = TRIL.bronnen.filter(b => b.plek);          // één bron voor de hele ruimte tegelijk
  const b = {id: ++_bronNr, plek: plek ? plek.clone() : null, straal: Math.max(0.05, (+TRIL.straal || 500)/1000),
    sterkte: +TRIL.intensiteit, soort: TRIL.soort, lengte: optKlem(+TRIL.lengte || 2, 0.1, 600), aanhoudend: !!TRIL.aanhoudend,
    t0: performance.now(), env: 0, ring: null};
  b.comps = trilMaakComps(b.sterkte, b.soort);
  if(plek){
    b.ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 64), new THREE.MeshBasicMaterial({color: 0xE6007E, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false}));
    b.ring.rotation.x = -Math.PI/2; b.ring.userData.geenBbox = true; b.ring.scale.set(b.straal, b.straal, 1);
    b.ring.position.set(plek.x, plek.y + 0.003, plek.z); scene.add(b.ring);
    const vlak = new THREE.Mesh(new THREE.CircleGeometry(0.96, 48), new THREE.MeshBasicMaterial({color: 0xE6007E, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false}));
    vlak.userData.geenBbox = true; b.ring.add(vlak); b.vlak = vlak;
  }
  TRIL.bronnen.push(b);
  if(eerste){ TRIL.tSim = 0; TRIL.rust = null; ifSignaal.length = 0; }   // rustwaarde van de armlengte bij de eerste tik
  TRIL.actief = true; trilIsoBij();
  werk.objecten.forEach(o => { o._hCache = null; });
  trilPaneelVernieuw();
  log((plek ? "Plaatselijke trilling" : "Aardschok") + ": sterkte " + getal(b.sterkte, 1) + ", " + (b.aanhoudend ? "aanhoudend" : getal(b.lengte, 1) + " s") + ", " + (TRIL_BANDEN[b.soort] || {}).naam + (plek ? ", straal " + Math.round(b.straal*1000) + " mm." : ", hele werkruimte."), "ok");
  return b;
}
const trilStart = plek => trilBron(plek || null);
function trilBronWeg(b){ if(b.ring){ scene.remove(b.ring); b.ring.geometry.dispose(); b.ring.material.dispose(); b.vlak.geometry.dispose(); b.vlak.material.dispose(); } }
function trilStop(){
  TRIL.bronnen.forEach(trilBronWeg); TRIL.bronnen = []; TRIL.actief = false;
  werk.objecten.forEach(o => trilVisueelHerstel(o));
  optiekVernieuw(); trilPaneelVernieuw(); trilLabelsWeg();
}
/* factor voor een bron op deze plek: 1 bij de bron, kleiner verder weg */
function trilFactor(b, p){
  if(!b.plek) return 1;
  const d = Math.hypot(p.x - b.plek.x, p.z - b.plek.z);
  return Math.exp(-(d/b.straal)*(d/b.straal));
}
const _tp = new THREE.Vector3();
function _hVoor(o, b){
  const sl = hrtsSleutel(o) + "#" + isoSleutel(o);
  if(!o._hCache || o._hCache.sl !== sl) o._hCache = {sl, per: new Map()};
  let h = o._hCache.per.get(b.id);
  if(!h){ h = b.comps.map(c => trilOverdracht(o, c.f)); o._hCache.per.set(b.id, h); }
  return h;
}
/* echte verplaatsing (m, wereld) van object o; trap: 0 = voet, 1..3 = massa's van een HRTS */
function trilVerplaatsing(o, trap){
  const v = new THREE.Vector3();
  if(!TRIL.actief) return v;
  const pos = o.groep.getWorldPosition(_tp), w = 2*Math.PI*TRIL.tSim, golf = 2*Math.PI/GOLF_SNELHEID;
  const t = (o.soort === "hrts" ? trap : 0) || 0;
  TRIL.bronnen.forEach(b => {
    const fac = trilFactor(b, pos)*b.env; if(fac < 1e-6) return;
    const H = _hVoor(o, b);
    b.comps.forEach((c, k) => {
      const [re, im] = H[k][t];
      const amp = c.a*Math.hypot(re, im), fase = c.fase - golf*c.f*(c.kx*pos.x + c.kz*pos.z) + Math.atan2(im, re);   // de golf komt op elke plek iets later aan
      v.addScaledVector(c.dir, fac*amp*Math.cos(w*c.f + fase));
    });
  });
  return v;
}
/* RMS in (voet) en uit (testmassa) voor een HRTS (m), met alle bronnen nu */
function hrtsInUit(o){
  const pos = o.groep.getWorldPosition(_tp);
  let si = 0, so = 0;
  TRIL.bronnen.forEach(b => {
    const f2 = Math.pow(trilFactor(b, pos)*b.env, 2); if(f2 < 1e-12) return;
    const H = _hVoor(o, b);
    b.comps.forEach((c, k) => { const g = H[k][0], u = H[k][3]; si += f2*c.a*c.a*(g[0]*g[0] + g[1]*g[1])/2; so += f2*c.a*c.a*(u[0]*u[0] + u[1]*u[1])/2; });
  });
  return {in: Math.sqrt(si), uit: Math.sqrt(so)};
}
/* RMS van de grond (zonder isolatie) op de plek van object o */
function trilGrondBij(o){
  const pos = o.groep.getWorldPosition(_tp); let s = 0;
  TRIL.bronnen.forEach(b => { const f = trilFactor(b, pos)*b.env; s += Math.pow(f*trilAmplitude(b.sterkte), 2); });
  return Math.sqrt(s);
}

/* ---------------- 3D: vergroot meebewegen ---------------- */
function trilVergroting(){
  const A = TRIL.bronnen.reduce((m, b) => Math.max(m, trilAmplitude(b.sterkte)), 0) || trilAmplitude(TRIL.intensiteit);
  return TRIL.vergroot && A > 0 ? 0.012/A : 1;
}
function _basis(n){ if(!n.userData.basisPos) n.userData.basisPos = n.position.clone(); return n.userData.basisPos; }
function trilVisueelHerstel(o){
  if(!o.groep) return;
  const herstel = n => { if(n.userData.basisPos){ n.position.copy(n.userData.basisPos); delete n.userData.basisPos; } };
  o.groep.children.forEach(herstel);
  if(o.vis && o.vis.trap) Object.values(o.vis.trap).forEach(herstel);
}
const _q = new THREE.Quaternion();
function trilVisueel(o, V){
  if(!isOptiek(o) && o.soort !== "tafel") return;
  const g = trilVerplaatsing(o, 0).multiplyScalar(V);
  if(g.length() > 0.03) g.setLength(0.03);
  o.groep.getWorldQuaternion(_q).invert();
  const gl = g.clone().applyQuaternion(_q);
  o.groep.children.forEach(n => n.position.copy(_basis(n)).add(gl));
  if(o.soort === "hrts" && o.vis && o.vis.trap && o.vis.model){
    o.vis.model.getWorldQuaternion(_q).invert();
    const g0 = trilVerplaatsing(o, 0);
    [["top", 1], ["pen", 2], ["tm", 3]].forEach(([t, k]) => {
      const n = o.vis.trap[t]; if(!n) return;
      const rel = trilVerplaatsing(o, k).sub(g0).multiplyScalar(V);
      if(rel.length() > 0.03) rel.setLength(0.03);
      n.position.copy(_basis(n)).add(rel.applyQuaternion(_q));
    });
  }
}

/* ---------------- labels bij elke HRTS: in → uit ---------------- */
const _trilLabels = new Map();
function trilLabelsWeg(){ _trilLabels.forEach(d => d.remove()); _trilLabels.clear(); }
function trilLabels(){
  const vp = $("#viewport"); if(!vp) return;
  const r = renderer.domElement.getBoundingClientRect(), vr = vp.getBoundingClientRect();
  const hrtsen = werk.objecten.filter(o => o.soort === "hrts");
  _trilLabels.forEach((d, id) => { if(!hrtsen.some(o => o.id === id)){ d.remove(); _trilLabels.delete(id); } });
  hrtsen.forEach(o => {
    let d = _trilLabels.get(o.id);
    if(!d){ d = el("div", {class: "tril-label"}); vp.append(d); _trilLabels.set(o.id, d); }
    const p = o.groep.localToWorld(new THREE.Vector3(0, 0.62, 0)).project(camera);
    if(p.z > 1){ d.style.display = "none"; return; }
    d.style.display = "";
    d.style.left = ((p.x + 1)/2*r.width + r.left - vr.left) + "px";
    d.style.top = ((1 - p.y)/2*r.height + r.top - vr.top) + "px";
    const iu = hrtsInUit(o), dem = iu.uit > 0 ? iu.in/iu.uit : 0;
    d.innerHTML = "";
    d.append(el("b", {}, o.naam), el("div", {}, vert("in") + " " + lengteKort(iu.in)), el("div", {class: "uit"}, vert("uit") + " " + lengteKort(iu.uit)),
      el("div", {class: "klein"}, iu.in < 1e-15 ? vert("geen trilling") : dem > 1e6 ? vert("meer dan 1.000.000× stiller") : dem >= 1 ? getal(dem, dem < 10 ? 1 : 0).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "× " + vert("stiller") : vert("versterkt!")));
  });
}

/* ---------------- tik: elke beeldverversing ---------------- */
let _trilLaatst = performance.now();
function trilOmhulling(b, t){
  if(b.aanhoudend) return Math.min(1, t/0.3);
  if(t < 0.1) return t/0.1;
  if(t < b.lengte) return 1;
  return Math.exp(-(t - b.lengte)/0.4);                  // daarna snel uitdoven
}
function tickTrilling(){
  const nu = performance.now(), dt = Math.min(0.05, (nu - _trilLaatst)/1000); _trilLaatst = nu;
  if(!TRIL.actief) return;
  let klaar = false;
  TRIL.bronnen = TRIL.bronnen.filter(b => {
    const t = (nu - b.t0)/1000;
    b.env = trilOmhulling(b, t);
    if(b.ring){ b.ring.material.opacity = 0.2 + 0.7*b.env; b.vlak.material.opacity = 0.04 + 0.16*b.env; }
    if(!b.aanhoudend && t > b.lengte + 2.5){ trilBronWeg(b); klaar = true; return false; }
    return true;
  });
  if(!TRIL.bronnen.length){ trilStop(); log("Trilling voorbij.", "ok"); return; }
  if(klaar) trilPaneelVernieuw();
  TRIL.tSim += dt*(+TRIL.vertraging || 1);
  if(Math.floor(nu/500) !== Math.floor((nu - dt*1000)/500)) trilIsoBij();   // af en toe: is er iets verschoven?
  const V = trilVergroting();
  werk.objecten.forEach(o => trilVisueel(o, V));
  trilLabels();
  trilPaneelLive();
}

/* ---------------- plek aanklikken: elke klik = een plaatselijke trilling ---------------- */
const trilRing = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 64), new THREE.MeshBasicMaterial({color: 0xE6007E, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false}));
trilRing.rotation.x = -Math.PI/2; trilRing.visible = false; trilRing.userData.geenBbox = true; scene.add(trilRing);
/* voorbeeldring onder de muis zolang klikken aan staat */
function trilRingBij(p){
  trilRing.visible = TRIL.kiesPlek && !!p;
  if(!trilRing.visible) return;
  const R = Math.max(0.05, (+TRIL.straal || 500)/1000);
  trilRing.scale.set(R, R, 1); trilRing.position.set(p.x, p.y + 0.003, p.z);
}
function trilPunt(e){
  const h = kiesObjectOp(e);
  let p = h ? h.punt : null;
  if(!p){ zetNDC(e); const q = new THREE.Vector3(); if(raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), q)) p = q; }
  return p;
}
function trilKlik(e){
  if(!TRIL.kiesPlek || e.button !== 0) return;
  if(!e.target || e.target !== renderer.domElement) return;
  e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation();
  if(e.type !== "pointerdown") return;
  const p = trilPunt(e);
  if(p) trilBron(p);
}
["pointerdown", "mousedown", "click", "pointerup", "mouseup"].forEach(t => { const vp = $("#viewport"); if(vp) vp.addEventListener(t, trilKlik, true); });
(function(){ const vp = $("#viewport"); if(vp) vp.addEventListener("pointermove", e => { if(TRIL.kiesPlek && e.target === renderer.domElement) trilRingBij(trilPunt(e)); }); })();
function trilKlikZet(aan){ TRIL.kiesPlek = aan; renderer.domElement.style.cursor = aan ? "crosshair" : ""; if(!aan) trilRing.visible = false; }

/* ---------------- zwevende vensters ---------------- */
(function trilCss(){
  const s = document.createElement("style");
  s.textContent = `
  .zweef{position:absolute; z-index:20; background:rgba(26,32,40,.97); border:1px solid var(--line); border-radius:10px; box-shadow:0 10px 30px rgba(0,0,0,.45); color:var(--text); font-size:12px; min-width:220px;}
  .zweef .zw-kop{display:flex; align-items:center; gap:8px; padding:7px 10px; cursor:move; border-bottom:1px solid var(--line); user-select:none; font-size:11px; letter-spacing:.1em; text-transform:uppercase; color:var(--muted);}
  .zweef .zw-sub{margin:8px 0 2px; font-size:11px; letter-spacing:.08em; text-transform:uppercase; color:var(--muted);}
  .zweef .zw-kop b{flex:1; color:var(--text); font-weight:600;}
  .zweef .zw-kop button{background:transparent; border:0; color:var(--muted); font-size:16px; cursor:pointer; line-height:1;}
  .zweef .zw-kop button:hover{color:#fff;}
  .zweef .zw-in{padding:9px 10px;}
  .zweef .zw-rij{display:flex; align-items:center; gap:6px; margin:5px 0;}
  .zweef .zw-rij label{flex:0 0 92px; color:var(--muted);}
  .zweef .zw-rij label.zw-vink{flex:0 0 auto; display:flex; gap:4px; align-items:center; color:var(--text);}
  #trilVenster{width:320px;} #bkVenster{width:300px;} #trilVenster .btn{white-space:normal;}
  .zweef .zw-rij select, .zweef .zw-rij input[type=number]{flex:1; min-width:0; background:var(--panel-2); color:var(--text); border:1px solid var(--line); border-radius:6px; padding:3px 5px; font:inherit;}
  .zweef .zw-getal{font-size:18px; font-weight:700; color:#fff;}
  .zweef .zw-meter{display:grid; grid-template-columns:auto auto; gap:2px 8px; margin-top:6px; max-width:330px;}
  #ifVenster .zw-meter{grid-template-columns:1fr; gap:0;} #ifVenster .zw-meter span:nth-child(even){margin-bottom:3px; text-align:left;}
  .zweef .zw-meter .uit{color:#E6007E;}
  .zweef canvas{display:block; border-radius:6px; border:1px solid #9AA3B2; background:#fff;}
  .zweef .zw-knop{width:100%; margin-top:8px;}
  .zweef .zw-knop.aan{background:#c0392b;}
  .tril-label{position:absolute; transform:translate(-50%,-100%); pointer-events:none; z-index:6; background:rgba(20,25,33,.9); border:1px solid #E6007E; border-radius:8px; padding:4px 8px; font-size:11px; color:#E8ECF2; white-space:nowrap; text-align:center;}
  .tril-label .uit{color:#ff7ac0; font-weight:700;}
  .tril-label .klein{color:#9AA3B2; font-size:10px;}
  #weergave .optknop{color:#ff7ac0;}
  #weergave .optknop.aan{background:#E6007E; color:#fff;}`;
  document.head.append(s);
})();
function zweefVenster(id, titel, standaard){
  let w = document.getElementById(id);
  if(w) return w;
  const vp = $("#viewport");
  const pos = (() => { try{ return JSON.parse(localStorage.getItem("robolab_zweef_" + id)) || standaard; } catch(e){ return standaard; } })();
  const sluit = el("button", {title: "Sluiten", onclick: () => zweefZet(id, false)}, "×");
  const kop = el("div", {class: "zw-kop"}, el("b", {}, titel), sluit);
  const inh = el("div", {class: "zw-in"});
  w = el("div", {class: "zweef", id}, kop, inh);
  w.style.left = pos.x + "px"; w.style.top = pos.y + "px";
  vp.append(w);
  kop.addEventListener("pointerdown", e => {
    if(e.target === sluit) return;
    e.preventDefault(); e.stopPropagation();
    const sx = e.clientX, sy = e.clientY, ox = w.offsetLeft, oy = w.offsetTop, vr = vp.getBoundingClientRect();
    const mv = ev => {
      w.style.left = optKlem(ox + ev.clientX - sx, 0, vr.width - 60) + "px";
      w.style.top = optKlem(oy + ev.clientY - sy, 0, vr.height - 30) + "px";
    };
    const op = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", op);
      try{ localStorage.setItem("robolab_zweef_" + id, JSON.stringify({x: w.offsetLeft, y: w.offsetTop})); } catch(x){} };
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", op);
  });
  ["pointerdown", "mousedown", "wheel", "click"].forEach(t => w.addEventListener(t, e => e.stopPropagation()));
  return w;
}
const ZWEEF = {ifVenster: false, trilVenster: false};
try{ Object.assign(ZWEEF, JSON.parse(localStorage.getItem("robolab_zweef_open") || "{}")); } catch(e){}
function zweefZet(id, open){
  ZWEEF[id] = open;
  try{ localStorage.setItem("robolab_zweef_open", JSON.stringify(ZWEEF)); } catch(e){}
  const w = document.getElementById(id);
  if(!open){ if(w) w.remove(); if(id === "bkVenster" && typeof BK !== "undefined"){ Object.assign(BK, {rest: "normaal", uit: 0, snede: false}); bkToepassen(); } }
  else if(id === "ifVenster") ifVensterBouw(); else if(id === "bkVenster") bkPaneelBouw(); else trilPaneelBouw();
  document.querySelectorAll("#weergave .optknop").forEach(b => b.classList.toggle("aan", !!ZWEEF[b.dataset.zweef]));
}

/* ---------------- pop-up: interferogram ---------------- */
const ifSignaal = [];                     // [{t, h}] helderheid in het midden
const IFP_N = 200;
function ifSchijf(){
  const g = gekozenId ? objById(gekozenId) : null;
  return g && g.soort === "schijf" ? g : werk.objecten.find(o => o.soort === "schijf");
}
function ifVensterBouw(){
  const w = zweefVenster("ifVenster", vert("Interferogram"), {x: 14, y: 54});
  const inh = w.querySelector(".zw-in"); inh.innerHTML = "";
  inh.append(
    el("canvas", {id: "ifpBeeld", width: IFP_N, height: IFP_N, style: "width:200px;height:200px"}),
    el("canvas", {id: "ifpSignaal", width: 200, height: 56, style: "width:200px;height:56px;margin-top:6px"}),
    el("div", {class: "zw-meter", id: "ifpGetallen"}));
  ifVensterTeken(true);
}
let _ifpTel = 0;
function ifVensterTeken(nu){
  const w = document.getElementById("ifVenster"); if(!w) return;
  if(!nu && (++_ifpTel % (TRIL.actief ? 1 : 1))) return;
  const o = ifSchijf(), cv = document.getElementById("ifpBeeld"), sg = document.getElementById("ifpSignaal"), gt = document.getElementById("ifpGetallen");
  if(!cv || !sg || !gt) return;
  w.querySelector(".zw-kop b").textContent = vert("Interferogram") + (o ? " · " + o.naam : "");
  if(!o){ const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, IFP_N, IFP_N); gt.innerHTML = ""; gt.append(el("span", {}, vert("Geen schietschijf in de werkruimte."))); return; }
  const veld = optKlem(+o.veld || 40, 1, 600), res = interferogram(o, IFP_N, veld);
  tekenInterferogram(cv, res.I, IFP_N, false);
  const g = cv.getContext("2d");
  g.strokeStyle = "rgba(26,43,95,0.35)"; g.beginPath(); g.moveTo(IFP_N/2, 0); g.lineTo(IFP_N/2, IFP_N); g.moveTo(0, IFP_N/2); g.lineTo(IFP_N, IFP_N/2); g.stroke();
  g.fillStyle = "#1A2B5F"; g.font = "11px Arial"; g.fillText(veld + " mm", 6, IFP_N - 6);
  /* signaal: helderheid in het midden over de laatste seconden */
  const t = performance.now()/1000;
  if(res.midden !== undefined){ ifSignaal.push({t, h: res.midden}); while(ifSignaal.length && t - ifSignaal[0].t > 6) ifSignaal.shift(); }
  const sx = sg.getContext("2d"), W = 200, H = 56;
  sx.fillStyle = "#fff"; sx.fillRect(0, 0, W, H);
  sx.strokeStyle = "#e3e6ec"; sx.beginPath(); sx.moveTo(0, 4); sx.lineTo(W, 4); sx.moveTo(0, H - 4); sx.lineTo(W, H - 4); sx.stroke();
  sx.strokeStyle = "#E6007E"; sx.lineWidth = 1.5; sx.beginPath();
  ifSignaal.forEach((p, i) => { const x = W - (t - p.t)/6*W, y = H - 4 - Math.min(1, p.h)*(H - 8); i ? sx.lineTo(x, y) : sx.moveTo(x, y); });
  sx.stroke(); sx.fillStyle = "#555"; sx.font = "10px Arial"; sx.fillText(vert("helderheid midden, laatste 6 s"), 4, 14);
  /* getallen */
  const raak = res.raak;
  let arm = null;
  if(raak.length >= 2){
    const v = raak[1].L - raak[0].L;
    if(TRIL.actief && TRIL.rust === null) TRIL.rust = v;
    arm = v - (TRIL.actief && TRIL.rust !== null ? TRIL.rust : v);
  }
  gt.innerHTML = "";
  gt.append(
    el("span", {}, vert("Helderheid midden")), el("span", {class: "zw-getal"}, getal((res.midden || 0)*100, 0) + " %"),
    el("span", {}, vert("Contrast")), el("span", {}, getal(res.contrast*100, 0) + " %"),
    el("span", {}, vert("Armverschil t.o.v. rust")), el("span", {class: "uit"}, arm === null ? "—" : (arm >= 0 ? "+" : "") + lengteKort(arm) + (raak[0] ? " (" + getal(arm/raak[0].lambda, 2) + " λ)" : "")),
    el("span", {}, vert("Stralen op de schijf")), el("span", {}, String(raak.length)));
}

/* ---------------- paneel: aardschok ---------------- */
function trilPaneelBouw(){
  const w = zweefVenster("trilVenster", vert("Aardschok"), {x: 262, y: 54});
  const inh = w.querySelector(".zw-in"); inh.innerHTML = "";
  const sterkteGetal = el("input", {type: "number", min: 0, max: 10, step: 0.1, value: TRIL.intensiteit});
  const sterkteSchuif = el("input", {type: "range", min: 0, max: 10, step: 0.1, value: TRIL.intensiteit, style: "flex:1"});
  const amp = el("div", {class: "notitie", style: "margin:2px 0 6px"});
  const zetSterkte = v => { TRIL.intensiteit = Math.round(optKlem(+v || 0, 0, 10)*10)/10; sterkteGetal.value = TRIL.intensiteit; sterkteSchuif.value = TRIL.intensiteit;
    amp.textContent = vert("Grondtrilling ongeveer ") + lengteKort(trilAmplitude(TRIL.intensiteit)) + " RMS"; trilBewaar();
    TRIL.bronnen.forEach(b => { if(!b.plek && b.sterkte !== TRIL.intensiteit){ b.sterkte = TRIL.intensiteit; b.comps = trilMaakComps(b.sterkte, b.soort); werk.objecten.forEach(o => { o._hCache = null; }); } }); };
  sterkteGetal.addEventListener("change", () => zetSterkte(String(sterkteGetal.value).replace(",", ".")));
  sterkteSchuif.addEventListener("input", () => zetSterkte(sterkteSchuif.value));
  zetSterkte(TRIL.intensiteit);
  const kies = (opties, waarde, fn) => el("select", {onchange: e => { fn(e.target.value); trilBewaar(); }}, ...opties.map(([v, t]) => el("option", {value: v, selected: String(v) === String(waarde)}, t)));
  const lengteVeld = el("input", {type: "number", min: 0.1, max: 600, step: 0.1, value: TRIL.lengte, disabled: TRIL.aanhoudend,
    onchange: e => { TRIL.lengte = optKlem(+String(e.target.value).replace(",", ".") || 2, 0.1, 600); e.target.value = TRIL.lengte; trilBewaar(); }});
  const gebiedRij = el("div");
  const tekenGebied = () => {
    gebiedRij.innerHTML = "";
    if(TRIL.gebied !== "plek") return;
    gebiedRij.append(
      el("div", {class: "zw-rij"}, el("label", {}, vert("Straal gebied")), el("input", {type: "number", min: 50, step: 50, value: TRIL.straal, onchange: e => { TRIL.straal = optKlem(+e.target.value || 500, 50, 10000); trilBewaar(); }}), el("span", {}, "mm")),
      el("button", {class: "btn " + (TRIL.kiesPlek ? "prim" : "ghost"), id: "trilKlikKnop", style: "width:100%", onclick: () => { trilKlikZet(!TRIL.kiesPlek); tekenGebied(); }},
        TRIL.kiesPlek ? vert("Klikken staat aan: elke klik in 3D geeft een trilling (Esc = stop)") : vert("Klikken aanzetten: elke klik in 3D geeft een trilling")));
  };
  /* isolatie: snel alles aan of uit */
  const isoAlle = soorten => werk.objecten.filter(o => soorten.includes(o.soort));
  const isoVink = (lab, soorten) => {
    const lijst = isoAlle(soorten);
    return el("label", {class: "zw-rij", style: "gap:6px"}, el("input", {type: "checkbox", checked: lijst.length > 0 && lijst.every(o => o.isoAan), disabled: !lijst.length,
      onchange: e => { lijst.forEach(o => { o.isoAan = e.target.checked; }); trilIsoBij(); werk.objecten.forEach(o => { o._hCache = null; }); bewaarAuto(); optiekVernieuw(); herhaalAlles(true); }}),
      el("span", {}, vert(lab) + (lijst.length ? "" : " (" + vert("geen") + ")")));
  };
  inh.append(
    el("div", {class: "zw-rij"}, el("label", {}, vert("Sterkte (0–10)")), sterkteSchuif, sterkteGetal), amp,
    el("div", {class: "zw-rij"}, el("label", {}, vert("Soort")), kies(Object.entries(TRIL_BANDEN).map(([k, b]) => [k, vert(b.naam)]), TRIL.soort, v => { TRIL.soort = v; })),
    el("div", {class: "zw-rij"}, el("label", {}, vert("Lengte")), lengteVeld, el("span", {}, "s"),
      el("label", {class: "zw-vink"}, el("input", {type: "checkbox", checked: TRIL.aanhoudend, onchange: e => { TRIL.aanhoudend = e.target.checked; lengteVeld.disabled = TRIL.aanhoudend; trilBewaar(); }}), el("span", {}, vert("aanhoudend")))),
    el("div", {class: "zw-rij"}, el("label", {}, vert("Waar")), kies([["alles", vert("Hele werkruimte")], ["plek", vert("Plaatselijk, per muisklik")]], TRIL.gebied, v => { TRIL.gebied = v; if(v !== "plek") trilKlikZet(false); tekenGebied(); })),
    gebiedRij,
    el("div", {class: "zw-rij"}, el("label", {}, vert("Tijd")), kies([[1, vert("echt (1×)")], [0.1, vert("10× trager")], [0.01, vert("100× trager")], [0.001, vert("1000× trager")]], TRIL.vertraging, v => { TRIL.vertraging = +v; })),
    el("label", {class: "zw-rij", style: "gap:6px"}, el("input", {type: "checkbox", checked: TRIL.vergroot, onchange: e => { TRIL.vergroot = e.target.checked; trilBewaar(); }}), el("span", {}, vert("Beweging vergroot tonen in 3D"))),
    el("div", {class: "zw-sub"}, vert("Isolatie (luchtveren)")),
    isoVink("Tafels geïsoleerd", ["tafel"]),
    isoVink("Verdelers geïsoleerd", ["verdeler"]),
    isoVink("Spiegels, laser en schijf geïsoleerd", ["spiegel", "laser", "schijf"]),
    el("div", {class: "notitie", style: "margin:0 0 6px"}, vert("Alles op een geïsoleerde tafel krijgt de gedempte trilling van de tafel. Eigenfrequentie en Q stel je per onderdeel in de zijbalk in.")),
    el("div", {class: "knoppen", style: "display:flex;gap:6px"},
      TRIL.gebied === "alles" ? el("button", {class: "btn prim zw-knop", id: "trilKnop", style: "flex:1", onclick: () => trilBron(null)}, "▶ " + vert("Aardschok")) : null,
      el("button", {class: "btn ghost zw-knop", id: "trilStopKnop", style: "flex:1", disabled: !TRIL.actief, onclick: () => trilStop()}, "■ " + vert("Stop alles"))),
    el("div", {class: "zw-meter", id: "trilMeter"}));
  tekenGebied();
  trilPaneelLive();
}
function trilPaneelVernieuw(){ if(document.getElementById("trilVenster")) trilPaneelBouw(); }
let _trilPaneelT = 0;
function trilPaneelLive(){
  const m = document.getElementById("trilMeter"); if(!m) return;
  const nu = performance.now(); if(TRIL.actief && nu - _trilPaneelT < 200) return; _trilPaneelT = nu;
  m.innerHTML = "";
  if(!TRIL.actief){ m.append(el("span", {class: "notitie", style: "grid-column:1/3;margin:0"}, vert("Start een aardschok. Je ziet hier per HRTS hoeveel trilling binnenkomt (in) en hoeveel er bij de spiegel overblijft (uit)."))); return; }
  m.append(el("span", {}, vert("Trillingen actief")), el("span", {}, String(TRIL.bronnen.length)));
  werk.objecten.filter(o => o.soort === "hrts").forEach(o => {
    const iu = hrtsInUit(o);
    m.append(el("span", {}, o.naam + " " + vert("grond")), el("span", {}, lengteKort(trilGrondBij(o))),
      el("span", {}, o.naam + " " + vert("in")), el("span", {}, lengteKort(iu.in)), el("span", {}, o.naam + " " + vert("uit")), el("span", {class: "uit"}, lengteKort(iu.uit)));
  });
  if(TRIL.vergroot) m.append(el("span", {class: "notitie", style: "grid-column:1/3;margin:4px 0 0"}, vert("Beweging in 3D vergroot: ×") + getal(trilVergroting(), 0).replace(/\B(?=(\d{3})+(?!\d))/g, ".")));
}

/* zijbalkblok: isolatie van een tafel of optisch onderdeel */
function isoBlok(o){
  const her = () => { trilIsoBij(); werk.objecten.forEach(x => { x._hCache = null; }); bewaarAuto(); optiekVernieuw(); };
  const t = isoTrap(o), uitleg = el("div", {class: "notitie"});
  const vul = () => { const tt = isoTrap(o), h = enkelH(100, tt), h20 = enkelH(20, tt);
    uitleg.textContent = o.isoAan ? vert("Bij 20 Hz komt nog ") + getal(100*Math.hypot(...h20), 2) + "% " + vert("door, bij 100 Hz nog ") + getal(100*Math.hypot(...h), 3) + "%." : vert("Uit: dit onderdeel beweegt mee met wat eronder staat."); };
  const bl = blok(o.soort === "tafel" ? "Isolatie (luchtveren)" : "Isolatie",
    el("label", {class: "rij", style: "display:flex;gap:8px;align-items:center"},
      el("input", {type: "checkbox", checked: !!o.isoAan, onchange: e => { o.isoAan = e.target.checked; her(); vul(); }}), el("span", {}, "Geïsoleerd")),
    rij("Eigenfrequentie", getalVeld(+o.isoF || t.f0, w => { o.isoF = optKlem(w, 0.1, 50); her(); vul(); }, {min: 0.1, stap: 0.5}), el("span", {class: "eenheid"}, "Hz")),
    rij("Q (demping)", getalVeld(+o.isoQ || t.Q, w => { o.isoQ = optKlem(w, 0.3, 100); her(); vul(); }, {min: 0.3, stap: 1}), el("span", {class: "eenheid"}, "")),
    uitleg,
    el("div", {class: "notitie"}, o.soort === "tafel"
      ? "Een optische tafel op luchtveren. Alles wat op deze tafel staat (ook de HRTS) krijgt de gedempte trilling. Lagere eigenfrequentie = minder trilling bij hoge frequenties."
      : "Eigen isolatie van dit onderdeel. Staat het op een geïsoleerde tafel, dan komt deze demping er nog bij."));
  vul();
  return bl;
}

/* knoppen in de weergavebalk */
(function trilKnoppen(){
  const balk = $("#weergave"); if(!balk) return;
  balk.append(el("span", {style: "width:1px;background:var(--line);margin:3px 4px"}),
    el("button", {class: "optknop", "data-zweef": "ifVenster", title: "Interferogram als zwevend venster", onclick: () => zweefZet("ifVenster", !ZWEEF.ifVenster)}, "◎ Interferogram"),
    el("button", {class: "optknop", "data-zweef": "trilVenster", title: "Aardschok geven", onclick: () => zweefZet("trilVenster", !ZWEEF.trilVenster)}, "〰 Aardschok"));
  setTimeout(() => { if(ZWEEF.ifVenster) zweefZet("ifVenster", true); if(ZWEEF.trilVenster) zweefZet("trilVenster", true); }, 0);
})();
document.addEventListener("keydown", e => { if(e.key === "Escape" && TRIL.kiesPlek){ trilKlikZet(false); trilPaneelVernieuw(); } });

/* ---------------- HRTS: zijbalkblok demping + overdrachtsgrafiek ---------------- */
function hrtsDempingBlok(c, o){
  const her = fn => w => { fn(w); o._hCache = null; bewaarAuto(); herhaalAlles(true); };
  const vink = (k, tekst) => el("label", {class: "rij", style: "display:flex;gap:8px;align-items:center"},
    el("input", {type: "checkbox", checked: o[k] !== false, onchange: e => { o[k] = e.target.checked; o._hCache = null; bewaarAuto(); herhaalAlles(true); }}), el("span", {}, tekst));
  const cv = el("canvas", {width: 320, height: 150, style: "width:100%;max-width:320px;display:block;margin:6px auto;background:#fff;border:1px solid #9AA3B2;border-radius:6px"});
  hrtsBode(cv, o);
  const at = 100, h100 = hrtsH(o, at)[2], d100 = 1/Math.hypot(h100[0], h100[1]);
  c.append(blok("HRTS-demping",
    vink("passief", "Passieve demping (drie slingers)"),
    rij("Eigenfrequentie 1", getalVeld(o.f1, her(w => { o.f1 = optKlem(w, 0.1, 50); }), {stap: 0.1, min: 0.1}), el("span", {class: "eenheid"}, "Hz")),
    rij("Eigenfrequentie 2", getalVeld(o.f2, her(w => { o.f2 = optKlem(w, 0.1, 50); }), {stap: 0.1, min: 0.1}), el("span", {class: "eenheid"}, "Hz")),
    rij("Eigenfrequentie 3", getalVeld(o.f3, her(w => { o.f3 = optKlem(w, 0.1, 50); }), {stap: 0.1, min: 0.1}), el("span", {class: "eenheid"}, "Hz")),
    rij("Kwaliteit Q (passief)", getalVeld(o.qPassief, her(w => { o.qPassief = optKlem(w, 0.5, 1000); }), {stap: 5, min: 0.5}), null),
    vink("actief", "Actieve demping (BOSEMs)"),
    rij("Versterking", getalVeld(o.versterking, her(w => { o.versterking = optKlem(w, 0, 1000); }), {stap: 1, min: 0}), null),
    cv,
    el("div", {class: "notitie"}, "Grafiek: hoeveel van de grondtrilling bij de spiegel aankomt, per frequentie (log-schaal). Grijs = alleen passief. Magenta = met de huidige instellingen. Boven de lijn 1 wordt de trilling versterkt (resonantie), eronder gedempt. Het gekleurde vlak is de band van de gekozen aardschok."),
    el("div", {class: "notitie"}, "Bij 100 Hz: " + (d100 > 1e6 ? "meer dan 1.000.000× stiller (in het model; in het echt beperken andere trillingspaden dit)." : d100 >= 1 ? getal(d100, 0).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "× stiller." : "niet gedempt.") + " Actieve demping maakt de pieken bij de eigenfrequenties lager. Waarden zijn schattingen; vul ze aan met metingen aan de echte HRTS.")));
}
function hrtsBode(cv, o){
  const g = cv.getContext("2d"), W = cv.width, H = cv.height, L = 34, B = 18;
  const fx = f => L + (Math.log10(f) + 1)/4*(W - L - 6);          // 0,1 .. 1000 Hz
  const yMin = -18, yMax = 3, fy = v => 6 + (yMax - Math.log10(Math.max(1e-30, v)))/(yMax - yMin)*(H - 6 - B);
  g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
  const band = (TRIL_BANDEN[TRIL.soort] || TRIL_BANDEN.hoog).f;
  g.fillStyle = "rgba(230,0,126,0.08)"; g.fillRect(fx(band[0]), 6, fx(band[1]) - fx(band[0]), H - 6 - B);
  g.strokeStyle = "#e3e6ec"; g.fillStyle = "#666"; g.font = "9px Arial"; g.lineWidth = 1;
  for(let e = -1; e <= 3; e++){ const x = fx(Math.pow(10, e)); g.beginPath(); g.moveTo(x, 6); g.lineTo(x, H - B); g.stroke(); g.fillText(e < 0 ? "0,1" : String(Math.pow(10, e)), x - 6, H - 5); }
  for(let e = yMin; e <= yMax; e += 3){ const y = fy(Math.pow(10, e)); g.beginPath(); g.moveTo(L, y); g.lineTo(W, y); g.stroke(); g.fillText("10" + (e < 0 ? "⁻" : "") + String(Math.abs(e)).split("").map(c => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+c]).join(""), 2, y + 3); }
  g.strokeStyle = "#1A2B5F"; g.beginPath(); g.moveTo(L, fy(1)); g.lineTo(W, fy(1)); g.stroke();
  g.fillText("Hz", W - 16, H - 5);
  const lijn = (obj, kleur, dik) => {
    g.strokeStyle = kleur; g.lineWidth = dik; g.beginPath();
    for(let i = 0; i <= 300; i++){ const f = Math.pow(10, -1 + 4*i/300), [re, im] = hrtsH(obj, f)[2], y = fy(Math.hypot(re, im)); i ? g.lineTo(fx(f), y) : g.moveTo(fx(f), y); }
    g.stroke();
  };
  lijn(Object.assign({}, o, {actief: false, passief: true}), "#9AA3B2", 1.5);
  lijn(o, "#E6007E", 2);
}
