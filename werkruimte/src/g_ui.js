
/* ============================================================
   13. Apparatenlijst (links): controllers → extensies → componenten
   ============================================================ */
let actieveTab = "overzicht";
let navTab = "apparatuur";
let posVelden = null;        // invoervelden van het Eigenschappen-tabblad, om tijdens slepen mee te lopen
/* klein, rustig hangslotje: alleen zichtbaar bij het aanwijzen van de kaart, of blijvend (grijsblauw) als het object vastzit */
const SLOT_DICHT = '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="7.2" width="9" height="6.3" rx="1.4" fill="currentColor" fill-opacity=".18"/><path d="M5.5 7.2V5.2a2.5 2.5 0 0 1 5 0v2"/></svg>';
const SLOT_OPEN = '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="7.2" width="9" height="6.3" rx="1.4"/><path d="M5.5 7.2V5.2a2.5 2.5 0 0 1 4.8-1"/></svg>';
function slotKnop(o){
  const b = el("button", {class: "slotknop" + (o.vast ? " vast" : ""), title: o.vast ? "Vastgezet — klik om los te maken" : "Klik om vast te zetten (toets L)", onclick: e => { e.stopPropagation(); zetVast(o, !o.vast); }});
  b.innerHTML = o.vast ? SLOT_DICHT : SLOT_OPEN;
  return b;
}
const kaartRefs = {};        // id → {sub, led, o}
let liveVelden = [];         // [{el, fn}] — worden elke 200 ms ververst

const IP_RE = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const ipGeldig = s => IP_RE.test((s || "").trim());
const ledVan = st => st.klasse === "aan" ? "aan" : (st.klasse === "fout" ? "fout" : "sim");
function modusTekst(ctl){ return isEcht(ctl) ? "FYSIEK" : (ctlVerbonden(ctl) ? "verbonden · simulatie" : "simulatie"); }

function kaartInfo(o){
  if(isCtl(o)){
    const st = ctlStatus(o);
    return {led: ledVan(st), sub: (o.apparaatnaam ? o.apparaatnaam + " · " : "") + (o.ip || "geen IP") + " · " + modusTekst(o)};
  }
  if(isExt(o)){
    const c = ctlVan(o), t = EXT_TYPES[o.extType] || EXT_TYPES.digitaal, b = extBits(o);
    return {led: c ? ledVan(ctlStatus(c)) : "", sub: t.kort + " · I" + o.diByte + (b.do ? " / Q" + o.doByte : "") + (o.apparaatnaam ? " · " + o.apparaatnaam : "")};
  }
  const c = ctlVan(o);
  const via = c ? "" : "niet gekoppeld";
  const sigTekst = ref => { const r = sigVan(ref); return r ? r.sig.naam : null; };
  if(o.soort === "robot"){
    const st = c ? ctlStatus(c) : {klasse: "sim", tekst: ""};
    const l = c ? (isEcht(c) ? "aan" : (ctlVerbonden(c) ? "sim" : "")) : "";
    return {led: l, sub: c ? (c.naam + " · " + (isEcht(c) ? "FYSIEK" : "simulatie")) : "geen UR-controller"};
  }
  if(o.soort === "sensor"){
    const s = sigTekst(o.koppel.in);
    if(!s) return {led: sensorAan(o) ? "aan" : "", sub: "niet gekoppeld · " + (o._aan ? "AAN" : "uit")};
    return {led: sensorAan(o) ? "aan" : "", sub: s + " · " + (sensorAan(o) ? "AAN" : "uit") + (o.apparaatnaam ? " · " + o.apparaatnaam : "")};
  }
  if(o.soort === "lamp"){
    const s = sigTekst(o.koppel.uit);
    return {led: lampAan(o) ? "aan" : "", sub: (s || "niet gekoppeld") + " · " + (lampAan(o) ? "AAN" : "uit") + (o.apparaatnaam ? " · " + o.apparaatnaam : "")};
  }
  if(o.soort === "cilinder"){
    const s = sigTekst(o.koppel.uit);
    const st = cilUitgeschoven(o) ? "uit" : cilIngetrokken(o) ? "in" : "beweegt";
    return {led: cilUitgeschoven(o) ? "aan" : "", sub: (s || "niet gekoppeld") + " · " + st + (o.apparaatnaam ? " · " + o.apparaatnaam : "")};
  }
  if(o.soort === "motor"){
    const s = sigTekst(o.koppel.uit);
    return {led: o.dir ? "aan" : "", sub: (s || "niet gekoppeld") + " · " + (o.dir > 0 ? "rechtsom" : o.dir < 0 ? "linksom" : "stil") + (o.apparaatnaam ? " · " + o.apparaatnaam : "")};
  }
  if(o.soort === "slede"){
    return {led: o.asBeweegt ? "aan" : "", sub: Math.round(o.asPos || 0) + " / " + Math.min(2000, Math.max(900, +o.asSlag || 1500)) + " mm" + (o.asBeweegt ? " · beweegt" : "") + (o.apparaatnaam ? " · " + o.apparaatnaam : "")};
  }
  if(o.soort === "loopband"){
    const s = sigTekst(o.koppel.uit);
    return {led: o.dir ? "aan" : "", sub: (s || "niet gekoppeld") + " · " + (o.dir > 0 ? "vooruit" : o.dir < 0 ? "achteruit" : "stil") + (o.apparaatnaam ? " · " + o.apparaatnaam : "")};
  }
  if(o.soort === "blok"){
    const houder = alleRobots().find(r => robHeld(r) === o);
    return {led: "", sub: houder ? "in de grijper van " + houder.naam : Math.round(o.b) + "×" + Math.round(o.d) + "×" + Math.round(o.h) + " mm" + (o.metaal ? " · metaal" : " · kunststof")};
  }
  return {led: "", sub: Math.round(o.b) + "×" + Math.round(o.d) + " mm"};
}

function bouwApparatenLijst(){
  const nav = $("#apparaten");
  const scrollTop = nav.scrollTop;
  nav.innerHTML = "";
  Object.keys(kaartRefs).forEach(k => delete kaartRefs[k]);
  const kaart = (o, niveau) => {
    const info = kaartInfo(o);
    const led = el("span", {class: "led " + info.led});
    const sub = el("div", {class: "sub", title: info.sub}, info.sub);
    kaartRefs[o.id] = {led, sub, o};
    const c = ctlVan(o);
    return el("div", {class: "kaart" + (o.id === gekozenId ? " gekozen" : "") + (niveau ? " ingesprongen" : ""),
        style: "margin-left:" + niveau*14 + "px;" + (c ? "--ctl:" + ctlKleur(c) : ""), onclick: () => selecteer(o.id)},
      el("div", {class: "ico"}, SOORTEN[o.soort].icoon),
      el("div", {class: "tekst"}, el("div", {class: "naam"}, o.naam), sub),
      isExt(o) ? null : slotKnop(o), led);
  };

  // + Toevoegen bovenaan (blijft in beeld)
  const menu = el("div", {class: "menu"});
  const kop = t => menu.append(el("div", {class: "menu-kop"}, t));
  const voeg = (icoon, label, fn) => menu.append(el("button", {onclick: () => { menu.classList.remove("open"); fn(); }}, el("span", {}, icoon), label));
  if(navTab === "apparatuur"){
    kop("1 · Controller");
    voeg(SOORTEN.plc.icoon, "PLC (S7-1200)", () => voegNieuwToe("plc"));
    voeg(SOORTEN.urctl.icoon, "UR-controller (voor een UR5e)", () => voegNieuwToe("urctl"));
    kop("2 · Extensie op een PLC");
    Object.entries(EXT_TYPES).forEach(([k, t]) => voeg(SOORTEN.ext.icoon, t.titel, () => voegNieuwToe("ext", {extType: k})));
    kop("3 · Component");
    voeg(SOORTEN.robot.icoon, "Robotarm UR5e", () => voegNieuwToe("robot"));
    voeg(SOORTEN.sensor.icoon, "Inductieve sensor", () => voegNieuwToe("sensor", {sensorType: "inductief"}));
    voeg(SOORTEN.sensor.icoon, "Optische sensor", () => voegNieuwToe("sensor", {sensorType: "optisch"}));
    voeg(SOORTEN.cilinder.icoon, "Cilinder", () => voegNieuwToe("cilinder"));
    voeg(SOORTEN.loopband.icoon, "Loopband", () => voegNieuwToe("loopband"));
    voeg(SOORTEN.motor.icoon, "Motor (draaitafel / as)", () => voegNieuwToe("motor"));
    voeg(SOORTEN.slede.icoon, "Lineaire as / slede (7e as)", () => voegNieuwToe("slede"));
    voeg(SOORTEN.lamp.icoon, "Lamp / indicator", () => voegNieuwToe("lamp"));
  } else if(navTab === "optiek"){
    kop("Optiek (interferometer)");
    OPTIEK.forEach(s => voeg(SOORTEN[s].icoon, SOORTEN[s].titel, () => voegNieuwToe(s)));
  } else {
    kop("Objecten");
    voeg(SOORTEN.blok.icoon, "Blokje", () => voegNieuwToe("blok"));
    voeg(SOORTEN.tafel.icoon, "Tafel", () => voegNieuwToe("tafel"));
    voeg(SOORTEN.zone.icoon, "Doelplek (vlak)", () => voegNieuwToe("zone"));
    voeg(SOORTEN.qr.icoon, "QR-code (AR-kalibratie)", () => voegNieuwToe("qr"));
    voeg("📦", "CAD-model (STEP/STL) …", () => $("#bestandCad").click());
  }
  nav.append(el("div", {class: "toevoegen"},
    el("button", {class: "btn prim voegtoe", onclick: e => { e.stopPropagation(); menu.classList.toggle("open"); }}, "+ Toevoegen"), menu));

  nav.append(el("div", {class: "knoppen", style: "margin:0 0 6px"},
    el("button", {class: "btn klein ghost", title: "Zet alle apparaten en objecten vast, zodat je niets per ongeluk verschuift", onclick: () => zetAllesVast(true)}, "Alles vastzetten"),
    el("button", {class: "btn klein ghost", onclick: () => zetAllesVast(false)}, "Alles losmaken")));
  const nAppar = werk.objecten.filter(o => !["object", "optiek"].includes(SOORTEN[o.soort].rol)).length;
  const nOpt = werk.objecten.filter(isOptiek).length;
  const nObj = werk.objecten.filter(o => SOORTEN[o.soort].rol === "object").length;
  nav.append(el("div", {class: "navtabs"},
    el("button", {class: navTab === "apparatuur" ? "actief" : "", onclick: () => { navTab = "apparatuur"; herhaalAlles(true); }}, "Apparatuur (" + nAppar + ")"),
    el("button", {class: navTab === "objecten" ? "actief" : "", onclick: () => { navTab = "objecten"; herhaalAlles(true); }}, "Objecten (" + nObj + ")"),
    el("button", {class: navTab === "optiek" ? "actief" : "", onclick: () => { navTab = "optiek"; herhaalAlles(true); }}, "Optiek (" + nOpt + ")")));
  if(navTab === "optiek"){
    const opt = werk.objecten.filter(isOptiek);
    if(!opt.length) nav.append(el("div", {class: "leeg-tekst"}, "Nog geen optische onderdelen. Kies + Toevoegen → Laserstraler."));
    opt.forEach(o => nav.append(kaart(o, 0)));
    nav.scrollTop = scrollTop;
    return;
  }
  if(navTab === "objecten"){
    const objecten = werk.objecten.filter(o => SOORTEN[o.soort].rol === "object");
    if(!objecten.length) nav.append(el("div", {class: "leeg-tekst"}, "Nog geen objecten."));
    objecten.forEach(o => nav.append(kaart(o, 0)));
    nav.scrollTop = scrollTop;
    return;
  }
  const ctls = werk.objecten.filter(isCtl);
  nav.append(el("div", {class: "lijst-kop"}, "Controllers en wat eraan hangt"));
  if(!ctls.length) nav.append(el("div", {class: "leeg-tekst"}, "Nog geen controller. Kies + Toevoegen → PLC of UR-controller."));
  ctls.forEach(ctl => {
    nav.append(kaart(ctl, 0));
    extVan(ctl).forEach(e => { nav.append(kaart(e, 1)); compVan(e).forEach(c => nav.append(kaart(c, 2))); });
    compVan(ctl).forEach(c => nav.append(kaart(c, 1)));
  });
  const los = werk.objecten.filter(o => isComp(o) && !(o.ouder && objById(o.ouder)));
  if(los.length){
    nav.append(el("div", {class: "lijst-kop"}, "Nog niet aangesloten"));
    los.forEach(o => nav.append(kaart(o, 0)));
  }
  nav.scrollTop = scrollTop;
}
document.addEventListener("click", () => document.querySelectorAll(".menu.open").forEach(m => m.classList.remove("open")));

