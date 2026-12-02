/* ============================================================
   Waypoints: robot (met freedrive) in positie zetten, waypoint opslaan,
   zichtbaar in 3D, grijper ertussendoor bedienen, daarna als programma.
   Een waypoint is een stand in werk.poses, aangevuld met:
   robot (id), grijper ("open" | "dicht"), tcp [x,y,z] in mm t.o.v. de robotvoet.
   ============================================================ */
werk.waypointsTonen = true;
let wpSel = "";                       // naam van het gekozen waypoint

const wpVanRobot = rb => werk.poses.filter(p => !p.robot || p.robot === rb.id);
function wpUniekeNaam(basis){
  let n = basis, i = 2;
  while(werk.poses.some(p => p.naam === n)) n = basis + " (" + (i++) + ")";
  return n;
}
function wpOpslaan(rb, naam){
  if(!rb){ toast("Kies eerst een robot."); return null; }
  activeer(rb);
  const nr = wpVanRobot(rb).filter(p => p.naam !== "Home").length + 1;
  let n = (naam || "").trim() || "Waypoint " + nr;
  const bestaat = werk.poses.find(p => p.naam === n);
  if(bestaat && naam && naam.trim()) werk.poses = werk.poses.filter(p => p !== bestaat);      // zelfde naam getypt = vervangen
  else n = wpUniekeNaam(n);
  const t = tcpInRobotFrame();
  const p = {naam: n, q: robQ(rb).map(x => rond(x, 2)), robot: rb.id, grijper: robGripOpen(rb) ? "open" : "dicht", tcp: [Math.round(t.x), Math.round(t.y), Math.round(t.z)]};
  werk.poses.push(p);
  wpSel = n;
  bewaarAuto();
  log("Opgeslagen: <b>" + n + "</b> (TCP X " + p.tcp[0] + " Y " + p.tcp[1] + " Z " + p.tcp[2] + " mm, grijper " + p.grijper + ").", "ok");
  herhaalAlles(true);
  return p;
}
function wpHernoem(p, nieuw){
  nieuw = nieuw.trim();
  if(!nieuw || nieuw === p.naam) return;
  if(werk.poses.some(x => x !== p && x.naam === nieuw)){ toast("Die naam bestaat al."); return; }
  const oud = p.naam;
  alleStappen(werk.programma, s => { if(s.type === "robot.pose" && s.pose === oud) s.pose = nieuw; });
  p.naam = nieuw; if(wpSel === oud) wpSel = nieuw;
  bewaarAuto();
}
function wpVerwijder(p){
  const gebruikt = []; alleStappen(werk.programma, s => { if(s.type === "robot.pose" && s.pose === p.naam) gebruikt.push(s); });
  if(gebruikt.length && !confirm("“" + p.naam + "” wordt in " + gebruikt.length + " programmastap(pen) gebruikt. Toch verwijderen?")) return;
  werk.poses = werk.poses.filter(x => x !== p);
  if(wpSel === p.naam) wpSel = "";
  bewaarAuto(); herhaalAlles(true);
}
function wpVerschuif(p, d){
  const i = werk.poses.indexOf(p), j = i + d;
  if(j < 0 || j >= werk.poses.length) return;
  [werk.poses[i], werk.poses[j]] = [werk.poses[j], werk.poses[i]];
  bewaarAuto(); herhaalAlles(true);
}
function wpNaarStap(rb, p){
  werk.programma.push(Object.assign(maakStap("robot.pose"), {robot: rb.id, pose: p.naam, beweging: "J"}));
  p.toegevoegd = true;
  bewaarAuto();
}
const wpLijstVan = rb => wpVanRobot(rb).filter(p => p.naam !== "Home" || p.robot);
const wpNieuw = rb => wpLijstVan(rb).filter(p => !p.toegevoegd);
/* alleen de nog niet toegevoegde waypoints (alles = true: opnieuw alles) */
function wpAllesNaarProgramma(rb, alles){
  const volledig = wpLijstVan(rb);
  const lijst = alles ? volledig : wpNieuw(rb);
  if(!lijst.length){ toast(volledig.length ? "Alle waypoints staan al in het programma." : "Er zijn nog geen waypoints."); return; }
  let grip = robGripOpen(rb) ? "open" : "dicht";
  if(!alles){ const eerder = volledig.filter(p => p.toegevoegd && p.grijper); if(eerder.length) grip = eerder[eerder.length - 1].grijper; }   // grijper zoals na het laatst toegevoegde punt
  lijst.forEach(p => {
    wpNaarStap(rb, p);
    if(p.grijper && p.grijper !== grip){
      werk.programma.push(Object.assign(maakStap("robot.grijper"), {robot: rb.id, open: p.grijper === "open", voor: 0.3, pauze: 0.8}));
      grip = p.grijper;
    }
  });
  log(lijst.length + " nieuwe waypoints als programmastappen toegevoegd (met grijperstappen waar de grijper wisselt). Bekijk ze in het tabblad Programma.", "ok");
  bewaarAuto(); herhaalAlles(true);
}
function wpNaarRobot(rb, p, echt){
  activeer(rb);
  if(!echt){ stopBeweging(); moveTo(p.q); return; }
  if(!robotVerbonden()){ toast("De echte robot is niet verbonden."); return; }
  if(!confirm("De echte " + rb.naam + " gaat bewegen naar “" + p.naam + "”.\n\n" + scriptMoveJ(p.q) + "\n\nIs de omgeving vrij en de noodstop binnen bereik?")) return;
  moveTo(p.q);
  /* eerst de beweging afmaken, daarna pas de grijper (anders loopt de grijpactie mee met de beweging) */
  echteStap({soort: "move", script: scriptMoveJ(p.q), omschrijving: p.naam})
    .then(() => { if(p.grijper) return echteStap(grijperStap(rb, p.grijper === "open")); })
    .catch(e => toast("Robot: " + e.message));
}

