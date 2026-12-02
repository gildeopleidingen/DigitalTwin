
/* ============================================================
   4. Programma-instellingen en gedeelde toestand
   ============================================================ */
const werk = {
  objecten: [],        // alle controllers, extensies, componenten en objecten (zie sectie 10)
  volgId: 1,
  poses: [],           // [{naam, q:[6 graden]}]
  programma: [],       // stappenboom
  regels: [],          // continu draaiende regels
  regelsAan: false,
  snelheid: 50,        // % van de maximale snelheid
  modus: "sim",        // "sim" = alleen simulatie, "fysiek" = ook de verbonden fysieke apparaten
  bekabeling: true,    // lijnen tussen componenten en hun controller
};

/* Verbindingsrecord van één controller (PLC of UR-controller). Staat in object.verb. */
function nieuweVerb(){
  return {
    ws: null, toestand: "sim",       // sim | verbinden | bridge | verbonden | verbroken
    melding: "", echteLijst: [], echt: {},
    robotStatus: "", volgt: false, grijperMM: null, wacht: null, rtde: false,
  };
}
const GEEN_VERB = nieuweVerb();
let robotLink = GEEN_VERB;           // wijst naar de verbinding van de actieve robot

/* ============================================================
   5. Robots: meerdere UR5e's, één "actieve" tegelijk
   ------------------------------------------------------------
   De losse variabelen (q, tcp, robotRoot, heldBlok, …) wijzen naar
   de actieve robot. activeer(robot) schakelt over; alles wat een
   robot aanstuurt roept dat eerst aan.
   ============================================================ */
const tcpWorld = new THREE.Vector3();
const tcpQuat = new THREE.Quaternion();
const _p0 = new THREE.Vector3(), _p1 = new THREE.Vector3();
const _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _qe = new THREE.Quaternion();
let gewrichtUI = null;               // {sync} zodra het robot-bedieningstabblad open staat
let heldBlok = null;                 // werk-object dat in de grijper van de actieve robot zit
let moveToken = 0;
let actieveRobot = null;
const vallers = [];                  // blokken die vallen: {o, vy, land}

function activeer(o, forceer){
  if(!o || !o.rob) return;
  if(o === actieveRobot && !forceer){ return; }
  if(actieveRobot && actieveRobot.rob){
    const r = actieveRobot.rob; r.q = q; r.gripOpen = gripOpenState; r.held = heldBlok; r.moveToken = moveToken;
  }
  actieveRobot = o;
  const r = o.rob;
  robotWrap = r.wrap; robotRoot = r.root;
  [j1, j2, j3, j4, j5, j6] = r.j;
  tcp = r.tcp; fingerL = r.fingerL; fingerR = r.fingerR; sokkel = r.sokkel; sokkelVoet = r.sokkelVoet; tcpSpacer = r.tcpSpacer;
  SOKKEL_H = r.sokkelH;
  q = r.q; gripOpenState = r.gripOpen; heldBlok = r.held; moveToken = r.moveToken;
  const c = typeof ctlVan === "function" ? ctlVan(o) : null;
  robotLink = c ? c.verb : GEEN_VERB;
}
const alleRobots = () => werk.objecten.filter(o => o.soort === "robot");
const robQ = o => o === actieveRobot ? q : o.rob.q;
const robHeld = o => o === actieveRobot ? heldBlok : o.rob.held;
const robGripOpen = o => o === actieveRobot ? gripOpenState : o.rob.gripOpen;
function wordtVastgehouden(bl){ return alleRobots().some(r => robHeld(r) === bl); }
function stopAlleBewegingen(){ alleRobots().forEach(r => { activeer(r); moveToken++; }); }

