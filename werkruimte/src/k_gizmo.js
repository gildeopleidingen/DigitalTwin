/* ============================================================
   Bewerkmodi: Selecteren · Positioneren (gizmo) · Vrije stand
   + rotatie Rx/Ry/Rz van objecten + verwijderen met waarschuwing
   ============================================================ */
werk.bewerk = "kies";

/* ---- rotatie: Rx, Ry, Rz (graden, om de vaste assen van de werkruimte; Rz om verticaal) ---- */
const _M3 = new THREE.Matrix4().set(1, 0, 0, 0,   0, 0, 1, 0,   0, -1, 0, 0,   0, 0, 0, 1);   // werkruimte (x,y,z-omhoog) → scene (x,y-omhoog,z)
const _Mq = new THREE.Quaternion().setFromRotationMatrix(_M3), _MqInv = _Mq.clone().invert();
function quatVanObject(o){
  const qa = new THREE.Quaternion().setFromEuler(new THREE.Euler((o.rx || 0)*D2R, (o.ry || 0)*D2R, (o.rz || 0)*D2R, "ZYX"));
  return _Mq.clone().multiply(qa).multiply(_MqInv);
}
function zetRotatieVanQuat(o, q3){
  const qa = _MqInv.clone().multiply(q3).multiply(_Mq);
  const e = new THREE.Euler().setFromQuaternion(qa, "ZYX");
  const r1 = x => Math.round(x*R2D*1000)/1000;
  o.rx = r1(e.x); o.ry = r1(e.y); o.rz = r1(e.z);
}
const APP_AS = {x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 0, -1), z: new THREE.Vector3(0, 1, 0)};
const AS_KLEUR = {x: 0xff5a5a, y: 0x4ddc7a, z: 0x4d94ff};

