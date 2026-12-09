/* ============================================================
   BEKIJKEN — kleine onderdelen beter zien
   - Inzoomen op het gekozen object of op één deel van de HRTS (Shift+F).
   - De rest doorzichtig maken of verbergen.
   - Onderdelen van de HRTS naast elkaar leggen (uit elkaar).
   - Doorsnede: een vlak door het object, langs X, Y of Z.
   Alleen het beeld verandert: de stralen rekenen met de echte plek.
   ============================================================ */
const BK = {doel: "", deel: "heel", rest: "normaal", uit: 0, snede: false, snAs: "x", snPos: 0, snOm: false};
const BK_DELEN = {heel: "Heel object", frame: "Frame", bosem: "BOSEMs (sensor + actuator)", top: "Bovenste massa", pen: "Middelste massa", tm: "Testmassa (spiegel)", draad: "Draden"};
const bkGeest = new THREE.MeshStandardMaterial({color: 0x8fa3bf, transparent: true, opacity: 0.08, depthWrite: false, roughness: 1});
const bkVlak = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
const bkVlakMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({color: 0xE6007E, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false}));
bkVlakMesh.visible = false; bkVlakMesh.userData.geenBbox = true; scene.add(bkVlakMesh);
renderer.localClippingEnabled = true;

const bkObject = () => BK.doel ? objById(BK.doel) : null;
function bkBox(o, deel){
  if(o.soort === "hrts" && deel && deel !== "heel" && o.vis && o.vis.trap && o.vis.trap[deel]) return bboxZonderLabel(o.vis.trap[deel]);
  return bboxZonderLabel(o.groep);
}

/* ---------------- camera vliegt naar het onderdeel ---------------- */
let _bkVlucht = null;
function bkInzoomen(){
  const o = bkObject(); if(!o) return;
  const box = bkBox(o, BK.deel); if(box.isEmpty()) return;
  const bol = box.getBoundingSphere(new THREE.Sphere());
  const r = Math.max(0.03, bol.radius/Math.sin(camera.fov*D2R/2)*1.15);
  _bkVlucht = {van: camTarget.clone(), naar: bol.center.clone(), r0: camRadius, r1: r, t0: performance.now()};
  requestAnimationFrame(bkVliegStap);
}
function bkVliegStap(){
  const v = _bkVlucht; if(!v) return;
  const t = Math.min(1, (performance.now() - v.t0)/600), s = t*t*(3 - 2*t);
  camTarget.lerpVectors(v.van, v.naar, s);
  camRadius = Math.exp(Math.log(v.r0)*(1 - s) + Math.log(v.r1)*s);
  applyCamera();
  if(t < 1) requestAnimationFrame(bkVliegStap); else _bkVlucht = null;
}

