
/* ============================================================
   10. Objecten in de werkruimte
   ------------------------------------------------------------
   Coördinaten: X naar rechts, Y naar achteren (zoals het robot-
   frame), Z omhoog, allemaal in mm; (x, y, z) is het midden van
   de ONDERKANT van het object. rz = draaiing om de verticale as.
   Scène: x = X, y(scène) = Z, z(scène) = −Y.
   Voor cilinders, loopbanden en inductieve sensoren is lokale
   +X de werkrichting (rz draait hem mee).
   ============================================================ */
const SOORTEN = {
  plc:      {icoon: "🎛",  titel: "PLC (S7-1200)",      rol: "controller"},
  urctl:    {icoon: "🧠",  titel: "UR-controller",      rol: "controller"},
  ext:      {icoon: "🧩",  titel: "Extensiemodule",     rol: "extensie"},
  robot:    {icoon: "🦾",  titel: "Robotarm UR5e",      rol: "component"},
  sensor:   {icoon: "📡",  titel: "Sensor",             rol: "component"},
  lamp:     {icoon: "💡",  titel: "Lamp / indicator",   rol: "component"},
  cilinder: {icoon: "🔩",  titel: "Cilinder",           rol: "component"},
  loopband: {icoon: "➡️",  titel: "Loopband",           rol: "component"},
  motor:    {icoon: "⚙️",  titel: "Motor (draait objecten)", rol: "component"},
  slede:    {icoon: "↔️",  titel: "Lineaire as / slede (7e as)", rol: "component"},
  blok:     {icoon: "🟧",  titel: "Blokje",             rol: "object"},
  tafel:    {icoon: "▭",   titel: "Tafel",              rol: "object"},
  zone:     {icoon: "⬚",   titel: "Doelplek (vlak)",    rol: "object"},
  cad:      {icoon: "📦",  titel: "CAD-model",          rol: "object"},
  qr:       {icoon: "🔳",  titel: "QR-code (AR-kalibratie)", rol: "object"},
};
/* Welke signalen een component gebruikt: rol → {label, gebied}. De eerste is de hoofdrol. */
const ROLLEN = {
  sensor:   [{rol: "in", label: "Ingang (sensorsignaal)", gebied: "ingang"}],
  lamp:     [{rol: "uit", label: "Uitgang (lamp aan)", gebied: "uitgang"}],
  cilinder: [{rol: "uit", label: "Uitgang: uitschuiven", gebied: "uitgang"},
             {rol: "terug", label: "Uitgang: terugtrekken (optioneel)", gebied: "uitgang"},
             {rol: "eindUit", label: "Ingang: eindschakelaar uit (optioneel)", gebied: "ingang"},
             {rol: "eindIn", label: "Ingang: eindschakelaar in (optioneel)", gebied: "ingang"}],
  loopband: [{rol: "uit", label: "Uitgang: vooruit", gebied: "uitgang"},
             {rol: "terug", label: "Uitgang: achteruit (optioneel)", gebied: "uitgang"}],
  motor:    [{rol: "uit", label: "Uitgang: rechtsom draaien", gebied: "uitgang"},
             {rol: "terug", label: "Uitgang: linksom draaien (optioneel)", gebied: "uitgang"}],
  robot:    [],
  slede:    [],
};
const BLOK_KLEUREN = ["#d98e32", "#4f86c6", "#5aa46a", "#9aa3b2", "#c25a7c", "#8f6fd6"];
const STANDAARD = {
  blok:     {b: 55, d: 55, h: 55},
  tafel:    {b: 900, d: 600, h: 350},
  zone:     {b: 110, d: 110, h: 2},
  plc:      {b: 300, d: 200, h: 450},
  urctl:    {b: 340, d: 240, h: 420},
  ext:      {b: 60, d: 200, h: 450},
  sensor:   {b: 28, d: 28, h: 60},
  lamp:     {b: 40, d: 40, h: 140},
  cilinder: {b: 120, d: 40, h: 60},
  loopband: {b: 600, d: 90, h: 70},
  motor:    {b: 200, d: 200, h: 80},
  slede:    {b: 2250, d: 150, h: 80},
  cad:      {b: 100, d: 100, h: 100},
  qr:       {b: 200, d: 200, h: 2},
  robot:    {b: 170, d: 170, h: 0},
};
const objById = id => werk.objecten.find(o => o.id === id);
const objVanSoort = soort => werk.objecten.filter(o => o.soort === soort);

const qrTekst = o => "ROBOLAB1|" + (String(o.qrId || "qr1").replace(/[|\s]/g, "") || "qr1") + "|" + Math.round(o.b);
/* toont de QR op ware grootte in een nieuw tabblad, klaar om te printen (SVG in mm) */
function qrPrint(o){
  const q = qrcode(0, "M"); q.addData(qrTekst(o)); q.make();
  const n = q.getModuleCount(), rij = n + 2, cm = o.b/10, tot = Math.round(o.b*rij/n*10)/10;
  let pad = "";
  for(let r = 0; r < n; r++) for(let k = 0; k < n; k++) if(q.isDark(r, k)) pad += "M" + (k + 1) + " " + (r + 1) + "h1v1h-1z";
  const html = '<!doctype html><meta charset="utf-8"><title>QR ' + qrTekst(o) + '</title><style>@page{margin:10mm}body{font:14px Arial;text-align:center;margin:0;padding:10mm}svg{display:block;margin:8mm auto;background:#fff}button{padding:8px 16px;font-size:15px}@media print{button,.hulp{display:none}}</style>' +
    '<h2>RoboLab AR-kalibratiecode</h2><svg xmlns="http://www.w3.org/2000/svg" width="' + tot + 'mm" height="' + tot + 'mm" viewBox="0 0 ' + rij + ' ' + rij + '" shape-rendering="crispEdges"><rect width="' + rij + '" height="' + rij + '" fill="#fff"/><path d="' + pad + '" fill="#000"/></svg>' +
    '<p>' + qrTekst(o) + ' · zwart vierkant ' + cm + ' cm, wit blad met rand ' + (tot/10) + ' cm (print op 100%, zonder aanpassen aan de pagina)</p><p class="hulp">Plak de code met de bovenkant van de pagina naar boven (rechtop) of naar achteren (plat), zoals in de werkruimte.</p><p><button onclick="print()">Printen</button></p>';
  const w = window.open(URL.createObjectURL(new Blob([html], {type: "text/html"})), "_blank");
  if(!w) toast("Pop-up geblokkeerd: sta pop-ups toe voor deze pagina.");
}
function nieuweNaam(soort, opties = {}){
  let basis = {robot: "UR5e", plc: "PLC", urctl: "UR-controller", ext: "Extensie", sensor: "Sensor", lamp: "Lamp", cilinder: "Cilinder",
    loopband: "Loopband", motor: "Motor", slede: "Slede", blok: "Blokje", tafel: "Tafel", zone: "Doelplek", cad: "Model", qr: "QR-code"}[soort] || SOORTEN[soort].titel.split(" (")[0];
  if(soort === "sensor" && opties.sensorType === "inductief") basis = "Inductieve sensor";
  if(soort === "ext") basis = (EXT_TYPES[opties.extType || "relais"] || {}).kort || "Extensie";
  let n = 1; const namen = new Set(werk.objecten.map(o => o.naam));
  while(namen.has(basis + " " + n)) n++;
  return basis + " " + n;
}
function standaardUrl(soort){
  const n = objVanSoort(soort).length;
  return "ws://localhost:" + ((soort === "plc" ? 9190 : 9090) + n);
}