/* ---- paneel in Bediening van de robot ---- */
function waypointBlok(rb){
  const ctl = ctlVan(rb), verb = ctlVerbonden(ctl);
  const b = blok("Waypoints");
  b.append(el("div", {class: "notitie", style: "margin-bottom:6px"},
    "1 Freedrive aan en de arm met de hand in positie zetten (de twin beweegt mee) · 2 Waypoint opslaan · 3 Grijper bedienen waar nodig (blok hieronder) · 4 Volgende plek. Daarna alles als programma toevoegen."));
  // freedrive + volgen
  b.append(rij("Freedrive",
    el("button", {class: "btn", disabled: !verb, title: verb ? "" : "Verbind eerst de UR-controller", onclick: () => {
      if(!confirm("Freedrive AAN? De robot wordt slap. Ondersteun de arm en houd de noodstop binnen bereik.")) return;
      if(ctl.verb.ws){ ctl.verb.ws.send(JSON.stringify({type: "freedrive", aan: true})); ctl.verb.volgt = true; log("Freedrive <b>AAN</b> — beweeg de robot met de hand; de twin beweegt mee.", "ok"); herhaalAlles(true); }
    }}, "Aan"),
    el("button", {class: "btn", disabled: !verb, onclick: () => { if(ctl.verb.ws){ ctl.verb.ws.send(JSON.stringify({type: "freedrive", aan: false})); log("Freedrive <b>uit</b>.", "ok"); } }}, "Uit"),
    live(el("span", {class: "notitie", style: "margin-left:6px"}, ""), e => { e.textContent = !verb ? "niet verbonden" : ctl.verb.volgt ? "twin volgt" : "twin volgt niet"; })));
  // opslaan
  const naam = el("input", {type: "text", placeholder: "naam (leeg = automatisch)", style: "flex:1"});
  b.append(rij("", naam, el("button", {class: "btn prim", title: "Slaat de huidige stand van de robot op", onclick: () => { wpOpslaan(rb, naam.value); naam.value = ""; }}, "● Waypoint opslaan")));
  // lijst
  const lijst = wpVanRobot(rb);
  b.append(el("label", {class: "vink", style: "margin:6px 0"}, el("input", {type: "checkbox", checked: werk.waypointsTonen, onchange: e => { werk.waypointsTonen = e.target.checked; const c = $("#wpAan"); if(c) c.checked = e.target.checked; }}), "Waypoints in het 3D-beeld tonen"));
  if(!lijst.length) b.append(el("div", {class: "leeg-tekst"}, "Nog geen waypoints."));
  let teller = 0;
  lijst.forEach(p => {
    const isHome = p.naam === "Home" && !p.robot;
    const nr = isHome ? -1 : teller++;
    const kaart = el("div", {class: "wp-kaart" + (p.naam === wpSel ? " gekozen" : "") + (p.toegevoegd ? " toegevoegd" : ""), onclick: () => { wpSel = p.naam; herhaalAlles(true); }},
      el("div", {style: "display:flex;gap:6px;align-items:center"},
        el("span", {class: "wp-nr"}, isHome ? "⌂" : String(nr + 1)),
        el("input", {type: "text", value: p.naam, style: "flex:1", onclick: e => e.stopPropagation(), onchange: e => { wpHernoem(p, e.target.value); herhaalAlles(true); }}),
        p.toegevoegd ? el("span", {class: "wp-in", title: "Staat al in het programma — klik om de markering weg te halen", onclick: e => { e.stopPropagation(); p.toegevoegd = false; bewaarAuto(); herhaalAlles(true); }}, "✓ in programma") : null,
        el("span", {class: "eenheid", style: "font-family:var(--font-data)"}, "grijper " + (p.grijper || "–"))),
      el("div", {class: "notitie", style: "font-family:var(--font-data);margin:3px 0"}, (p.tcp ? "X " + p.tcp[0] + "  Y " + p.tcp[1] + "  Z " + p.tcp[2] + " mm   ·   " : "") + p.q.map(x => Math.round(x)).join(" ")),
      el("div", {class: "knoppen"},
        el("button", {class: "btn klein", title: "Twin naar dit waypoint", onclick: e => { e.stopPropagation(); wpNaarRobot(rb, p, false); }}, "→ twin"),
        verb ? el("button", {class: "btn klein", title: "Echte robot naar dit waypoint", onclick: e => { e.stopPropagation(); wpNaarRobot(rb, p, true); }}, "→ echte robot") : null,
        el("button", {class: "btn klein", title: "Zet in het programma", onclick: e => { e.stopPropagation(); wpNaarStap(rb, p); toast("Stap “" + p.naam + "” toegevoegd aan het programma."); }}, "+ programma"),
        el("button", {class: "btn klein ghost", onclick: e => { e.stopPropagation(); wpVerschuif(p, -1); }}, "↑"),
        el("button", {class: "btn klein ghost", onclick: e => { e.stopPropagation(); wpVerschuif(p, 1); }}, "↓"),
        el("button", {class: "btn klein ghost", onclick: e => { e.stopPropagation(); wpVerwijder(p); }}, "✕")));
    b.append(kaart);
  });
  if(lijst.length) b.append(el("div", {class: "knoppen", style: "margin-top:8px"},
    el("button", {class: "btn prim", title: "Voegt alleen de waypoints toe die nog niet in het programma staan", onclick: () => wpAllesNaarProgramma(rb)}, "Nieuwe waypoints → programma (" + wpNieuw(rb).length + ")"),
    el("button", {class: "btn", title: "Voegt alle waypoints van deze robot opnieuw toe", onclick: () => wpAllesNaarProgramma(rb, true)}, "Alles opnieuw")));
  return b;
}