/* Een nieuw ding toevoegen en zo veel mogelijk meteen goed aansluiten */
function voegNieuwToe(soort, opties = {}){
  const sel = gekozenId ? objById(gekozenId) : null;
  const jitter = () => Math.round((Math.random() - 0.5)*120);
  const o0 = Object.assign({x: Math.round(camTarget.x*1000) + jitter(), y: Math.round(-camTarget.z*1000) + jitter(), z: 0}, opties);
  if(soort === "ext"){
    let plcObj = sel && sel.soort === "plc" ? sel : (sel && ctlVan(sel) && ctlVan(sel).soort === "plc" ? ctlVan(sel) : null);
    plcObj = plcObj || objVanSoort("plc")[0];
    if(!plcObj){ toast("Een extensie hoort bij een PLC — voeg eerst een PLC toe."); return; }
    const vb = volgendeBytes(plcObj);
    Object.assign(o0, {ouder: plcObj.id, diByte: vb.di, doByte: vb.do});
  }
  const o = maakObject(soort, o0);
  if(isOptiek(o)){ o.z = landingZ(o)*1000; plaats(o); }
  if(soort === "ext"){ sigInvalideer(ctlVan(o)); }
  if(isComp(o)) koppelAuto(o, sel);
  plaats(o);
  log("<b>" + o.naam + "</b> toegevoegd" + (isComp(o) ? (o.ouder && objById(o.ouder) ? " en aangesloten op <b>" + objById(o.ouder).naam + "</b>." : " — nog niet aangesloten, kies dat in het tabblad Verbinden.") : "."), "ok");
  selecteer(o.id, isApparaat(o) ? "verbinden" : "eigenschappen");
  bewaarAuto();
}
/* kies een passende ouder en eerste vrije signalen voor een nieuw component */
function koppelAuto(o, sel){
  let ouder = null;
  const kandidaat = sel ? (isCtl(sel) || isExt(sel) ? sel : (isComp(sel) && sel.ouder ? objById(sel.ouder) : null)) : null;
  if(o.soort === "robot"){
    const urs = objVanSoort("urctl");
    ouder = (kandidaat && kandidaat.soort === "urctl" ? kandidaat : null) || urs.find(u => !robotVanCtl(u)) || urs[0] || null;
  } else {
    ouder = kandidaat || (o.soort === "slede" ? objVanSoort("urctl")[0] || objVanSoort("plc")[0] : objVanSoort("plc")[0] || objVanSoort("urctl")[0]) || null;
  }
  if(!ouder) return;
  zetOuder(o, ouder.id);
}
function zetOuder(o, ouderId){
  const oud = ctlVan(o);
  o.ouder = ouderId || "";
  const nieuw = ctlVan(o);
  if(oud !== nieuw){ o.koppel = {}; }
  if(nieuw && ROLLEN[o.soort] && ROLLEN[o.soort].length){
    const hoofd = ROLLEN[o.soort][0];
    if(!o.koppel[hoofd.rol] || !sigVan(o.koppel[hoofd.rol])){
      const eig = objById(ouderId);
      o.koppel[hoofd.rol] = eersteVrijeSignaal(nieuw, hoofd.gebied, eig ? eig.id : nieuw.id);
      if(!o.koppel[hoofd.rol]) delete o.koppel[hoofd.rol];
    }
  }
  if(o.soort === "robot") activeer(o, true);
}

/* live status op de kaarten en in de zijbalk */
setInterval(() => {
  Object.values(kaartRefs).forEach(r => {
    const i = kaartInfo(r.o);
    if(r.sub.textContent !== i.sub){ r.sub.textContent = i.sub; r.sub.title = i.sub; }
    const k = "led " + i.led; if(r.led.className !== k) r.led.className = k;
  });
  document.querySelectorAll("#zbInhoud .plc-matrix, #zbInhoud [data-ctltabel]").forEach(() => {});
  document.querySelectorAll("#zbInhoud [data-ctltabel]").forEach(t => ververCtlTabel(t));
  liveVelden.forEach(v => { if(v.el.isConnected) v.fn(v.el); });
}, 200);
const live = (elm, fn) => { liveVelden.push({el: elm, fn}); fn(elm); return elm; };

/* ============================================================
   14. Zijbalk
   ============================================================ */
function beschikbareTabs(o){
  if(!o) return [["overzicht", "Overzicht"], ["programma", "Programma"]];
  if(isApparaat(o)) return [["verbinden", "Verbinden"], ["bediening", "Bediening"], ["programma", "Programma"], ["eigenschappen", "Eigenschappen"]];
  return [["eigenschappen", "Eigenschappen"], ["programma", "Programma"]];
}

document.addEventListener("click", e => { const u = document.querySelector("#tabs .uitklap"); if(u && !u.hidden && !e.target.closest(".tabmenu")) u.hidden = true; });
function herhaalAlles(forceer){
  const o = gekozenId ? objById(gekozenId) : null;
  if(gekozenId && !o) gekozenId = null;
  bouwApparatenLijst();
  const tabs = beschikbareTabs(o);
  if(!tabs.some(t => t[0] === actieveTab)) actieveTab = tabs[0][0];
  const kop = $("#zbKop"); kop.innerHTML = "";
  if(o){
    const c = ctlVan(o);
    kop.append(el("div", {class: "ico"}, SOORTEN[o.soort].icoon),
      el("div", {style: "min-width:0;flex:1"}, el("div", {class: "titel"}, o.naam),
        el("div", {class: "sub"}, SOORTEN[o.soort].titel + (c && c !== o ? " · aan " + c.naam : ""))));
  } else kop.append(el("div", {class: "ico"}, "▶"), el("div", {style: "flex:1"}, el("div", {class: "titel"}, "Opstelling & programma"), el("div", {class: "sub"}, "Kies links een apparaat voor Verbinden en Bediening")));
  const tb = $("#tabs"); tb.innerHTML = "";
  tabs.forEach(([k, naam]) => tb.append(el("button", {class: k === actieveTab ? "actief" : "", onclick: () => { actieveTab = k; herhaalAlles(true); }}, naam)));
  const uitk = el("div", {class: "uitklap", hidden: true},
    el("button", {onclick: () => { alleBlokkenKlap(true); uitk.hidden = true; }}, "Alles inklappen"),
    el("button", {onclick: () => { alleBlokkenKlap(false); uitk.hidden = true; }}, "Alles uitklappen"));
  tb.append(el("div", {class: "tabmenu"}, el("button", {title: "Blokken in dit paneel in- of uitklappen", "aria-haspopup": "true", onclick: e => { e.stopPropagation(); uitk.hidden = !uitk.hidden; }}, "☰"), uitk));
  // inhoud — niet herbouwen terwijl iemand in een veld typt (statusberichten van bridges)
  const ae = document.activeElement;
  if(!forceer && ae && $("#zbInhoud").contains(ae) && /INPUT|SELECT|TEXTAREA/.test(ae.tagName)) return;
  const inh = $("#zbInhoud"); const st = inh.scrollTop; inh.innerHTML = "";
  gewrichtUI = null; posVelden = null; liveVelden = [];
  if(actieveTab === "overzicht"){ tabOverzicht(inh); onderhoudOverzicht(inh); }
  else if(actieveTab === "verbinden") tabVerbinden(inh, o);
  else if(actieveTab === "bediening") tabBediening(inh, o);
  else if(actieveTab === "eigenschappen"){ tabEigenschappen(inh, o); onderhoudBlokken(inh, o); }
  else bouwProgrammaTab(inh);
  inh.scrollTop = st;
  zetModusKnoppen();
}
function herhaalZijbalkStatus(){
  const g = $("#gripStatus"); if(g){ const o = gekozenId && objById(gekozenId); g.textContent = gripStatusTekst(o && o.soort === "robot" ? o : null); }
}
function zijbalkPositieVelden(){
  const o = gekozenId && objById(gekozenId);
  if(!o || !posVelden) return;
  ["x", "y", "z", "rx", "ry", "rz"].forEach(k => { if(posVelden[k] && document.activeElement !== posVelden[k]) posVelden[k].value = Math.round((o[k] || 0)*10)/10; });
}