function maakObject(soort, opties = {}){
  const sd = Object.assign({}, STANDAARD[soort]);
  const ind = soort === "sensor" && opties.sensorType === "inductief";
  if(ind) Object.assign(sd, {b: 50, d: 18, h: 60});
  if(soort === "ext") sd.b = (EXT_TYPES[opties.extType || "relais"] || EXT_TYPES.relais).b;
  const o = Object.assign({
    id: "o" + (werk.volgId++), soort, naam: nieuweNaam(soort, opties),
    x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, b: sd.b, d: sd.d, h: sd.h,
    kleur: soort === "blok" ? BLOK_KLEUREN[objVanSoort("blok").length % BLOK_KLEUREN.length]
         : soort === "zone" ? "#3ecf8e" : soort === "lamp" ? "#3ecf8e" : soort === "tafel" ? "#5b6572" : soort === "cilinder" ? "#9aa3b2" : "#8a929c",
    detectie: "blokjes", sensorType: "optisch", bereik: ind ? 20 : 60, metaal: true,
    grijperVia: "urcap", urpOpen: "grijper_open.urp", urpDicht: "grijper_dicht.urp", montage: 0, slag: 120, slagtijd: 0.6, snelheid: 100, draaiSnelheid: 90, as: "z", plateau: true, draagt: [],
    asSlag: 1500, asPos: 0, asSnelheid: 300, plaatL: 300, plaatDik: 20, asVia: "lezen", asScript: "", asWacht: 0.5, asAcc: 0.5, asDec: 0.5, asVolg: false, asReg: 24, asPoort: 30405, asProg: "slideoutput.urp", asOffset: 0, asOmkeer: false, qrId: "qr1",
    ouder: "", koppel: {}, apparaatnaam: "", ip: "", url: "",
    extType: "relais", diByte: 2, doByte: 2, diBits: 8, doBits: 8, poorten: 4, bytesPerPoort: 1,
  }, opties);
  o.koppel = Object.assign({}, o.koppel);
  if(soort === "slede"){ o.asSlag = Math.min(2000, Math.max(900, +o.asSlag || 1500)); o.asPos = Math.min(o.asSlag, Math.max(0, +o.asPos || 0)); o.asDoel = o.asPos; }
  if(soort === "robot"){
    o.rob = bouwRobotModel();
    Object.assign(o.rob, {q: (opties.q || PRESETS.home).slice(), gripOpen: true, held: null, moveToken: 0, sokkelH: Math.max(0, o.montage)/1000});
    o.groep = o.rob.wrap;
    scene.add(o.groep);
  } else { o.groep = new THREE.Group(); scene.add(o.groep); }
  if(isCtl(o)){ o.verb = nieuweVerb(); o.virt = {}; if(!o.url) o.url = standaardUrl(soort); }
  if(isOptiek(o)) optiekStandaard(o);
  o.groep.userData.objId = o.id;
  werk.objecten.push(o);
  bouwMesh(o);
  if(isExt(o)) sigInvalideer(ctlVan(o));
  plaats(o);
  if(o.soort === "robot") activeer(o, true);
  return o;
}

function plaats(o){ plaatsLaag(o); matesToepassen(o); }
function plaatsLaag(o){
  if(isExt(o)) plaatsExt(o);
  o.groep.position.set(o.x/1000, o.z/1000, -o.y/1000);
  o.groep.quaternion.copy(quatVanObject(o));
  if(o.soort === "robot"){ pasMontage(o); pasTcp(o); }
  if(isCtl(o)) extVan(o).forEach(e => { plaatsExt(e); e.groep.position.set(e.x/1000, e.z/1000, -e.y/1000); e.groep.quaternion.copy(quatVanObject(e)); });
}
/* een extensie staat altijd rechts naast zijn PLC, in de rij van extensies */
function plaatsExt(e){
  const p = e.ouder ? objById(e.ouder) : null;
  if(!p || !isCtl(p)) return;
  const exts = extVan(p), i = exts.indexOf(e);
  let off = p.b/2 + 2;
  for(let k = 0; k < i; k++) off += exts[k].b + 2;
  off += e.b/2;
  const w = new THREE.Vector3(1, 0, 0).applyQuaternion(quatVanObject(p));
  e.x = p.x + w.x*off; e.y = p.y - w.z*off; e.z = p.z + w.y*off;
  e.rx = p.rx || 0; e.ry = p.ry || 0; e.rz = p.rz;
  if(e.d !== p.d || e.h !== p.h){ e.d = p.d; e.h = p.h; bouwMesh(e); }
}

function pasTcp(o){
  const t = o.rob.tcp, x = (o.tcpX || 0)/1000, y = (o.tcpY || 0)/1000, z = GRIP_L + (o.tcpZ || 0)/1000;
  t.position.set(x, y, z);
  const h = t.children.find(c => c.userData && c.userData.grijp);       // onzichtbare greep blijft bij de vingers
  if(h) h.position.set(-x, -y, -(z - 0.02));
}
function pasMontage(o){
  activeer(o);
  const mm = Math.max(0, o.montage);
  SOKKEL_H = mm/1000; o.rob.sokkelH = SOKKEL_H;
  robotRoot.position.y = SOKKEL_H;
  sokkel.geometry.dispose();
  sokkel.geometry = new THREE.CylinderGeometry(SOKKEL_R, SOKKEL_R, Math.max(SOKKEL_H, 0.001), 36);
  sokkel.position.y = SOKKEL_H/2;
  sokkel.visible = sokkelVoet.visible = SOKKEL_H > 0.001;
  robotWrap.updateMatrixWorld(true);
  applyPose();
}

function synchroniseVanGroep(o){
  const p = o.groep.getWorldPosition(new THREE.Vector3());
  const yaw = new THREE.Euler().setFromQuaternion(o.groep.getWorldQuaternion(new THREE.Quaternion()), "YXZ").y;
  o.x = p.x*1000; o.y = -p.z*1000; o.z = p.y*1000; o.rz = yaw*R2D;
}

function wisKinderen(groep){
  for(const k of [...groep.children]){
    if(k === sokkel || k === sokkelVoet || k === robotRoot) continue;
    if(groep.userData.robotModel && (k.userData.robotDeel)) continue;
    groep.remove(k);
    k.traverse(n => { if(n.userData && n.userData.gedeeld) return; if(n.geometry) n.geometry.dispose(); if(n.material){ if(n.material.map) n.material.map.dispose(); n.material.dispose(); } });
  }
}
/* bij robots blijven alle delen staan behalve het label */
function wisLabel(o){
  if(o.label){
    o.groep.remove(o.label);
    if(o.label.material.map) o.label.material.map.dispose();
    o.label.material.dispose();
    o.label = null;
  }
}
function mat(kleur, extra){ return new THREE.MeshStandardMaterial(Object.assign({color: new THREE.Color(kleur), roughness: 0.7, metalness: 0.15}, extra || {})); }
function vlak(b, h, d, m, y){
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(b/1000, h/1000, d/1000), m);
  mesh.position.y = y/1000; return mesh;
}
function rand(mesh, kleur){
  mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({color: kleur || 0x000000, transparent: true, opacity: 0.55})));
}
function paneelTekst(regels, kop, kopKleur){
  const c = document.createElement("canvas"); c.width = 512; c.height = 256;
  const g = c.getContext("2d"); g.fillStyle = "#1f252d"; g.fillRect(0, 0, 512, 256);
  g.fillStyle = kopKleur; g.fillRect(0, 0, 512, 40);
  g.fillStyle = "#fff"; g.font = "700 30px sans-serif"; g.fillText(kop, 18, 30);
  regels.forEach(([tekst, grootte, kleur, y]) => { g.fillStyle = kleur; g.font = "600 " + grootte + "px sans-serif"; g.fillText(tekst, 18, y); });
  return c;
}

function labelSub(o){
  if(isCtl(o) || isExt(o)) return o.ip || o.apparaatnaam || "";
  if(isComp(o)) return o.apparaatnaam || "";
  return "";
}
function zetLabel(o){
  wisLabel(o);
  o.label = maakLabel(o.naam, labelSub(o));
  const hoog = o.label.scale.y/2;
  o.label.position.set(0, (o._top + 55)/1000 + hoog - 0.0325, 0);
  o.groep.add(o.label);
}