/* ---------------- materialen wisselen (doorzichtig / doorsnede) ---------------- */
function bkHerstelMesh(m){
  if(m.userData.bkOrig){ if(m.userData.bkKloon) m.material.dispose(); m.material = m.userData.bkOrig; delete m.userData.bkOrig; delete m.userData.bkKloon; }
}
function bkHerstelAlles(){
  werk.objecten.forEach(o => { if(!o.groep) return; o.groep.traverse(n => { if(n.isMesh) bkHerstelMesh(n); });
    if(o.userData_bkVerborgen){ o.groep.visible = true; delete o.userData_bkVerborgen; }
    if(o.vis && o.vis.trap) Object.values(o.vis.trap).forEach(g => { if(g.userData.bkVis !== undefined){ g.visible = g.userData.bkVis; delete g.userData.bkVis; } }); });
}
function bkSnedeMat(orig){
  const m = orig.clone(); m.clippingPlanes = [bkVlak]; m.clipShadows = true; m.side = THREE.DoubleSide; return m;
}
let _bkSleutel = "";
function bkToepassen(){
  bkHerstelAlles();
  const o = bkObject();
  bkVlakMesh.visible = false;
  if(!o) return;
  werk.objecten.forEach(x => {
    if(x === o || !x.groep) return;
    if(BK.rest === "verberg"){ x.groep.visible = false; x.userData_bkVerborgen = true; }
    else if(BK.rest === "geest") x.groep.traverse(n => { if(n.isMesh && !n.userData.isLabel && n.material){ n.userData.bkOrig = n.material; n.material = bkGeest; } });
  });
  /* één deel van de HRTS gekozen: de andere delen ook doorzichtig of weg */
  if(o.soort === "hrts" && BK.deel !== "heel" && o.vis && o.vis.trap && BK.rest !== "normaal"){
    Object.entries(o.vis.trap).forEach(([t, g]) => {
      if(t === BK.deel) return;
      if(BK.rest === "verberg"){ g.userData.bkVis = g.visible; g.visible = false; }
      else g.traverse(n => { if(n.isMesh && n.material){ n.userData.bkOrig = n.material; n.material = bkGeest; } });
    });
  }
  if(BK.snede){
    bkZetVlak(o);
    o.groep.traverse(n => { if(n.isMesh && !n.userData.isLabel && n.material && !Array.isArray(n.material)){ n.userData.bkOrig = n.material; n.userData.bkKloon = true; n.material = bkSnedeMat(n.material); } });
  }
  bkUitElkaar(o);
}
/* vlak door het object, langs de lokale as, op een plek tussen −50 % en +50 % van de maat */
function bkZetVlak(o){
  o.groep.updateMatrixWorld(true);
  const box = bboxZonderLabel(o.groep), c = box.getCenter(new THREE.Vector3()), maat = box.getSize(new THREE.Vector3());
  const q = o.groep.getWorldQuaternion(new THREE.Quaternion());
  const as = {x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1)}[BK.snAs] || new THREE.Vector3(1, 0, 0);
  const n = BK.snAs === "y" ? as.clone() : as.clone().applyQuaternion(q);
  const lengte = Math.abs(n.x)*maat.x + Math.abs(n.y)*maat.y + Math.abs(n.z)*maat.z;
  const p = c.clone().addScaledVector(n, (BK.snPos/100)*lengte);
  const nn = BK.snOm ? n.clone().negate() : n.clone();
  bkVlak.setFromNormalAndCoplanarPoint(nn.clone().negate(), p);      // wat aan de "plus"-kant ligt wordt weggesneden
  bkVlakMesh.position.copy(p); bkVlakMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
  const s = Math.max(maat.x, maat.y, maat.z)*1.2; bkVlakMesh.scale.set(s, s, 1); bkVlakMesh.visible = true;
}
/* HRTS-delen naast elkaar leggen (in de richting dwars op de straal) */
const BK_RIJ = {frame: 0, bosem: 1, top: 2, pen: 3, tm: 4, draad: 5};
function bkUitElkaar(o){
  werk.objecten.forEach(x => {
    if(x.soort !== "hrts" || !x.vis || !x.vis.trap) return;
    const s = x === o ? BK.uit/100 : 0;
    Object.entries(x.vis.trap).forEach(([t, g]) => {
      const m = g.children[0]; if(!m) return;
      if(!m.userData.bkBasis) m.userData.bkBasis = m.position.clone();
      m.position.copy(m.userData.bkBasis); m.position.x += s*0.42*(BK_RIJ[t] || 0);
    });
  });
}
/* opnieuw toepassen als het object opnieuw is opgebouwd of de keuze verandert */
setInterval(() => {
  if(BK.doel && !objById(BK.doel)){ BK.doel = ""; bkToepassen(); bkPaneelVernieuw(); return; }
  const o = bkObject();
  let n = 0; if(o) o.groep.traverse(x => { if(x.isMesh) n++; });
  const sl = [BK.doel, n, o && o.x, o && o.y, o && o.z, o && o.rz, werk.objecten.length].join("|");
  if(sl !== _bkSleutel){ _bkSleutel = sl; if(BK.rest !== "normaal" || BK.snede || BK.uit) bkToepassen(); }
  if(ZWEEF.bkVenster && gekozenId && gekozenId !== BK.doel && !BK.vast){ BK.doel = gekozenId; BK.deel = "heel"; bkToepassen(); bkPaneelVernieuw(); }
}, 300);