function tcpInRobotFrame(){
  robotWrap.updateMatrixWorld(true);
  tcp.getWorldPosition(tcpWorld);
  const l = robotRoot.worldToLocal(tcpWorld.clone());
  return {x: l.x*1000, y: l.y*1000, z: l.z*1000};
}
/* welke robot toont het TCP-kaartje: de gekozen robot, anders de robot van de gekozen controller, anders de eerste */
function tcpKaartRobot(){
  const g = typeof gekozenId !== "undefined" && gekozenId ? objById(gekozenId) : null;
  if(g && g.soort === "robot") return g;
  if(g){
    const c = ctlVan(g);
    const r = c && alleRobots().find(x => x.ouder === c.id);
    if(r) return r;
  }
  return alleRobots()[0] || null;
}
function applyPose(){
  setChainRad(q.map(d => d*D2R));
  const p = tcpInRobotFrame();
  tcp.getWorldQuaternion(tcpQuat);
  if(tcpKaartRobot() === actieveRobot) $("#tcpTekst").textContent = (actieveRobot ? actieveRobot.naam + ":  " : "") + "X " + p.x.toFixed(0) + "  Y " + p.y.toFixed(0) + "  Z " + p.z.toFixed(0) + " mm";
}
function setJoints(arr){
  q = arr.slice();
  applyPose();
  if(gewrichtUI && gewrichtUI.robot === actieveRobot) gewrichtUI.sync();
  return true;
}
function fkPosQuat(jointsArr){
  const oud = q.slice();
  q = jointsArr.slice();
  setChainRad(q.map(d => d*D2R));
  scene.updateMatrixWorld(true);
  const pos = new THREE.Vector3(); tcp.getWorldPosition(pos);
  const quat = new THREE.Quaternion(); tcp.getWorldQuaternion(quat);
  q = oud;
  applyPose();
  return {pos: pos.toArray(), quat: quat.toArray()};
}

function gripStatusTekst(o){
  const rb = o || actieveRobot;
  if(!rb) return "–";
  return robGripOpen(rb) ? "open" : (robHeld(rb) ? "dicht (blokje vast)" : "dicht");
}

function setGripper(open){
  const rb = actieveRobot;
  return new Promise(resolve => {
    if(!rb){ resolve(); return; }
    activeer(rb);
    const from = fingerL.position.x, to = open ? -GRIP_OPEN : -GRIP_DICHT;
    const t0 = performance.now(), dur = 220;
    if(open && heldBlok){
      const o = heldBlok;
      scene.attach(o.groep);
      heldBlok = null;
      const yaw = new THREE.Euler().setFromQuaternion(o.groep.getWorldQuaternion(new THREE.Quaternion()), "YXZ").y;
      o.groep.rotation.set(0, yaw, 0);
      vallers.push({o, vy: 0, land: landingZ(o)});
      log("Blokje <b>" + o.naam + "</b> losgelaten door " + rb.naam + ".", "ok");
    }
    (function step(now){
      activeer(rb);
      const t = Math.min(1, (now - t0)/dur);
      const x = from + (to - from)*t;
      fingerL.position.x = x; fingerR.position.x = -x;
      if(t < 1){ requestAnimationFrame(step); return; }
      gripOpenState = open;
      if(!open && !heldBlok){
        tcp.getWorldPosition(_p0);
        let best = null, bestD = Infinity;
        for(const o of werk.objecten){
          if(o.soort !== "blok" || vallers.some(v => v.o === o) || wordtVastgehouden(o)) continue;
          o.groep.getWorldPosition(_p1);
          _p1.y += o.h/2000;                         // middelpunt van het blokje
          const afst = _p0.distanceTo(_p1);
          const grens = Math.max(0.025, Math.min(o.b, o.d, o.h)/1000*0.9 + 0.015);
          if(afst < grens && afst < bestD){ best = o; bestD = afst; }
        }
        if(best){
          // blokje eerst zo leggen dat het middelpunt op de TCP zit (kleine tolerantie), dan vastzetten
          best.groep.position.set(_p0.x, _p0.y - best.h/2000, _p0.z);
          tcp.attach(best.groep);
          heldBlok = best;
          log("Blokje <b>" + best.naam + "</b> vastgepakt door " + rb.naam + ".", "ok");
        }
      }
      herhaalZijbalkStatus();
      resolve();
    })(performance.now());
  });
}

/* ============================================================
   6. Beweging: MoveJ en MoveP
   ============================================================ */
const ease = t => t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2)/2;

function moveTo(dest){
  const rb = actieveRobot;
  if(!rb) return Promise.resolve(false);
  const token = ++moveToken;
  const start = q.slice();
  const maxDelta = Math.max(...dest.map((d, i) => Math.abs(d - start[i])));
  const dur = Math.max(120, (maxDelta/(90*(werk.snelheid/100)))*1000);
  return new Promise(resolve => {
    const t0 = performance.now();
    function step(now){
      activeer(rb);
      if(token !== moveToken){ resolve(false); return; }
      const t = Math.min(1, (now - t0)/dur);
      const e = ease(t);
      setJoints(start.map((s, i) => s + (dest[i] - s)*e));
      if(t < 1) requestAnimationFrame(step); else resolve(true);
    }
    requestAnimationFrame(step);
  });
}