function bouwMesh(o){
  if(o.soort === "robot"){
    wisLabel(o);
    o._top = o.rob.sokkelH*1000 + 950 - 55;
    zetLabel(o);
    return;
  }
  wisKinderen(o.groep);
  o.label = null;
  o.vis = {};
  let top = o.h;
  if(o.soort === "blok"){
    const m = vlak(o.b, o.h, o.d, mat(o.kleur, {roughness: 0.85}), o.h/2); rand(m, 0x222222); o.groep.add(m);
  } else if(o.soort === "tafel"){
    const dik = 30, poot = 40, tm = mat(o.kleur, {roughness: 0.6, metalness: 0.3});
    o.groep.add(vlak(o.b, dik, o.d, tm, o.h - dik/2));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
      const p = vlak(poot, o.h - dik, poot, mat("#3a4350"), (o.h - dik)/2);
      p.position.x = sx*(o.b/2 - poot)/1000; p.position.z = sy*(o.d/2 - poot)/1000; o.groep.add(p);
    });
  } else if(o.soort === "zone"){
    const m = vlak(o.b, Math.max(o.h, 1), o.d, mat(o.kleur, {transparent: true, opacity: 0.35, roughness: 1}), Math.max(o.h, 1)/2);
    rand(m, new THREE.Color(o.kleur).getHex()); o.groep.add(m); top = 5;
  } else if(o.soort === "qr"){
    /* vlakke plaat met de QR erop. Beeld-rechts = +X, beeld-boven = +Y, voorkant = +Z (zo leest de AR-bril hem). */
    const tekst = qrTekst(o), q = qrcode(0, "M"); q.addData(tekst); q.make();
    const n = q.getModuleCount(), rij = n + 2, px = 12, c = document.createElement("canvas"); c.width = c.height = rij*px;
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#000";
    for(let r = 0; r < n; r++) for(let k = 0; k < n; k++) if(q.isDark(r, k)) g.fillRect((k + 1)*px, (r + 1)*px, px, px);
    g.fillStyle = "#E6007E"; g.beginPath(); g.moveTo(c.width/2, 1); g.lineTo(c.width/2 - px*0.6, px*0.9); g.lineTo(c.width/2 + px*0.6, px*0.9); g.fill();   // pijl: beeld-boven
    const tex = new THREE.CanvasTexture(c); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearFilter;
    const tot = o.b*rij/n; o.groep.add(vlak(tot, o.h, tot, mat("#f4f4f4", {roughness: 0.9}), o.h/2));
    const vl = new THREE.Mesh(new THREE.PlaneGeometry(tot/1000, tot/1000), new THREE.MeshBasicMaterial({map: tex}));
    vl.rotation.x = -Math.PI/2; vl.position.y = (o.h + 0.3)/1000; o.groep.add(vl);
    top = o.h + 4;
  } else if(o.soort === "plc"){
    o.groep.add(vlak(o.b, o.h, o.d, mat("#2f3742", {metalness: 0.4}), o.h/2));
    const c = paneelTekst([["S7-1200", 44, "#E8ECF2", 120], ["CPU 1215C DC/DC/DC", 28, "#8B95A5", 168]], "SIEMENS", "#009999");
    const paneel = new THREE.Mesh(new THREE.PlaneGeometry(o.b*0.9/1000, o.b*0.9/2000), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(c)}));
    paneel.position.set(0, (o.h*0.72)/1000, (o.d/2 + 1)/1000); o.groep.add(paneel);
    o.vis.led = new THREE.Mesh(new THREE.SphereGeometry(0.012, 16, 12), new THREE.MeshBasicMaterial({color: 0x3fa8cc}));
    o.vis.led.position.set((o.b/2 - 25)/1000, (o.h - 30)/1000, (o.d/2 + 6)/1000); o.groep.add(o.vis.led);
  } else if(o.soort === "urctl"){
    o.groep.add(vlak(o.b, o.h, o.d, mat("#cfd5dc", {metalness: 0.25, roughness: 0.55}), o.h/2));
    o.groep.add(vlak(o.b + 4, 14, o.d + 4, mat("#2b323c"), o.h - 7));
    const c = paneelTekst([["UR5e", 54, "#E8ECF2", 120], ["Control box", 30, "#8B95A5", 168]], "e-Series", "#1f6fa8");
    const paneel = new THREE.Mesh(new THREE.PlaneGeometry(o.b*0.86/1000, o.b*0.86/2000), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(c)}));
    paneel.position.set(0, (o.h*0.62)/1000, (o.d/2 + 1)/1000); o.groep.add(paneel);
    o.vis.led = new THREE.Mesh(new THREE.SphereGeometry(0.012, 16, 12), new THREE.MeshBasicMaterial({color: 0x3fa8cc}));
    o.vis.led.position.set((o.b/2 - 28)/1000, (o.h - 38)/1000, (o.d/2 + 6)/1000); o.groep.add(o.vis.led);
  } else if(o.soort === "ext"){
    const t = EXT_TYPES[o.extType] || EXT_TYPES.digitaal;
    o.groep.add(vlak(o.b, o.h, o.d, mat("#2f3742", {metalness: 0.4}), o.h/2));
    const c = paneelTekst([[t.kort, 40, "#E8ECF2", 120]], "MODULE", t.kleur);
    const paneel = new THREE.Mesh(new THREE.PlaneGeometry(o.b*0.9/1000, o.b*0.45/1000), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(c)}));
    paneel.position.set(0, (o.h*0.72)/1000, (o.d/2 + 1)/1000); o.groep.add(paneel);
    o.vis.led = new THREE.Mesh(new THREE.SphereGeometry(0.009, 16, 12), new THREE.MeshBasicMaterial({color: 0x3fa8cc}));
    o.vis.led.position.set((o.b/2 - 12)/1000, (o.h - 30)/1000, (o.d/2 + 6)/1000); o.groep.add(o.vis.led);
  } else if(o.soort === "sensor"){
    if(o.sensorType === "inductief"){
      // horizontale cilinder; de voorkant (+X, lichtblauwe ring) is de detectiekant
      o.groep.add(vlak(o.b*0.6, 10, o.d*1.8, mat("#3a4350"), 5));
      const steun = vlak(10, o.h - 10, 10, mat("#3a4350"), 10 + (o.h - 10)/2);
      steun.position.x = -(o.b*0.25)/1000; o.groep.add(steun);
      const lijf = cyl(o.d/2000, o.b/1000, mat("#b9c0c9", {metalness: 0.7, roughness: 0.35}), "x");
      lijf.position.y = o.h/1000; o.groep.add(lijf);
      const ring = cyl(o.d/2000*1.04, 0.006, mat("#5ab8d4", {emissive: 0x1a4a5a}), "x");
      ring.position.set((o.b/2 - 3)/1000, o.h/1000, 0); o.groep.add(ring);
      o.vis.led = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 16, 12), new THREE.MeshStandardMaterial({color: 0x333a44, emissive: 0x000000}));
      o.vis.led.position.set(-(o.b/4)/1000, (o.h + o.d/2 + 6)/1000, 0); o.groep.add(o.vis.led);
      o.vis.bereik = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.002, o.bereik/1000), 20, 14), new THREE.MeshBasicMaterial({color: 0x5ab8d4, transparent: true, opacity: 0.16, wireframe: true}));
      o.vis.bereik.position.set(o.b/2000, o.h/1000, 0);
      top = o.h + o.d/2 + 15;
    } else {
      o.groep.add(vlak(o.b, 12, o.d, mat("#3a4350"), 6));
      const paal = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, (o.h - 12)/1000, 16), mat("#9aa3b2", {metalness: 0.6}));
      paal.position.y = (12 + (o.h - 12)/2)/1000; o.groep.add(paal);
      const kop = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.03, 20), mat("#2b323c"));
      kop.position.y = (o.h + 8)/1000; o.groep.add(kop);
      o.vis.led = new THREE.Mesh(new THREE.SphereGeometry(0.009, 16, 12), new THREE.MeshStandardMaterial({color: 0x333a44, emissive: 0x000000}));
      o.vis.led.position.y = (o.h + 26)/1000; o.groep.add(o.vis.led);
      o.vis.bereik = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.002, o.bereik/1000), 20, 14), new THREE.MeshBasicMaterial({color: 0x5ab8d4, transparent: true, opacity: 0.12, wireframe: true}));
      o.vis.bereik.position.set(0, (o.h + 8)/1000, 0);
      top = o.h + 40;
    }
    o.vis.bereik.visible = false; o.vis.bereik.userData.geenBbox = true; o.groep.add(o.vis.bereik);
  } else if(o.soort === "lamp"){
    o.groep.add(vlak(o.b, 12, o.d, mat("#3a4350"), 6));
    const paal = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, (o.h - 50)/1000, 16), mat("#9aa3b2", {metalness: 0.6}));
    paal.position.y = (12 + (o.h - 62)/2)/1000; o.groep.add(paal);
    o.vis.lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 24), new THREE.MeshStandardMaterial({color: o.kleur, emissive: 0x000000, transparent: true, opacity: 0.9}));
    o.vis.lamp.position.y = (o.h - 25)/1000; o.groep.add(o.vis.lamp);
  } else if(o.soort === "cilinder"){
    const r = o.d/2000;
    const donker = mat("#3a4350");
    o.groep.add(vlak(o.b*0.8, Math.max(2, o.h - o.d/2), o.d*0.55, donker, Math.max(2, o.h - o.d/2)/2));
    const lijf = cyl(r, o.b/1000, mat(o.kleur, {metalness: 0.6, roughness: 0.4}), "x"); lijf.position.y = o.h/1000; o.groep.add(lijf);
    [-1, 1].forEach(s => { const k = cyl(r*1.12, 0.014, donker, "x"); k.position.set(s*(o.b/2 - 7)/1000, o.h/1000, 0); o.groep.add(k); });
    const aansl = cyl(0.004, 0.012, mat("#c25a7c"), "y"); aansl.position.set(-(o.b/4)/1000, o.h/1000 + r + 0.006, 0); o.groep.add(aansl);
    const stang = cyl(Math.max(0.004, r*0.3), 1, mat("#e0e4ea", {metalness: 0.85, roughness: 0.2}), "x");
    stang.position.y = o.h/1000; o.groep.add(stang); o.vis.stang = stang;
    const pb = Math.max(o.d*1.4, 40);
    const plaat = vlak(CIL_PLAAT_DIK, pb, pb, mat("#c25a7c", {metalness: 0.3}), o.h); o.groep.add(plaat); o.vis.plaat = plaat;
    cilPas(o);
    top = o.h + pb/2;
  } else if(o.soort === "loopband"){
    const rail = mat("#3a4350");
    o.groep.add(vlak(o.b, o.h - 2, o.d, rail, (o.h - 2)/2));
    [-1, 1].forEach(s => { const r = vlak(o.b, 12, 6, mat("#586272"), o.h - 6); r.position.z = s*(o.d/2 - 3)/1000; o.groep.add(r); });
    const c = document.createElement("canvas"); c.width = 64; c.height = 64;
    const g = c.getContext("2d"); g.fillStyle = "#20262e"; g.fillRect(0, 0, 64, 64); g.fillStyle = "#3b4654"; g.fillRect(0, 0, 8, 64);
    const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(Math.max(1, Math.round(o.b/50)), 1);
    const band = new THREE.Mesh(new THREE.PlaneGeometry((o.b - 8)/1000, (o.d - 16)/1000), new THREE.MeshStandardMaterial({map: tex, roughness: 0.9}));
    band.rotation.x = -Math.PI/2; band.position.y = (o.h - 0.5)/1000; o.groep.add(band); o.vis.band = band; o.vis.tex = tex;
    [-1, 1].forEach(s => { const rol = cyl(Math.max(0.006, (o.h - 14)/2000), (o.d - 16)/1000, mat("#6b7480", {metalness: 0.5}), "z"); rol.position.set(s*(o.b/2 - 4)/1000, (o.h - 12)/2000 + 0.004, 0); o.groep.add(rol); });
    const pijl = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.03, 4), new THREE.MeshBasicMaterial({color: 0x3ecf8e}));
    pijl.rotation.z = -Math.PI/2; pijl.userData.geenBbox = true; pijl.position.set(0, o.h/1000 + 0.012, 0); o.groep.add(pijl); o.vis.pijl = pijl;
    top = o.h + 10;
  } else if(o.soort === "motor"){
    /* lokale as (o.as) = de draairichting. mg staat met zijn Y-as langs die as; behuizing + rotor zitten erin. */
    const as = o.as || "z";
    const mg = new THREE.Group();
    const aasLokaal = as === "x" ? new THREE.Vector3(1, 0, 0) : as === "y" ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
    mg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), aasLokaal);
    mg.position.y = as === "z" ? 0 : Math.max(o.b, o.h)/2000;
    const R = Math.max(5, o.b)/2000, hh = Math.max(10, o.h)/1000;
    const lijf = new THREE.Mesh(new THREE.CylinderGeometry(R*0.7, R*0.75, hh, 32), mat("#3a4350", {metalness: 0.5, roughness: 0.5}));
    lijf.position.y = hh/2; mg.add(lijf);
    const rotor = new THREE.Group(); rotor.position.y = hh;
    const schijf = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.008, 40), mat(o.kleur || "#8a929c", {metalness: 0.6, roughness: 0.4}));
    schijf.position.y = 0.004; rotor.add(schijf);
    const streep = new THREE.Mesh(new THREE.BoxGeometry(R*0.9, 0.0016, 0.006), mat("#c25a7c"));
    streep.position.set(R*0.45, 0.0088, 0); streep.userData.geenBbox = true; rotor.add(streep);
    mg.add(rotor); o.groep.add(mg);
    o.vis.rotor = rotor; o.vis.mg = mg; o.hoek = o.hoek || 0; rotor.rotation.y = -o.hoek*D2R;
    const pijl = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.026, 4), new THREE.MeshBasicMaterial({color: 0x3ecf8e}));
    pijl.userData.geenBbox = true; pijl.position.y = hh + 0.025; pijl.visible = false; mg.add(pijl); o.vis.pijl = pijl;
    top = as === "z" ? o.h + 8 : Math.max(o.b, o.h);
  } else if(o.soort === "slede"){
    top = bouwSlede(o);
  } else if(isOptiek(o)){
    top = bouwOptiek(o);
  } else if(o.soort === "cad"){
    // geometrie komt asynchroon (zie maakCadObject)
    if(o.cadGroep) o.groep.add(o.cadGroep);
    const bb = bboxZonderLabel(o.groep);
    top = bb.isEmpty() ? o.h : Math.max(0, (bb.max.y - o.groep.position.y)*1000);
  }
  o._top = top;
  zetLabel(o);
}

