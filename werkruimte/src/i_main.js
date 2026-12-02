
/* ============================================================
   21. Opslaan en openen
   ============================================================ */
const AUTO_KEY = "robolab_werkruimte_v2";
const AUTO_KEY_OUD = "robolab_werkruimte_v1";
const NIET_OPSLAAN = new Set(["groep", "label", "vis", "rob", "verb", "virt", "cadGroep", "pos", "dir", "handAan", "handDoel", "handRichting", "hoek", "asEchtPos", "asEchtRuw", "asEchtTijd"]);

function serialiseer(metCad){
  werk.objecten.forEach(o => { if(o.soort === "blok" && (wordtVastgehouden(o) || vallers.some(v => v.o === o))) synchroniseVanGroep(o); });
  const objecten = werk.objecten.filter(o => metCad || o.soort !== "cad").map(o => {
    const k = {};
    for(const [naam, waarde] of Object.entries(o)){
      if(NIET_OPSLAAN.has(naam) || naam.startsWith("_") || typeof waarde === "function") continue;
      k[naam] = waarde;
    }
    if(o.soort === "robot") k.q = robQ(o).map(x => rond(x, 3));
    return k;
  });
  return JSON.stringify({
    versie: 2, objecten, poses: werk.poses, programma: werk.programma, regels: werk.regels,
    mates: werk.mates.map(m => { const k = Object.assign({}, m); delete k._dim; return k; }), mateTeller: werk.mateTeller,
    regelsAan: werk.regelsAan, snelheid: werk.snelheid, volgId: werk.volgId, stapTeller, bekabeling: werk.bekabeling,
  }, (k, v) => (k.startsWith("_") ? undefined : v));
}

let autoTimer = null;
function bewaarAuto(){
  try{ undoControle(); } catch(e){}
  clearTimeout(autoTimer);
  autoTimer = setTimeout(() => { try{ if(werk.objecten.length) localStorage.setItem(AUTO_KEY, serialiseer(false)); } catch(e){ /* opslag vol of geblokkeerd: geen ramp */ } }, 400);
}

/* Oude opslagbestanden (versie 1: één robot, één PLC) omzetten naar de nieuwe indeling */
function migreerV1(d){
  const objecten = (d.objecten || []).map(o => Object.assign({}, o));
  const plcObj = objecten.find(o => o.soort === "plc");
  const robotObj = objecten.find(o => o.soort === "robot");
  let urId = "";
  if(plcObj){ plcObj.url = d.plcUrl || ""; }
  if(robotObj){
    urId = "o" + ((d.volgId || 1) + 1000);
    objecten.unshift({id: urId, soort: "urctl", naam: "UR-controller 1", x: 450, y: -250, z: 0, rz: 35, url: d.robotUrl || "ws://localhost:9090"});
    robotObj.ouder = urId;
  }
  const naarRef = naam => plcObj && naam ? plcObj.id + "|" + naam : "";
  objecten.forEach(o => {
    if(o.signaal && plcObj){
      o.ouder = plcObj.id; o.koppel = {}; o.koppel[o.soort === "sensor" ? "in" : "uit"] = naarRef(o.signaal);
    }
    if(o.soort === "sensor") o.sensorType = "optisch";
    delete o.signaal;
  });
  const bronNaar = b => {
    if(typeof b !== "string") return b;
    if(b.startsWith("plc:")) return "sig:" + naarRef(b.slice(4));
    if(b === "robot:vast") return "robot:" + (robotObj ? robotObj.id : "") + ":vast";
    if(b === "robot:open") return "robot:" + (robotObj ? robotObj.id : "") + ":open";
    return b;
  };
  const migCond = c => { if(c && c.termen) c.termen.forEach(t => { t.bron = bronNaar(t.bron); }); };
  const migLijst = lijst => (lijst || []).forEach(s => {
    if(s.type === "plc.zet"){ s.type = "uitgang.zet"; s.signaal = naarRef(s.signaal); }
    if(s.type && s.type.startsWith("robot.")) s.robot = robotObj ? robotObj.id : "";
    if(s.cond) migCond(s.cond);
    migLijst(s.dan); migLijst(s.anders); migLijst(s.kinderen);
  });
  const programma = d.programma || [], regels = d.regels || [];
  migLijst(programma);
  regels.forEach(r => { r.uitgang = naarRef(r.uitgang); migCond(r.cond); migCond(r.reset); });
  return Object.assign({}, d, {versie: 2, objecten, programma, regels, volgId: (d.volgId || 1) + 1010});
}