/* ---------------- venster ---------------- */
function bkPaneelBouw(){
  const w = zweefVenster("bkVenster", vert("Bekijken"), {x: 14, y: 54});
  const inh = w.querySelector(".zw-in"); inh.innerHTML = "";
  if(!BK.doel && gekozenId) BK.doel = gekozenId;
  const o = bkObject();
  const kies = (opties, waarde, fn) => el("select", {onchange: e => { fn(e.target.value); bkToepassen(); bkPaneelBouw(); }}, ...opties.map(([v, t]) => el("option", {value: v, selected: String(v) === String(waarde)}, t)));
  const objOpties = [["", vert("— kies een object —")], ...werk.objecten.filter(x => x.groep).map(x => [x.id, (SOORTEN[x.soort] ? SOORTEN[x.soort].icoon + " " : "") + x.naam])];
  inh.append(el("div", {class: "zw-rij"}, el("label", {}, vert("Object")), kies(objOpties, BK.doel, v => { BK.doel = v; BK.deel = "heel"; BK.uit = 0; if(v) selecteer(v); })));
  if(!o){ inh.append(el("div", {class: "notitie"}, vert("Klik een object aan of kies het hierboven."))); return; }
  const echt = o.soort === "hrts" && o.vis && o.vis.trap && Object.keys(o.vis.trap).length;
  if(echt) inh.append(el("div", {class: "zw-rij"}, el("label", {}, vert("Deel")), kies(Object.entries(BK_DELEN).filter(([k]) => k === "heel" || o.vis.trap[k]).map(([k, t]) => [k, vert(t)]), BK.deel, v => { BK.deel = v; if(v !== "heel" && BK.rest === "normaal") BK.rest = "geest"; bkInzoomen(); })));
  inh.append(
    el("button", {class: "btn prim", style: "width:100%;margin:4px 0", onclick: bkInzoomen}, "🔍 " + vert("Inzoomen") + " (Shift+F)"),
    el("div", {class: "zw-rij"}, el("label", {}, vert("De rest")), kies([["normaal", vert("normaal")], ["geest", vert("doorzichtig")], ["verberg", vert("verbergen")]], BK.rest, v => { BK.rest = v; })));
  if(echt){
    const waarde = el("span", {style: "width:38px;text-align:right"}, BK.uit + "%");
    inh.append(el("div", {class: "zw-sub"}, vert("Uit elkaar")),
      el("div", {class: "zw-rij"}, el("label", {}, vert("Afstand")),
        el("input", {type: "range", min: 0, max: 100, step: 1, value: BK.uit, style: "flex:1", oninput: e => { BK.uit = +e.target.value; waarde.textContent = BK.uit + "%"; bkUitElkaar(o); }}), waarde),
      el("div", {class: "notitie", style: "margin:0 0 4px"}, vert("Legt frame, BOSEMs, bovenste massa, middelste massa, testmassa en draden naast elkaar. De straal blijft op de echte plek.")));
  }
  const posWaarde = el("span", {style: "width:38px;text-align:right"}, BK.snPos + "%");
  inh.append(el("div", {class: "zw-sub"}, vert("Doorsnede")),
    el("label", {class: "zw-rij", style: "gap:6px"}, el("input", {type: "checkbox", checked: BK.snede, onchange: e => { BK.snede = e.target.checked; bkToepassen(); bkPaneelBouw(); }}), el("span", {}, vert("Doorsnede aan"))));
  if(BK.snede) inh.append(
    el("div", {class: "zw-rij"}, el("label", {}, vert("Richting")), kies([["x", vert("lokale X (langs de straal)")], ["z", vert("lokale Y (dwars)")], ["y", vert("hoogte (Z)")]], BK.snAs, v => { BK.snAs = v; })),
    el("div", {class: "zw-rij"}, el("label", {}, vert("Plek")),
      el("input", {type: "range", min: -50, max: 50, step: 1, value: BK.snPos, style: "flex:1", oninput: e => { BK.snPos = +e.target.value; posWaarde.textContent = BK.snPos + "%"; bkZetVlak(o); }}), posWaarde),
    el("label", {class: "zw-rij", style: "gap:6px"}, el("input", {type: "checkbox", checked: BK.snOm, onchange: e => { BK.snOm = e.target.checked; bkZetVlak(o); }}), el("span", {}, vert("Andere helft tonen"))));
  inh.append(el("label", {class: "zw-rij", style: "gap:6px"}, el("input", {type: "checkbox", checked: !!BK.vast, onchange: e => { BK.vast = e.target.checked; }}), el("span", {}, vert("Vasthouden (andere klik verandert niets)"))),
    el("button", {class: "btn ghost", style: "width:100%;margin-top:4px", onclick: () => { Object.assign(BK, {rest: "normaal", uit: 0, snede: false, snPos: 0}); bkToepassen(); bkPaneelBouw(); alleInBeeld(); }}, "↺ " + vert("Alles terug")));
}
function bkPaneelVernieuw(){ if(document.getElementById("bkVenster")) bkPaneelBouw(); }
(function bkKnop(){
  const balk = $("#weergave"); if(!balk) return;
  balk.append(el("button", {class: "optknop", "data-zweef": "bkVenster", title: "Kleine onderdelen bekijken: inzoomen, uit elkaar, doorsnede", onclick: () => zweefZet("bkVenster", !ZWEEF.bkVenster)}, "🔍 Bekijken"));
  setTimeout(() => { if(ZWEEF.bkVenster) zweefZet("bkVenster", true); }, 0);
})();
document.addEventListener("keydown", e => {
  const t = e.target;
  if(t && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable)) return;
  if(e.shiftKey && !e.ctrlKey && (e.key === "F" || e.key === "f") && (BK.doel || gekozenId)){
    if(!BK.doel) BK.doel = gekozenId;
    bkInzoomen(); e.preventDefault(); e.stopImmediatePropagation();
  }
}, true);