/* kleine bouwstenen */
/* Blokken in de zijbalk zijn in- en uitklapbaar (klik op de kop). De stand blijft bewaard per titel. */
let ingeklaptBlokken = new Set();
try{ ingeklaptBlokken = new Set(JSON.parse(localStorage.getItem("ur5twin_ingeklapt") || "[]")); } catch(e){}
const bewaarIngeklapt = () => { try{ localStorage.setItem("ur5twin_ingeklapt", JSON.stringify([...ingeklaptBlokken])); } catch(e){} };
const blokSleutel = titel => actieveTab + "|" + titel;
function blok(titel, ...kids){
  const b = el("div", {class: "blok"});
  if(!titel){ b.append(...kids.filter(Boolean)); return b; }
  /* kop met hamburger (links) die bij openstaan een kruisje wordt; de inhoud schuift soepel open en dicht */
  const ham = el("span", {class: "klap-ham"}, el("span"), el("span"), el("span"));
  const h = el("h3", {class: "klap", title: "Klik om in of uit te klappen"}, ham, titel);
  const inner = el("div", {class: "klap-inner"}), body = el("div", {class: "klap-body"}, inner), wrap = el("div", {class: "klap-wrap"}, body);
  b.append(h, wrap);
  b.append = (...n) => inner.append(...n.filter(x => x !== null && x !== undefined));
  b.append(...kids);
  b.dataset.sleutel = blokSleutel(titel);
  if(ingeklaptBlokken.has(b.dataset.sleutel)) b.classList.add("ingeklapt");
  h.addEventListener("click", () => {
    const dicht = b.classList.toggle("ingeklapt");
    if(dicht) ingeklaptBlokken.add(b.dataset.sleutel); else ingeklaptBlokken.delete(b.dataset.sleutel);
    bewaarIngeklapt();
  });
  return b;
}
function alleBlokkenKlap(dicht){
  $("#zbInhoud").querySelectorAll(".blok[data-sleutel]").forEach(b => {
    b.classList.toggle("ingeklapt", dicht);
    if(dicht) ingeklaptBlokken.add(b.dataset.sleutel); else ingeklaptBlokken.delete(b.dataset.sleutel);
  });
  bewaarIngeklapt();
}
const rij = (label, ...kids) => el("div", {class: "rij"}, label ? el("label", {}, label) : null, ...kids);
const statusRegel = (klasse, tekst) => el("span", {class: "status " + klasse}, el("span", {class: "led"}), tekst);
function getalVeld(waarde, onChange, opties = {}){
  const v = el("input", {type: "number", step: opties.stap || 1, value: waarde, min: opties.min, max: opties.max});
  v.addEventListener("change", () => onChange(+v.value || 0));
  return v;
}
function ipVeld(o, onChange){
  const v = el("input", {type: "text", value: o.ip || "", placeholder: "bijv. 192.168.0.10", style: "flex:1", spellcheck: "false"});
  const toets = () => { const goed = !v.value.trim() || ipGeldig(v.value); v.classList.toggle("ongeldig", !goed); return goed; };
  v.addEventListener("input", toets);
  v.addEventListener("change", () => {
    if(!toets()){ toast("Dit is geen geldig IP-adres (vier getallen van 0–255, bijv. 192.168.0.10)."); return; }
    o.ip = v.value.trim(); zetLabel(o); bewaarAuto(); herhaalAlles(true); if(onChange) onChange();
  });
  toets();
  return v;
}
function naamVeldApparaat(o){
  return el("input", {type: "text", value: o.apparaatnaam || "", placeholder: "bijv. PLC-Station-1", style: "flex:1", spellcheck: "false",
    onchange: e => { o.apparaatnaam = e.target.value.trim(); zetLabel(o); bewaarAuto(); herhaalAlles(true); }});
}
const kleurPunt = c => el("span", {class: "kleurpunt", style: "background:" + c});
/* lijst van wat er aan een controller of extensie hangt, aanklikbaar */
function hangtEraan(o){
  const lijst = [];
  if(isCtl(o)) extVan(o).forEach(e => lijst.push(e));
  compVan(o).forEach(c => lijst.push(c));
  if(isCtl(o)) extVan(o).forEach(e => compVan(e).forEach(c => lijst.push(c)));
  return lijst;
}
function ouderOpties(o){
  // keuzelijst met controllers en hun extensies; een robot kan alleen aan een UR-controller
  const sel = el("select", {onchange: e => { zetOuder(o, e.target.value); bewaarAuto(); herhaalAlles(true); }},
    el("option", {value: ""}, "— nergens aangesloten —"));
  werk.objecten.filter(isCtl).forEach(c => {
    if(o.soort === "robot" && c.soort !== "urctl") return;
    sel.append(el("option", {value: c.id, selected: o.ouder === c.id}, c.naam + (c.ip ? "  (" + c.ip + ")" : "")));
    if(o.soort !== "robot") extVan(c).forEach(e => sel.append(el("option", {value: e.id, selected: o.ouder === e.id}, "   └ " + e.naam)));
  });
  return sel;
}

/* ---------------- Overzicht ---------------- */
function tabOverzicht(c){
  const apps = werk.objecten.filter(isApparaat);
  const tabel = el("table", {class: "tabel"}, el("thead", {}, el("tr", {}, ...["Apparaat", "Apparaatnaam", "IP-adres", "Hangt aan"].map(t => el("th", {}, t)))));
  const body = el("tbody");
  const rijBouw = (o, niveau) => {
    const ctl = ctlVan(o);
    const eigenIp = isCtl(o) || isExt(o);
    const ipCel = eigenIp ? ipVeld(o) : el("span", {class: "erft", title: "Dit component gebruikt het IP-adres van zijn controller"}, ctl && ctl.ip ? ctl.ip : (ctl ? "—" : ""));
    const naamCel = el("input", {type: "text", value: o.apparaatnaam || "", placeholder: "—", spellcheck: "false",
      onclick: e => e.stopPropagation(), onchange: e => { o.apparaatnaam = e.target.value.trim(); zetLabel(o); bewaarAuto(); herhaalAlles(true); }});
    ipCel.addEventListener("click", e => e.stopPropagation());
    const ouder = o.ouder ? objById(o.ouder) : null;
    return el("tr", {class: o.id === gekozenId ? "gekozen" : "", onclick: () => selecteer(o.id, "verbinden")},
      el("td", {style: "padding-left:" + (6 + niveau*12) + "px"}, ctl ? kleurPunt(ctlKleur(ctl)) : null, SOORTEN[o.soort].icoon + " " + o.naam),
      el("td", {}, naamCel), el("td", {}, ipCel),
      el("td", {class: "erft"}, isCtl(o) ? "—" : (ouder ? ouder.naam : "niet aangesloten")));
  };
  const ctls = werk.objecten.filter(isCtl);
  ctls.forEach(ctl => {
    body.append(rijBouw(ctl, 0));
    extVan(ctl).forEach(e => { body.append(rijBouw(e, 1)); compVan(e).forEach(x => body.append(rijBouw(x, 2))); });
    compVan(ctl).forEach(x => body.append(rijBouw(x, 1)));
  });
  werk.objecten.filter(o => isComp(o) && !(o.ouder && objById(o.ouder))).forEach(x => body.append(rijBouw(x, 0)));
  tabel.append(body);
  c.append(blok("Alle apparaten in de opstelling",
    apps.length ? tabel : el("div", {class: "leeg-tekst"}, "Nog niets. Voeg links een controller toe."),
    el("div", {class: "notitie", style: "margin-top:8px"}, "Vul bij elk fysiek apparaat de ", el("b", {}, "apparaatnaam"), " in zoals het in de werkplaats heet (bijv. het label op de kast) en bij controllers en extensies het ", el("b", {}, "IP-adres"), ". Componenten (lamp, cilinder, …) tonen het IP-adres van hun controller. Klik een regel om het apparaat te openen.")));

  const stappen = blok("Zo bouw je de opstelling na",
    el("ol", {class: "uitleg"},
      el("li", {}, el("b", {}, "Controller"), " toevoegen: een PLC of een UR-controller (+ Toevoegen, links bovenaan)."),
      el("li", {}, el("b", {}, "Extensie"), " (DC/RLY, IO-Link) erbij op de PLC. Controleer de byte-adressen met TIA Portal."),
      el("li", {}, el("b", {}, "Component"), " kiezen (robot, cilinder, loopband, motor, sensor, lamp) en bij ", el("b", {}, "Verbinden"), " aan een controller of extensie hangen en een in- of uitgang kiezen."),
      el("li", {}, "Blokjes en tafels neerzetten; cilinders duwen ze, loopbanden vervoeren ze, robots pakken ze."),
      el("li", {}, "Programma schrijven in het tabblad ", el("b", {}, "Programma"), " en testen in ", el("b", {}, "Simulatie"), "."),
      el("li", {}, "Controllers ", el("b", {}, "verbinden"), " met hun bridge, onderin op ", el("b", {}, "Fysiek"), " zetten en het programma afspelen op de echte apparaten.")));
  c.append(stappen);

  const cmds = startCommandos();
  if(cmds.length){
    const b = blok("Bridges starten (op de pc naast de apparaten)");
    cmds.forEach(k => b.append(el("div", {class: "cmd"}, el("div", {class: "notitie"}, k.titel), el("code", {}, k.cmd), k.opm ? el("div", {class: "notitie"}, k.opm) : null)));
    c.append(b);
  }
}