/* ---- gizmo (pijlen = verschuiven, ringen = kantelen/draaien) ---- */
const gizmo = new THREE.Group(); gizmo.visible = false; scene.add(gizmo);
const gizmoMeshes = [];
(function bouwGizmo(){
  ["x", "y", "z"].forEach(as => {
    const dir = APP_AS[as];
    const mat = new THREE.MeshBasicMaterial({color: AS_KLEUR[as], depthTest: false, transparent: true, opacity: 0.95});
    const onzicht = () => new THREE.MeshBasicMaterial({visible: false});
    const pijl = new THREE.Group();
    pijl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const schacht = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.8, 10), mat); schacht.position.y = 0.4;
    const kop = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 16), mat); kop.position.y = 0.9;
    const greep = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.05, 8), onzicht()); greep.position.y = 0.55;
    pijl.add(schacht, kop, greep);
    [schacht, kop, greep].forEach(m => { m.renderOrder = 30; m.userData.gizmo = {soort: "t", as}; m.userData.geenBbox = true; gizmoMeshes.push(m); });
    gizmo.add(pijl);
    const qRing = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.014, 8, 72), mat.clone());
    const ringGreep = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.055, 6, 48), onzicht());
    [ring, ringGreep].forEach(m => { m.quaternion.copy(qRing); m.renderOrder = 30; m.userData.gizmo = {soort: "r", as}; m.userData.geenBbox = true; gizmoMeshes.push(m); gizmo.add(m); });
  });
})();
function gizmoDoel(){
  let o = gekozenId ? objById(gekozenId) : null;
  if(o && isExt(o) && o.ouder && objById(o.ouder)) o = objById(o.ouder);
  return o;
}
function gizmoBijwerken(){
  const o = werk.bewerk === "pos" && !isVast(gizmoDoel()) ? gizmoDoel() : null;
  gizmo.visible = !!o;
  if(!o) return;
  gizmo.position.copy(o.groep.position);
  gizmo.scale.setScalar(camRadius*0.17);
}
function gizmoOnder(e){
  if(!gizmo.visible) return false;
  zetNDC(e);
  return raycaster.intersectObjects(gizmoMeshes, false).length > 0;
}
function paramOpLijn(ray, P, A){
  const w0 = P.clone().sub(ray.origin), d2 = ray.direction;
  const b = A.dot(d2), d = A.dot(w0), e = d2.dot(w0), noem = 1 - b*b;
  if(Math.abs(noem) < 1e-5) return null;
  return (b*e - d)/noem;
}
function gizmoStart(e){
  if(werk.bewerk !== "pos" || !gizmo.visible) return false;
  zetNDC(e);
  const treffers = raycaster.intersectObjects(gizmoMeshes, false);
  if(!treffers.length) return false;
  const g = treffers[0].object.userData.gizmo, o = gizmoDoel();
  if(!o) return false;
  if(o.soort === "robot"){ activeer(o); stopBeweging(); }
  const P0 = o.groep.position.clone(), A = APP_AS[g.as].clone();
  actie = {soort: "gizmo", g, o, P0, A, x0: o.x, y0: o.y, z0: o.z, q0: o.groep.quaternion.clone(), bewogen: false};
  if(g.soort === "t"){
    actie.t0 = paramOpLijn(raycaster.ray, P0, A);
    if(actie.t0 === null) { actie = null; return false; }
  } else {
    const vlak = new THREE.Plane().setFromNormalAndCoplanarPoint(A, P0);
    const h = raycaster.ray.intersectPlane(vlak, new THREE.Vector3());
    if(!h){ actie = null; return false; }
    actie.vlak = vlak;
    actie.u = h.clone().sub(P0).normalize(); actie.v = new THREE.Vector3().crossVectors(A, actie.u);
    actie.a0 = 0;
  }
  cv.classList.add("sleept");
  return true;
}
function gizmoMove(e){
  const a = actie, o = a.o;
  zetNDC(e);
  if(a.g.soort === "t"){
    const t = paramOpLijn(raycaster.ray, a.P0, a.A);
    if(t === null) return;
    let d = (t - a.t0)*1000;
    if(!e.altKey) d = Math.round(d/5)*5;
    if(a.g.as === "x") o.x = a.x0 + d;
    else if(a.g.as === "y") o.y = a.y0 + d;
    else o.z = Math.max(0, a.z0 + d);
  } else {
    const h = raycaster.ray.intersectPlane(a.vlak, new THREE.Vector3());
    if(!h) return;
    const r = h.sub(a.P0);
    let hoek = Math.atan2(r.dot(a.v), r.dot(a.u));
    if(a.laatsteHoek !== undefined){ let dh = hoek - a.laatsteHoek; while(dh > Math.PI) dh -= 2*Math.PI; while(dh < -Math.PI) dh += 2*Math.PI; a.a0 += dh; }
    a.laatsteHoek = hoek;
    let deg = a.a0*R2D;
    if(!e.altKey) deg = Math.round(deg/5)*5;
    const q = new THREE.Quaternion().setFromAxisAngle(a.A, deg*D2R).multiply(a.q0);
    zetRotatieVanQuat(o, q);
  }
  a.bewogen = true;
  plaats(o);
  zijbalkPositieVelden();
}
function gizmoEind(){
  const a = actie;
  if(a && a.bewogen){
    const o = a.o;
    if((o.soort === "blok" || isOptiek(o)) && !heeftMate(o) && !(a.g.soort === "t" && a.g.as === "z")){ o.z = landingZ(o)*1000; plaats(o); }
    zijbalkPositieVelden(); bewaarAuto();
  }
}

