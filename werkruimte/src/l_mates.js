/* ============================================================
   Koppelingen (mates) zoals in SolidWorks, met bematingen
   Een koppeling legt een vlak van object B (beweegt mee) vast
   ten opzichte van een vlak van object A (blijft staan).
   Soorten: samenvallend · afstand · parallel · haaks · hoek · midden · vergrendelen
   ============================================================ */
werk.mates = [];
werk.mateTeller = 1;
werk.bematingen = true;
let _matesBezig = false;

const MATE_SOORTEN = {
  samenvallend: "Samenvallend (vlakken tegen elkaar)",
  afstand:      "Afstand (vlakken op afstand)",
  parallel:     "Parallel",
  haaks:        "Haaks",
  hoek:         "Hoek",
  midden:       "Midden op midden",
  punt:         "Punt op punt (montagepunten)",
  vergrendel:   "Vergrendelen (vaste stand)",
};
const VLAK_NAAM = {"+z": "Boven", "-z": "Onder", "+x": "Rechts (+X)", "-x": "Links (−X)", "+y": "Achter (+Y)", "-y": "Voor (−Y)", "mp": "Montagepunt"};
/* het montagepunt: midden van het bevestigingsvlak. Slede, tafel, blok en band: midden bovenop (plaat). De rest (robot, motor, ...): midden onderaan. */
const mpVlak = o => ["slede", "tafel", "blok", "loopband", "zone", "qr"].includes(o.soort) ? "+z" : "-z";
const heeftMate = o => werk.mates.some(m => m.b === o.id);

/* ---- vlakken van een object ---- */
function lokaleBox(o){
  if(o.soort === "robot"){
    const top = Math.max(0, (o.rob && o.rob.sokkelH) || 0);
    return new THREE.Box3(new THREE.Vector3(-SOKKEL_R, 0, -SOKKEL_R), new THREE.Vector3(SOKKEL_R, top, SOKKEL_R));
  }
  o.groep.updateMatrixWorld(true);
  const inv = o.groep.matrixWorld.clone().invert();
  const bb = new THREE.Box3();
  const bewegend = o.soort === "cilinder" && o.vis ? [o.vis.stang, o.vis.plaat] : [];
  o.groep.traverse(m => {
    if(!m.isMesh || m.userData.isLabel || m.userData.geenBbox || !m.visible || bewegend.includes(m)) return;
    if(!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    bb.union(m.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(m.matrixWorld)));
  });
  if(bb.isEmpty()) bb.set(new THREE.Vector3(-0.02, 0, -0.02), new THREE.Vector3(0.02, 0.04, 0.02));
  return bb;
}
function vlakGeom(o, vlak){
  if(vlak === "mp") vlak = mpVlak(o);
  const as = vlak[1], teken = vlak[0] === "+" ? 1 : -1;
  const nl = APP_AS[as].clone().multiplyScalar(teken);              // normaal in het frame van de groep
  const bb = (o.soort === "slede" && vlak === "+z") ? asPlaatBox(o) : lokaleBox(o);     // "Boven" van een slede = de bevestigingsplaat
  const mid = bb.getCenter(new THREE.Vector3()), gr = bb.getSize(new THREE.Vector3());
  const cl = mid.clone();
  ["x", "y", "z"].forEach(k => { if(Math.abs(nl[k]) > 0.5) cl[k] = nl[k] > 0 ? bb.max[k] : bb.min[k]; });
  const k = Math.abs(nl.x) > 0.5 ? "x" : Math.abs(nl.y) > 0.5 ? "y" : "z";
  const ov = ["x", "y", "z"].filter(a => a !== k);
  const q = o.groep.quaternion;
  const ul = new THREE.Vector3(); ul[ov[0]] = 1; const vl = new THREE.Vector3(); vl[ov[1]] = 1;
  return {
    c: o.groep.localToWorld(cl), n: nl.clone().applyQuaternion(q).normalize(),
    uW: ul.applyQuaternion(q).multiplyScalar(gr[ov[0]]), vH: vl.applyQuaternion(q).multiplyScalar(gr[ov[1]]),
  };
}
/* welk vlak van het object ligt het dichtst bij een (wereld)normaal */
function vlakVanNormaal(o, nW){
  const nl = nW.clone().applyQuaternion(o.groep.quaternion.clone().invert());
  let best = "+z", bd = -2;
  ["x", "y", "z"].forEach(a => [1, -1].forEach(s => {
    const d = nl.dot(APP_AS[a].clone().multiplyScalar(s));
    if(d > bd){ bd = d; best = (s > 0 ? "+" : "-") + a; }
  }));
  return best;
}