/* ---------------- Verbinden ---------------- */
function aanhangBlok(o){
  const l = hangtEraan(o);
  const b = blok("Hier hangt aan (" + l.length + ")");
  if(!l.length) b.append(el("div", {class: "leeg-tekst"}, isCtl(o) ? "Nog niets — voeg een extensie of component toe." : "Nog geen componenten."));
  l.forEach(x => b.append(el("div", {class: "chip", onclick: () => selecteer(x.id)}, SOORTEN[x.soort].icoon + " " + x.naam, el("span", {class: "sub"}, " " + (x.ouder !== o.id ? "(via " + (objById(x.ouder) || {}).naam + ")" : "")))));
  return b;
}
function grijperAansturingBlok(o){
  const via = o.grijperVia === "eyebox" ? "eyebox" : o.grijperVia === "script" ? "script" : o.grijperVia === "signaal" ? "signaal" : "urcap";
  const b = blok("Grijper aansturen",
    rij("Via", el("select", {onchange: e => { o.grijperVia = e.target.value; bewaarAuto(); herhaalAlles(true); }},
      el("option", {value: "urcap", selected: via === "urcap"}, "UR-controller (OnRobot-URCap)"),
      el("option", {value: "signaal", selected: via === "signaal"}, "Digitaal signaal naar pendant-programma (OnRobot RG2 via gereedschapsaansluiting)"),
      el("option", {value: "script", selected: via === "script"}, "Eigen URScript (rechtstreeks, geen bestanden)"),
      el("option", {value: "eyebox", selected: via === "eyebox"}, "Eye Box (Modbus, robot met camera)"))));
  if(via === "signaal"){
    b.append(
      rij("Uitgang", el("select", {onchange: e => { o.signaalSoort = e.target.value; bewaarAuto(); }},
        el("option", {value: "standaard", selected: (o.signaalSoort || "standaard") === "standaard"}, "Standaard DO"),
        el("option", {value: "configureerbaar", selected: o.signaalSoort === "configureerbaar"}, "Configureerbare DO"),
        el("option", {value: "tool", selected: o.signaalSoort === "tool"}, "Tool DO")),
        getalVeld(o.signaalNr || 0, v => { o.signaalNr = Math.max(0, Math.round(v)); bewaarAuto(); }, {stap: 1, min: 0})),
      rij("Wachttijd", getalVeld(o.scriptWacht || 1.5, v => { o.scriptWacht = Math.max(0, v); bewaarAuto(); }, {stap: 0.5, min: 0}), el("span", {class: "eenheid"}, "s")),
      el("div", {class: "notitie"}, "Uitgang aan = grijper dicht, uit = open. Maak op de pendant één programma met een Thread (of Loop) dat de bijbehorende ingang leest en de OnRobot Grip-node open of dicht uitvoert. Laat dat programma draaien. De twin zet alleen de uitgang. Het OnRobot-apparaat meldt zich zo maar één keer, bij het starten van dat programma."));
    return b;
  }
  if(via === "script"){
    b.append(
      rij("Script open", el("input", {type: "text", value: o.scriptOpen || "", placeholder: "bijv. set_tool_digital_out(0, True)", style: "flex:1", spellcheck: "false", onchange: e => { o.scriptOpen = e.target.value; bewaarAuto(); }})),
      rij("Script dicht", el("input", {type: "text", value: o.scriptDicht || "", placeholder: "bijv. set_tool_digital_out(0, False)", style: "flex:1", spellcheck: "false", onchange: e => { o.scriptDicht = e.target.value; bewaarAuto(); }})),
      rij("Wachttijd", getalVeld(o.scriptWacht || 1.5, v => { o.scriptWacht = Math.max(0, v); bewaarAuto(); }, {stap: 0.5, min: 0}), el("span", {class: "eenheid"}, "s")),
      el("div", {class: "notitie"}, "De bridge stuurt deze URScript rechtstreeks naar de controller (poort 30002) en wacht daarna de ingestelde tijd. Geschikt voor een grijper die met een digitale uitgang of een eigen script werkt. Voor de OnRobot-URCap zelf is nog geen werkende rechtstreekse route bevestigd: die gebruikt programma’s op de pendant."));
    return b;
  }
  b.append(el("div", {class: "knoppen"},
    via === "eyebox" ? el("button", {class: "btn", title: "Bouwt de Modbus-verbinding opnieuw op en stuurt een stopcommando", onclick: () => { activeer(o); robotSend({type: "grijperReset"}); toast("Grijper resetten…"); }}, "Grijper resetten") : null,
    el("button", {class: "btn", title: "Zet de gereedschapsspanning van de robot 4 s uit en weer aan (24 V)", onclick: () => {
      if(!confirm("De gereedschapsspanning van " + o.naam + " gaat 4 seconden uit en daarna weer aan.\n\nDe gripper" + (via === "eyebox" ? " en de Eye Box starten" : " start") + " daarna opnieuw op. Gebruik dit alleen als er geen programma draait.\n\nDoorgaan?")) return;
      activeer(o); if(robotSend({type: "grijperStroomReset", eyebox: via === "eyebox"})) toast("Stroom uit/aan… dit kan tot 75 s duren.");
    }}, "Stroom uit/aan")));
  if(via === "urcap"){
    b.append(
      rij("Programma open", el("input", {type: "text", value: o.urpOpen || "grijper_open.urp", style: "flex:1", spellcheck: "false", onchange: e => { o.urpOpen = e.target.value.trim(); bewaarAuto(); }})),
      rij("Programma dicht", el("input", {type: "text", value: o.urpDicht || "grijper_dicht.urp", style: "flex:1", spellcheck: "false", onchange: e => { o.urpDicht = e.target.value.trim(); bewaarAuto(); }})),
      el("div", {class: "notitie"}, "De grijper hangt aan de controller van deze robot. Maak op de pendant twee programma’s met de OnRobot Grip-node (open en dicht), sla ze op onder deze namen en zet de robot op Remote. De bridge laadt en start ze via het dashboard. Meldt de pendant ‘waiting for valid OnRobot RG ID timed out’? Kies dan ‘Digitaal signaal’: daarbij blijft één programma draaien."));
  } else {
    b.append(el("div", {class: "notitie"}, "De grijper wordt rechtstreeks via Modbus aangestuurd naar de Eye Box (GRIJPER_IP in de bridge, standaard 192.168.1.1). Kies dit alleen voor de robot met de camera."));
  }
  return b;
}
function robotBeheer(c, o, rb){
  const send = obj => { if(!ctlVerbonden(o)){ log("Niet verbonden.", "warn"); return false; } o.verb.ws.send(JSON.stringify(obj)); return true; };
  c.append(blok("Robotbeheer",
        rij("Wissel IP", el("span", {class: "notitie", style: "flex:1"}, "bridge schakelt naar " + (o.ip || "(vul eerst het IP-adres in)")),
          el("button", {class: "btn klein", onclick: () => { if(ipGeldig(o.ip)){ send({type: "setRobot", ip: o.ip}); log("Bridge wisselt naar robot <b>" + o.ip + "</b> …"); } else toast("Vul eerst een geldig IP-adres in."); }}, "Wissel")),
        el("div", {class: "knoppen"},
          el("button", {class: "btn", onclick: () => { if(!confirm("Robot inschakelen en remmen lossen?\n\nDe robot komt onder spanning en kan daarna bewegen. Is de omgeving vrij en de noodstop binnen bereik?")) return; send({type: "dashboard", cmd: "power on"}); setTimeout(() => send({type: "dashboard", cmd: "brake release"}), 1500); log("Inschakelen + remmen lossen gestart …"); }}, "Inschakelen + remmen lossen"),
          el("button", {class: "btn", onclick: () => send({type: "dashboard", cmd: "power off"})}, "Uitschakelen"),
          el("button", {class: "btn", onclick: () => send({type: "dashboard", cmd: "robotmode"})}, "Status"),
          el("button", {class: "btn", onclick: () => { if(send({type: "netcheck"})) log("Netwerkcheck gestart …"); }}, "Netwerkcheck"),
          el("button", {class: "btn", onclick: () => { if(confirm("Freedrive AAN? De robot wordt slap. Ondersteun de arm en houd de noodstop binnen bereik.")) send({type: "freedrive", aan: true}); }}, "Freedrive aan"),
          el("button", {class: "btn", onclick: () => send({type: "freedrive", aan: false})}, "Freedrive uit"))));
}
function tabVerbinden(c, o){
  if(isCtl(o)){
    const st = ctlStatus(o);
    c.append(blok("Fysiek apparaat",
      rij("Apparaatnaam", naamVeldApparaat(o)),
      rij("IP-adres", ipVeld(o)),
      el("div", {class: "notitie"}, o.soort === "plc" ? "Het IP-adres van de S7-1200 (zoals in TIA Portal). De naam en het IP-adres staan ook boven het apparaat in het 3D-beeld." : "Het IP-adres van de UR-robot (te zien op de pendant). De naam en het IP-adres staan ook boven het apparaat in het 3D-beeld.")));
    const url = el("input", {type: "text", value: o.url, style: "flex:1", spellcheck: "false", onchange: e => { o.url = e.target.value.trim(); bewaarAuto(); }});
    const cmd = startCommandos().find(k => o.soort === "plc" ? k.titel.endsWith(o.naam) : k.titel.startsWith("Robot-bridge"));
    c.append(blok("Verbinding met de bridge",
      rij("", statusRegel(st.klasse, st.tekst)),
      rij("Bridge-adres", url),
      rij("", el("button", {class: "btn " + (o.verb.ws ? "" : "prim"), onclick: () => { o.url = url.value.trim(); ctlVerbind(o); }}, o.verb.ws ? "Verbreken" : "Verbinden")),
      o.verb.melding ? el("div", {class: "notitie", style: "color:var(--err)"}, o.verb.melding) : null,
      cmd ? el("div", {class: "cmd"}, el("div", {class: "notitie"}, "Start eerst de bridge:"), el("code", {}, cmd.cmd)) : null,
      el("div", {class: "notitie"}, werk.modus === "fysiek"
        ? "Modus is Fysiek: zodra deze controller verbonden is, lezen en schrijven programma's en bediening de echte apparaten."
        : "Modus is Simulatie: ook mét verbinding blijft alles in de simulatie. Zet onderin op Fysiek om de echte apparaten mee te laten doen.")));
    if(o.soort === "plc"){
      c.append(blok("CPU stoppen/starten",
        el("div", {class: "notitie"}, "STOP/START via het netwerk wordt door de S7-1200/1500 geweigerd. Gebruik een STP-instructie in je PLC-programma, de webserver van de CPU of TIA Portal.")));
    } else if(ctlVerbonden(o) && robotVanCtl(o)){
      c.append(el("div", {class: "notitie"}, "De opties voor de echte robot (twin volgt, robotbeheer) staan nu bij de robot zelf: kies ", el("b", {}, robotVanCtl(o).naam), ", tabblad Verbinden."));
    }
    c.append(aanhangBlok(o));
  } else if(isExt(o)){
    const plcObj = ctlVan(o);
    const t = EXT_TYPES[o.extType] || EXT_TYPES.digitaal;
    const wijzig = () => { sigInvalideer(plcObj); bouwMesh(o); if(plcObj) plaats(plcObj); bewaarAuto(); herhaalAlles(true); };
    const plcSel = el("select", {onchange: e => { sigInvalideer(plcObj); o.ouder = e.target.value; sigInvalideer(ctlVan(o)); werk.objecten.forEach(x => { if(isComp(x) && x.ouder === o.id){ x.koppel = {}; } }); wijzig(); }},
      objVanSoort("plc").map(p => el("option", {value: p.id, selected: o.ouder === p.id}, p.naam + (p.ip ? " (" + p.ip + ")" : ""))));
    c.append(blok("Aangesloten op",
      rij("PLC", plcSel),
      plcObj ? rij("", statusRegel(ledVan(ctlStatus(plcObj)) === "aan" ? "aan" : "sim", plcObj.naam + " — " + modusTekst(plcObj))) : null,
      el("div", {class: "notitie"}, "Een extensie praat via zijn PLC met de bridge; hij heeft geen eigen verbinding. Hij staat in het 3D-beeld automatisch naast de PLC.")));
    const mod = blok("Module");
    mod.append(rij("Type", el("select", {onchange: e => {
      o.extType = e.target.value; const nt = EXT_TYPES[o.extType]; o.b = nt.b;
      if(nt.diBits !== undefined){ o.diBits = nt.diBits; o.doBits = nt.doBits; }
      if(nt.poorten){ o.poorten = nt.poorten; o.bytesPerPoort = nt.bytesPerPoort; }
      if(!/\d$/.test(o.naam) || /^(DC\/RLY|IO-Link|I\/O) \d+$/.test(o.naam)) o.naam = nieuweNaam("ext", {extType: o.extType});
      werk.objecten.forEach(x => { if(isComp(x) && x.ouder === o.id) x.koppel = {}; });
      wijzig(); }}, Object.entries(EXT_TYPES).map(([k, tt]) => el("option", {value: k, selected: o.extType === k}, tt.titel)))));
    const bytes = (veld, label) => rij(label, getalVeld(o[veld], v => { o[veld] = Math.max(0, Math.round(v)); wijzig(); }, {min: 0}), el("span", {class: "eenheid"}, "byte"));
    mod.append(bytes("diByte", "Eerste ingangsbyte"), bytes("doByte", "Eerste uitgangsbyte"));
    if(o.extType === "iolink"){
      mod.append(rij("Poorten", getalVeld(o.poorten, v => { o.poorten = kloppen(Math.round(v), 1, 8); wijzig(); }, {min: 1, max: 8})),
        rij("Bytes per poort", getalVeld(o.bytesPerPoort, v => { o.bytesPerPoort = kloppen(Math.round(v), 1, 8); wijzig(); }, {min: 1, max: 8}), el("span", {class: "eenheid"}, "in en uit")));
    } else {
      mod.append(rij("Aantal ingangen", getalVeld(o.diBits, v => { o.diBits = kloppen(Math.round(v), 0, 32); wijzig(); }, {min: 0, max: 32}), el("span", {class: "eenheid"}, "bits")),
        rij("Aantal uitgangen", getalVeld(o.doBits, v => { o.doBits = kloppen(Math.round(v), 0, 32); wijzig(); }, {min: 0, max: 32}), el("span", {class: "eenheid"}, "bits")));
    }
    mod.append(el("div", {class: "notitie"}, "Controleer de adressen in TIA Portal (apparaatweergave → I/O-adressen) zodat ze overeenkomen met de echte module. De byte-adressen bepalen ook welke signalen plc-bridge.js moet kennen (MODULESIGNALEN in plc-bridge.js)."));
    c.append(mod);
    c.append(blok("Fysiek apparaat",
      rij("Apparaatnaam", naamVeldApparaat(o)),
      rij("IP-adres", ipVeld(o)),
      el("div", {class: "notitie"}, "Optioneel. Een IO-Link master heeft vaak een eigen IP-adres; een DC/RLY-module niet.")));
    c.append(aanhangBlok(o));
  } else if(isComp(o)){
    const ctl = ctlVan(o);
    c.append(blok("Aangesloten op", rij(o.soort === "robot" ? "UR-controller" : "Controller / extensie", ouderOpties(o)),
      ctl ? rij("", statusRegel(ledVan(ctlStatus(ctl)) === "aan" ? "aan" : "sim", ctl.naam + " — " + modusTekst(ctl))) : el("div", {class: "notitie", style: "color:var(--warn)"}, o.soort === "robot" ? "Een robot hoort aan een UR-controller. Voeg die eerst toe." : "Kies waar dit component op is aangesloten."),
      o.soort === "robot" ? el("div", {class: "notitie"}, "De verbinding met de echte robot loopt via de UR-controller. Ga naar de controller om te verbinden.") : null));
    const rollen = ROLLEN[o.soort] || [];
    if(rollen.length && ctl){
      const b = blok("Signalen");
      rollen.forEach(r => {
        const sel = signaalSelect(r.gebied, o.koppel[r.rol] || "", v => { if(v) o.koppel[r.rol] = v; else delete o.koppel[r.rol]; bewaarAuto(); herhaalAlles(true); }, {voorkeurCtl: ctl.id, zelf: o.naam});
        b.append(rij(r.label, sel));
      });
      const tel = rollen.filter(r => o.koppel[r.rol]).length;
      b.append(el("div", {class: "notitie"}, tel ? "Een signaal dat al door een ander component wordt gebruikt, staat in de lijst met  ▸ naam erachter." : "Kies een " + (rollen[0].gebied === "ingang" ? "ingang" : "uitgang") + " van de controller. Zonder signaal werkt het component alleen met de knoppen in het tabblad Bediening."));
      c.append(b);
    }
    c.append(blok("Fysiek apparaat",
      rij("Apparaatnaam", naamVeldApparaat(o)),
      rij("IP-adres", el("span", {class: "erft", style: "flex:1"}, ctl ? (ctl.ip ? ctl.ip + "  (van " + ctl.naam + ")" : "nog niet ingevuld bij " + ctl.naam) : "—")),
      el("div", {class: "notitie"}, "Dit component heeft geen eigen IP-adres: het hangt aan " + (ctl ? ctl.naam : "een controller") + ". Geef het de naam die het fysiek heeft (bijv. op een label op de machine).")));
    if(o.soort === "robot") c.append(grijperAansturingBlok(o));
    if(o.soort === "slede") c.append(asAansturingBlok(o));
    if(o.soort === "robot" && ctl && ctlVerbonden(ctl)){
      c.append(volgBlok(ctl, true));
      robotBeheer(c, ctl, o);
    }
  }
}