function bboxZonderLabel(groep){
  const bb = new THREE.Box3();
  groep.updateMatrixWorld(true);
  groep.traverse(n => { if(n.isMesh && !n.userData.isLabel && !n.userData.geenBbox) bb.expandByObject(n); });
  return bb;
}

function verwijderObject(o){
  verwijderMatesVan(o);
  // wat hangt eraan? ontkoppelen
  if(isCtl(o)){
    extVan(o).forEach(e => verwijderObject(e));
    werk.objecten.forEach(c => { if(isComp(c) && c.ouder === o.id){ c.ouder = ""; c.koppel = {}; } });
    if(o.verb && o.verb.ws) o.verb.ws.close();
  } else if(isExt(o)){
    const ctl = ctlVan(o), eigen = new Set(ctl ? sigLijst(ctl).filter(s => s.eigenaar === o.id).map(s => s.ref) : []);
    werk.objecten.forEach(c => {
      if(!isComp(c)) return;
      Object.keys(c.koppel).forEach(rol => { if(eigen.has(c.koppel[rol])) delete c.koppel[rol]; });
      if(c.ouder === o.id) c.ouder = ctl ? ctl.id : "";
    });
  }
  if(o.soort === "blok"){ if(wordtVastgehouden(o)){ alleRobots().forEach(r => { if(robHeld(r) === o){ activeer(r); heldBlok = null; } }); } }
  const vi = vallers.findIndex(v => v.o === o); if(vi >= 0) vallers.splice(vi, 1);
  if(o._draad){ scene.remove(o._draad); o._draad.geometry.dispose(); o._draad = null; }
  scene.remove(o.groep);
  if(o.soort === "robot"){
    o.groep.traverse(n => { if(n.geometry) n.geometry.dispose(); });
    if(actieveRobot === o){ actieveRobot = null; }
  } else wisKinderen(o.groep);
  werk.objecten.splice(werk.objecten.indexOf(o), 1);
  if(gekozenId === o.id) gekozenId = null;
  if(isCtl(o) || isExt(o)) { const c = ctlVan(o); sigInvalideer(c); }
  if(!actieveRobot && alleRobots().length) activeer(alleRobots()[0]);
  herhaalAlles(true); bewaarAuto();
}

