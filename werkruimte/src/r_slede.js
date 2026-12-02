/* ============================================================
   Lineaire as / slede (7e as)
   ------------------------------------------------------------
   Een rail (standaard 2250 × 150 × 80 mm: lengte × breedte × hoogte)
   met een bevestigingsplaat die over een instelbare slag van
   900–2000 mm schuift. Alles wat op de plaat staat (de robot, een
   tafel, blokjes, …) beweegt mee.
   Coördinaten van de plaat: lokale X van de rail, in mm.
     asPos  = huidige stand van de plaat, 0 = begin van de slag
     asDoel = waar de plaat heen gaat (beweegt met asSnelheid)
   De echte as loopt via de URCap van de slede: daar stuur je een
   URScript heen met {pos} (mm) als plaatshouder (zie asScriptTekst).
   ============================================================ */
const AS_MIN = 900, AS_MAX = 2000;
const isSlede = o => !!o && o.soort === "slede";
const asKlem = (w, a, b) => Math.min(b, Math.max(a, w));
const asSlag = o => asKlem(+o.asSlag || 1500, AS_MIN, AS_MAX);
const asPlaatX = o => -asSlag(o)/2 + (o.asPos || 0);                 // mm, lokale X van het midden van de plaat
const asPlaatDik = o => Math.max(5, +o.plaatDik || 20);
const asPlaatTop = o => o.h + asPlaatDik(o);                          // mm, bovenkant plaat boven de grond van de slede

/* ---- 3D-model ---- */
function bouwSlede(o){
  const L = o.b, D = o.d, H = o.h, dik = asPlaatDik(o), slag = asSlag(o), pl = Math.max(50, +o.plaatL || 300);
  const geen = m => { m.userData.geenBbox = true; return m; };
  const rail = vlak(L, H, D, mat("#aab2bd", {metalness: 0.7, roughness: 0.4}), H/2); rand(rail, 0x39424e); o.groep.add(rail);
  o.groep.add(geen(vlak(L - 40, 2, D*0.32, mat("#2b323c"), H + 1)));                         // geleidingssleuf
  for(let x = -L/2 + 250; x < L/2 - 100; x += 250){                                            // streepjes elke 250 mm
    const t = geen(vlak(2, 1, D*0.8, mat("#6b7480"), H + 0.5)); t.position.x = x/1000; o.groep.add(t);
  }
  [-1, 1].forEach(s => {
    const k = vlak(6, H*0.9, D, mat("#2b323c"), H*0.45); k.position.x = s*(L/2 + 3)/1000; o.groep.add(geen(k));          // kopstuk
    const e = geen(vlak(14, H + 24, D*0.7, mat("#c25a7c"), (H + 24)/2)); e.position.x = s*(slag/2 + 22)/1000; o.groep.add(e);   // eindaanslag
  });
  const plaat = new THREE.Group();
  const lijf = vlak(pl, dik, D*0.96, mat("#dfe3ea", {metalness: 0.45, roughness: 0.35}), H + dik/2); rand(lijf, 0x39424e); plaat.add(lijf);
  const streep = vlak(pl*0.9, 1, 8, mat("#E6007E"), H + dik + 0.5); plaat.add(streep);
  const gat = new THREE.CylinderGeometry(0.005, 0.005, 0.0012, 14), gm = mat("#39424e");
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => {                                  // boutgaten in de hoeken
    const g = new THREE.Mesh(gat, gm); g.position.set(sx*(pl/2 - 18)/1000, (H + dik)/1000 + 0.0006, sz*(D*0.48 - 18)/1000); plaat.add(g);
  });
  plaat.traverse(m => { if(m.isMesh) m.userData.geenBbox = true; });
  plaat.position.x = asPlaatX(o)/1000;
  o.groep.add(plaat);
  o.vis.plaat = plaat;
  return H + dik;
}
function asPas(o){ if(o.vis && o.vis.plaat) o.vis.plaat.position.x = asPlaatX(o)/1000; }