/* ---- oplossen ---- */
function zetStandVanGroep(o){
  const p = o.groep.position;
  o.x = p.x*1000; o.y = -p.z*1000; o.z = p.y*1000;
  zetRotatieVanQuat(o, o.groep.quaternion);
}
function draaiOmPunt(o, dq, punt){
  o.groep.position.sub(punt).applyQuaternion(dq).add(punt);
  o.groep.quaternion.premultiply(dq);
  o.groep.updateMatrixWorld(true);
}
function loodrecht(v, n){ return v.clone().addScaledVector(n, -v.dot(n)); }
function anderLoodrecht(n){ const t = Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0); return loodrecht(t, n).normalize(); }

function losVoorObject(B){
  const lijst = werk.mates.filter(m => m.b === B.id && objById(m.a));
  if(!lijst.length) return false;
  B.groep.position.set(B.x/1000, B.z/1000, -B.y/1000);
  B.groep.quaternion.copy(quatVanObject(B));
  B.groep.updateMatrixWorld(true);
  const vast = [];                                                 // al vastgelegde draaiassen (wereld)
  for(let pas = 0; pas < 3; pas++){
    for(const m of lijst){
      const A = objById(m.a);
      A.groep.updateMatrixWorld(true);
      if(m.soort === "vergrendel"){
        if(!m.rel) continue;
        const p = new THREE.Vector3().fromArray(m.rel.p), qr = new THREE.Quaternion().fromArray(m.rel.q);
        B.groep.position.copy(A.groep.localToWorld(p));
        B.groep.quaternion.copy(A.groep.quaternion).multiply(qr);
        B.groep.updateMatrixWorld(true);
        continue;
      }
      const fa = vlakGeom(A, m.fa);
      let fb = vlakGeom(B, m.fb);
      if(["samenvallend", "afstand", "parallel", "haaks", "hoek", "punt"].includes(m.soort)){
        let want = null;
        if(m.soort === "haaks"){ const l = loodrecht(fb.n, fa.n); want = l.lengthSq() > 1e-6 ? l.normalize() : anderLoodrecht(fa.n); }
        else if(m.soort === "hoek"){
          let t = loodrecht(fb.n, fa.n); t = t.lengthSq() > 1e-6 ? t.normalize() : anderLoodrecht(fa.n);
          const al = (m.hoek || 0)*D2R;
          want = fa.n.clone().multiplyScalar(Math.cos(al)).addScaledVector(t, Math.sin(al)).normalize();
        } else want = fa.n.clone().multiplyScalar(m.flip ? 1 : -1);
        // draaien: eerst om een reeds vastgelegde as (alleen draaien om die as), anders de kortste draai
        if(!vast.length){
          const dq = new THREE.Quaternion().setFromUnitVectors(fb.n, want);
          draaiOmPunt(B, dq, fb.c);
          vast.push(fa.n.clone());
        } else {
          const L = vast[0];
          if(Math.abs(want.dot(L)) < 0.02){
            const p1 = loodrecht(fb.n, L).normalize(), p2 = loodrecht(want, L).normalize();
            let ang = Math.atan2(new THREE.Vector3().crossVectors(p1, p2).dot(L), p1.dot(p2));
            draaiOmPunt(B, new THREE.Quaternion().setFromAxisAngle(L, ang), fb.c);
            if(vast.length < 2) vast.push(fa.n.clone());
          }
        }
        fb = vlakGeom(B, m.fb);
      }
      if(m.soort === "samenvallend" || m.soort === "afstand"){
        const s = fb.c.clone().sub(fa.c).dot(fa.n);
        const d = m.soort === "afstand" ? (m.d || 0)/1000 : 0;
        B.groep.position.addScaledVector(fa.n, d - s);
        B.groep.updateMatrixWorld(true);
      } else if(m.soort === "punt"){                               // de twee montagepunten vallen volledig samen
        B.groep.position.add(fa.c.clone().sub(fb.c));
        B.groep.updateMatrixWorld(true);
      } else if(m.soort === "midden"){
        const dl = fa.c.clone().sub(fb.c); dl.addScaledVector(fa.n, -dl.dot(fa.n));
        B.groep.position.add(dl);
        B.groep.updateMatrixWorld(true);
      }
    }
  }
  zetStandVanGroep(B);
  return true;
}
function matesToepassen(o){
  if(_matesBezig || !werk.mates.length) return;
  _matesBezig = true;
  try{
    const wacht = [o], gezien = new Set();
    let stappen = 0;
    while(wacht.length && stappen++ < 60){
      const cur = wacht.shift();
      if(werk.mates.some(m => m.b === cur.id) && !gezien.has(cur.id + "b")){
        gezien.add(cur.id + "b");
        if(!(isExt(cur)) && losVoorObject(cur)) plaatsLaag(cur);
      }
      werk.mates.filter(m => m.a === cur.id).forEach(m => { const B = objById(m.b); if(B && !gezien.has(B.id + "b")) wacht.push(B); });
    }
  } finally { _matesBezig = false; }
}