/* ------------------------------------------------------------
   Waar komt een blokje op te rusten? Op de vloer, een sokkel, een
   tafel, een loopband of bovenop een ander blokje.
   ------------------------------------------------------------ */
const STEUN_SOORTEN = ["blok", "tafel", "cad", "plc", "urctl", "ext", "loopband", "cilinder", "motor", "slede"];
function landingZ(o, uitsluiten){
  const p = o.groep.getWorldPosition(new THREE.Vector3());
  const bodem = p.y;
  let best = 0;
  for(const r of alleRobots()){
    r.groep.getWorldPosition(_p1);
    if(Math.hypot(p.x - _p1.x, p.z - _p1.z) < SOKKEL_R + Math.min(o.b, o.d)/1000*0.4 && _p1.y + r.rob.sokkelH <= bodem + 0.02)
      best = Math.max(best, _p1.y + r.rob.sokkelH);
  }
  for(const a of werk.objecten){
    if(a === o || a === uitsluiten || !STEUN_SOORTEN.includes(a.soort)) continue;
    if(wordtVastgehouden(a) || vallers.some(v => v.o === a)) continue;
    if(a.soort === "tafel" && (Math.abs(a.rx || 0) > 0.05 || Math.abs(a.ry || 0) > 0.05)){
      a.groep.updateMatrixWorld(true);
      const nrm = new THREE.Vector3(0, 1, 0).applyQuaternion(a.groep.quaternion);
      const c = a.groep.localToWorld(new THREE.Vector3(0, a.h/1000, 0));
      if(nrm.y > 0.2){
        const yTop = c.y - (nrm.x*(p.x - c.x) + nrm.z*(p.z - c.z))/nrm.y;        // hoogte van het tafelblad recht onder het blokje
        const l = a.groep.worldToLocal(new THREE.Vector3(p.x, yTop, p.z));
        if(Math.abs(l.x) <= a.b/2000 + 0.004 && Math.abs(l.z) <= a.d/2000 + 0.004 && yTop <= bodem + 0.05) best = Math.max(best, yTop);
      }
      continue;
    }
    if(a.soort === "slede"){                                            // rail op 80 mm, de plaat erboven op 100 mm
      a.groep.updateMatrixWorld(true);
      const l = a.groep.worldToLocal(p.clone()), pl = Math.max(50, +a.plaatL || 300);
      if(Math.abs(l.x) <= a.b/2000 + 0.004 && Math.abs(l.z) <= a.d/2000 + 0.004){
        const topRail = a.groep.localToWorld(new THREE.Vector3(0, a.h/1000, 0)).y;
        const topPlaat = a.groep.localToWorld(new THREE.Vector3(0, asPlaatTop(a)/1000, 0)).y;
        const opPlaat = Math.abs(l.x*1000 - asPlaatX(a)) <= pl/2 + 4;
        const t = opPlaat ? topPlaat : topRail;
        if(t <= bodem + 0.02) best = Math.max(best, t);
      }
      continue;
    }
    const bb = bboxZonderLabel(a.groep);
    if(bb.isEmpty()) continue;
    if(p.x >= bb.min.x - 0.004 && p.x <= bb.max.x + 0.004 && p.z >= bb.min.z - 0.004 && p.z <= bb.max.z + 0.004 && bb.max.y <= bodem + 0.02)
      best = Math.max(best, bb.max.y);
  }
  return best;
}
/* een blokje dat verschoven is: staat het nog ergens op, anders laten vallen */
function controleerSteun(bl, uitsluiten){
  if(heeftMate(bl)) return;
  if(wordtVastgehouden(bl) || vallers.some(v => v.o === bl)) return;
  const land = landingZ(bl, uitsluiten);
  if(bl.groep.position.y > land + 0.004) vallers.push({o: bl, vy: 0, land});
}

/* ------------------------------------------------------------
   CAD-bestanden (STL altijd, STEP/IGES met de CAD-kernel)
   ------------------------------------------------------------ */
async function laadCadBestand(file){
  const ext = file.name.split(".").pop().toLowerCase();
  if(!["step", "stp", "iges", "igs", "stl"].includes(ext)){ toast("Onbekend bestandstype: ." + ext); return; }
  if(ext !== "stl" && !occtKernel){ toast("De CAD-kernel is nog niet klaar of ontbreekt (occt-import-js.js naast dit bestand). STL werkt altijd."); return; }
  try{
    log("“" + file.name + "” wordt gelezen …");
    const buf = await file.arrayBuffer();
    const o = await maakCadObject(file.name, ext, buf);
    selecteer(o.id);
    log("CAD-model geladen: <b>" + file.name + "</b>.", "ok");
    bewaarAuto();
  } catch(err){ toast("Inlezen mislukt: " + err.message); }
}
async function maakCadObject(naam, ext, buf, opties = {}){
  const {groep} = await bouwOmgevingGroepUitBuffer(ext, buf);
  const o = maakObject("cad", Object.assign({naam: naam.replace(/\.[^.]+$/, ""), cad: {ext, data: arrayBufferNaarBase64(buf), bestand: naam}}, opties));
  o.cadGroep = groep;
  o.groep.add(groep);
  const qBewaar = o.groep.quaternion.clone(); o.groep.quaternion.identity(); o.groep.updateMatrixWorld(true);   // afmeting in de eigen assen, niet gedraaid
  const bb = bboxZonderLabel(o.groep);
  o.groep.quaternion.copy(qBewaar); o.groep.updateMatrixWorld(true);
  if(!bb.isEmpty()){ o.h = Math.round((bb.max.y - bb.min.y)*1000); o.b = Math.round((bb.max.x - bb.min.x)*1000); o.d = Math.round((bb.max.z - bb.min.z)*1000); }
  bouwMesh(o);
  return o;
}

/* ============================================================
   11. Selecteren, slepen, camera
   ============================================================ */