/* de plaat als vlak voor koppelingen (Boven van de slede) */
function asPlaatBox(o){
  const px = asPlaatX(o)/1000, hx = Math.max(50, +o.plaatL || 300)/2000, hz = o.d*0.48/1000;
  return new THREE.Box3(new THREE.Vector3(px - hx, o.h/1000, -hz), new THREE.Vector3(px + hx, asPlaatTop(o)/1000, hz));
}
/* wat beweegt mee? */
function asDraagLijst(o){
  const set = new Set((o.draagt || []).filter(id => id !== o.id));
  const rij = [o.id], gezien = new Set([o.id]);                    // alles dat met een koppeling aan de plaat (Boven) hangt, en wat daar weer aan hangt
  while(rij.length){
    const cur = rij.shift();
    werk.mates.forEach(m => {
      if(m.a !== cur || gezien.has(m.b) || (cur === o.id && (m.fa !== "+z" && m.fa !== "mp"))) return;
      gezien.add(m.b); set.add(m.b); rij.push(m.b);
    });
  }
  if(o.plateau !== false){                                       // blokjes die op de plaat liggen
    o.groep.updateMatrixWorld(true);
    const topY = o.groep.localToWorld(new THREE.Vector3(0, asPlaatTop(o)/1000, 0)).y, px = asPlaatX(o), pl = Math.max(50, +o.plaatL || 300);
    for(const bl of werk.objecten){
      if(bl.soort !== "blok" || wordtVastgehouden(bl) || vallers.some(v => v.o === bl)) continue;
      const wp = bl.groep.getWorldPosition(new THREE.Vector3());
      if(Math.abs(wp.y - topY) > 0.008) continue;
      const l = o.groep.worldToLocal(wp.clone());
      if(Math.abs(l.x*1000 - px) > pl/2 || Math.abs(l.z*1000) > o.d/2) continue;
      set.add(bl.id);
    }
  }
  return [...set].map(objById).filter(t => t && t.groep && t !== o && !isCtl(t) && !isExt(t));
}
function asVerschuifLijst(o, lijst, dxMM){
  if(!dxMM || !lijst.length) return;
  o.groep.updateMatrixWorld(true);
  const dir = new THREE.Vector3(1, 0, 0).applyQuaternion(o.groep.getWorldQuaternion(new THREE.Quaternion())).multiplyScalar(dxMM/1000);
  lijst.forEach(t => {
    t.groep.position.add(dir);
    t.x = t.groep.position.x*1000; t.y = -t.groep.position.z*1000; t.z = t.groep.position.y*1000;
    t.groep.updateMatrixWorld(true);
  });
}
/* zet de plaat op een nieuwe stand (mm) en neem alles mee wat erop staat */
function asVerschuif(o, nieuw){
  const lijst = asDraagLijst(o), oud = asPlaatX(o);
  o.asPos = asKlem(nieuw, 0, asSlag(o));
  asPas(o);
  asVerschuifLijst(o, lijst, asPlaatX(o) - oud);
}
function asZetSlag(o, slag){
  const lijst = asDraagLijst(o), oud = asPlaatX(o);
  o.asSlag = asKlem(Math.round(slag), AS_MIN, AS_MAX);
  o.asPos = asKlem(o.asPos || 0, 0, o.asSlag);
  o.asDoel = asKlem(o.asDoel === undefined ? o.asPos : o.asDoel, 0, o.asSlag);
  bouwMesh(o);
  asVerschuifLijst(o, lijst, asPlaatX(o) - oud);
}
function asNaar(o, pos){ o.asDoel = asKlem(+pos || 0, 0, asSlag(o)); }

/* ---- stand van de echte as ---- */
/* De functies van de URCap (move_slidekit, ...) bestaan alleen in een programma op de pendant. Ze roepen de daemon van de URCap aan
   via XML-RPC. Dat doen we hier zelf, zodat een los script van de bridge ook werkt. "sec" = loopt naast een draaiend programma. */
const AS_STANDAARD_SCRIPT = 'sec slidekit_move():\n  skf = rpc_factory("xmlrpc", "http://127.0.0.1:{port}/RPC2")\n  skf.move_stop()\n  skf.error_Reset()\n  sleep(1.5)\n  skf.setup_vel({snelheid})\n  skf.setup_acc({acc})\n  skf.setup_dec({dec})\n  skf.move_to_remote_position({pos})\nend';
const AS_PENDANT_PROGRAMMA = `Robot Program (op de pendant, Initialize-blok van de slidekit vooraan)

BeforeStart
  Script:  global gezien = read_input_float_register(25)

Thread_1                      (Geavanceerd > Thread)
  Loop  (altijd)
    Script:  write_output_float_register(24, get_slidekit_position() * 1.0)
    Wacht 0.1 s

Robot Program
  Loop  (altijd)
    Script:  global opdr = read_input_float_register(25)
    If  opdr != gezien  and  opdr > 0
      Script:  global gezien = opdr
      Script:  set_slidekit_velocity(read_input_float_register(26))
      Script:  set_slidekit_acctime(read_input_float_register(27))
      Script:  set_slidekit_dectime(read_input_float_register(28))
      Script:  move_slidekit(read_input_float_register(24))
      Script:  write_output_float_register(25, opdr)
    Wacht 0.1 s`;