function moveLinear(wp){
  const rb = actieveRobot;
  if(!rb) return Promise.resolve(false);
  const token = ++moveToken;
  const startP = new THREE.Vector3(); tcp.getWorldPosition(startP);
  const startQ = new THREE.Quaternion(); tcp.getWorldQuaternion(startQ);
  const endP = new THREE.Vector3().fromArray(wp.pos);
  const endQ = new THREE.Quaternion().fromArray(wp.quat);
  const dist = startP.distanceTo(endP);
  const ang = startQ.angleTo(endQ);
  const v = 0.30*(werk.snelheid/100);
  const dur = Math.max(150, Math.max(dist/v, ang/(1.6*(werk.snelheid/100)))*1000);
  const P = new THREE.Vector3(), Q = new THREE.Quaternion();
  const refQ = q.slice();
  return new Promise(resolve => {
    const t0 = performance.now();
    function step(now){
      activeer(rb);
      if(token !== moveToken){ resolve(false); return; }
      const t = Math.min(1, (now - t0)/dur);
      P.lerpVectors(startP, endP, t);
      Q.copy(startQ).slerp(endQ, t);
      let res = solveIK(P, Q, q, {oriWeight: 1, iters: 14, ref: refQ});
      if(!res.converged) res = solveIK(P, Q, res.qDeg, {oriWeight: 1, iters: 30, ref: refQ});
      if(!res.converged && !(res.posErr < 0.012 && res.oriErr < 0.2)){
        moveToken++;
        log("Rechte beweging (MoveP) van " + rb.naam + " gestopt: doel onbereikbaar of singulier.", "err");
        resolve(false); return;
      }
      setJoints(res.qDeg);
      if(t < 1) requestAnimationFrame(step); else resolve(true);
    }
    requestAnimationFrame(step);
  });
}
function stopBeweging(){ moveToken++; }

/* Scène → robot-basisframe (voor movel naar de echte robot) */
function naarRobotBasis(pos, quat){
  robotRoot.updateWorldMatrix(true, false);
  const inv = robotRoot.matrixWorld.clone().invert();
  const posR = pos.clone().applyMatrix4(inv);
  const rq = robotRoot.getWorldQuaternion(new THREE.Quaternion()).invert();
  const quatR = rq.multiply(quat);
  const w = Math.min(1, Math.max(-1, quatR.w));
  const hoek = 2*Math.acos(w);
  const s = Math.sqrt(1 - w*w);
  const as = s < 1e-6 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(quatR.x, quatR.y, quatR.z).multiplyScalar(1/s);
  const rotvec = as.multiplyScalar(hoek);
  return {pos: [posR.x, posR.y, posR.z], rotvec: [rotvec.x, rotvec.y, rotvec.z]};
}
const urSnelheid = () => Math.max(0.02, 0.6*werk.snelheid/100).toFixed(3);
const scriptMoveJ = jointsDeg => "movej([" + jointsDeg.map(d => (d*D2R).toFixed(4)).join(", ") + "], a=0.8, v=" + urSnelheid() + ")";
function scriptMoveL(pos, quat){
  const {pos: p, rotvec} = naarRobotBasis(pos, quat);
  return "movel(p[" + p.concat(rotvec).map(x => x.toFixed(4)).join(", ") + "], a=1.2, v=" + urSnelheid() + ")";
}

/* ============================================================
   7. Robot ↔ echte robot (via de verbinding van zijn UR-controller)
   ------------------------------------------------------------
   De verbinding zelf (ctlVerbind) staat bij de controllers. Hier
   alleen wat een robot ermee doet.
   ============================================================ */
const robotVerbonden = () => !!(robotLink.ws && robotLink.ws.readyState === WebSocket.OPEN);
function robotSend(obj){
  if(!robotVerbonden()){ log("Robot niet verbonden — commando niet verstuurd.", "warn"); return false; }
  robotLink.ws.send(JSON.stringify(obj)); return true;
}
/* De echte robot doet alleen mee in de modus “Fysiek” */
const echteRobotActief = () => werk.modus === "fysiek" && robotVerbonden();