let gekozenId = null;
const selBox = new THREE.BoxHelper(new THREE.Object3D(), 0xe6007e);
selBox.visible = false; selBox.material.depthTest = false; selBox.renderOrder = 9; scene.add(selBox);

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function zetNDC(e){
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left)/r.width)*2 - 1, -((e.clientY - r.top)/r.height)*2 + 1);
  raycaster.setFromCamera(ndc, camera);
}
function kiesObjectOp(e, soorten){
  zetNDC(e);
  const meshes = [];
  werk.objecten.forEach(o => { if(soorten && !soorten.includes(o.soort)) return; o.groep.traverse(n => { if(n.isMesh && n.visible && !n.userData.geenBbox) meshes.push(n); }); });
  const hits = raycaster.intersectObjects(meshes, false);
  if(!hits.length) return null;
  let n = hits[0].object;
  while(n && !n.userData.objId) n = n.parent;
  return n ? {id: n.userData.objId, punt: hits[0].point.clone(), grijp: !!hits[0].object.userData.grijp, mesh: hits[0].object,
    normaal: hits[0].face ? hits[0].face.normal.clone().transformDirection(hits[0].object.matrixWorld) : null} : null;
}

let actie = null;           // {soort:"sleep"|"draai"|"pan"|"zoom"|"gizmo"|"tcp"|"joint"|"cilvrij", ...}
const cv = renderer.domElement;
cv.addEventListener("contextmenu", e => e.preventDefault());
cv.addEventListener("auxclick", e => e.preventDefault());

/* Camera zoals in SolidWorks:
   middelste knop slepen = draaien · Ctrl + middelste knop = pannen · Shift + middelste knop = zoomen ·
   wiel = zoomen naar de cursor · (Alt + linkerknop = draaien, voor muizen zonder middelste knop) */
function startCamActie(e){
  if(e.button === 1 || (e.button === 0 && e.altKey)){
    e.preventDefault();
    actie = {soort: e.ctrlKey ? "pan" : e.shiftKey ? "zoom" : "draai"}; cv.classList.add("sleept");
    if(actie.soort === "draai"){ const h = kiesObjectOp(e); actie.pivot = h ? h.punt : camTarget.clone(); }
    return true;
  }
  return false;
}
cv.addEventListener("pointerdown", e => {
  cv.setPointerCapture(e.pointerId);
  if(startCamActie(e)) return;
  if(e.button !== 0) return;
  if(gizmoStart(e)) return;
  if(werk.bewerk === "mate"){ mateKlik(e); return; }
  if(wpKlik(e)) return;
  if(werk.bewerk === "vrij"){
    const hv = kiesObjectOp(e, ["robot", "cilinder"]);          // andere objecten staan niet in de weg
    if(hv){ selecteer(hv.id); const ov = objById(hv.id); if(ov){ vrijStart(e, hv, ov); return; } }
  }
  const hit = kiesObjectOp(e);
  if(!hit){
    if(werk.bewerk === "kies" || werk.bewerk === "vrij" || werk.bewerk === "pos"){     // slepen op de achtergrond = camera draaien, klikken = niets kiezen
      actie = {soort: "draai", pivot: camTarget.clone(), achtergrond: true, x0: e.clientX, y0: e.clientY, bewogen: false}; cv.classList.add("sleept");
    } else selecteer(null);
    return;
  }
  selecteer(hit.id);
  let o = objById(hit.id);
  if(!o) return;
  if(werk.bewerk === "vrij"){ vrijStart(e, hit, o); return; }
  if(werk.bewerk === "pos") return;
  if(isExt(o) && o.ouder && objById(o.ouder)) o = objById(o.ouder);        // een extensie beweegt met zijn PLC mee
  if(isVast(o)){ vastMelding(o); return; }
  if(!wordtVastgehouden(o)){
    const vlakY = new THREE.Plane(new THREE.Vector3(0, 1, 0), -hit.punt.y);
    const start = raycaster.ray.intersectPlane(vlakY, new THREE.Vector3());
    if(start){ actie = {soort: "sleep", o, vlakY, start, x0: o.x, y0: o.y, z0: o.z, bewogen: false, snap: snapStart(o)}; cv.classList.add("sleept"); }
  }
});
cv.addEventListener("pointermove", e => {
  if(!actie){
    const hit = kiesObjectOp(e);
    cv.classList.toggle("opObject", !!hit || gizmoOnder(e));
    mateHoverBijwerken(e);
    return;
  }
  if(actie.soort === "draai"){
    if(actie.achtergrond){ if(!actie.bewogen && Math.hypot(e.clientX - actie.x0, e.clientY - actie.y0) < 4) return; actie.bewogen = true; }
    camDraaiOm(actie.pivot, -e.movementX*0.006, -e.movementY*0.006);
  } else if(actie.soort === "pan"){
    const f = 2*camRadius*Math.tan(camera.fov*D2R/2)/Math.max(1, cv.clientHeight);
    const rechts = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0);
    const omhoog = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1);
    camTarget.addScaledVector(rechts, -e.movementX*f).addScaledVector(omhoog, e.movementY*f);
    applyCamera();
  } else if(actie.soort === "zoom"){
    camRadius *= Math.exp(-e.movementY*0.006); applyCamera();
  } else if(actie.soort === "gizmo"){ gizmoMove(e);
  } else if(actie.soort === "joint"){ jointMove(e);
  } else if(actie.soort === "cilvrij"){ cilVrijMove(e);
  } else if(actie.soort === "vinger"){ vingerMove(e);
  } else if(actie.soort === "tcp"){ tcpMove(e);
  } else if(actie.soort === "sleep"){
    const o = actie.o;
    zetNDC(e);
    if(e.shiftKey){
      o.z = Math.max(0, o.z - e.movementY*camRadius*1.6);
    } else {
      const P = raycaster.ray.intersectPlane(actie.vlakY, new THREE.Vector3());
      if(!P) return;
      let nx = actie.x0 + (P.x - actie.start.x)*1000;
      let ny = actie.y0 - (P.z - actie.start.z)*1000;
      if(!e.altKey){ nx = Math.round(nx/5)*5; ny = Math.round(ny/5)*5; [nx, ny] = snapToepassen(actie.snap, nx, ny); }
      else snapWis();
      o.x = nx; o.y = ny;
    }
    actie.bewogen = true;
    if(o.soort === "robot"){ activeer(o); stopBeweging(); }
    plaats(o);
    zijbalkPositieVelden();
  }
});
function eindeActie(e){
  if(!actie) return;
  if(actie.soort === "draai" && actie.achtergrond && !actie.bewogen) selecteer(null);
  if(actie.soort === "sleep" && actie.bewogen){
    const o = actie.o;
    if((o.soort === "blok" || isOptiek(o)) && !e.shiftKey && !heeftMate(o)){ o.z = landingZ(o)*1000; plaats(o); }
    zijbalkPositieVelden(); bewaarAuto();
  } else if(actie.soort === "gizmo"){ gizmoEind();
  } else if(actie.soort === "cilvrij"){ cilVrijEind();
  } else if(actie.soort === "vinger"){ vingerEind();
  } else if(actie.soort === "joint" || actie.soort === "tcp"){ bewaarAuto(); }
  actie = null; cv.classList.remove("sleept"); snapWis();
}
cv.addEventListener("pointerup", eindeActie);
cv.addEventListener("pointercancel", eindeActie);
cv.addEventListener("wheel", e => {
  e.preventDefault();
  zetNDC(e);
  const richting = new THREE.Vector3(); camera.getWorldDirection(richting);
  const vlak = new THREE.Plane().setFromNormalAndCoplanarPoint(richting, camTarget);
  const P = raycaster.ray.intersectPlane(vlak, new THREE.Vector3());
  const nieuw = kloppen(camRadius*Math.exp(-e.deltaY*0.0012), 0.15, camMaxRadius);       // SolidWorks: wiel naar je toe = inzoomen
  const k = nieuw/camRadius;
  if(P) camTarget.addScaledVector(P.clone().sub(camTarget), 1 - k);
  camRadius = nieuw; applyCamera();
}, {passive: false});