function leegWerkruimte(){
  stopProgramma();
  matesWissen();
  [...werk.objecten].forEach(o => {
    if(o.verb && o.verb.ws){ try{ o.verb.ws.onclose = null; o.verb.ws.close(); } catch(e){} }
    if(o._draad){ scene.remove(o._draad); o._draad.geometry.dispose(); o._draad.material.dispose(); }
    scene.remove(o.groep);
    if(o.soort === "robot") o.groep.traverse(n => { if(n.geometry) n.geometry.dispose(); });
    else wisKinderen(o.groep);
  });
  werk.objecten.length = 0; vallers.length = 0;
  actieveRobot = null; heldBlok = null; gekozenId = null;
}

async function laadWerkruimte(tekst){
  let d = leesWerkruimteTekst(tekst);
  const waarsch = valideerWerkruimte(d);
  if((d.versie || 1) < 2) d = migreerV1(d);
  leegWerkruimte();
  werk.volgId = d.volgId || 1;
  const rangorde = {controller: 0, extensie: 1, component: 2, object: 3};
  const lijst = (d.objecten || []).slice().sort((a, b) => rangorde[(SOORTEN[a.soort] || {rol: "object"}).rol] - rangorde[(SOORTEN[b.soort] || {rol: "object"}).rol]);
  for(const od of lijst){
    if(!SOORTEN[od.soort]) continue;
    if(od.soort === "cad"){
      if(!od.cad || !od.cad.data) continue;
      try{ await maakCadObject(od.cad.bestand, od.cad.ext, base64NaarArrayBuffer(od.cad.data), Object.assign({}, od)); }
      catch(e){ log("CAD-model “" + od.naam + "” kon niet worden geladen: " + e.message, "err"); }
    } else {
      const opt = Object.assign({}, od);
      if(od.soort === "robot" && !od.grijperVia) opt.grijperVia = "eyebox";        // oudere bestanden: grijper via Eye Box
      maakObject(od.soort, opt);
    }
  }
  werk.objecten.forEach(o => { if(isCtl(o)) sigInvalideer(o); });
  werk.objecten.filter(isCtl).forEach(c => plaats(c));
  const maxId = Math.max(0, ...werk.objecten.map(o => +String(o.id).replace(/\D/g, "") || 0));
  werk.volgId = Math.max(werk.volgId, maxId + 1);
  werk.mates = (d.mates || []).filter(m => objById(m.a) && objById(m.b)); werk.mateTeller = Math.max(d.mateTeller || 1, ...werk.mates.map(m => +String(m.id).replace(/\D/g, "") + 1 || 1));
  werk.poses = d.poses || [];
  werk.programma = d.programma || [];
  werk.regels = d.regels || [];
  werk.snelheid = d.snelheid || 50; $("#snelheid").value = werk.snelheid; $("#snelheidTekst").textContent = werk.snelheid + "%";
  werk.bekabeling = d.bekabeling !== false; $("#bekabelingAan").checked = werk.bekabeling;
  stapTeller = Math.max(stapTeller, d.stapTeller || 1);
  waarsch.forEach(w => log("Importcontrole: " + w, "warn"));
  alleRobots().forEach(r => { activeer(r); setJoints(robQ(r)); });
  if(alleRobots()[0]) activeer(alleRobots()[0]);
  zetRegelsAan(false);
  herhaalAlles(true);
}