/* ---- vrije stand: gewrichten, gripper en cilinder met de muis ---- */
const robotVolgtEcht = o => { const c = o && ctlVan(o); return !!(c && c.verb && c.verb.volgt && ctlVerbonden(c)); };
function volgtMelding(){ toast("De twin volgt nu de echte robot. Zet “Twin volgt de fysieke robot” uit om zelf te bewegen."); }
/* verwerk muisbewegingen hoogstens één keer per beeld: dat maakt het slepen soepel */
let _wachtEvent = null, _wachtRaf = 0;
function perBeeld(e, fn){
  _wachtEvent = e;
  if(_wachtRaf) return;
  _wachtRaf = requestAnimationFrame(() => { _wachtRaf = 0; const ev = _wachtEvent; _wachtEvent = null; if(actie && ev) fn(ev); });
}
function zetVingers(o, frac){
  const x = -(GRIP_DICHT + (GRIP_OPEN - GRIP_DICHT)*kloppen(frac, 0, 1));
  o.rob.fingerL.position.x = x; o.rob.fingerR.position.x = -x;
}
const vingerFrac = o => (-o.rob.fingerL.position.x - GRIP_DICHT)/(GRIP_OPEN - GRIP_DICHT);
function vrijStart(e, hit, o){
  if(o.soort === "robot"){
    if(wordtVastgehouden(o)) return;
    if(robotVolgtEcht(o)){ volgtMelding(); return; }
    activeer(o); stopBeweging();
    const handvat = o.rob.tcp.children.find(c => c.userData && c.userData.grijp);
    if(handvat && hit.mesh !== o.rob.fingerL && hit.mesh !== o.rob.fingerR && raycaster.intersectObject(handvat, false).length) hit.grijp = true;   // de hele gripper is één handvat, net als in de eerste twin
    if(hit.mesh === o.rob.fingerL || hit.mesh === o.rob.fingerR){
      const vinger = hit.mesh;
      vinger.updateMatrixWorld(true);
      const P0 = vinger.getWorldPosition(new THREE.Vector3());
      const A = new THREE.Vector3(1, 0, 0).transformDirection(vinger.matrixWorld);
      zetNDC(e);
      const t0 = paramOpLijn(raycaster.ray, P0, A);
      if(t0 === null) return;
      actie = {soort: "vinger", o, vinger, P0, A, t0, x0: vinger.position.x, links: vinger === o.rob.fingerL};
      cv.classList.add("sleept");
      return;
    }
    if(hit.grijp){
      tcp.getWorldPosition(tcpWorld); tcp.getWorldQuaternion(tcpQuat);
      const nrm = camera.getWorldDirection(new THREE.Vector3());
      const vlakS = new THREE.Plane().setFromNormalAndCoplanarPoint(nrm, tcpWorld);          // evenwijdig aan het scherm
      const vlakH = new THREE.Plane(new THREE.Vector3(0, 1, 0), -tcpWorld.y);                // horizontaal (Shift)
      zetNDC(e);
      const start = raycaster.ray.intersectPlane(vlakS, new THREE.Vector3());
      if(start){ actie = {soort: "tcp", o, vlakS, vlakH, key: "s", versch: tcpWorld.clone().sub(start), quat: tcpQuat.clone(), laatste: tcpWorld.clone()}; cv.classList.add("sleept"); }
      return;
    }
    let n = hit.mesh, gew = -1;
    while(n && gew < 0){ gew = o.rob.j.indexOf(n); n = n.parent; }
    if(gew < 0){                                              // sokkel of onderdeel buiten de ketting: dichtstbijzijnde gewricht
      let best = Infinity; const v = new THREE.Vector3();
      o.rob.j.forEach((j, i) => { j.updateMatrixWorld(true); j.getWorldPosition(v); const dd = v.distanceTo(hit.punt); if(dd < best){ best = dd; gew = i; } });
    }
    const jn = o.rob.j[gew];
    jn.updateMatrixWorld(true);
    const pivot0 = jn.getWorldPosition(new THREE.Vector3());
    const as0 = new THREE.Vector3(0, 0, 1).transformDirection(jn.matrixWorld);
    actie = {soort: "joint", o, gew, jn, pivot: pivot0, as: as0, P0: hit.punt.clone(), th0: robQ(o)[gew]*D2R, th: 0};
    cv.classList.add("sleept");
    return;
  }
  if(o.soort === "cilinder"){
    if(o.koppel.uit && isEcht(ctlVan(o) || {})){ toast("Fysiek: deze cilinder volgt het echte signaal."); return; }
    o.groep.updateMatrixWorld(true);
    const P0 = o.groep.localToWorld(new THREE.Vector3(0, o.h/1000, 0));
    const A = new THREE.Vector3(1, 0, 0).transformDirection(o.groep.matrixWorld);
    zetNDC(e);
    const t0 = paramOpLijn(raycaster.ray, P0, A);
    if(t0 === null) return;
    o._vrij = true;
    actie = {soort: "cilvrij", o, P0, A, t0, pos0: o.pos || 0};
    cv.classList.add("sleept");
    return;
  }
  toast("Dit apparaat heeft geen gewrichten om vrij te bewegen.");
}
function tcpMove(e){ perBeeld(e, tcpMoveEcht); }
function tcpMoveEcht(e){
  if(!actie || actie.soort !== "tcp") return;
  zetNDC(e);
  const a = actie, key = e.shiftKey ? "h" : "s";
  const P = raycaster.ray.intersectPlane(key === "h" ? a.vlakH : a.vlakS, new THREE.Vector3());
  if(!P) return;
  if(a.key !== key){ a.key = key; a.versch = a.laatste.clone().sub(P); }          // wisselen van vlak zonder sprong
  const doel = P.add(a.versch);
  const vloer = a.o.groep.position.y + 0.005;
  if(doel.y < vloer) doel.y = vloer;
  activeer(a.o);
  /* zoals in de eerste twin: een paar snelle iteraties vanaf de huidige stand, stand van de gripper mag licht meedraaien */
  const res = solveIK(doel, a.quat, q.slice(), {oriWeight: 0.3, iters: 10});
  if(res && (res.converged || res.posErr < 0.03)){ setJoints(res.qDeg); a.laatste.copy(doel); }
}
/* snelle IK voor slepen: eerst vanaf de huidige stand (klein stapje), pas daarna de volledige zoektocht */
function zoekIKSnel(pos, quat){
  const r = solveIK(pos, quat, q.slice(), {oriWeight: 1, iters: 25});
  if(r.converged) return r;
  const r2 = zoekIK(pos, quat);
  return r2 && r2.converged ? r2 : null;
}
function jointMove(e){ perBeeld(e, jointMoveEcht); }
/* Het gegrepen punt volgt de muis: zoek de hoek waarbij het punt (geprojecteerd) het dichtst bij de cursor ligt */
function jointMoveEcht(e){
  const a = actie; if(!a || a.soort !== "joint") return;
  const o = a.o;
  const rect = cv.getBoundingClientRect();
  const mx = e.clientX - rect.left, my = e.clientY - rect.top;
  const rel = a.P0.clone().sub(a.pivot);
  const axiaal = a.as.clone().multiplyScalar(rel.dot(a.as)), straal = rel.clone().sub(axiaal);
  if(straal.length() < 0.004) return;
  const afst = th => {
    const p = a.pivot.clone().add(axiaal).add(straal.clone().applyAxisAngle(a.as, th)).project(camera);
    return Math.hypot((p.x + 1)/2*rect.width - mx, (1 - p.y)/2*rect.height - my);
  };
  let beste = a.th, bd = afst(a.th), stap = 0.5;
  for(let ronde = 0; ronde < 4; ronde++){
    const midden = beste;
    for(let i = -12; i <= 12; i++){ const th = midden + i*stap/12; const d = afst(th); if(d < bd){ bd = d; beste = th; } }
    stap /= 6;
  }
  a.th = beste;
  activeer(o); stopBeweging();
  const k = robQ(o).slice();
  k[a.gew] = kloppen((a.th0 + a.th)*R2D, -LIMIT, LIMIT);
  setJoints(k);
}
function vingerMove(e){ perBeeld(e, ev => {
  const a = actie; if(!a || a.soort !== "vinger") return;
  zetNDC(ev);
  const t = paramOpLijn(raycaster.ray, a.P0, a.A);
  if(t === null) return;
  const nieuw = a.x0 + (t - a.t0)*(a.links ? 1 : -1);                  // linkervinger sluit naar +X, rechtervinger naar −X
  const frac = (-nieuw - GRIP_DICHT)/(GRIP_OPEN - GRIP_DICHT);
  zetVingers(a.o, frac);
  gripUISync(a.o);
}); }
function vingerEind(){
  const a = actie, o = a.o;
  activeer(o);
  if(vingerFrac(o) > 0.5) setGripper(true); else setGripper(false);   // klik tot een kant: open of dicht (en pakt een blokje als dat er is)
  setTimeout(() => gripUISync(o), 300); bewaarAuto();
}
function gripUISync(o){
  const s = document.getElementById("gripSchuif"); if(s && gekozenId === o.id) s.value = Math.round(vingerFrac(o)*100);
  herhaalZijbalkStatus();
}
function cilVrijMove(e){ perBeeld(e, ev => {
  const a = actie; if(!a || a.soort !== "cilvrij") return;
  const o = a.o;
  zetNDC(ev);
  const t = paramOpLijn(raycaster.ray, a.P0, a.A);
  if(t === null) return;
  o.pos = kloppen(a.pos0 + (t - a.t0)*1000/Math.max(1, o.slag), 0, 1);
  cilPas(o); duwBlokken(o);
}); }
function cilVrijEind(){
  const o = actie.o;
  o._vrij = false;
  if(!o.koppel.uit) o.handDoel = (o.pos || 0) > 0.5;
}