function selecteer(id, tab){
  gekozenId = id;
  const so = id ? objById(id) : null;
  if(so) navTab = SOORTEN[so.soort].rol === "object" ? "objecten" : SOORTEN[so.soort].rol === "optiek" ? "optiek" : "apparatuur";
  if(tab) actieveTab = tab;
  herhaalAlles(true);
}

/* ============================================================
   12. Componenten in de simulatie: sensoren, lampen, cilinders,
       loopbanden, en de animatielus
   ============================================================ */
const CIL_PLAAT_DIK = 8;
const lampAan = o => o.koppel.uit ? sigLees(o.koppel.uit) === true : !!o.handAan;
function sensorAan(o){
  if(o.koppel.in) return sigLees(o.koppel.in) === true;
  return !!o._aan;
}
function cilDoel(o){
  const uit = o.koppel.uit ? sigLees(o.koppel.uit) === true : !!o.handDoel;
  const terug = o.koppel.terug ? sigLees(o.koppel.terug) === true : false;
  return uit && !terug ? 1 : 0;
}
const cilUitgeschoven = o => (o.pos || 0) >= 0.98;
const cilIngetrokken = o => (o.pos || 0) <= 0.02;
function bandRichting(o){
  const vooruit = o.koppel.uit ? sigLees(o.koppel.uit) === true : o.handRichting === 1;
  const achteruit = o.koppel.terug ? sigLees(o.koppel.terug) === true : o.handRichting === -1;
  return achteruit ? -1 : (vooruit ? 1 : 0);
}

/* afstand (m) van een wereldpunt tot het dichtstbijzijnde oppervlak van een blokje */
function afstandTotBlok(P, bl){
  bl.groep.updateMatrixWorld(true);
  const l = bl.groep.worldToLocal(P.clone());
  const dx = Math.max(Math.abs(l.x) - bl.b/2000, 0), dz = Math.max(Math.abs(l.z) - bl.d/2000, 0);
  const dy = l.y < 0 ? -l.y : (l.y > bl.h/1000 ? l.y - bl.h/1000 : 0);
  return Math.hypot(dx, dy, dz);
}
function sensorPunt(o){
  o.groep.updateMatrixWorld(true);
  const lok = o.sensorType === "inductief" ? new THREE.Vector3(o.b/2000, o.h/1000, 0) : new THREE.Vector3(0, (o.h + 8)/1000, 0);
  return o.groep.localToWorld(lok);
}
function detectieBlok(o){
  const P = sensorPunt(o);
  for(const bl of werk.objecten){
    if(bl.soort !== "blok") continue;
    if(o.sensorType === "inductief" && !bl.metaal) continue;     // inductief: alleen metaal
    if(afstandTotBlok(P, bl) <= o.bereik/1000) return true;
  }
  return false;
}
function tickSensoren(){
  werk.objecten.forEach(o => {
    if(o.soort !== "sensor") return;
    const r = o.koppel.in ? sigVan(o.koppel.in) : null;
    if(r && isEcht(r.ctl)) return;                              // fysiek: de echte ingang bepaalt
    if(o.detectie === "blokjes"){
      o._aan = detectieBlok(o);
      if(r) r.ctl.virt[r.sig.naam] = o._aan;
    } else if(r){ o._aan = r.ctl.virt[r.sig.naam] === true; }
  });
}
setInterval(tickSensoren, 50);

/* cilinder: stang en plaat op de juiste plek zetten */
function cilPlaat(o){
  const voor = (o.b/2 + 6 + (o.pos || 0)*o.slag + CIL_PLAAT_DIK)/1000;
  return {voor, achter: voor - CIL_PLAAT_DIK/1000};
}
function cilPas(o){
  if(!o.vis || !o.vis.stang) return;
  const {voor, achter} = cilPlaat(o);
  const x0 = (o.b/2 - 10)/1000;
  o.vis.stang.scale.y = Math.max(0.001, achter - x0);
  o.vis.stang.position.x = (x0 + achter)/2;
  o.vis.plaat.position.x = (achter + voor)/2;
}
function duwBlokken(o){
  const {voor, achter} = cilPlaat(o);
  o.groep.updateMatrixWorld(true);
  const pb = Math.max(o.d*1.4, 40)/1000;
  const asY = o.groep.position.y + o.h/1000;
  for(const bl of werk.objecten){
    if(bl.soort !== "blok" || wordtVastgehouden(bl) || vallers.some(v => v.o === bl)) continue;
    const wp = bl.groep.getWorldPosition(new THREE.Vector3());
    if(wp.y + bl.h/1000 < asY - pb/2 + 0.003 || wp.y > asY + pb/2 - 0.003) continue;
    const l = o.groep.worldToLocal(wp.clone());
    const dy = (bl.rz - o.rz)*D2R;
    const hx = (Math.abs(Math.cos(dy))*bl.b + Math.abs(Math.sin(dy))*bl.d)/2000;
    const hz = (Math.abs(Math.sin(dy))*bl.b + Math.abs(Math.cos(dy))*bl.d)/2000;
    if(Math.abs(l.z) > pb/2 + hz - 0.002) continue;
    if(l.x - hx < voor && l.x + hx > achter + 0.001){
      l.x = voor + hx;
      const w = o.groep.localToWorld(l.clone());
      bl.groep.position.x = w.x; bl.groep.position.z = w.z;
      synchroniseVanGroep(bl); controleerSteun(bl); bl._verplaatst = true;
    }
  }
}
function tickCilinders(dt){
  werk.objecten.forEach(o => {
    if(o.soort !== "cilinder") return;
    const doel = o._vrij ? (o.pos || 0) : cilDoel(o), oud = o.pos || 0;
    const stap = dt/Math.max(0.05, o.slagtijd);
    o.pos = oud < doel ? Math.min(doel, oud + stap) : Math.max(doel, oud - stap);
    if(o.pos !== oud){ cilPas(o); duwBlokken(o); }
    if(o.koppel.eindUit) sigZetSim(o.koppel.eindUit, cilUitgeschoven(o));
    if(o.koppel.eindIn) sigZetSim(o.koppel.eindIn, cilIngetrokken(o));
  });
}
/* Motor: draait de rotor en alles wat meedraait (blokjes op de schijf bij een verticale as + de gekozen objecten) */
function tickMotoren(dt){
  werk.objecten.forEach(o => {
    if(o.soort !== "motor" || !o.vis || !o.vis.mg) return;
    const dir = bandRichting(o);
    o.dir = dir;
    if(o.vis.pijl) o.vis.pijl.visible = dir !== 0;
    if(!dir) return;
    const hoek = -dir*(o.draaiSnelheid || 90)*dt;                      // rechtsom = kijkend vanaf de top van de as
    o.hoek = ((o.hoek || 0) - hoek) % 360;
    o.vis.rotor.rotation.y += hoek*D2R;
    o.groep.updateMatrixWorld(true);
    const P = o.vis.mg.getWorldPosition(new THREE.Vector3());
    const ax = new THREE.Vector3(0, 1, 0).applyQuaternion(o.vis.mg.getWorldQuaternion(new THREE.Quaternion())).normalize();
    const Rq = new THREE.Quaternion().setFromAxisAngle(ax, hoek*D2R);
    const mee = new Set((o.draagt || []).filter(id => id !== o.id));
    if(o.plateau !== false && (o.as || "z") === "z"){
      const topY = P.y + Math.max(10, o.h)/1000 + 0.008, R = Math.max(5, o.b)/2000;
      for(const bl of werk.objecten){
        if(bl.soort !== "blok" || wordtVastgehouden(bl) || vallers.some(v => v.o === bl)) continue;
        const wp = bl.groep.getWorldPosition(new THREE.Vector3());
        if(Math.abs(wp.y - topY) > 0.008) continue;
        if(Math.hypot(wp.x - P.x, wp.z - P.z) > R) continue;
        mee.add(bl.id);
      }
    }
    mee.forEach(id => {
      const t = objById(id);
      if(!t || !t.groep || t.soort === "motor" && t === o) return;
      if(t.soort === "robot" || isCtl(t) || isExt(t)) return;
      const wp = t.groep.getWorldPosition(new THREE.Vector3());
      const nieuw = P.clone().add(wp.sub(P).applyQuaternion(Rq));
      t.groep.position.copy(nieuw);
      t.groep.quaternion.premultiply(Rq);
      t.x = nieuw.x*1000; t.y = -nieuw.z*1000; t.z = nieuw.y*1000;
      zetRotatieVanQuat(t, t.groep.quaternion);
    });
  });
}
function tickBanden(dt){
  werk.objecten.forEach(o => {
    if(o.soort !== "loopband") return;
    const dir = bandRichting(o);
    o.dir = dir;
    if(o.vis && o.vis.tex) o.vis.tex.offset.x -= dir*(o.snelheid/50)*dt;     // streepjespatroon schuift mee
    if(o.vis && o.vis.pijl){ o.vis.pijl.visible = dir !== 0; o.vis.pijl.rotation.z = dir >= 0 ? -Math.PI/2 : Math.PI/2; }
    if(!dir) return;
    o.groep.updateMatrixWorld(true);
    const topY = o.groep.position.y + o.h/1000;
    for(const bl of werk.objecten){
      if(bl.soort !== "blok" || wordtVastgehouden(bl) || vallers.some(v => v.o === bl)) continue;
      const wp = bl.groep.getWorldPosition(new THREE.Vector3());
      if(Math.abs(wp.y - topY) > 0.006) continue;
      const l = o.groep.worldToLocal(wp.clone());
      if(Math.abs(l.x) > o.b/2000 || Math.abs(l.z) > o.d/2000) continue;
      l.x += dir*o.snelheid/1000*dt;
      const w = o.groep.localToWorld(l.clone());
      bl.groep.position.x = w.x; bl.groep.position.z = w.z;
      synchroniseVanGroep(bl);
      if(Math.abs(l.x) > o.b/2000) vallers.push({o: bl, vy: 0, land: landingZ(bl, o)});
    }
  });
}