$("#btnOpslaan").addEventListener("click", () => {
  const blob = new Blob([serialiseer(true)], {type: "application/json"});
  const a = el("a", {href: URL.createObjectURL(blob), download: "robolab-werkruimte.json"});
  document.body.append(a); a.click(); a.remove();
  log("Opstelling, programma en regels opgeslagen als .json (Downloads).", "ok");
});
$("#btnOpenen").addEventListener("click", () => $("#bestandOpenen").click());
$("#bestandOpenen").addEventListener("change", async e => {
  const f = e.target.files[0]; e.target.value = "";
  if(!f) return;
  try{ await laadWerkruimte(await f.text()); undoReset(); log("Werkruimte geopend: <b>" + f.name + "</b>.", "ok"); bewaarAuto(); }
  catch(err){ toast("Kon het bestand niet openen: " + err.message); }   // de huidige werkruimte blijft dan ongemoeid
});
$("#bestandCad").addEventListener("change", e => { const f = e.target.files[0]; e.target.value = ""; if(f) laadCadBestand(f); });
$("#btnCamReset").addEventListener("click", resetCamera);
/* kleine schermen: lijst en zijbalk als uitschuifpanelen */
function kleinPaneel(welk){
  const l = $("#apparaten"), z = $("#zijbalk");
  if(welk === "lijst"){ l.classList.toggle("open"); z.classList.remove("open"); }
  else if(welk === "paneel"){ z.classList.toggle("open"); l.classList.remove("open"); }
  else { l.classList.remove("open"); z.classList.remove("open"); }
}
$("#btnLijst").addEventListener("click", () => kleinPaneel("lijst"));
$("#btnPaneel").addEventListener("click", () => kleinPaneel("paneel"));
$("#apparaten").addEventListener("click", e => {          // een object kiezen in de lijst opent daarna het paneel
  if(!window.matchMedia("(max-width:900px)").matches) return;
  if(e.target.closest(".kaart, .chip")) setTimeout(() => { $("#apparaten").classList.remove("open"); $("#zijbalk").classList.add("open"); }, 0);
});
const zetKopHoogte = () => document.documentElement.style.setProperty("--kopH", $("header").offsetHeight + "px");
window.addEventListener("resize", zetKopHoogte); zetKopHoogte();
window.addEventListener("keydown", e => { if(e.key === "Escape") kleinPaneel("dicht"); });
$("#snelheid").addEventListener("input", e => { werk.snelheid = +e.target.value; $("#snelheidTekst").textContent = werk.snelheid + "%"; bewaarAuto(); });

/* ============================================================
   22. Standaardopstelling en start
   ------------------------------------------------------------
   Het voorbeeld van het RoboLab: twee UR-controllers met elk een
   UR5e, en één PLC met een DC/RLY- en een IO-Link-extensie.
     UR-controller 1: UR5e 1, lamp, cilinder
     UR-controller 2: UR5e 2
     PLC 1: DC/RLY-module (loopband), IO-Link master (2 inductieve sensoren)
   ============================================================ */