/* Eén stap op de echte robot uitvoeren en wachten tot hij klaar is. */
function echteStap(stap){
  const L = robotLink;
  return new Promise((resolve, reject) => {
    if(!robotVerbonden()){ reject(new Error("robot niet verbonden")); return; }
    const timer = setTimeout(() => { if(L.wacht){ L.wacht = null; reject(new Error("robot gaf geen antwoord (time-out)")); } }, 120000);
    L.wacht = {resolve: () => { clearTimeout(timer); resolve(); }, reject: e => { clearTimeout(timer); reject(e); }};
    L.ws.send(JSON.stringify({type: "programma", stappen: [stap]}));
  });
}

/* ============================================================
   8. Robotacties voor het programma
   ============================================================ */
/* Fysiek: de echte robot voert de stap uit en de twin volgt zijn gewrichten (geen eigen animatie vooruit).
   Komen er geen gewrichtswaarden binnen, dan animeert de twin zelf als reserve. */
async function echteMetVolgen(rb, stap, simReserve){
  const L = robotLink, t0 = performance.now();
  const echt = echteStap(stap);
  const timer = setTimeout(() => { if(!(L.jointsTijd > t0)){ activeer(rb); simReserve(); } }, 700);
  try{ await echt; } finally { clearTimeout(timer); }
}
async function robotBeweegJ(jointsDeg, naam){
  const rb = actieveRobot;
  if(echteRobotActief()){
    await echteMetVolgen(rb, {soort: "move", script: scriptMoveJ(jointsDeg), omschrijving: naam || "MoveJ"}, () => moveTo(jointsDeg));
    activeer(rb); stopBeweging(); rb.rob.volgDoel = null; setJoints(jointsDeg);
    return;
  }
  const ok = await moveTo(jointsDeg);
  if(!ok) throw new Error("beweging onderbroken");
  activeer(rb);
  if(echteRobotActief()) await echteStap({soort: "move", script: scriptMoveJ(jointsDeg), omschrijving: naam || "MoveJ"});
}
async function robotBeweegL(pos, quat, naam){
  const rb = actieveRobot;
  if(echteRobotActief()){
    const res0 = solveIK(pos, quat, q.slice(), {oriWeight: 1, iters: 40});
    await echteMetVolgen(rb, {soort: "move", script: scriptMoveL(pos, quat), omschrijving: naam || "MoveP"}, () => moveLinear({pos: pos.toArray(), quat: quat.toArray()}));
    activeer(rb); stopBeweging(); rb.rob.volgDoel = null;
    if(res0 && (res0.converged || res0.posErr < 0.012)) setJoints(res0.qDeg);
    return true;
  }
  const ok = await moveLinear({pos: pos.toArray(), quat: quat.toArray()});
  if(!ok) return false;
  activeer(rb);
  if(echteRobotActief()) await echteStap({soort: "move", script: scriptMoveL(pos, quat), omschrijving: naam || "MoveP"});
  return true;
}
/* Hoe wordt de echte grijper aangestuurd?
   "eyebox": Modbus naar de OnRobot Eye/Compute Box (robot met camera)
   "urcap" : rechtstreeks vanuit de UR-controller via de OnRobot-URCap (een .urp-programma op de pendant) */