/* ---- modusbalk in het 3D-beeld ---- */
const BEWERK_HINT = {
  kies: "Slepen op een object = verplaatsen · Middelste knop = draaien · Ctrl + middelste = pannen · Shift + middelste = zoomen · Wiel = zoomen",
  pos: "Positioneren: sleep een pijl (verschuiven) of ring (kantelen/draaien) · Alt = rasterloos",
  mate: "Koppelen: klik eerst een vlak van het object dat blijft staan, dan een vlak van het object dat meebeweegt · Esc = stoppen",
  vrij: "Vrije stand: sleep de gripper (hele arm volgt; Shift = horizontaal), een schakel (gewricht) of een vinger (open/dicht) · slepen op de achtergrond = camera of een vinger (open/dicht) · cilinder: sleep de stang",
};
function zetBewerk(m){
  werk.bewerk = m;
  document.querySelectorAll("#modusbalk button").forEach(b => b.classList.toggle("actief", b.dataset.m === m));
  const h = $("#viewport .hint"); if(h) h.textContent = BEWERK_HINT[m];
  cv.classList.toggle("posMode", m === "pos");
  if(m !== "mate"){ mateKeuze = null; mateMarkeerWis(); }
}
document.querySelectorAll("#modusbalk button").forEach(b => b.addEventListener("click", () => zetBewerk(b.dataset.m)));
$("#bematingAan").addEventListener("change", e => { werk.bematingen = e.target.checked; });
zetBewerk("kies");