/* ---------------- Bediening ---------------- */
function tabBediening(c, o){
  if(isCtl(o)){
    const st = ctlStatus(o);
    c.append(blok("Status", statusRegel(st.klasse, st.tekst + " — " + modusTekst(o))));
    if(o.soort === "plc") c.append(volgBlok(o, false));
    const binnen = el("div", {"data-ctltabel": "1"});
    c.append(blok("In- en uitgangen",
      el("div", {class: "notitie", style: "margin-bottom:6px"}, isEcht(o) ? "Fysiek: klik een uitgang om hem te schakelen. Ingangen zijn alleen-lezen. Blauw omrand = gebruikt door een component (zweef erover voor de naam)." : "Simulatie: klik een uitgang of een ingang om hem te schakelen. Omrand = gebruikt door een component."),
      binnen));
    bouwCtlTabel(binnen, o);
  } else if(isExt(o)){
    const ctl = ctlVan(o);
    if(!ctl){ c.append(el("div", {class: "leeg-tekst"}, "Deze extensie is nergens op aangesloten.")); return; }
    const binnen = el("div", {"data-ctltabel": "1"});
    c.append(blok(o.naam + " — in- en uitgangen",
      el("div", {class: "notitie", style: "margin-bottom:6px"}, "Zelfde regels als bij de PLC: " + (isEcht(ctl) ? "fysiek, alleen uitgangen bedienbaar." : "simulatie, alles bedienbaar.")), binnen));
    bouwCtlTabel(binnen, ctl, o.id);
  } else if(o.soort === "robot"){
    const sliders = [], nummers = [];
    c.append(volgBlok(ctlVan(o), true));
    c.append(waypointBlok(o));
    c.append(blok("Grijper",
      rij("Status", el("span", {id: "gripStatus", style: "font-family:var(--font-data)"}, gripStatusTekst(o))),
      rij("Opening", el("input", {type: "range", id: "gripSchuif", min: 0, max: 100, step: 1, value: Math.round(vingerFrac(o)*100), style: "flex:1",
          oninput: e => { if(robotVolgtEcht(o)){ volgtMelding(); return; } activeer(o); stopBeweging(); zetVingers(o, +e.target.value/100); },
          onchange: e => { if(robotVolgtEcht(o)) return; activeer(o); if(+e.target.value >= 50) setGripper(true); else setGripper(false); }}), el("span", {class: "eenheid"}, "%")),
      el("div", {class: "knoppen"},
        el("button", {class: "btn", onclick: () => { activeer(o); setGripper(true); echteGrijperLos(o, true); }}, "Openen"),
        el("button", {class: "btn", onclick: () => { activeer(o); setGripper(false); echteGrijperLos(o, false); }}, "Sluiten"))));
    const rq = robQ(o);
    const bl = blok("Gewrichten");
    JOINTS.forEach(j => {
      const rng = el("input", {type: "range", min: -LIMIT, max: LIMIT, step: 0.5, value: rq[j.id]});
      const num = el("input", {type: "number", min: -LIMIT, max: LIMIT, step: 0.5, value: rq[j.id].toFixed(1)});
      rng.addEventListener("input", () => { if(robotVolgtEcht(o)){ volgtMelding(); gewrichtUI.sync(); return; } activeer(o); stopBeweging(); const k = q.slice(); k[j.id] = +rng.value; setJoints(k); });
      num.addEventListener("change", () => { if(robotVolgtEcht(o)){ volgtMelding(); gewrichtUI.sync(); return; } activeer(o); stopBeweging(); const k = q.slice(); k[j.id] = kloppen(+num.value || 0, -LIMIT, LIMIT); setJoints(k); });
      sliders.push(rng); nummers.push(num);
      bl.append(el("div", {class: "gewricht"}, el("b", {}, j.name), rng, num));
    });
    gewrichtUI = {robot: o, sync: () => JOINTS.forEach((j, i) => { sliders[i].value = q[i]; if(document.activeElement !== nummers[i]) nummers[i].value = q[i].toFixed(1); })};
    c.append(bl);
    c.append(blok("Vrije stand",
      el("div", {class: "notitie", style: "margin-bottom:6px"}, "Kies bovenin het 3D-beeld Vrije stand en sleep een schakel (gewricht) of de gripper (Shift = omhoog/omlaag). Of gebruik de knoppen: de gripper beweegt in het vlak van de robotvoet, de stand van de gripper blijft gelijk."),
      jogPaneel(o)));
    c.append(blok("Standen",
      el("div", {class: "knoppen"},
        el("button", {class: "btn", onclick: () => { activeer(o); moveTo(PRESETS.home); }}, "Home"),
        el("button", {class: "btn", onclick: () => { activeer(o); moveTo(PRESETS.nul); }}, "Nulstand"),
        ...werk.poses.map(p => el("button", {class: "btn", title: "Naar pose", onclick: () => { activeer(o); moveTo(p.q); }}, "→ " + p.naam))),
      el("div", {class: "notitie", style: "margin-top:8px"}, "Eigen standen sla je op in het tabblad ", el("b", {}, "Programma"), ".")));
    const ctl = ctlVan(o);
    if(ctl && ctlVerbonden(ctl)){
      c.append(blok("Naar de echte robot",
        el("button", {class: "btn prim", onclick: () => {
          activeer(o);
          const script = scriptMoveJ(q);
          if(!confirm("De echte " + o.naam + " gaat bewegen naar de huidige stand van de twin, en de gripper gaat " + (robGripOpen(o) ? "open" : "dicht") + ".\n\n" + script + "\n\nIs de omgeving vrij en de noodstop binnen bereik?")) return;
          if(robotVerbonden()){
            const open = robGripOpen(o);
            echteStap({soort: "move", script, omschrijving: "Stand van de twin"})          // eerst de beweging, daarna pas de grijper
              .then(() => echteStap(grijperStap(o, open)))
              .catch(e => toast("Robot: " + e.message));
            log("Verstuurd: <b>" + script + "</b> · daarna gripper " + (robGripOpen(o) ? "open" : "dicht"), "ok");
          }
        }}, "Stuur huidige stand naar de robot")));
    } else c.append(el("div", {class: "notitie"}, "Verbind de UR-controller (tabblad Verbinden van de controller) om de echte robot te bedienen."));
  } else if(o.soort === "sensor"){
    const r = o.koppel.in ? sigVan(o.koppel.in) : null;
    c.append(blok("Sensor",
      rij("Signaal", el("span", {style: "font-family:var(--font-data)"}, r ? r.ctl.naam + " · " + r.sig.naam : "niet gekoppeld")),
      rij("Waarde", live(el("span", {style: "font-family:var(--font-data);color:var(--ok)"}), e => { e.textContent = sensorAan(o) ? "AAN" : "uit"; })),
      !(r && isEcht(r.ctl)) && o.detectie === "handmatig" ? el("button", {class: "btn", onclick: () => { if(r) sigZetSim(o.koppel.in, !sigLees(o.koppel.in)); else o._aan = !o._aan; }}, "Simuleer: schakel de sensor") : null,
      !(r && isEcht(r.ctl)) && o.detectie === "blokjes" ? el("div", {class: "notitie"}, o.sensorType === "inductief"
        ? "Een metalen blokje binnen " + o.bereik + " mm van de blauwe voorkant (de bol) schakelt de sensor. Kunststof blokjes ziet hij niet."
        : "Een blokje binnen " + o.bereik + " mm van de sensorkop (de bol) schakelt de sensor.") : null,
      r && isEcht(r.ctl) ? el("div", {class: "notitie"}, "Fysiek: de sensor toont het echte ingangssignaal.") : null));
  } else if(o.soort === "lamp"){
    const ref = o.koppel.uit;
    c.append(blok("Lamp",
      rij("Uitgang", el("span", {style: "font-family:var(--font-data)"}, ref ? sigNaam(ref) : "niet gekoppeld")),
      rij("Stand", live(el("span", {style: "font-family:var(--font-data);color:var(--ok)"}), e => { e.textContent = lampAan(o) ? "AAN" : "uit"; })),
      el("button", {class: "btn", onclick: () => { try{ if(ref) sigZet(ref, !sigLees(ref)); else o.handAan = !o.handAan; } catch(e){ toast(e.message); } }}, ref ? "Schakel uitgang" : "Schakel lamp (niet gekoppeld)")));
  } else if(o.soort === "cilinder"){
    const uitRef = o.koppel.uit;
    const zet = aan => { try{ if(uitRef){ sigZet(uitRef, aan); if(o.koppel.terug) sigZet(o.koppel.terug, !aan); } else o.handDoel = aan ? 1 : 0; } catch(e){ toast(e.message); } };
    c.append(blok("Cilinder",
      rij("Uitgang", el("span", {style: "font-family:var(--font-data)"}, uitRef ? sigNaam(uitRef) : "niet gekoppeld")),
      rij("Stand", live(el("span", {style: "font-family:var(--font-data);color:var(--ok)"}), e => { e.textContent = cilUitgeschoven(o) ? "uitgeschoven" : cilIngetrokken(o) ? "ingetrokken" : "beweegt (" + Math.round((o.pos || 0)*100) + "%)"; })),
      o.koppel.eindUit ? rij("Eindsch. uit", live(el("span", {style: "font-family:var(--font-data)"}), e => { e.textContent = sigLees(o.koppel.eindUit) ? "AAN" : "uit"; })) : null,
      o.koppel.eindIn ? rij("Eindsch. in", live(el("span", {style: "font-family:var(--font-data)"}), e => { e.textContent = sigLees(o.koppel.eindIn) ? "AAN" : "uit"; })) : null,
      rij("Schakelaar", (() => {
        const sl = el("input", {type: "range", min: 0, max: 1, step: 1, value: cilDoel(o), title: "Schuif naar rechts = uitschuiven"});
        const tx = el("span", {style: "font-family:var(--font-data)"});
        const toon = () => { tx.textContent = +sl.value ? "AAN · uitschuiven" : "UIT · terugtrekken"; };
        sl.addEventListener("input", () => { zet(+sl.value === 1); toon(); });
        toon();
        const w = el("div", {class: "schakel"}, sl, tx);
        live(sl, () => { if(document.activeElement !== sl){ sl.value = cilDoel(o); toon(); } });
        return w;
      })()),
      el("div", {class: "notitie", style: "margin-top:6px"}, "De cilinder duwt blokjes die in zijn weg staan vooruit.")));
  } else if(o.soort === "motor"){
    const uitRef = o.koppel.uit, terugRef = o.koppel.terug;
    const zet = dir => { try{
      if(uitRef || terugRef){ if(uitRef) sigZet(uitRef, dir === 1); if(terugRef) sigZet(terugRef, dir === -1); }
      else o.handRichting = dir;
    } catch(e){ toast(e.message); } };
    c.append(blok("Motor",
      rij("Uitgang rechtsom", el("span", {style: "font-family:var(--font-data)"}, uitRef ? sigNaam(uitRef) : "niet gekoppeld")),
      rij("Uitgang linksom", el("span", {style: "font-family:var(--font-data)"}, terugRef ? sigNaam(terugRef) : "niet gekoppeld")),
      rij("Stand", live(el("span", {style: "font-family:var(--font-data);color:var(--ok)"}), e => { e.textContent = (o.dir > 0 ? "rechtsom" : o.dir < 0 ? "linksom" : "stil") + " · " + Math.round(((o.hoek % 360) + 360) % 360) + "°"; })),
      rij("Toerental", getalVeld(o.draaiSnelheid || 90, w => { o.draaiSnelheid = Math.max(1, w); bewaarAuto(); }, {stap: 10, min: 1}), el("span", {class: "eenheid"}, "°/s")),
      el("div", {class: "knoppen"},
        el("button", {class: "btn", onclick: () => zet(-1)}, "↺ Linksom"),
        el("button", {class: "btn", onclick: () => zet(0)}, "Stop"),
        el("button", {class: "btn", onclick: () => zet(1)}, "↻ Rechtsom")),
      el("div", {class: "notitie"}, (uitRef || terugRef) ? "De motor draait zolang de gekoppelde uitgang aan is." : "Niet gekoppeld: de knoppen bedienen de motor direct in de twin.")));
  } else if(o.soort === "slede"){
    slBediening(c, o);
  } else if(o.soort === "loopband"){
    const uitRef = o.koppel.uit, terugRef = o.koppel.terug;
    const zet = dir => { try{
      if(uitRef || terugRef){ if(uitRef) sigZet(uitRef, dir === 1); if(terugRef) sigZet(terugRef, dir === -1); }
      else o.handRichting = dir;
    } catch(e){ toast(e.message); } };
    c.append(blok("Loopband",
      rij("Uitgang", el("span", {style: "font-family:var(--font-data)"}, uitRef ? sigNaam(uitRef) : "niet gekoppeld")),
      rij("Stand", live(el("span", {style: "font-family:var(--font-data);color:var(--ok)"}), e => { e.textContent = o.dir > 0 ? "vooruit" : o.dir < 0 ? "achteruit" : "stil"; })),
      el("div", {class: "knoppen"},
        el("button", {class: "btn", onclick: () => zet(1)}, "Vooruit"),
        el("button", {class: "btn", onclick: () => zet(-1), disabled: !!(uitRef && !terugRef)}, "Achteruit"),
        el("button", {class: "btn", onclick: () => zet(0)}, "Stop")),
      el("div", {class: "notitie", style: "margin-top:6px"}, "Blokjes die op de band liggen reizen mee; aan het eind vallen ze eraf.")));
  } else {
    c.append(el("div", {class: "leeg-tekst"}, "Dit object heeft niets te bedienen."));
  }
}

