
/* ============================================================
   24. Nauwkeurig positioneren: magneetpunten (snappen) en
       "plaats ten opzichte van een ander object"
   ============================================================ */
const SNAP_NAMEN = [
  ["Hoek links-achter", "Midden achter", "Hoek rechts-achter"],
  ["Midden links", "Midden", "Midden rechts"],
  ["Hoek links-voor", "Midden voor", "Hoek rechts-voor"],
];
/* kenmerkende punten op de onderrand van het object, in werkruimte-mm: [{naam, x, y, h}] (robot: alleen het midden van de voet) */
function voetPunten(o){
  o.groep.updateMatrixWorld(true);
  const bb = lokaleBox(o), res = [];
  const xs = [bb.min.x, (bb.min.x + bb.max.x)/2, bb.max.x], zs = [bb.min.z, (bb.min.z + bb.max.z)/2, bb.max.z];
  for(let iz = 0; iz < 3; iz++) for(let ix = 0; ix < 3; ix++){
    if(o.soort === "robot" && !(ix === 1 && iz === 1)) continue;
    const w = o.groep.localToWorld(new THREE.Vector3(xs[ix], bb.min.y, zs[iz]));
    res.push({naam: SNAP_NAMEN[iz][ix], x: w.x*1000, y: -w.z*1000, h: w.y});
  }
  return res;
}
const snapMarker = new THREE.Mesh(new THREE.SphereGeometry(0.009, 14, 10), new THREE.MeshBasicMaterial({color: 0xF5A623, depthTest: false, transparent: true, opacity: 0.95}));
snapMarker.renderOrder = 40; snapMarker.visible = false; scene.add(snapMarker);
function snapStart(o){
  const doelen = [];
  const eigen = new Set([o.id]); werk.objecten.forEach(x => { if(isExt(x) && x.ouder === o.id) eigen.add(x.id); });
  werk.objecten.forEach(x => {
    if(eigen.has(x.id) || isExt(x) || !x.groep || x.groep.parent !== scene) return;
    voetPunten(x).forEach(p => doelen.push(p));
  });
  return {doelen, ankers: voetPunten(o), x0: o.x, y0: o.y};
}
/* nx, ny = gewenste plek (mm); geeft de plek terug nadat het dichtstbijzijnde punt van een ander object is aangetrokken */
function snapToepassen(s, nx, ny){
  const drempel = Math.max(10, Math.min(80, camRadius*1000*0.03));
  let best = null;
  s.ankers.forEach(a => s.doelen.forEach(t => {
    const dx = t.x - (a.x + nx - s.x0), dy = t.y - (a.y + ny - s.y0), d = Math.hypot(dx, dy);
    if(d < drempel && (!best || d < best.d)) best = {d, dx, dy, t};
  }));
  if(!best){ snapMarker.visible = false; return [nx, ny]; }
  snapMarker.position.set(best.t.x/1000, best.t.h + 0.004, -best.t.y/1000); snapMarker.visible = true;
  return [nx + best.dx, ny + best.dy];
}
const snapWis = () => { snapMarker.visible = false; };

/* Eigenschappen: numeriek uitlijnen */
const uitlijnKeuze = {};
function uitlijnBlok(o){
  const k = uitlijnKeuze[o.id] = uitlijnKeuze[o.id] || {ref: "", mijn: "Midden", doel: "Midden", dx: 0, dy: 0, rz: false};
  const anderen = werk.objecten.filter(x => x !== o && !isExt(x) && x.groep && x.groep.parent === scene);
  if(!anderen.find(x => x.id === k.ref)) k.ref = anderen.length ? anderen[0].id : "";
  const namen = objx => voetPunten(objx).map(p => p.naam);
  const mijnNamen = namen(o);
  if(!mijnNamen.includes(k.mijn)) k.mijn = mijnNamen[0];
  const b = blok("Plaats ten opzichte van een ander object");
  if(!anderen.length){ b.append(el("div", {class: "leeg-tekst"}, "Er is nog geen ander object om op uit te lijnen.")); return b; }
  const lijst = (nm, huidig, zet) => el("select", {onchange: e => { zet(e.target.value); herhaalAlles(true); }}, nm.map(n => el("option", {value: n, selected: n === huidig}, n)));
  const refObj = () => objById(k.ref);
  b.append(
    rij("Uitlijnen op", el("select", {onchange: e => { k.ref = e.target.value; k.doel = "Midden"; herhaalAlles(true); }}, anderen.map(x => el("option", {value: x.id, selected: x.id === k.ref}, x.naam)))),
    rij("Punt van dit object", lijst(mijnNamen, k.mijn, v => { k.mijn = v; })),
    rij("Op punt van ander", lijst(refObj() ? namen(refObj()) : ["Midden"], k.doel, v => { k.doel = v; })),
    rij("Verschuiving X", getalVeld(k.dx, v => { k.dx = v; }, {stap: 5}), el("span", {class: "eenheid"}, "mm")),
    rij("Verschuiving Y", getalVeld(k.dy, v => { k.dy = v; }, {stap: 5}), el("span", {class: "eenheid"}, "mm")),
    rij("", el("label", {class: "vink"}, el("input", {type: "checkbox", checked: k.rz, onchange: e => { k.rz = e.target.checked; }}), "Draaiing (Rz) van het andere object overnemen")),
    el("div", {class: "knoppen"}, el("button", {class: "btn prim", onclick: () => uitlijnToepassen(o, k)}, "Toepassen")),
    el("div", {class: "notitie"}, "De verschuiving gaat in de richtingen van het andere object. Voor een UR5e-voet is het punt altijd het midden van de basis, dus “Midden” op “Midden” zet de robot precies in het midden van bijvoorbeeld een tafel. Slepen met de muis trekt de punten ook aan (oranje stip); houd Alt ingedrukt om dat uit te zetten."));
  return b;
}
function uitlijnToepassen(o, k){
  if(isVast(o)){ vastMelding(o); return; }
  const R = objById(k.ref); if(!R){ toast("Kies een object om op uit te lijnen."); return; }
  if(o.soort === "robot"){ activeer(o); stopBeweging(); }
  if(k.rz){ o.rz = R.rz || 0; plaats(o); }
  const t = voetPunten(R).find(p => p.naam === k.doel), m = voetPunten(o).find(p => p.naam === k.mijn);
  if(!t || !m){ toast("Dat punt bestaat niet."); return; }
  const off = new THREE.Vector3(k.dx/1000, 0, -k.dy/1000).applyQuaternion(R.groep.quaternion);
  o.x += (t.x + off.x*1000) - m.x;
  o.y += (t.y - off.z*1000) - m.y;
  plaats(o); bewaarAuto(); herhaalAlles(true);
  log("<b>" + o.naam + "</b> uitgelijnd op <b>" + R.naam + "</b> (" + k.doel + ").", "ok");
}

/* alles vastzetten / losmaken */
function zetAllesVast(vast, soortenRol){
  werk.objecten.forEach(o => { if(!isExt(o) && (!soortenRol || (SOORTEN[o.soort].rol === "object") === (soortenRol === "objecten"))) o.vast = vast; });
  werk.objecten.forEach(o => { if(isExt(o)) o.vast = !!(objById(o.ouder) && objById(o.ouder).vast); });
  bewaarAuto(); herhaalAlles(true);
  log(vast ? "Alles vastgezet." : "Alles losgemaakt.", "ok");
}