/* ---- verwijderen met waarschuwing ---- */
let delGeenWaarschuwing = false;
try { delGeenWaarschuwing = localStorage.getItem("robolab_delzonderwaarschuwing") === "1"; } catch(e){}
function zetDelWaarschuwing(geenWaarschuwing){
  delGeenWaarschuwing = geenWaarschuwing;
  try { localStorage.setItem("robolab_delzonderwaarschuwing", geenWaarschuwing ? "1" : "0"); } catch(e){}
}
function vraagVerwijder(o){
  if(!o) return;
  if(isVast(o)){ vastMelding(o); return; }
  const n = isCtl(o) ? hangtEraan(o).length : 0;
  const doe = () => { verwijderObject(o); };
  if(delGeenWaarschuwing){ doe(); return; }
  const oud = document.getElementById("delModal"); if(oud) oud.remove();
  const vink = el("input", {type: "checkbox", id: "delNiet"});
  const sluit = () => { m.remove(); document.removeEventListener("keydown", toets, true); };
  const ja = el("button", {class: "btn err", onclick: () => { if(vink.checked) zetDelWaarschuwing(true); sluit(); doe(); }}, "Verwijderen");
  const nee = el("button", {class: "btn", onclick: sluit}, "Annuleren");
  const toets = ev => { if(ev.key === "Escape"){ ev.preventDefault(); sluit(); } else if(ev.key === "Enter"){ ev.preventDefault(); ja.click(); } };
  const m = el("div", {id: "delModal", class: "modal"},
    el("div", {class: "modal-doos", role: "alertdialog"},
      el("h3", {}, "“" + o.naam + "” verwijderen?"),
      el("p", {}, n ? "Er hangen " + n + " dingen aan; extensies worden mee verwijderd, componenten blijven staan maar zijn dan niet meer aangesloten." : "Dit kan niet ongedaan gemaakt worden."),
      el("label", {class: "vink"}, vink, "Deze waarschuwing niet meer tonen"),
      el("div", {class: "knoppen", style: "justify-content:flex-end;margin-top:12px"}, nee, ja)));
  document.body.append(m);
  document.addEventListener("keydown", toets, true);
  ja.focus();
}
document.addEventListener("keydown", e => {
  const t = e.target;
  if(t && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable)) return;
  if(document.getElementById("delModal")) return;
  if(e.key === "Delete"){
    const o = gekozenId ? objById(gekozenId) : null;
    if(o){ e.preventDefault(); vraagVerwijder(o); }
  } else if(e.key === "Escape" && werk.bewerk !== "kies"){ if(werk.bewerk === "mate" && mateKeuze){ mateKeuze = null; mateMarkeerWis(); } else zetBewerk("kies"); }
});