/* ---------------- Eigenschappen ---------------- */
function tabEigenschappen(c, o){
  if(!o){ return; }
  posVelden = {};
  const naam = el("input", {type: "text", value: o.naam, style: "flex:1", onchange: e => {
    o.naam = e.target.value.trim() || o.naam; bouwMesh(o);
    if(isExt(o)) sigInvalideer(ctlVan(o));
    herhaalAlles(true); bewaarAuto(); }});
  c.append(blok("Algemeen", rij("Naam", naam)));
  if(o.soort === "schijf") schijfBovenaan(c, o);
  if(isExt(o)){
    c.append(blok("Plaats in de werkruimte", el("div", {class: "notitie"}, "Een extensie staat automatisch rechts naast zijn PLC en beweegt mee als je de PLC verplaatst.")));
  } else {
    const pos = blok("Plaats in de werkruimte");
    if(o.vast) pos.append(el("div", {class: "notitie", style: "color:var(--warn,#e0a030)"}, "Dit object staat vast. Maak het los (knop onderaan, slotje in de lijst of toets L) om het te verplaatsen."));
    [["x", "X", "mm"], ["y", "Y", "mm"], ["z", "Z (onderkant)", "mm"], ["rx", "Rx", "°"], ["ry", "Ry", "°"], ["rz", "Rz", "°"]].forEach(([k, lab, eenh]) => {
      if(o.soort === "robot" && k === "z") return;
      const v = getalVeld(Math.round((o[k] || 0)*10)/10, w => { o[k] = w; if(o.soort === "robot"){ activeer(o); stopBeweging(); } plaats(o); bewaarAuto(); }, {stap: k[0] === "r" ? 5 : 10});
      v.disabled = isVast(o);
      posVelden[k] = v; pos.append(rij(lab, v, el("span", {class: "eenheid"}, eenh)));
    });
    pos.append(el("div", {class: "notitie"}, "Rx, Ry en Rz draaien om de vaste assen van de werkruimte (Rz = om de verticale as; een tafel kantel je met Rx of Ry). Sneller: kies bovenin het 3D-beeld ", el("b", {}, "Positioneren"), " en sleep de pijlen en ringen. Houd ", el("b", {}, "Alt"), " ingedrukt voor rasterloos.",
      ["cilinder", "loopband", "sensor"].includes(o.soort) ? " De werkrichting van dit component is de lokale X-as: draai het met Rz." : ""));
    c.append(pos);
    c.append(uitlijnBlok(o));
  }
  const opnieuw = (fn) => w => { fn(w); bouwMesh(o); plaats(o); if(isCtl(o)) extVan(o).forEach(e => { e.d = o.d; e.h = o.h; bouwMesh(e); plaats(e); }); bewaarAuto(); };
  const afm = (b, d, h, extra) => {
    const bl = blok("Afmeting");
    [["b", b], ["d", d], ["h", h]].forEach(([k, lab]) => { if(lab) bl.append(rij(lab, getalVeld(o[k], opnieuw(w => { o[k] = Math.max(1, w); }), {min: 1}), el("span", {class: "eenheid"}, "mm"))); });
    if(extra) extra.forEach(x => bl.append(x));
    c.append(bl);
  };
  const kleurRij = () => rij("Kleur", el("input", {type: "color", value: o.kleur, onchange: e => { o.kleur = e.target.value; bouwMesh(o); bewaarAuto(); }}));
  if(o.soort === "robot"){
    const tcpRij = (as, lab) => rij("TCP-offset " + lab, getalVeld(o["tcp" + as] || 0, v => { o["tcp" + as] = v; activeer(o); pasTcp(o); bewaarAuto(); }, {stap: 5}), el("span", {class: "eenheid"}, "mm"));
    c.append(blok("Montage", rij("Sokkelhoogte", getalVeld(o.montage, v => { o.montage = Math.max(0, v); pasMontage(o); bouwMesh(o); bewaarAuto(); }, {min: 0}), el("span", {class: "eenheid"}, "mm")),
      el("div", {class: "notitie"}, "0 = de robot staat direct op het vlak waarop hij is neergezet (bijv. een tafel)."),
      tcpRij("X", "X"), tcpRij("Y", "Y"), tcpRij("Z", "Z (langs de gripper)"),
      el("div", {class: "notitie"}, "Verschuift het TCP (werkpunt) ten opzichte van de flens, in het assenstelsel van de flens. Z = langs de gripper (0 = tussen de vingertoppen). Alleen in de twin: stel het TCP op de echte robot in via de pendant.")));
  } else if(o.soort === "blok"){
    afm("Breedte", "Diepte", "Hoogte", [kleurRij(), rij("Materiaal", el("select", {onchange: e => { o.metaal = e.target.value === "metaal"; bewaarAuto(); herhaalAlles(true); }},
      el("option", {value: "metaal", selected: o.metaal}, "metaal (inductieve sensoren zien het)"), el("option", {value: "kunststof", selected: !o.metaal}, "kunststof (niet inductief)")))]);
  } else if(o.soort === "tafel"){ afm("Breedte", "Diepte", "Hoogte", [kleurRij()]); c.append(isoBlok(o));
  } else if(o.soort === "zone"){ afm("Breedte", "Diepte", null, [kleurRij()]);
  } else if(o.soort === "qr"){
    const zet = fn => w => { fn(w); o.d = o.b; bouwMesh(o); plaats(o); bewaarAuto(); };
    c.append(blok("QR-code voor AR-kalibratie",
      rij("Grootte (zijde)", getalVeld(o.b, zet(w => { o.b = Math.max(40, Math.min(600, w)); }), {min: 40, stap: 10}), el("span", {class: "eenheid"}, "mm")),
      rij("Code-naam", el("input", {type: "text", value: o.qrId || "qr1", onchange: e => { o.qrId = (e.target.value || "qr1").replace(/[|\s]/g, "").slice(0, 20) || "qr1"; bouwMesh(o); bewaarAuto(); herhaalAlles(true); }})),
      el("div", {class: "notitie"}, "Print de code op de exacte grootte, plak hem op deze plek in de echte ruimte en scan hem met de AR-bril: de bril kalibreert dan zelf. De ingestelde grootte moet gelijk zijn aan de geprinte grootte (meet na!). Kies 20 cm voor de beste nauwkeurigheid."),
      el("div", {class: "knoppen"},
        el("button", {class: "btn prim", onclick: () => qrPrint(o)}, "Toon / print QR-code"),
        el("button", {class: "btn ghost", title: "Zet de code plat op het vlak of rechtop tegen een wand (de pijl in de code wijst naar boven)", onclick: () => { o.rx = (o.rx || 0) === 90 ? 0 : 90; plaats(o); bewaarAuto(); herhaalAlles(true); }}, (o.rx || 0) === 90 ? "Leg plat" : "Zet rechtop")),
      el("div", {class: "notitie"}, "Plat: de pijl wijst naar achteren (+Y) en de code kijkt omhoog. Rechtop: de code kijkt naar voren (−Y). Draai met Rz om de richting te kiezen.")));
  } else if(o.soort === "lamp"){ afm("Breedte", "Diepte", "Hoogte", [kleurRij()]);
  } else if(isCtl(o)){ afm("Breedte", "Diepte", "Hoogte");
  } else if(o.soort === "sensor"){
    c.append(blok("Sensor",
      rij("Type", el("select", {onchange: e => {
        const ind = e.target.value === "inductief"; o.sensorType = e.target.value;
        Object.assign(o, ind ? {b: 50, d: 18, h: 60, bereik: 20} : {b: 28, d: 28, h: 60, bereik: 60});
        bouwMesh(o); plaats(o); bewaarAuto(); herhaalAlles(true); }},
        el("option", {value: "inductief", selected: o.sensorType === "inductief"}, "Inductief (metaal, kort bereik)"), el("option", {value: "optisch", selected: o.sensorType !== "inductief"}, "Optisch / algemeen"))),
      rij("Detectie", el("select", {onchange: e => { o.detectie = e.target.value; bewaarAuto(); herhaalAlles(true); }},
        el("option", {value: "blokjes", selected: o.detectie === "blokjes"}, "Blokje in bereik"),
        el("option", {value: "handmatig", selected: o.detectie === "handmatig"}, "Handmatig (zelf schakelen)"))),
      rij("Bereik", getalVeld(o.bereik, v => { o.bereik = Math.max(1, v); bouwMesh(o); bewaarAuto(); }, {min: 1}), el("span", {class: "eenheid"}, "mm")),
      el("div", {class: "notitie"}, o.sensorType === "inductief" ? "Het bereik wordt gemeten vanaf de voorkant (+X, de lichtblauwe ring) tot het oppervlak van het blokje. Draai de sensor met Draaiing zodat hij naar het blokje wijst." : "Het bereik wordt gemeten vanaf de sensorkop tot het oppervlak van het blokje.")));
  } else if(o.soort === "cilinder"){
    c.append(blok("Cilinder",
      rij("Lengte lijf", getalVeld(o.b, opnieuw(w => { o.b = Math.max(40, w); }), {min: 40}), el("span", {class: "eenheid"}, "mm")),
      rij("Boring", getalVeld(o.d, opnieuw(w => { o.d = Math.max(10, w); }), {min: 10}), el("span", {class: "eenheid"}, "mm")),
      rij("Asshoogte", getalVeld(o.h, opnieuw(w => { o.h = Math.max(o.d/2 + 5, w); }), {min: 10}), el("span", {class: "eenheid"}, "mm")),
      rij("Slag", getalVeld(o.slag, opnieuw(w => { o.slag = Math.max(5, w); }), {min: 5}), el("span", {class: "eenheid"}, "mm")),
      rij("Slagtijd", getalVeld(o.slagtijd, w => { o.slagtijd = Math.max(0.05, w); bewaarAuto(); }, {stap: 0.1, min: 0.05}), el("span", {class: "eenheid"}, "s")),
      kleurRij(),
      el("div", {class: "notitie"}, "De stang schuift uit in de lokale +X-richting. Zet de cilinder op dezelfde hoogte als het blokje (asshoogte ≈ halve blokhoogte plus de hoogte van de ondergrond).")));
  } else if(o.soort === "motor"){
    const kandidaten = werk.objecten.filter(x => x.id !== o.id && !isCtl(x) && !isExt(x) && x.soort !== "robot" && x.soort !== "motor" && x.soort !== "zone");
    const draagt = new Set(o.draagt || []);
    c.append(blok("Motor",
      rij("Diameter schijf", getalVeld(o.b, opnieuw(w => { o.b = Math.max(20, w); o.d = o.b; }), {min: 20}), el("span", {class: "eenheid"}, "mm")),
      rij("Hoogte", getalVeld(o.h, opnieuw(w => { o.h = Math.max(20, w); }), {min: 20}), el("span", {class: "eenheid"}, "mm")),
      rij("Draaias", el("select", {onchange: e => { o.as = e.target.value; bouwMesh(o); plaats(o); bewaarAuto(); herhaalAlles(true); }},
        el("option", {value: "z", selected: (o.as || "z") === "z"}, "verticaal (Z) — draaitafel"),
        el("option", {value: "x", selected: o.as === "x"}, "lokale X (horizontaal)"),
        el("option", {value: "y", selected: o.as === "y"}, "lokale Y (horizontaal)"))),
      kleurRij(),
      (o.as || "z") === "z" ? rij("Blokjes op de schijf", el("input", {type: "checkbox", checked: o.plateau !== false, onchange: e => { o.plateau = e.target.checked; bewaarAuto(); }}), el("span", {class: "eenheid"}, "draaien mee")) : null,
      el("div", {class: "notitie"}, "Kies hieronder welke objecten meedraaien om de as van de motor. Een blokje dat op de schijf staat draait bij een verticale as vanzelf mee."),
      ...(kandidaten.length ? kandidaten.map(x => el("label", {class: "rij", style: "display:flex;gap:8px;align-items:center"},
        el("input", {type: "checkbox", checked: draagt.has(x.id), onchange: e => { const s = new Set(o.draagt || []); if(e.target.checked) s.add(x.id); else s.delete(x.id); o.draagt = [...s]; bewaarAuto(); }}),
        el("span", {}, SOORTEN[x.soort].icoon + " " + x.naam))) : [el("div", {class: "leeg-tekst"}, "Nog geen objecten om mee te draaien.")])));
  } else if(o.soort === "slede"){
    slEigenschappen(c, o);
  } else if(isOptiek(o)){
    optiekEigenschappen(c, o);
    if(isoKan(o)) c.append(isoBlok(o));
  } else if(o.soort === "loopband"){
    c.append(blok("Loopband",
      rij("Lengte", getalVeld(o.b, opnieuw(w => { o.b = Math.max(100, w); }), {min: 100}), el("span", {class: "eenheid"}, "mm")),
      rij("Breedte", getalVeld(o.d, opnieuw(w => { o.d = Math.max(40, w); }), {min: 40}), el("span", {class: "eenheid"}, "mm")),
      rij("Hoogte", getalVeld(o.h, opnieuw(w => { o.h = Math.max(30, w); }), {min: 30}), el("span", {class: "eenheid"}, "mm")),
      rij("Snelheid", getalVeld(o.snelheid, w => { o.snelheid = Math.max(5, w); bewaarAuto(); }, {min: 5}), el("span", {class: "eenheid"}, "mm/s")),
      el("div", {class: "notitie"}, "Vooruit = lokale +X-richting (de pijl op de band). Draai de band met Rz.")));
  }
  if(!isExt(o)) c.append(matesBlok(o));
  c.append(blok("Acties", el("div", {class: "knoppen"},
    isExt(o) ? null : el("button", {class: "btn", title: "Toets L", onclick: () => zetVast(o, !o.vast)}, o.vast ? "Losmaken" : "Vastzetten"),
    !isCtl(o) && !isExt(o) && o.soort !== "robot" && o.soort !== "cad" ? el("button", {class: "btn", onclick: () => {
      const n = maakObject(o.soort, {x: o.x + 80, y: o.y - 80, z: o.z, rx: o.rx, ry: o.ry, rz: o.rz, b: o.b, d: o.d, h: o.h, kleur: o.kleur, detectie: o.detectie, bereik: o.bereik, sensorType: o.sensorType, metaal: o.metaal, slag: o.slag, slagtijd: o.slagtijd, snelheid: o.snelheid, draaiSnelheid: o.draaiSnelheid, as: o.as, plateau: o.plateau, draagt: (o.draagt || []).slice(), ouder: o.ouder, asSlag: o.asSlag, asSnelheid: o.asSnelheid, plaatL: o.plaatL, plaatDik: o.plaatDik, asVia: o.asVia, asScript: o.asScript, asWacht: o.asWacht, asAcc: o.asAcc, asDec: o.asDec, asVolg: o.asVolg, asReg: o.asReg, asPoort: o.asPoort, asProg: o.asProg, asOffset: o.asOffset, asOmkeer: o.asOmkeer});
      if(isOptiek(o)) optiekKopieer(o, n);
      plaats(n); selecteer(n.id); bewaarAuto();
    }}, "Dupliceren") : null,
    el("button", {class: "btn err", onclick: () => vraagVerwijder(o)}, "Verwijderen")),
    el("label", {class: "vink", style: "margin-top:8px;display:flex"}, el("input", {type: "checkbox", checked: !delGeenWaarschuwing, onchange: e => zetDelWaarschuwing(!e.target.checked)}), "Waarschuwing tonen bij verwijderen (ook met de Del-toets)")));
}