/* ---- maken en bewerken ---- */
function maakMate(a, fa, b, fb, soort){
  const m = {id: "m" + (werk.mateTeller++), a: a.id, fa, b: b.id, fb, soort: soort || "samenvallend", d: 0, hoek: 90, flip: false};
  werk.mates.push(m);
  if(m.soort === "vergrendel") mateVergrendelInit(m);
  matesToepassen(a === b ? a : b); matesToepassen(b);
  bewaarAuto();
  return m;
}
function mateVergrendelInit(m){
  const A = objById(m.a), B = objById(m.b); if(!A || !B) return;
  A.groep.updateMatrixWorld(true);
  m.rel = {p: A.groep.worldToLocal(B.groep.position.clone()).toArray(), q: A.groep.quaternion.clone().invert().multiply(B.groep.quaternion).toArray()};
}
function mateMeet(m){                     // huidige waarden (voor de bemating)
  const A = objById(m.a), B = objById(m.b); if(!A || !B) return null;
  const fa = vlakGeom(A, m.fa), fb = vlakGeom(B, m.fb);
  return {fa, fb, afstand: fb.c.clone().sub(fa.c).dot(fa.n)*1000, hoek: Math.acos(kloppen(fa.n.dot(fb.n), -1, 1))*R2D};
}
function verwijderMate(m){
  werk.mates = werk.mates.filter(x => x !== m);
  mateDimOpruimen(m);
  bewaarAuto();
}
function verwijderMatesVan(o){
  werk.mates.filter(m => m.a === o.id || m.b === o.id).forEach(m => { mateDimOpruimen(m); });
  werk.mates = werk.mates.filter(m => m.a !== o.id && m.b !== o.id);
}
function matesWissen(){ werk.mates.forEach(mateDimOpruimen); werk.mates = []; werk.mateTeller = 1; mateKeuze = null; mateMarkeerWis(); }

/* ---- vlakken kiezen in het 3D-beeld ---- */
let mateModus = "vlak";                    // "vlak" of "punt" (montagepunten)
const mateBol = new THREE.Mesh(new THREE.SphereGeometry(0.012, 16, 12), new THREE.MeshBasicMaterial({color: 0xE6007E, depthTest: false, transparent: true, opacity: 0.9}));
const mateBolVast = new THREE.Mesh(new THREE.SphereGeometry(0.012, 16, 12), new THREE.MeshBasicMaterial({color: 0x5AB8D4, depthTest: false, transparent: true, opacity: 0.95}));
[mateBol, mateBolVast].forEach(m => { m.visible = false; m.renderOrder = 26; scene.add(m); });
function toonPunt(bol, o){ bol.position.copy(vlakGeom(o, "mp").c); bol.visible = true; }
let mateKeuze = null;                      // {id, vlak} van het eerste gekozen vlak (A)
const mateHover = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({color: 0xE6007E, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthTest: false}));
const mateVast = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({color: 0x5AB8D4, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthTest: false}));
[mateHover, mateVast].forEach(m => { m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = 25; scene.add(m); });
function toonVlak(mesh, o, vlak){
  const g = vlakGeom(o, vlak);
  mesh.matrix.makeBasis(g.uW, g.vH, g.n).setPosition(g.c.clone().addScaledVector(g.n, 0.0008));
  mesh.matrixWorldNeedsUpdate = true; mesh.visible = true;
}
function mateMarkeerWis(){ mateHover.visible = false; mateVast.visible = false; mateBol.visible = false; mateBolVast.visible = false; }
function vlakOnderMuis(e){
  const h = kiesObjectOp(e);
  if(!h || !h.normaal) return null;
  const o = objById(h.id); if(!o || isExt(o)) return null;
  return {o, vlak: vlakVanNormaal(o, h.normaal)};
}
function mateHoverBijwerken(e){
  if(werk.bewerk !== "mate"){ mateHover.visible = false; mateBol.visible = false; return; }
  const v = vlakOnderMuis(e);
  if(mateModus === "punt"){ mateHover.visible = false; if(v) toonPunt(mateBol, v.o); else mateBol.visible = false; return; }
  if(v) toonVlak(mateHover, v.o, v.vlak); else mateHover.visible = false;
}
function mateKlik(e){
  const v = vlakOnderMuis(e);
  if(!v){ return; }
  const punt = mateModus === "punt";
  if(punt) v.vlak = "mp";
  if(!mateKeuze){
    mateKeuze = {id: v.o.id, vlak: v.vlak};
    if(punt){ toonPunt(mateBolVast, v.o); toast("Montagepunt 1: " + v.o.naam + ". Klik nu het object dat meebeweegt (bijvoorbeeld de robot)."); }
    else { toonVlak(mateVast, v.o, v.vlak); toast("Vlak 1: " + v.o.naam + " — " + VLAK_NAAM[v.vlak] + ". Kies nu het vlak van het object dat meebeweegt."); }
    return;
  }
  const A = objById(mateKeuze.id);
  if(!A || A === v.o){ if(A === v.o) toast("Kies het tweede vlak op een ander object."); return; }
  const m = maakMate(A, mateKeuze.vlak, v.o, v.vlak, punt ? "punt" : "samenvallend");
  mateKeuze = null; mateMarkeerWis();
  log("Koppeling gemaakt: <b>" + A.naam + "</b> (" + VLAK_NAAM[m.fa] + ") ⇄ <b>" + v.o.naam + "</b> (" + VLAK_NAAM[m.fb] + "). Pas het type aan in Eigenschappen → Koppelingen.", "ok");
  selecteer(v.o.id, "eigenschappen");
}