/* ---- markeringen in het 3D-beeld ---- */
const wpGroep = new THREE.Group(); scene.add(wpGroep);
const wpMarkers = [];
let wpSig = "";
function wpDisplayRobot(){
  const g = gekozenId ? objById(gekozenId) : null;
  if(!g) return null;
  if(g.soort === "robot") return g;
  if(g.soort === "urctl") return robotVanCtl(g);
  return null;
}
function wpWissen(){
  while(wpGroep.children.length){ const k = wpGroep.children.pop(); k.traverse(n => { if(n.geometry) n.geometry.dispose(); if(n.material){ if(n.material.map) n.material.map.dispose(); n.material.dispose(); } }); }
  wpMarkers.length = 0;
}
function wpTekenen(){
  const R = wpDisplayRobot();
  const lijst = R && werk.waypointsTonen ? wpVanRobot(R).filter(p => p.naam !== "Home" || p.robot) : [];
  const sig = R ? R.id + "|" + [R.x, R.y, R.z, R.rx, R.ry, R.rz, R.montage].join(",") + "|" + wpSel + "|" + lijst.map(p => p.naam + p.q.join(",") + p.grijper).join(";") : "";
  if(sig === wpSig) return;
  wpSig = sig; wpWissen();
  if(!lijst.length) return;
  const punten = [];
  lijst.forEach((p, i) => {
    const prev = actieveRobot; activeer(R);
    const pos = new THREE.Vector3().fromArray(fkPosQuat(p.q).pos);
    if(prev && prev !== R) activeer(prev);
    punten.push(pos);
    const gekozen = p.naam === wpSel;
    const kleur = gekozen ? 0xE6007E : p.grijper === "dicht" ? 0xF5A623 : 0x5AB8D4;
    const bol = new THREE.Mesh(new THREE.SphereGeometry(gekozen ? 0.014 : 0.01, 14, 10), new THREE.MeshBasicMaterial({color: kleur, depthTest: false, transparent: true, opacity: 0.95}));
    bol.position.copy(pos); bol.renderOrder = 24; bol.userData.wpNaam = p.naam;
    wpGroep.add(bol); wpMarkers.push(bol);
    const lab = maakLabel((i + 1) + " · " + p.naam); lab.scale.multiplyScalar(0.55);
    lab.position.copy(pos); lab.position.y += 0.035; wpGroep.add(lab);
  });
  if(punten.length > 1){
    const lijn = new THREE.Line(new THREE.BufferGeometry().setFromPoints(punten), new THREE.LineDashedMaterial({color: 0x5AB8D4, dashSize: 0.02, gapSize: 0.012, depthTest: false, transparent: true, opacity: 0.8}));
    lijn.computeLineDistances(); lijn.renderOrder = 23; wpGroep.add(lijn);
  }
}
function wpKlik(e){
  if(!wpMarkers.length || (werk.bewerk !== "kies" && werk.bewerk !== "vrij")) return false;
  zetNDC(e);
  const h = raycaster.intersectObjects(wpMarkers, false);
  if(!h.length) return false;
  wpSel = h[0].object.userData.wpNaam;
  herhaalAlles(true);
  return true;
}
cv.addEventListener("dblclick", e => {
  if(!wpMarkers.length) return;
  zetNDC(e);
  const h = raycaster.intersectObjects(wpMarkers, false);
  const R = wpDisplayRobot();
  if(h.length && R){ const p = werk.poses.find(x => x.naam === h[0].object.userData.wpNaam); if(p) wpNaarRobot(R, p, false); }
});
$("#wpAan").addEventListener("change", e => { werk.waypointsTonen = e.target.checked; });