/* ---------------- Vrije stand: knoppen (jog) ---------------- */
let jogStapMM = 20, jogStapGr = 10;
function jogPaneel(o){
  const doe = (dx, dy, dz, as, gr) => {
    if(robotVolgtEcht(o)){ volgtMelding(); return; }
    activeer(o); stopBeweging();
    const lokPos = tcpInRobotFrame();
    const pos = robotRoot.localToWorld(new THREE.Vector3((lokPos.x + dx)/1000, (lokPos.y + dy)/1000, (lokPos.z + dz)/1000));
    tcp.getWorldQuaternion(tcpQuat);
    let quat = tcpQuat.clone();
    if(as){
      const rq = new THREE.Quaternion(); robotRoot.getWorldQuaternion(rq);
      const wereldAs = as.clone().applyQuaternion(rq);
      quat = new THREE.Quaternion().setFromAxisAngle(wereldAs, gr*D2R).multiply(quat);
    }
    const res = zoekIK(pos, quat);
    if(res && res.converged) setJoints(res.qDeg); else toast("Daar kan de robot niet komen (buiten bereik of singulier).");
  };
  const st = jogStapMM, gr = jogStapGr;
  const knop = (tekst, f) => el("button", {class: "btn", onclick: f}, tekst);
  const stapKeuze = (label, waarden, huidig, zet) => rij(label, el("select", {onchange: e => zet(+e.target.value)},
    ...waarden.map(w => el("option", {value: w, selected: w === huidig}, w))));
  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
  const d = () => jogStapMM, g = () => jogStapGr;
  return el("div", {},
    stapKeuze("Stap (mm)", [1, 5, 20, 50, 100], st, v => { jogStapMM = v; }),
    stapKeuze("Stap (°)", [1, 5, 10, 30, 90], gr, v => { jogStapGr = v; }),
    el("div", {class: "knoppen"}, knop("X −", () => doe(-d(), 0, 0)), knop("X +", () => doe(d(), 0, 0)), knop("Y −", () => doe(0, -d(), 0)), knop("Y +", () => doe(0, d(), 0)), knop("Z −", () => doe(0, 0, -d())), knop("Z +", () => doe(0, 0, d()))),
    el("div", {class: "knoppen", style: "margin-top:6px"}, knop("Rx −", () => doe(0, 0, 0, X, -g())), knop("Rx +", () => doe(0, 0, 0, X, g())), knop("Ry −", () => doe(0, 0, 0, Y, -g())), knop("Ry +", () => doe(0, 0, 0, Y, g())), knop("Rz −", () => doe(0, 0, 0, Z, -g())), knop("Rz +", () => doe(0, 0, 0, Z, g()))),
    el("div", {class: "notitie", style: "margin-top:6px"}, "In Fysiek-modus beweegt alleen de twin. Gebruik “Stuur huidige stand naar de robot” om de echte robot te laten volgen."));
}