/* ---- bematingen in het 3D-beeld ---- */
const dimMat = new THREE.LineBasicMaterial({color: 0xF5A623, depthTest: false, transparent: true});
const dimLabels = [];
function mateDimMaak(m){
  const lijn = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), dimMat);
  lijn.renderOrder = 22; lijn.frustumCulled = false;
  const eind1 = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 6), new THREE.MeshBasicMaterial({color: 0xF5A623, depthTest: false}));
  const eind2 = eind1.clone(); eind1.renderOrder = eind2.renderOrder = 23;
  scene.add(lijn, eind1, eind2);
  m._dim = {lijn, eind1, eind2, label: null, tekst: ""};
}
function mateDimOpruimen(m){
  if(!m._dim) return;
  const d = m._dim;
  [d.lijn, d.eind1, d.eind2, d.label].forEach(x => { if(x){ scene.remove(x); if(x.geometry) x.geometry.dispose(); const i = dimLabels.indexOf(x); if(i >= 0) dimLabels.splice(i, 1); } });
  m._dim = null;
}
function matesTekenen(){
  werk.mates.forEach(m => {
    const gekozen = gekozenId === m.a || gekozenId === m.b;
    const toon = ["afstand", "hoek"].includes(m.soort) && (werk.bematingen || gekozen);
    if(!toon){ if(m._dim){ m._dim.lijn.visible = m._dim.eind1.visible = m._dim.eind2.visible = false; if(m._dim.label) m._dim.label.visible = false; } return; }
    const w = mateMeet(m); if(!w){ return; }
    if(!m._dim) mateDimMaak(m);
    const d = m._dim;
    let p1, p2, tekst;
    if(m.soort === "afstand"){
      p2 = w.fb.c.clone(); p1 = p2.clone().addScaledVector(w.fa.n, -(w.afstand/1000));
      tekst = Math.round(w.afstand*10)/10 + " mm";
    } else {
      p1 = w.fb.c.clone(); p2 = w.fb.c.clone().addScaledVector(w.fb.n, 0.05);
      tekst = "∠ " + Math.round(w.hoek*10)/10 + "°";
    }
    d.lijn.visible = d.eind1.visible = d.eind2.visible = true;
    const pos = d.lijn.geometry.attributes.position; pos.setXYZ(0, p1.x, p1.y, p1.z); pos.setXYZ(1, p2.x, p2.y, p2.z); pos.needsUpdate = true;
    d.eind1.position.copy(p1); d.eind2.position.copy(p2);
    if(d.tekst !== tekst){
      if(d.label){ scene.remove(d.label); const i = dimLabels.indexOf(d.label); if(i >= 0) dimLabels.splice(i, 1); }
      d.label = maakLabel(tekst); d.label.scale.multiplyScalar(0.7); d.label.userData.mateId = m.id; d.label.userData.isLabel = true;
      scene.add(d.label); dimLabels.push(d.label); d.tekst = tekst;
    }
    d.label.visible = true;
    d.label.position.copy(p1).add(p2).multiplyScalar(0.5);
    d.label.position.y += 0.012;
  });
}
function mateBemating(e){
  zetNDC(e);
  const h = raycaster.intersectObjects(dimLabels.filter(l => l.visible), false);
  if(!h.length) return false;
  const m = werk.mates.find(x => x.id === h[0].object.userData.mateId); if(!m) return false;
  const nu = m.soort === "hoek" ? m.hoek : m.d;
  const v = prompt(vert(m.soort === "hoek" ? "Hoek (°)" : "Afstand (mm)"), String(Math.round(nu*10)/10));
  if(v === null) return true;
  const w = parseFloat(String(v).replace(",", "."));
  if(isFinite(w)){ if(m.soort === "hoek") m.hoek = w; else m.d = w; matesToepassen(objById(m.a)); matesToepassen(objById(m.b)); herhaalAlles(true); bewaarAuto(); }
  return true;
}
cv.addEventListener("dblclick", e => { if(werk.bewerk !== "pos") mateBemating(e); });