/* bekabeling: een lijn van elk component naar zijn controller of extensie */
function ankerPunt(o){
  const p = o.groep.getWorldPosition(new THREE.Vector3());
  p.y += o.soort === "robot" ? o.rob.sokkelH*0.7 : Math.max(0.03, Math.min(o.h, 400)/1000*0.55);
  return p;
}
function updateDraden(){
  werk.objecten.forEach(o => {
    const ouder = isComp(o) && o.ouder ? objById(o.ouder) : null;
    if(!(werk.bekabeling && ouder)){
      if(o._draad){ scene.remove(o._draad); o._draad.geometry.dispose(); o._draad.material.dispose(); o._draad = null; }
      return;
    }
    const kleur = ctlKleur(ctlVan(o));
    if(!o._draad){
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3));
      o._draad = new THREE.Line(geo, new THREE.LineBasicMaterial({color: kleur, transparent: true, opacity: 0.8, depthTest: false}));
      o._draad.renderOrder = 8; o._draad.frustumCulled = false; scene.add(o._draad);
    }
    const a = ankerPunt(o), b = ankerPunt(ouder);
    const pos = o._draad.geometry.attributes.position.array;
    pos[0] = a.x; pos[1] = a.y; pos[2] = a.z; pos[3] = b.x; pos[4] = b.y; pos[5] = b.z;
    o._draad.geometry.attributes.position.needsUpdate = true;
    o._draad.material.color.set(kleur);
    o._draad.material.opacity = (o.id === gekozenId || ouder.id === gekozenId) ? 1 : 0.55;
  });
}

let laatsteT = performance.now();
const JOINT_VOLG_UIT = false;
function animeer(now){
  const dt = Math.min(0.05, (now - laatsteT)/1000); laatsteT = now;
  for(let i = vallers.length - 1; i >= 0; i--){
    const v = vallers[i], g = v.o.groep;
    v.vy += 9.81*dt;
    g.position.y -= v.vy*dt;
    if(g.position.y <= v.land){
      g.position.y = v.land;
      if(v.vy > 0.8){ v.vy = -v.vy*0.22; continue; }      // klein stuitertje
      vallers.splice(i, 1);
      synchroniseVanGroep(v.o); zijbalkPositieVelden(); bewaarAuto();
    }
  }
  if(!JOINT_VOLG_UIT){
    const vorige = actieveRobot;
    alleRobots().forEach(r => {
      const d = r.rob.volgDoel; if(!d) return;
      const c = ctlVan(r);
      if(!volgStroomActief(c)){ r.rob.volgDoel = null; return; }
      activeer(r);
      const a = 1 - Math.exp(-dt*18);
      const nieuw = q.map((x, i) => x + (d[i] - x)*a);
      setJoints(nieuw);
      if(Math.max(...nieuw.map((x, i) => Math.abs(d[i] - x))) < 0.02) r.rob.volgDoel = null;
    });
    if(vorige) activeer(vorige);
  }
  tickCilinders(dt); tickBanden(dt); tickMotoren(dt); tickSlede(dt); tickOptiek(dt); gizmoBijwerken(); matesTekenen(); wpTekenen();
  werk.objecten.forEach(o => {
    if(o.soort === "sensor" && o.vis && o.vis.led){
      const aan = sensorAan(o);
      o.vis.led.material.color.setHex(aan ? 0x3ecf8e : 0x333a44);
      o.vis.led.material.emissive.setHex(aan ? 0x3ecf8e : 0x000000);
      if(o.vis.bereik) o.vis.bereik.visible = (o.id === gekozenId);
    } else if(o.soort === "lamp" && o.vis && o.vis.lamp){
      const aan = lampAan(o);
      o.vis.lamp.material.emissive.set(aan ? o.kleur : "#000000");
      o.vis.lamp.material.emissiveIntensity = aan ? 1.2 : 0;
    } else if(isCtl(o) && o.vis && o.vis.led){
      const st = o.verb.toestand;
      o.vis.led.material.color.setHex(isEcht(o) ? 0x3ecf8e : (st === "verbroken" ? 0xff5c5c : (ctlVerbonden(o) ? 0xf5a623 : 0x3fa8cc)));
    } else if(isExt(o) && o.vis && o.vis.led){
      const c = ctlVan(o);
      o.vis.led.material.color.setHex(c && isEcht(c) ? 0x3ecf8e : 0x3fa8cc);
    }
  });
  updateDraden();
  const gekozen = gekozenId && objById(gekozenId);
  if(gekozen){
    selBox.visible = true;
    gekozen.groep.updateMatrixWorld(true);
    const bb = bboxZonderLabel(gekozen.groep);
    if(!bb.isEmpty()) updateBoxHelper(selBox, bb);
  } else selBox.visible = false;
  renderer.render(scene, camera);
  requestAnimationFrame(animeer);
}
/* BoxHelper laat zich lastig op een Box3 zetten; zo vullen we de 8 hoekpunten zelf. */
function updateBoxHelper(helper, bb){
  const pos = helper.geometry.attributes.position.array;
  const {min, max} = bb;
  const pts = [[max.x, max.y, max.z], [min.x, max.y, max.z], [min.x, min.y, max.z], [max.x, min.y, max.z],
               [max.x, max.y, min.z], [min.x, max.y, min.z], [min.x, min.y, min.z], [max.x, min.y, min.z]];
  pts.forEach((p, i) => { pos[i*3] = p[0]; pos[i*3 + 1] = p[1]; pos[i*3 + 2] = p[2]; });
  helper.geometry.attributes.position.needsUpdate = true;
  helper.geometry.computeBoundingSphere();
  helper.matrix.identity(); helper.matrixAutoUpdate = false; helper.matrixWorld.identity();
}