const asScriptOud = t => /move_slidekit\(|set_slidekit_/.test(t) && !/rpc_factory/.test(t);
/* De nul van de echte as hoeft niet de nul van de twin te zijn: nulpunt (offset) en richting zijn instelbaar */
const asVanEcht = (o, ruw) => { const v = ruw - (+o.asOffset || 0); return o.asOmkeer ? asSlag(o) - v : v; };
const asNaarEcht = (o, pos) => (+o.asOffset || 0) + (o.asOmkeer ? asSlag(o) - pos : pos);
const asPoort = o => Math.round(+o.asPoort || 30405);
/* volgt de twin de echte stand? Via registers altijd; via een los script alleen als het vinkje aanstaat */
/* Niveaus:
     sim      alleen simulatie, er gaat niets naar de controller
     lezen    de bridge stuurt een klein leesprogramma naar de controller; de twin volgt de echte as (standaard, er wordt niets bestuurd)
     bridge   lezen én sturen; de bridge voert opdrachten uit via de daemon van de slidekit
     register lezen én sturen via een vast programma op de pendant (registers)
   Remote control moet aan staan voor "lezen" en "bridge". Onbekende of oude opgeslagen waarden ("script", "auto") worden "lezen". */
const asModus = o => ["sim", "register", "bridge"].includes(o.asVia) ? o.asVia : "lezen";
const asProg = o => (o.asProg === undefined ? "slideoutput.urp" : String(o.asProg)).trim();
const asVolgt = o => asModus(o) !== "sim";
function asEchtVers(o){
  if(!asVolgt(o) || o.asEchtPos === undefined || !(performance.now() - (o.asEchtTijd || 0) < 1500)) return false;
  const ctl = ctlVan(o);
  return !!ctl && ctlVerbonden(ctl) && (werk.modus === "fysiek" || !run.bezig);
}
function asEchtePositie(ctl, mm){
  werk.objecten.forEach(o => {
    if(o.soort !== "slede" || !asVolgt(o) || ctlVan(o) !== ctl) return;
    o.asEchtRuw = mm; o.asEchtPos = asVanEcht(o, mm); o.asEchtTijd = performance.now();
  });
}
/* de bridge laten meelezen: aan als de slede via het script loopt, de verbinding er is en volgen aanstaat */
function asLeesBeheer(){
  werk.objecten.forEach(o => {
    if(o.soort !== "slede") return;
    const ctl = ctlVan(o);
    const ws = ctl && ctlVerbonden(ctl) ? ctl.verb.ws : null;
    const reg = o.asReg === undefined ? 24 : o.asReg;
    const wil = !!ws && asVolgt(o);
    const prog = asModus(o) === "register" ? asProg(o) : "";
    const sleutel = wil ? asModus(o) + "|" + asPoort(o) + "|" + reg + "|" + prog : "";
    if(wil && (o._leesWs !== ws || o._leesSleutel !== sleutel)){
      asLeesUit(o);
      ws.send(JSON.stringify({type: "asRegisters", aan: true, register: reg, modus: asModus(o), poort: asPoort(o), programma: prog}));
      o._leesWs = ws; o._leesSleutel = sleutel;
    } else if(!wil && o._leesWs){
      asLeesUit(o);
    }
  });
}
function asLeesUit(o){
  try{ if(o._leesWs && o._leesWs.readyState === 1){ o._leesWs.send(JSON.stringify({type: "asLees", aan: false})); o._leesWs.send(JSON.stringify({type: "asRegisters", aan: false})); } }catch(e){}
  o._leesWs = null; o._leesSleutel = "";
}
setInterval(asLeesBeheer, 1000);

/* ---- animatie ---- */
function tickSlede(dt){
  werk.objecten.forEach(o => {
    if(o.soort !== "slede" || !o.vis || !o.vis.plaat) return;
    if(o.asDoel === undefined) o.asDoel = o.asPos || 0;
    o.asDoel = asKlem(o.asDoel, 0, asSlag(o));
    if(asEchtVers(o)){                                  // de echte as levert zijn stand: de plaat volgt die
      const e = asKlem(o.asEchtPos, 0, asSlag(o));
      if(Math.abs(e - (o.asPos || 0)) > 0.05) asVerschuif(o, e);
      o.asBeweegt = Math.abs(e - o.asDoel) > 1;
      return;
    }
    const verschil = o.asDoel - (o.asPos || 0);
    if(Math.abs(verschil) < 0.01){ o.asBeweegt = false; return; }
    const stap = Math.max(1, +o.asSnelheid || 300)*dt;
    asVerschuif(o, Math.abs(verschil) <= stap ? o.asDoel : (o.asPos || 0) + Math.sign(verschil)*stap);
    o.asBeweegt = true;
  });
}

/* ---- object op de plaat zetten ---- */
function asZetOpPlaat(o, t){
  o.groep.updateMatrixWorld(true);
  const p = o.groep.localToWorld(new THREE.Vector3(asPlaatX(o)/1000, asPlaatTop(o)/1000, 0));
  t.x = p.x*1000; t.y = -p.z*1000; t.z = p.y*1000;
  t.rx = o.rx || 0; t.ry = o.ry || 0; t.rz = o.rz || 0;
  plaats(t);
  werk.mates.filter(m => m.a === o.id && m.b === t.id).forEach(m => { mateDimOpruimen(m); });
  werk.mates = werk.mates.filter(m => !(m.a === o.id && m.b === t.id));
  maakMate(o, "mp", t, "mp", "punt");                              // montagepunt van de plaat = montagepunt van het object
  const s = new Set(o.draagt || []); s.add(t.id); o.draagt = [...s];
  log("<b>" + t.naam + "</b> staat nu op de plaat van <b>" + o.naam + "</b> en beweegt mee.", "ok");
  bewaarAuto(); herhaalAlles(true);
}
/* stand van de plaat waarbij hij onder (het midden van) een object staat, in mm vanaf het begin van de slag */
function asPosVoorObject(o, t, offset){
  o.groep.updateMatrixWorld(true);
  const wp = t.groep.getWorldPosition(new THREE.Vector3());
  const l = o.groep.worldToLocal(wp.clone());
  return l.x*1000 + asSlag(o)/2 + (+offset || 0);
}

/* ---- de echte as (URCap) ---- */
function asScriptTekst(o, pos){
  pos = asNaarEcht(o, pos);
  return String(o.asScript || "")
    .replace(/\{pos_m\}/g, (pos/1000).toFixed(4))
    .replace(/\{pos\}/g, String(Math.round(pos)))
    .replace(/\{port\}/g, String(asPoort(o)))
    .replace(/\{acc\}/g, String(o.asAcc === undefined ? 0.5 : o.asAcc))
    .replace(/\{dec\}/g, String(o.asDec === undefined ? 0.5 : o.asDec))
    .replace(/\{snelheid_m\}/g, ((+o.asSnelheid || 300)/1000).toFixed(3))
    .replace(/\{snelheid\}/g, String(Math.round(+o.asSnelheid || 300)));
}
/* bevestigingen van het slede-programma op de pendant (register B+1 = id van de laatste klaar gemelde opdracht) */
let asOpdrachtNr = Math.floor(Date.now()/1000) % 1000000;
const asAckWachters = new Map();
function asKlaarOntvangen(id){ const w = asAckWachters.get(Math.round(id)); if(w){ asAckWachters.delete(Math.round(id)); w(); } }
async function asEchteRegisterBeweging(o, pos, van){
  const ctl = ctlVan(o), rb = ctl ? robotVanCtl(ctl) : null;
  if(!rb) throw new Error("hang de slede aan de UR-controller van de robot (tabblad Verbinden van de slede)");
  activeer(rb);
  if(!echteRobotActief()) return;
  const ws = ctl.verb.ws;
  const id = ++asOpdrachtNr;
  const max = Math.abs(pos - van)/Math.max(1, +o.asSnelheid || 300)*1000*1.5 + 20000;
  const klaar = new Promise((resolve, reject) => {
    const timer = setTimeout(() => { asAckWachters.delete(id); reject(new Error("de slede meldde niet dat hij er is — draait het slede-programma op de pendant (Play)?")); }, max);
    asAckWachters.set(id, () => { clearTimeout(timer); resolve(); });
  });
  ws.send(JSON.stringify({type: "asOpdracht", id, doel: asNaarEcht(o, pos), snelheid: +o.asSnelheid || 300, acc: o.asAcc === undefined ? 0.5 : o.asAcc, dec: o.asDec === undefined ? 0.5 : o.asDec}));
  await klaar;
}
async function asEchteBeweging(o, pos, van){
  const m = asModus(o);
  if(m === "sim") return;
  if(m === "lezen"){ log("Slede “" + o.naam + "”: stand lezen staat aan maar sturen niet — de echte as is niet bewogen (kies Via: Lezen en sturen).", "warn"); return; }
  return asEchteRegisterBeweging(o, pos, van);
}
/* simulatie + echte as samen; klaar als allebei klaar zijn */
async function asBeweegNaar(o, pos, tok, wacht){
  pos = asKlem(pos, 0, asSlag(o));
  const van = o.asPos || 0;
  asNaar(o, pos);
  const echt = asEchteBeweging(o, pos, van);
  if(wacht === false){ echt.catch(e => toast("Slede: " + e.message)); return; }
  const max = Math.abs(pos - van)/Math.max(1, +o.asSnelheid || 300)*1000*1.5 + 3000, t0 = performance.now();
  const sim = (async () => {
    while(Math.abs((o.asPos || 0) - pos) > 0.5){
      if(tok !== undefined) controleer(tok);
      if(performance.now() - t0 > max) throw new Error(o.naam + " bereikt zijn doelstand niet (time-out)");
      await slaap(30);
    }
  })();
  await Promise.all([sim, echt]);
}

/* ---- programmastap ---- */
const AS_MODI = [["mm", "naar positie (mm)"], ["begin", "naar het begin"], ["midden", "naar het midden"], ["einde", "naar het einde"], ["object", "onder een object"]];
function asStapNieuw(){
  const doel = (objVanSoort("blok")[0] || objVanSoort("zone")[0] || objVanSoort("tafel")[0] || {}).id || "";
  return {slede: (objVanSoort("slede")[0] || {}).id || "", modus: "mm", mm: 0, doel, offset: 0, wacht: true};
}
function asStapPositie(s, o){
  const slag = asSlag(o);
  if(s.modus === "object"){
    const t = objById(s.doel);
    if(!t) throw new Error("het doelobject van de slede-stap bestaat niet meer");
    return asPosVoorObject(o, t, s.offset);
  }
  return s.modus === "begin" ? 0 : s.modus === "midden" ? slag/2 : s.modus === "einde" ? slag : (+s.mm || 0);
}
async function voerAsStap(s, tok){
  const o = objById(s.slede);
  if(!o || o.soort !== "slede") throw new Error("de slede van deze stap bestaat niet (meer) — kies een slede in de stap");
  let pos = asStapPositie(s, o);
  const slag = asSlag(o);
  if(pos < 0 || pos > slag){
    log("Slede “" + o.naam + "”: " + Math.round(pos) + " mm ligt buiten de slag (0–" + slag + " mm). De stand wordt begrensd.", "warn");
    pos = asKlem(pos, 0, slag);
  }
  await asBeweegNaar(o, pos, tok, s.wacht !== false);
}
function asStapTekst(s){
  const o = objById(s.slede);
  const naam = o ? o.naam : "?";
  if(s.modus === "object"){ const t = objById(s.doel); return naam + " → onder " + (t ? t.naam : "?"); }
  if(s.modus === "begin") return naam + " → begin";
  if(s.modus === "midden") return naam + " → midden";
  if(s.modus === "einde") return naam + " → einde";
  return naam + " → " + (+s.mm || 0) + " mm";
}
function asStapVelden(s, ch){
  const v = [];
  const sleden = objVanSoort("slede");
  v.push(el("select", {title: "Welke slede?", onchange: ch(e => s.slede = e.target.value)},
    sleden.map(o => el("option", {value: o.id, selected: s.slede === o.id}, SOORTEN.slede.icoon + " " + o.naam)),
    sleden.some(o => o.id === s.slede) ? null : el("option", {value: s.slede || "", selected: true}, "(slede ontbreekt)")));
  v.push(el("select", {onchange: e => { s.modus = e.target.value; bewaarAuto(); herhaalAlles(true); }},
    AS_MODI.map(([w, l]) => el("option", {value: w, selected: s.modus === w}, l))));
  if(s.modus === "mm"){
    v.push(el("input", {type: "number", step: 10, min: 0, max: AS_MAX, value: s.mm, title: "Stand van de plaat, 0 = begin van de slag", onchange: ch(e => s.mm = Math.max(0, +e.target.value || 0))}), el("span", {class: "eenheid"}, "mm"));
  } else if(s.modus === "object"){
    v.push(el("select", {onchange: ch(e => s.doel = e.target.value)}, objectOpties(s)));
    v.push(el("span", {class: "eenheid"}, "extra"), el("input", {type: "number", step: 10, value: s.offset || 0, title: "Extra afstand langs de rail (mm)", onchange: ch(e => s.offset = +e.target.value || 0)}), el("span", {class: "eenheid"}, "mm"));
  }
  v.push(el("label", {style: "display:flex;gap:4px;align-items:center;color:var(--muted);font-size:11px", title: "Volgende stap pas starten als de slede er is"},
    el("input", {type: "checkbox", checked: s.wacht !== false, onchange: ch(e => s.wacht = e.target.checked)}), "wacht tot klaar"));
  return v;
}
STAPPEN["as.pos"] = {groep: "comp", titel: "Slede (7e as)", nieuw: asStapNieuw};
STAP_MENU[1][1].push("as.pos");
STAP_MENU[1][2]["as.pos"] = "De lineaire as verplaatsen (alles op de plaat gaat mee)";

/* ---- zijbalk: Bediening ---- */
function slBediening(c, o){
  const slag = () => asSlag(o);
  const sl = el("input", {type: "range", min: 0, max: slag(), step: 1, value: o.asDoel === undefined ? (o.asPos || 0) : o.asDoel, style: "flex:1"});
  const num = el("input", {type: "number", min: 0, max: slag(), step: 10, value: Math.round(o.asDoel === undefined ? (o.asPos || 0) : o.asDoel), style: "width:80px"});
  const naar = w => { asNaar(o, w); sl.value = o.asDoel; num.value = Math.round(o.asDoel); };
  sl.addEventListener("input", () => naar(+sl.value));
  num.addEventListener("change", () => naar(+num.value));
  const echt = asModus(o) !== "sim";
  c.append(blok("Slede (7e as)",
    rij("Positie", live(el("span", {style: "font-family:var(--font-data);color:var(--ok)"}), e => { e.textContent = Math.round(o.asPos || 0) + " / " + slag() + " mm" + (o.asBeweegt ? " · beweegt" : ""); })),
    echt ? rij("Echte stand", live(el("span", {style: "font-family:var(--font-data)"}), e => {
      const ver = o.asEchtPos !== undefined && performance.now() - (o.asEchtTijd || 0) < 1500;
      e.textContent = ver ? (Math.round(o.asEchtRuw*10)/10) + " mm (as)  →  " + Math.round(o.asEchtPos) + " mm (twin)" : (o.asVolg !== true ? "volgen staat uit" : "geen gegevens (bridge, register of URCap?)");
      e.style.color = ver ? "var(--ok)" : "var(--muted)";
    })) : null,
    rij("Doelstand", sl, num, el("span", {class: "eenheid"}, "mm")),
    el("div", {class: "knoppen"},
      el("button", {class: "btn", onclick: () => naar(0)}, "Begin"),
      el("button", {class: "btn", onclick: () => naar(slag()/2)}, "Midden"),
      el("button", {class: "btn", onclick: () => naar(slag())}, "Einde")),
    rij("Snelheid", getalVeld(o.asSnelheid || 300, w => { o.asSnelheid = Math.max(1, w); bewaarAuto(); }, {stap: 10, min: 1}), el("span", {class: "eenheid"}, "mm/s")),
    echt ? el("button", {class: "btn prim", style: "margin-top:6px", title: "Stuurt de URScript van de slede naar de echte robot", onclick: async () => {
      const pos = o.asDoel === undefined ? (o.asPos || 0) : o.asDoel;
      if(!confirm("De echte slede gaat naar " + Math.round(pos) + " mm.\n\nIs de omgeving vrij (ook voor de robot op de plaat) en de noodstop binnen bereik?")) return;
      try{ await asEchteBeweging(o, pos, o.asPos || 0); } catch(e){ toast("Slede: " + e.message); }
    }}, "Stuur naar de echte as") : null,
    el("div", {class: "notitie"}, echt ? "De twin beweegt altijd mee. In de modus Fysiek stuurt een programmastap ook de echte as aan." : "Alleen simulatie. Kies bij Verbinden → Slede aansturen hoe de echte as wordt aangestuurd.")));
}

/* ---- zijbalk: Eigenschappen ---- */
function slEigenschappen(c, o){
  const opnieuw = fn => w => { fn(w); bouwMesh(o); plaats(o); asPas(o); bewaarAuto(); herhaalAlles(true); };
  const slagVeld = el("input", {type: "number", min: AS_MIN, max: AS_MAX, step: 50, value: asSlag(o)});
  const slagRange = el("input", {type: "range", min: AS_MIN, max: AS_MAX, step: 50, value: asSlag(o), style: "flex:1"});
  const zetSlag = w => { asZetSlag(o, w); slagVeld.value = asSlag(o); slagRange.value = asSlag(o); bewaarAuto(); herhaalAlles(true); };
  slagVeld.addEventListener("change", () => zetSlag(+slagVeld.value || AS_MIN));
  slagRange.addEventListener("change", () => zetSlag(+slagRange.value));
  c.append(blok("Slede (7e as)",
    rij("Slag", slagRange, slagVeld, el("span", {class: "eenheid"}, "mm")),
    el("div", {class: "knoppen"}, [900, 1200, 1500, 2000].map(w => el("button", {class: "btn klein" + (asSlag(o) === w ? " prim" : ""), onclick: () => zetSlag(w)}, String(w)))),
    el("div", {class: "notitie"}, "De slag ligt tussen 900 en 2000 mm en hangt af van de lead die je kiest. Zet hier dezelfde waarde als bij de echte as."),
    rij("Snelheid", getalVeld(o.asSnelheid || 300, w => { o.asSnelheid = Math.max(1, w); bewaarAuto(); }, {stap: 10, min: 1}), el("span", {class: "eenheid"}, "mm/s")),
    el("div", {class: "notitie"}, "De snelheid is alleen voor de twin en voor de wachttijd bij de echte as. Pas hem aan op de instelling van de echte as.")));
  c.append(blok("Afmeting rail",
    rij("Lengte", getalVeld(o.b, opnieuw(w => { o.b = Math.max(AS_MIN + 100, w); }), {min: AS_MIN + 100}), el("span", {class: "eenheid"}, "mm")),
    rij("Breedte", getalVeld(o.d, opnieuw(w => { o.d = Math.max(40, w); }), {min: 40}), el("span", {class: "eenheid"}, "mm")),
    rij("Hoogte", getalVeld(o.h, opnieuw(w => { o.h = Math.max(20, w); }), {min: 20}), el("span", {class: "eenheid"}, "mm")),
    rij("Plaat lengte", getalVeld(o.plaatL || 300, opnieuw(w => { o.plaatL = Math.max(50, w); }), {min: 50}), el("span", {class: "eenheid"}, "mm")),
    rij("Plaat dikte", getalVeld(o.plaatDik || 20, opnieuw(w => { o.plaatDik = Math.max(5, w); }), {min: 5}), el("span", {class: "eenheid"}, "mm")),
    el("div", {class: "notitie"}, "Standaard: 2250 × 150 × 80 mm (lengte × breedte × hoogte). De plaat past zich aan de breedte van de rail aan.")));
  const kandidaten = werk.objecten.filter(x => x.id !== o.id && !isCtl(x) && !isExt(x) && x.soort !== "zone" && x.soort !== "slede");
  const draagt = new Set(o.draagt || []);
  c.append(blok("Op de plaat",
    el("div", {class: "notitie"}, "Met de knop zet je een object midden op de plaat en koppel je het vast: het beweegt dan mee. Je kunt ook zelf koppelen (Koppelen bovenin): kies het vlak Boven van de slede, dat is de plaat, en de onderkant van het object. Vink hieronder aan wat verder mee moet bewegen. Blokjes die op de plaat liggen bewegen vanzelf mee."),
    rij("Blokjes op de plaat", el("input", {type: "checkbox", checked: o.plateau !== false, onchange: e => { o.plateau = e.target.checked; bewaarAuto(); }}), el("span", {class: "eenheid"}, "gaan mee")),
    ...(kandidaten.length ? kandidaten.map(x => el("div", {class: "rij", style: "display:flex;gap:8px;align-items:center"},
      el("input", {type: "checkbox", checked: draagt.has(x.id), onchange: e => { const s = new Set(o.draagt || []); if(e.target.checked) s.add(x.id); else s.delete(x.id); o.draagt = [...s]; bewaarAuto(); }}),
      el("span", {style: "flex:1"}, SOORTEN[x.soort].icoon + " " + x.naam),
      el("button", {class: "btn klein", title: "Zet het midden van dit object op het midden van de plaat en koppel het vast", onclick: () => asZetOpPlaat(o, x)}, "Op de plaat"))) : [el("div", {class: "leeg-tekst"}, "Nog niets om op de plaat te zetten. Voeg bijvoorbeeld een robot toe.")])));
}

/* ---- zijbalk: Verbinden ---- */
function asAansturingBlok(o){
  const via = asModus(o);
  const b = blok("Slede aansturen",
    rij("Via", el("select", {onchange: e => { o.asVia = e.target.value; bewaarAuto(); herhaalAlles(true); }},
      el("option", {value: "sim", selected: via === "sim"}, "Alleen simulatie"),
      el("option", {value: "lezen", selected: via === "lezen"}, "Stand lezen (remote control aan)"),
      el("option", {value: "bridge", selected: via === "bridge"}, "Lezen en sturen via de bridge (remote control aan)"),
      el("option", {value: "register", selected: via === "register"}, "Lezen en sturen via een pendantprogramma"))));
  const gemeen = () => [
    rij("Nulpunt as", getalVeld(+o.asOffset || 0, w => { o.asOffset = w; bewaarAuto(); herhaalAlles(true); }, {stap: 1}), el("span", {class: "eenheid"}, "mm"),
      el("button", {class: "btn klein", title: "Zet de huidige stand van de echte as als begin van de slag (0)", onclick: () => { if(o.asEchtRuw === undefined){ toast("Nog geen echte stand ontvangen."); return; } o.asOffset = Math.round(o.asEchtRuw*10)/10; o.asOmkeer = false; bewaarAuto(); herhaalAlles(true); }}, "Nu = begin")),
    rij("Richting", el("label", {class: "vink"}, el("input", {type: "checkbox", checked: !!o.asOmkeer, onchange: e => { o.asOmkeer = e.target.checked; bewaarAuto(); herhaalAlles(true); }}), "omkeren (de as telt de andere kant op)")),
    rij("Versnellen", getalVeld(o.asAcc === undefined ? 0.5 : o.asAcc, w => { o.asAcc = Math.max(0, w); bewaarAuto(); }, {stap: 0.1, min: 0}), el("span", {class: "eenheid"}, "s")),
    rij("Afremmen", getalVeld(o.asDec === undefined ? 0.5 : o.asDec, w => { o.asDec = Math.max(0, w); bewaarAuto(); }, {stap: 0.1, min: 0}), el("span", {class: "eenheid"}, "s")),
    rij("Register", getalVeld(o.asReg === undefined ? 24 : o.asReg, w => { o.asReg = Math.max(24, Math.min(43, Math.round(w))); bewaarAuto(); }, {stap: 1, min: 24}), el("span", {class: "eenheid"}, "24–43")),
  ];
  if(via === "register"){
    b.append(
      el("div", {class: "notitie"}, "De bridge start het opgeslagen pendantprogramma zelf (via de controller, remote control aan) en houdt het draaiend. Sla het programma hieronder één keer op de pendant op en vul de naam in. De bridge zet het doel in de registers en leest de stand en de bevestiging terug. Registers (standaard 24): uit de controller B = stand (mm), B+1 = bevestiging; naar de controller B = doel (mm), B+1 = opdracht-id, B+2 = snelheid, B+3 = versnelling, B+4 = vertraging."),
      rij("Programmanaam", el("input", {type: "text", value: asProg(o), style: "width:100%", onchange: e => { o.asProg = e.target.value.trim(); bewaarAuto(); herhaalAlles(true); }}), el("span", {class: "eenheid"}, ".urp")),
      ...gemeen(),
      el("details", {style: "margin-top:6px"}, el("summary", {}, "Programma voor de pendant"),
        el("pre", {style: "white-space:pre-wrap;font-size:11px;font-family:var(--font-data);background:var(--bg2,#0003);padding:8px;border-radius:6px;user-select:all"}, AS_PENDANT_PROGRAMMA)),
      el("div", {class: "knoppen", style: "margin-top:6px"}, el("button", {class: "btn klein", onclick: () => { try{ navigator.clipboard.writeText(AS_PENDANT_PROGRAMMA); toast("Programma gekopieerd."); }catch(e){ toast("Selecteer de tekst hierboven en kopieer hem."); } }}, "Kopieer programma")));
  } else if(via === "lezen"){
    b.append(
      el("div", {class: "notitie"}, "De bridge stuurt een klein leesprogramma naar de controller (remote control moet aan staan; de slide moet geïnitialiseerd zijn). De twin volgt dan altijd de echte as. Er wordt niets bestuurd: sturen kan pas bij “Lezen en sturen”."),
      rij("Daemon-poort", getalVeld(asPoort(o), w => { o.asPoort = Math.max(1, Math.round(w)); bewaarAuto(); }, {stap: 1, min: 1}), el("span", {class: "eenheid"}, "30405")),
      rij("Nulpunt as", getalVeld(+o.asOffset || 0, w => { o.asOffset = w; bewaarAuto(); herhaalAlles(true); }, {stap: 1}), el("span", {class: "eenheid"}, "mm"),
        el("button", {class: "btn klein", title: "Zet de huidige stand van de echte as als begin van de slag (0)", onclick: () => { if(o.asEchtRuw === undefined){ toast("Nog geen echte stand ontvangen."); return; } o.asOffset = Math.round(o.asEchtRuw*10)/10; o.asOmkeer = false; bewaarAuto(); herhaalAlles(true); }}, "Nu = begin")),
      rij("Richting", el("label", {class: "vink"}, el("input", {type: "checkbox", checked: !!o.asOmkeer, onchange: e => { o.asOmkeer = e.target.checked; bewaarAuto(); herhaalAlles(true); }}), "omkeren (de as telt de andere kant op)")));
  } else if(via === "bridge"){
    b.append(
      el("div", {class: "notitie"}, "Vereist remote control op de pendant en een geïnitialiseerde slide. De bridge stuurt één klein programma naar de controller dat de stand schrijft en opdrachten uitvoert via de daemon van de slidekit-URCap. Er hoeft niets op de pendant te draaien."),
      rij("Daemon-poort", getalVeld(asPoort(o), w => { o.asPoort = Math.max(1, Math.round(w)); bewaarAuto(); }, {stap: 1, min: 1}), el("span", {class: "eenheid"}, "30405")),
      ...gemeen());
  } else {
    b.append(el("div", {class: "notitie"}, "De twin beweegt de slede, de echte as doet niets. Kies hierboven hoe de echte as wordt aangestuurd."));
  }
  return b;
}