/* ---- paneel in Eigenschappen ---- */
function matesBlok(o){
  const mijn = werk.mates.filter(m => m.a === o.id || m.b === o.id);
  const b = blok("Koppelingen (mates)",
    el("div", {class: "notitie", style: "margin-bottom:6px"}, "Een koppeling legt een vlak van het ene object vast ten opzichte van een vlak van het andere, zoals in SolidWorks. Het tweede object beweegt mee; de vrije richtingen blijven te slepen."));
  if(!mijn.length) b.append(el("div", {class: "leeg-tekst"}, "Nog geen koppelingen."));
  mijn.forEach(m => {
    const A = objById(m.a), B = objById(m.b);
    if(!A || !B) return;
    const toepas = () => { matesToepassen(A); matesToepassen(B); zijbalkPositieVelden(); bewaarAuto(); };
    const sel = el("select", {onchange: e => { m.soort = e.target.value; if(m.soort === "vergrendel") mateVergrendelInit(m); toepas(); herhaalAlles(true); }},
      ...Object.entries(MATE_SOORTEN).map(([k, t]) => el("option", {value: k, selected: k === m.soort}, t)));
    const kaart = el("div", {style: "border:1px solid var(--line);border-radius:8px;padding:8px;margin-top:8px"},
      el("div", {style: "font-size:12px;margin-bottom:6px"}, el("b", {}, A.naam), " (" + VLAK_NAAM[m.fa] + ") ⇄ ", el("b", {}, B.naam), " (" + VLAK_NAAM[m.fb] + ")"),
      rij("Soort", sel));
    if(["samenvallend", "afstand", "parallel", "punt"].includes(m.soort))
      kaart.append(rij("", el("label", {class: "vink"}, el("input", {type: "checkbox", checked: !!m.flip, onchange: e => { m.flip = e.target.checked; toepas(); }}), "Omkeren (zelfde richting in plaats van tegen elkaar)")));
    if(m.soort === "afstand")
      kaart.append(rij("Afstand", getalVeld(m.d, w => { m.d = w; toepas(); }, {stap: 5}), el("span", {class: "eenheid"}, "mm")));
    if(m.soort === "hoek")
      kaart.append(rij("Hoek", getalVeld(m.hoek, w => { m.hoek = w; toepas(); }, {stap: 5}), el("span", {class: "eenheid"}, "°")));
    kaart.append(el("div", {class: "knoppen", style: "margin-top:6px"},
      el("button", {class: "btn klein", title: "Het andere object gaat meebewegen", onclick: () => { [m.a, m.b] = [m.b, m.a]; [m.fa, m.fb] = [m.fb, m.fa]; if(m.soort === "vergrendel") mateVergrendelInit(m); toepas(); herhaalAlles(true); }}, "Wissel: " + A.naam + " beweegt mee"),
      el("button", {class: "btn klein err", onclick: () => { verwijderMate(m); herhaalAlles(true); }}, "Koppeling verwijderen")));
    b.append(kaart);
  });
  b.append(el("div", {class: "knoppen", style: "margin-top:8px"},
    el("button", {class: "btn prim", title: "Midden van de montageplaat op het midden van de robotvoet leggen. Beweegt de plaat, dan beweegt de robot mee.", onclick: () => { mateModus = "punt"; mateKeuze = null; mateMarkeerWis(); zetBewerk("mate"); toast("Montagepunten: klik eerst het object dat blijft staan (de slede), daarna het object dat meebeweegt (de robot)."); }}, "+ Montagepunt koppelen"),
    el("button", {class: "btn", onclick: () => { mateModus = "vlak"; mateKeuze = null; mateMarkeerWis(); zetBewerk("mate"); toast("Koppelen: klik een vlak op het object dat blijft staan, daarna een vlak op het object dat meebeweegt."); }}, "+ Vlakken koppelen")));
  return b;
}