const grijperUrp = (rb, open) => open ? (rb.urpOpen || "grijper_open.urp") : (rb.urpDicht || "grijper_dicht.urp");
const SIGNAAL_FN = {standaard: "set_standard_digital_out", tool: "set_tool_digital_out", configureerbaar: "set_configurable_digital_out"};
const signaalScript = (rb, open) => (SIGNAAL_FN[rb.signaalSoort] || SIGNAAL_FN.standaard) + "(" + (rb.signaalNr|0) + ", " + (open ? "False" : "True") + ")";   // aan = dicht, uit = open
function grijperStap(rb, open){
  if(rb.grijperVia === "signaal") return {soort: "script", script: signaalScript(rb, open), wacht: Math.round((rb.scriptWacht || 1.5)*1000), omschrijving: "Grijper " + (open ? "openen" : "sluiten")};
  const om = "Grijper " + (open ? "openen" : "sluiten");
  if(rb.grijperVia === "script") return {soort: "script", script: open ? rb.scriptOpen : rb.scriptDicht, wacht: Math.round((rb.scriptWacht || 1.5)*1000), omschrijving: om};
  return rb.grijperVia === "eyebox" ? {soort: "grip", open, omschrijving: om} : {soort: "grip", programma: grijperUrp(rb, open), omschrijving: om};
}
function echteGrijperLos(rb, open){          // losse knop / waypoint, zonder programma
  if(!robotVerbonden()) return false;
  if(rb.grijperVia === "signaal") return robotSend({type: "urscript", script: signaalScript(rb, open)});
  if(rb.grijperVia === "script"){ const s = open ? rb.scriptOpen : rb.scriptDicht; if(!s || !s.trim()){ toast("Vul eerst de URScript voor de grijper in (robot → Verbinden → Grijper aansturen)."); return false; } return robotSend({type: "urscript", script: s}); }
  return rb.grijperVia === "eyebox" ? robotSend({type: "grijperCommando", open}) : robotSend({type: "grijperProgramma", programma: grijperUrp(rb, open), open});
}
async function robotGrijper(open){
  const rb = actieveRobot;
  if(echteRobotActief()){          // twin en echte grijper tegelijk; pas klaar als de echte grijper klaar is
    const echt = echteStap(grijperStap(rb, open));
    await Promise.all([setGripper(open), echt]);
    activeer(rb);
    return;
  }
  await setGripper(open);
  activeer(rb);
  if(echteRobotActief()) await echteStap(grijperStap(rb, open));
}

/* Gripper recht omlaag: oriëntatie van de 'pick'-preset, in de huidige plaatsing van de robot. */
function neerwaartseQuat(){ return new THREE.Quaternion().fromArray(fkPosQuat(PRESETS.pick).quat); }
function uitlijnenOpYaw(quat, yawRad){
  const dir = new THREE.Vector3(1, 0, 0).applyQuaternion(quat);
  const psi = Math.atan2(-dir.z, dir.x);
  let delta = yawRad - psi;
  const kwart = Math.PI/2;
  delta = ((((delta + kwart/2) % kwart) + kwart) % kwart) - kwart/2;
  return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), delta).multiply(quat);
}

async function robotNaarPunt(pos, quat, beweging, naam){
  tcp.getWorldPosition(_p0);
  const afstand = _p0.distanceTo(pos);
  const lineair = beweging === "P" || (beweging === "auto" && afstand < 0.35);
  if(lineair){
    const ok = await robotBeweegL(pos, quat, naam);
    if(ok) return;
    if(beweging === "P") throw new Error("rechte beweging (MoveP) naar " + naam + " lukt niet");
  }
  const res = zoekIK(pos, quat);
  if(!res.converged) throw new Error("doel “" + naam + "” is voor de robot onbereikbaar (" + Math.round(res.posErr*1000) + " mm afwijking)");
  await robotBeweegJ(res.qDeg, naam);
}

/* Inverse kinematica met meerdere startstanden: kies de oplossing die het minst ver van de
   huidige stand ligt en een nette schouderhoek heeft (geen rare omweg over de rug). */
function zoekIK(pos, quat){
  robotWrap.updateMatrixWorld(true);
  const lok = robotRoot.worldToLocal(pos.clone());
  const aDoel = Math.atan2(lok.y, lok.x)*R2D;
  const pickLok = robotRoot.worldToLocal(new THREE.Vector3().fromArray(fkPosQuat(PRESETS.pick).pos));
  const j1h = 30 + (aDoel - Math.atan2(pickLok.y, pickLok.x)*R2D);
  const seeds = [q.slice(), [j1h, -55, 95, -130, -90, j1h], [j1h, -90, 90, -90, -90, j1h], [j1h, -70, 60, -80, -90, j1h], [j1h, -35, 120, -175, -90, j1h]];
  let best = null, beste = null;
  for(const seed of seeds){
    const r = solveIK(pos, quat, seed, {oriWeight: 1, iters: 60});
    if(!beste || r.posErr < beste.posErr) beste = r;
    if(!r.converged) continue;
    let kost = 0;
    for(let i = 0; i < 6; i++) kost += Math.abs(r.qDeg[i] - q[i]);
    if(r.qDeg[1] < -185 || r.qDeg[1] > 15) kost += 800;           // schouder niet achterover/onder de grond
    if(!best || kost < best.kost) best = Object.assign({kost}, r);
  }
  return best || beste;
}