/* ---- standaardaanzichten, "alles in beeld" en toetsenbord (zoals SolidWorks) ---- */
function zetAanzicht(naam){
  const R = {
    iso:    [camQuatVanHoeken(CAM0.theta, CAM0.phi)],
    voor:   [new THREE.Vector3(0, 0, 1)],  achter: [new THREE.Vector3(0, 0, -1)],
    links:  [new THREE.Vector3(-1, 0, 0)], rechts: [new THREE.Vector3(1, 0, 0)],
    boven:  [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1)],
    onder:  [new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1)],
  };
  if(naam === "passend"){ alleInBeeld(); return; }
  const r = R[naam]; if(!r) return;
  camQ.copy(r[0].isQuaternion ? r[0] : camQuatVanRichting(r[0], r[1]));
  applyCamera();
}
function alleInBeeld(){
  const box = new THREE.Box3();
  werk.objecten.forEach(o => { const b = bboxZonderLabel(o.groep); if(!b.isEmpty()) box.union(b); });
  if(box.isEmpty()) return;
  const bol = box.getBoundingSphere(new THREE.Sphere());
  camTarget.copy(bol.center);
  camRadius = Math.max(0.5, bol.radius/Math.sin(camera.fov*D2R/2)*1.05);
  applyCamera();
}
document.querySelectorAll("#weergave button").forEach(b => b.addEventListener("click", () => zetAanzicht(b.dataset.v)));
document.addEventListener("keydown", e => {
  const t = e.target;
  if(t && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable)) return;
  if(document.getElementById("delModal") || e.metaKey) return;
  const namen = {"1": "voor", "2": "achter", "3": "links", "4": "rechts", "5": "boven", "6": "onder", "7": "iso"};
  if(!e.ctrlKey && !e.altKey && namen[e.key]){ zetAanzicht(namen[e.key]); e.preventDefault(); }
  else if(!e.ctrlKey && !e.altKey && (e.key === "f" || e.key === "F")){ alleInBeeld(); e.preventDefault(); }
  else if(e.key.startsWith("Arrow")){
    const stap = e.shiftKey ? Math.PI/2 : Math.PI/12;
    const dx = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0, dy = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if(e.ctrlKey){
      const f = camRadius*0.05;
      const rechts = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0), omhoog = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1);
      camTarget.addScaledVector(rechts, dx*f).addScaledVector(omhoog, -dy*f); applyCamera();
    } else if(e.altKey){
      const as = new THREE.Vector3(0, 0, 1).applyQuaternion(camQ);                                // rollen om de kijkas
      camQ.premultiply(new THREE.Quaternion().setFromAxisAngle(as, dx*Math.PI/12)); applyCamera();
    } else camDraaiOm(camTarget, -dx*stap, -dy*stap);
    e.preventDefault();
  }
});