function bouwStandaardScene(){
  const ref = (ctl, naam) => ctl.id + "|" + naam;
  // controllers
  const ur1 = maakObject("urctl", {naam: "UR-controller 1", x: -760, y: 760, rz: 0, ip: "192.168.0.11", apparaatnaam: "UR5e-links"});
  const ur2 = maakObject("urctl", {naam: "UR-controller 2", x: 700, y: 760, rz: 0, ip: "192.168.0.12", apparaatnaam: "UR5e-rechts"});
  const plcObj = maakObject("plc", {naam: "PLC 1", x: -120, y: 760, rz: 0, ip: "192.168.0.10", apparaatnaam: "S7-1215C"});
  // extensies op de PLC
  const rly = maakObject("ext", {extType: "relais", ouder: plcObj.id, naam: "DC/RLY-module", diByte: 2, doByte: 2, apparaatnaam: "SM1223"});
  const iol = maakObject("ext", {extType: "iolink", ouder: plcObj.id, naam: "IO-Link master", diByte: 3, doByte: 3, poorten: 4, bytesPerPoort: 1, apparaatnaam: "SM1278"});
  sigInvalideer(plcObj);
  // robots
  const rb1 = maakObject("robot", {naam: "UR5e 1", x: -420, y: -20, rz: 0, montage: 350, grijperVia: "eyebox", ouder: ur1.id, apparaatnaam: "UR5e-links"});
  const rb2 = maakObject("robot", {naam: "UR5e 2", x: 470, y: 40, rz: 0, montage: 350, grijperVia: "urcap", ouder: ur2.id, apparaatnaam: "UR5e-rechts"});
  // inrichting
  const tafel = maakObject("tafel", {naam: "Aanvoertafel", x: -410, y: 300, b: 320, d: 240, h: 70});
  maakObject("zone", {naam: "Aanvoer", x: -380, y: 300, z: 70});
  const vrd = maakObject("zone", {naam: "Voorraad", x: -640, y: 150});
  maakObject("zone", {naam: "Doelplek", x: 520, y: 360});
  const blokje = maakObject("blok", {naam: "Blokje 1", x: -640, y: 150, z: 0});
  // componenten
  const lamp = maakObject("lamp", {naam: "Signaallamp", x: -700, y: 400});
  lamp.ouder = ur1.id; lamp.koppel = {uit: ref(ur1, "DO0")};
  const cil = maakObject("cilinder", {naam: "Cilinder 1", x: -520, y: 300, z: 70, slag: 220, b: 120, d: 32, h: 40});
  cil.ouder = ur1.id; cil.koppel = {uit: ref(ur1, "DO1"), eindIn: ref(ur1, "DI0"), eindUit: ref(ur1, "DI1")};
  const band = maakObject("loopband", {naam: "Loopband 1", x: 50, y: 300, b: 600, d: 90, h: 70});
  band.ouder = rly.id; band.koppel = {uit: ref(plcObj, "Q2.0")};
  const s1 = maakObject("sensor", {naam: "Inductieve sensor 1", sensorType: "inductief", x: -170, y: 227, rz: 90, h: 100, bereik: 25});
  s1.ouder = iol.id; s1.koppel = {in: ref(plcObj, "I3.0")};
  const s2 = maakObject("sensor", {naam: "Inductieve sensor 2", sensorType: "inductief", x: 250, y: 227, rz: 90, h: 100, bereik: 25});
  s2.ouder = iol.id; s2.koppel = {in: ref(plcObj, "I3.1")};
  [lamp, cil, band, s1, s2].forEach(o => plaats(o));
  blokje.z = landingZ(blokje)*1000; plaats(blokje);
  return {ur1, ur2, plcObj, rb1, rb2, tafel, vrd};
}

function start(){
  resize(); applyCamera();
  zetModusKnoppen(); requestAnimationFrame(animeer);
  undoReset();
  try{
    const vorige = localStorage.getItem(AUTO_KEY) || localStorage.getItem(AUTO_KEY_OUD);
    if(vorige && JSON.parse(vorige).objecten && JSON.parse(vorige).objecten.length){
      const kn = $("#btnHerstel"); kn.style.display = "";
      kn.onclick = () => laadWerkruimte(vorige).then(() => { undoReset(); kn.style.display = "none"; log("Vorige sessie hersteld.", "ok"); }).catch(e => toast("Herstellen mislukt: " + e.message));
    }
  } catch(e){ /* geen opslag */ }
  log("Lege werkruimte. Voeg links apparaten en objecten toe, of open het voorbeeld met <b>Openen</b> (robolab-voorbeeldkamer.json).", "ok");
}
/* Het voorbeeld (wordt niet meer automatisch geladen; staat als robolab-voorbeeldkamer.json) */
function bouwStandaard(){
  bouwStandaardScene();
  werk.poses.push({naam: "Home", q: PRESETS.home.slice()});
  alleRobots().forEach(r => { activeer(r); setJoints(PRESETS.home); });
  if(alleRobots()[0]) activeer(alleRobots()[0]);
  laadVoorbeeld();
  actieveTab = "overzicht";
  herhaalAlles(true);
}
start();