/* Twin live laten meebewegen met het fysieke apparaat */
function volgBlok(ctl, robot){
  if(!ctl) return el("div", {});
  const verb = ctlVerbonden(ctl);
  return blok("Twin volgt het fysieke apparaat",
    rij("", el("label", {class: "vink"},
      el("input", {type: "checkbox", checked: !!ctl.verb.volgt, onchange: e => { ctl.verb.volgt = e.target.checked; herhaalAlles(true); }}),
      robot ? "Twin volgt de fysieke robot (live)" : "Twin toont de fysieke in- en uitgangen (live)")),
    el("div", {class: "notitie"}, !verb
      ? "Nog niet verbonden: verbind eerst de controller (tabblad Verbinden). Daarna beweegt de twin direct mee."
      : robot
        ? (ctl.verb.volgt ? "Aan: de twin-arm en de grijper bewegen direct mee met de echte robot. Zelf bewegen kan dan niet. Het programma stuurt de echte robot pas aan als de modus onderin op Fysiek staat." : "Uit: de twin beweegt alleen zelf.")
        : (ctl.verb.volgt ? "Aan: cilinders, lampen, loopbanden en sensoren in de twin tonen de echte signalen van deze controller, ook in Simulatie." : "Uit: in Simulatie blijven de signalen virtueel. In Fysiek zie je altijd de echte signalen.")));
}
