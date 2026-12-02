
/* ============================================================
   15. Condities
   ------------------------------------------------------------
   Een voorwaarde kijkt naar een "bron":
     sensor:<id>      een sensor (aan/uit)
     sig:<ctl|naam>   elk signaal van een controller of extensie
     cil:<id>:uit|in  cilinder uitgeschoven / ingetrokken
     robot:<id>:vast|open   robot houdt blokje vast / grijper open
   ============================================================ */
const nieuweCond = () => {
  const s = objVanSoort("sensor")[0];
  let bron = "";
  if(s) bron = "sensor:" + s.id;
  else {
    const ctl = werk.objecten.find(isCtl);
    const sig = ctl && sigLijst(ctl).find(x => x.gebied === "ingang" && x.type === "bool");
    bron = sig ? "sig:" + sig.ref : (alleRobots()[0] ? "robot:" + alleRobots()[0].id + ":vast" : "");
  }
  return {koppel: "EN", termen: [{bron, op: "aan", waarde: 0}]};
};

function bronWaarde(bron){
  if(bron.startsWith("sensor:")){
    const o = objById(bron.slice(7));
    if(!o) throw new Error("een sensor uit de conditie bestaat niet meer");
    if(o.koppel.in && !sigVan(o.koppel.in)) throw new Error("het signaal van sensor “" + o.naam + "” bestaat niet meer");
    return sensorAan(o);
  }
  if(bron.startsWith("sig:")){
    const ref = bron.slice(4);
    if(!sigVan(ref)) throw new Error("signaal “" + sigNaam(ref) + "” bestaat niet (meer)");
    return sigLees(ref);
  }
  if(bron.startsWith("cil:")){
    const [, id, kant] = bron.split(":");
    const o = objById(id);
    if(!o) throw new Error("een cilinder uit de conditie bestaat niet meer");
    const ref = kant === "uit" ? o.koppel.eindUit : o.koppel.eindIn;
    const r = ref ? sigVan(ref) : null;
    if(r && isEcht(r.ctl)) return sigLees(ref) === true;           // fysiek: de echte eindschakelaar
    return kant === "uit" ? cilUitgeschoven(o) : cilIngetrokken(o);
  }
  if(bron.startsWith("robot:")){
    const [, id, wat] = bron.split(":");
    const rb = objById(id);
    if(!rb) throw new Error("een robot uit de conditie bestaat niet meer");
    return wat === "vast" ? !!robHeld(rb) : robGripOpen(rb);
  }
  throw new Error("onbekende bron " + bron);
}
function evalTerm(t){
  const w = bronWaarde(t.bron);
  switch(t.op){
    case "aan": return !!w;
    case "uit": return !w;
    case ">": return +w > +t.waarde;
    case "<": return +w < +t.waarde;
    case "≥": return +w >= +t.waarde;
    case "≤": return +w <= +t.waarde;
    case "=": return +w === +t.waarde;
    case "≠": return +w !== +t.waarde;
  }
  return false;
}
function evalCond(c){
  if(!c || !c.termen.length) return false;
  return c.koppel === "OF" ? c.termen.some(evalTerm) : c.termen.every(evalTerm);
}
function bronIsBool(bron){
  if(bron.startsWith("sig:")) return sigIsBool(bron.slice(4)) || !sigVan(bron.slice(4));
  return true;
}
function bronLabel(bron){
  if(bron.startsWith("sensor:")){ const o = objById(bron.slice(7)); return o ? o.naam : "?"; }
  if(bron.startsWith("sig:")) return sigNaam(bron.slice(4));
  if(bron.startsWith("cil:")){ const [, id, kant] = bron.split(":"); const o = objById(id); return (o ? o.naam : "?") + (kant === "uit" ? " uitgeschoven" : " ingetrokken"); }
  if(bron.startsWith("robot:")){ const [, id, wat] = bron.split(":"); const o = objById(id); return (o ? o.naam : "?") + (wat === "vast" ? " houdt blokje vast" : ": grijper open"); }
  return bron;
}

function bouwBronSelect(waarde, onChange){
  const sel = el("select", {onchange: e => onChange(e.target.value)});
  const opt = (v, t) => el("option", {value: v, selected: waarde === v}, t);
  const sensoren = objVanSoort("sensor");
  if(sensoren.length) sel.append(el("optgroup", {label: "Sensoren"}, sensoren.map(o => opt("sensor:" + o.id, o.naam + (o.koppel.in ? " (" + sigNaam(o.koppel.in) + ")" : "")))));
  const cils = objVanSoort("cilinder");
  if(cils.length) sel.append(el("optgroup", {label: "Cilinders"}, cils.flatMap(o => [opt("cil:" + o.id + ":uit", o.naam + " is uitgeschoven"), opt("cil:" + o.id + ":in", o.naam + " is ingetrokken")])));
  const robots = alleRobots();
  if(robots.length) sel.append(el("optgroup", {label: "Robots"}, robots.flatMap(o => [opt("robot:" + o.id + ":vast", o.naam + " houdt blokje vast"), opt("robot:" + o.id + ":open", o.naam + ": grijper is open")])));
  const ctls = werk.objecten.filter(isCtl);
  ctls.forEach(ctl => {
    const groepen = {};
    sigLijst(ctl).forEach(s => { (groepen[s.groep] = groepen[s.groep] || []).push(s); });
    Object.entries(groepen).forEach(([g, l]) => sel.append(el("optgroup", {label: (ctls.length > 1 ? ctl.naam + " · " : "") + g}, l.map(s => {
      const geb = sigGebruikers(s.ref);
      return opt("sig:" + s.ref, s.naam + (geb.length ? "   ▸ " + geb.join(", ") : ""));
    }))));
  });
  if(!sel.querySelector("option[selected]")) sel.append(el("option", {value: waarde, selected: true}, (waarde ? bronLabel(waarde) : "kies …") + " (ontbreekt)"));
  return sel;
}

function bouwCond(cond){
  const wrap = el("div", {class: "cond"});
  const herteken = () => { bewaarAuto(); herhaalAlles(true); };
  cond.termen.forEach((t, i) => {
    if(i > 0) wrap.append(el("div", {class: "koppel"}, el("select", {onchange: e => { cond.koppel = e.target.value; herteken(); }},
      el("option", {value: "EN", selected: cond.koppel === "EN"}, "EN"), el("option", {value: "OF", selected: cond.koppel === "OF"}, "OF"))));
    const isBool = bronIsBool(t.bron);
    const ops = isBool ? [["aan", "is aan"], ["uit", "is uit"]] : [[">", ">"], ["<", "<"], ["≥", "≥"], ["≤", "≤"], ["=", "="], ["≠", "≠"]];
    if(!ops.some(o => o[0] === t.op)) t.op = ops[0][0];
    const term = el("div", {class: "term"},
      bouwBronSelect(t.bron, v => { t.bron = v; herteken(); }),
      el("select", {onchange: e => { t.op = e.target.value; herteken(); }}, ops.map(([v, l]) => el("option", {value: v, selected: t.op === v}, l))),
      isBool ? null : el("input", {type: "number", value: t.waarde, onchange: e => { t.waarde = +e.target.value; bewaarAuto(); }}),
      cond.termen.length > 1 ? el("button", {class: "btn klein ghost", title: "Voorwaarde verwijderen", onclick: () => { cond.termen.splice(i, 1); herteken(); }}, "✕") : null);
    wrap.append(term);
  });
  wrap.append(el("button", {class: "btn klein ghost", style: "align-self:flex-start", onclick: () => { cond.termen.push(Object.assign({}, nieuweCond().termen[0])); herteken(); }}, "+ voorwaarde"));
  return wrap;
}

/* ============================================================
   16. Stappen: definities
   ============================================================ */
let stapTeller = 1;
const nieuwId = () => "s" + (stapTeller++);
const eersteRobotId = () => (alleRobots()[0] || {}).id || "";
const COMP_SOORTEN_STAP = ["lamp", "cilinder", "loopband", "motor"];
const compActies = soort => ({
  lamp: [["aan", "aan"], ["uit", "uit"]],
  cilinder: [["uit", "uitschuiven"], ["in", "terugtrekken"]],
  loopband: [["vooruit", "vooruit"], ["achteruit", "achteruit"], ["stop", "stop"]],
  motor: [["vooruit", "rechtsom draaien"], ["achteruit", "linksom draaien"], ["stop", "stop"]],
}[soort] || []);
const STAPPEN = {
  "robot.pose":     {groep: "robot", titel: "Robot → stand", nieuw: () => ({robot: eersteRobotId(), pose: (werk.poses[0] || {}).naam || "", beweging: "J"})},
  "robot.object":   {groep: "robot", titel: "Robot → object", nieuw: () => ({robot: eersteRobotId(), doel: ((objVanSoort("blok")[0] || objVanSoort("zone")[0] || {}).id) || "", hoogte: "boven", afstand: 100, uitlijnen: true, beweging: "auto"})},
  "robot.verplaats":{groep: "robot", titel: "Robot verplaats", nieuw: () => ({robot: eersteRobotId(), dx: 0, dy: 0, dz: 150})},
  "robot.grijper":  {groep: "robot", titel: "Grijper", nieuw: () => ({robot: eersteRobotId(), open: true, voor: 0.3, pauze: 0.8})},
  "comp.actie":     {groep: "comp", titel: "Component", nieuw: () => { const c = werk.objecten.find(o => COMP_SOORTEN_STAP.includes(o.soort)); return {comp: c ? c.id : "", actie: c ? compActies(c.soort)[0][0] : "", wacht: true}; }},
  "uitgang.zet":    {groep: "signaal", titel: "Zet uitgang", nieuw: () => {
    for(const ctl of werk.objecten.filter(isCtl)){ const s = sigLijst(ctl).find(x => x.schrijfbaar && x.type === "bool"); if(s) return {signaal: s.ref, waarde: true}; }
    return {signaal: "", waarde: true}; }},
  "wacht.tijd":     {groep: "wacht", titel: "Wacht", nieuw: () => ({s: 1})},
  "wacht.cond":     {groep: "wacht", titel: "Wacht tot", nieuw: () => ({cond: nieuweCond()})},
  "als":            {groep: "flow", titel: "Als", nieuw: () => ({cond: nieuweCond(), dan: [], anders: []})},
  "zolang":         {groep: "flow", titel: "Zolang", nieuw: () => ({cond: nieuweCond(), kinderen: []})},
  "herhaal":        {groep: "flow", titel: "Herhaal", nieuw: () => ({n: 0, kinderen: []})},
  "bericht":        {groep: "flow", titel: "Bericht", nieuw: () => ({tekst: "Klaar"})},
};
const STAP_MENU = [
  ["Robot", ["robot.pose", "robot.object", "robot.verplaats", "robot.grijper"], {"robot.pose": "Naar een opgeslagen stand", "robot.object": "Naar een blokje / doelplek / tafel", "robot.verplaats": "Rechte verplaatsing (bijv. optillen)", "robot.grijper": "Grijper open / dicht"}],
  ["Componenten", ["comp.actie"], {"comp.actie": "Lamp, cilinder, loopband of motor bedienen"}],
  ["Signalen", ["uitgang.zet"], {"uitgang.zet": "Een uitgang van een PLC / UR-controller zetten"}],
  ["Wachten", ["wacht.tijd", "wacht.cond"], {"wacht.tijd": "Even wachten", "wacht.cond": "Wacht tot een conditie waar is"}],
  ["Besturing", ["als", "zolang", "herhaal", "bericht"], {"als": "Als … dan … anders", "zolang": "Zolang een conditie waar is", "herhaal": "Herhaal (n× of oneindig)", "bericht": "Bericht in het logboek"}],
];

function maakStap(type){ return Object.assign({id: nieuwId(), type}, STAPPEN[type].nieuw()); }
function kinderLijsten(s){ return s.type === "als" ? [["Dan", s.dan], ["Anders", s.anders]] : (s.kinderen ? [["", s.kinderen]] : []); }
function alleStappen(lijst, f){ lijst.forEach(s => { f(s); kinderLijsten(s).forEach(([, l]) => alleStappen(l, f)); }); }

/* ============================================================
   17. Programma-editor
   ============================================================ */
function stapSelectKnop(lijst){
  const sel = el("select", {class: "voegtoe", onchange: e => {
    if(!e.target.value) return;
    lijst.push(maakStap(e.target.value)); bewaarAuto(); herhaalAlles(true);
  }}, el("option", {value: ""}, "+ stap toevoegen …"));
  STAP_MENU.forEach(([g, types, uitleg]) => sel.append(el("optgroup", {label: g}, types.map(t => el("option", {value: t}, STAPPEN[t].titel + " — " + uitleg[t])))));
  return sel;
}

function objectOpties(s){
  return werk.objecten.filter(o => ["blok", "zone", "tafel", "cad"].includes(o.soort))
    .map(o => el("option", {value: o.id, selected: s.doel === o.id}, o.naam));
}

function stapVelden(s){
  const v = [];
  const ch = (fn) => e => { fn(e); bewaarAuto(); };
  const robotKeuze = () => el("select", {title: "Welke robot voert dit uit?", onchange: ch(e => s.robot = e.target.value)},
    alleRobots().map(r => el("option", {value: r.id, selected: s.robot === r.id}, r.naam)),
    alleRobots().some(r => r.id === s.robot) ? null : el("option", {value: s.robot || "", selected: true}, "(robot ontbreekt)"));
  switch(s.type){
    case "robot.pose":
      v.push(robotKeuze());
      v.push(el("select", {onchange: ch(e => s.pose = e.target.value)},
        werk.poses.length ? werk.poses.map(p => el("option", {value: p.naam, selected: s.pose === p.naam}, p.naam)) : el("option", {value: ""}, "(sla eerst een stand op)")));
      v.push(el("select", {onchange: ch(e => s.beweging = e.target.value)}, el("option", {value: "J", selected: s.beweging === "J"}, "MoveJ"), el("option", {value: "P", selected: s.beweging === "P"}, "MoveP")));
      break;
    case "robot.object":
      v.push(robotKeuze());
      v.push(el("select", {onchange: ch(e => s.doel = e.target.value)}, objectOpties(s)));
      v.push(el("select", {onchange: e => { s.hoogte = e.target.value; bewaarAuto(); herhaalAlles(true); }}, el("option", {value: "boven", selected: s.hoogte === "boven"}, "erboven"), el("option", {value: "op", selected: s.hoogte === "op"}, "erop / pakken")));
      if(s.hoogte === "boven") v.push(el("input", {type: "number", value: s.afstand, title: "Hoogte erboven (mm)", onchange: ch(e => s.afstand = +e.target.value)}), el("span", {class: "eenheid"}, "mm"));
      v.push(el("label", {style: "display:flex;gap:4px;align-items:center;color:var(--muted);font-size:11px"}, el("input", {type: "checkbox", checked: s.uitlijnen, onchange: ch(e => s.uitlijnen = e.target.checked)}), "uitlijnen"));
      v.push(el("select", {onchange: ch(e => s.beweging = e.target.value), title: "Beweegtype"},
        el("option", {value: "auto", selected: s.beweging === "auto"}, "auto"), el("option", {value: "J", selected: s.beweging === "J"}, "MoveJ"), el("option", {value: "P", selected: s.beweging === "P"}, "MoveP")));
      break;
    case "robot.verplaats":
      v.push(robotKeuze());
      [["dx", "X"], ["dy", "Y"], ["dz", "Z"]].forEach(([k, l]) => v.push(el("span", {class: "eenheid"}, l), el("input", {type: "number", value: s[k], onchange: ch(e => s[k] = +e.target.value)})));
      v.push(el("span", {class: "eenheid"}, "mm"));
      break;
    case "robot.grijper":
      v.push(robotKeuze());
      v.push(el("select", {onchange: ch(e => s.open = e.target.value === "open")}, el("option", {value: "open", selected: s.open}, "openen"), el("option", {value: "dicht", selected: !s.open}, "sluiten")));
      v.push(el("span", {class: "eenheid", title: "Wachttijd vóór de grijpactie, zodat de arm stilstaat"}, "wacht voor"),
        el("input", {type: "number", min: 0, step: 0.1, value: s.voor === undefined ? 0.3 : s.voor, title: "Wachttijd vóór de grijpactie (s)", onchange: ch(e => s.voor = Math.max(0, +e.target.value || 0))}), el("span", {class: "eenheid"}, "s"));
      v.push(el("span", {class: "eenheid", title: "Wachttijd na de grijpactie, zodat de volgende stap pas begint als de grijper klaar is"}, "wacht na"),
        el("input", {type: "number", min: 0, step: 0.1, value: s.pauze === undefined ? 0.8 : s.pauze, title: "Wachttijd na de grijpactie (s)", onchange: ch(e => s.pauze = Math.max(0, +e.target.value || 0))}), el("span", {class: "eenheid"}, "s"));
      break;
    case "as.pos":
      v.push(...asStapVelden(s, ch));
      break;
    case "comp.actie": {
      const comps = werk.objecten.filter(o => COMP_SOORTEN_STAP.includes(o.soort));
      const c = objById(s.comp);
      v.push(el("select", {onchange: e => { s.comp = e.target.value; const n = objById(s.comp); s.actie = n ? compActies(n.soort)[0][0] : ""; bewaarAuto(); herhaalAlles(true); }},
        comps.map(o => el("option", {value: o.id, selected: s.comp === o.id}, SOORTEN[o.soort].icoon + " " + o.naam)),
        c ? null : el("option", {value: s.comp || "", selected: true}, "(component ontbreekt)")));
      if(c) v.push(el("select", {onchange: ch(e => s.actie = e.target.value)}, compActies(c.soort).map(([w, l]) => el("option", {value: w, selected: s.actie === w}, l))));
      if(c && c.soort === "cilinder") v.push(el("label", {style: "display:flex;gap:4px;align-items:center;color:var(--muted);font-size:11px", title: "Wacht tot de cilinder zijn eindstand heeft bereikt"},
        el("input", {type: "checkbox", checked: s.wacht !== false, onchange: ch(e => s.wacht = e.target.checked)}), "wacht tot klaar"));
      break; }
    case "uitgang.zet": {
      v.push(signaalSelect("uitgang", s.signaal, val => { s.signaal = val; s.waarde = sigIsBool(val) ? true : 0; bewaarAuto(); herhaalAlles(true); },
        {leeg: "kies een uitgang …", alleTypes: true, alleenSchrijfbaar: true}));
      if(!s.signaal || sigIsBool(s.signaal)) v.push(el("select", {onchange: ch(e => s.waarde = e.target.value === "aan")}, el("option", {value: "aan", selected: s.waarde === true}, "aan"), el("option", {value: "uit", selected: s.waarde !== true}, "uit")));
      else v.push(el("input", {type: "number", value: s.waarde, onchange: ch(e => s.waarde = +e.target.value)}));
      break; }
    case "wacht.tijd":
      v.push(el("input", {type: "number", step: "0.1", min: 0, value: s.s, onchange: ch(e => s.s = Math.max(0, +e.target.value))}), el("span", {class: "eenheid"}, "s"));
      break;
    case "herhaal":
      v.push(el("input", {type: "number", min: 0, value: s.n, onchange: ch(e => s.n = Math.max(0, Math.round(+e.target.value)))}), el("span", {class: "eenheid"}, "keer (0 = oneindig)"));
      break;
    case "bericht":
      v.push(el("input", {type: "text", value: s.tekst, onchange: ch(e => s.tekst = e.target.value)}));
      break;
  }
  return v;
}

function renderStappen(lijst, container){
  if(!lijst.length) container.append(el("div", {class: "leeg-tekst"}, "(leeg)"));
  lijst.forEach((s, i) => {
    const def = STAPPEN[s.type];
    const verplaats = d => { const j = i + d; if(j < 0 || j >= lijst.length) return; [lijst[i], lijst[j]] = [lijst[j], lijst[i]]; bewaarAuto(); herhaalAlles(true); };
    const kaart = el("div", {class: "stapkaart s-" + def.groep, "data-stap": s.id},
      el("div", {class: "stapkop"},
        el("span", {class: "type"}, def.titel),
        el("div", {class: "velden"}, ...stapVelden(s)),
        el("div", {class: "acties"},
          el("button", {title: "Omhoog", onclick: () => verplaats(-1)}, "↑"),
          el("button", {title: "Omlaag", onclick: () => verplaats(1)}, "↓"),
          el("button", {title: "Verwijderen", onclick: () => { lijst.splice(i, 1); bewaarAuto(); herhaalAlles(true); }}, "✕"))));
    if(["wacht.cond", "als", "zolang"].includes(s.type)) kaart.append(bouwCond(s.cond));
    kinderLijsten(s).forEach(([titel, kl]) => {
      const kinderen = el("div", {class: "kinderen"});
      if(titel) kinderen.append(el("div", {class: "sectiekop"}, titel));
      renderStappen(kl, kinderen);
      kinderen.append(stapSelectKnop(kl));
      kaart.append(kinderen);
    });
    container.append(kaart);
  });
}

function bouwRegels(container){
  const kop = el("div", {class: "rij", style: "justify-content:space-between"},
    el("label", {class: "vink"},
      el("input", {type: "checkbox", id: "regelsAan2", checked: werk.regelsAan, onchange: e => zetRegelsAan(e.target.checked)}), "Regels actief"),
    el("span", {class: "notitie"}, "draaien continu, naast het programma"));
  container.append(kop);
  if(!werk.regels.length) container.append(el("div", {class: "leeg-tekst"}, "Nog geen regels."));
  werk.regels.forEach((r, i) => {
    const kaart = el("div", {class: "regel" + (r.actief ? "" : " uit")},
      el("div", {class: "stapkop"},
        el("input", {type: "text", value: r.naam, style: "width:110px", onchange: e => { r.naam = e.target.value; bewaarAuto(); }}),
        el("div", {class: "velden"},
          el("label", {class: "eenheid"}, el("input", {type: "checkbox", checked: r.actief, onchange: e => { r.actief = e.target.checked; bewaarAuto(); herhaalAlles(true); }}), " aan")),
        el("div", {class: "acties"}, el("button", {title: "Verwijderen", onclick: () => { werk.regels.splice(i, 1); bewaarAuto(); herhaalAlles(true); }}, "✕"))),
      el("div", {class: "rij", style: "margin:7px 0 2px"},
        el("label", {style: "width:auto"}, "Uitgang"),
        signaalSelect("uitgang", r.uitgang, v => { r.uitgang = v; r._staat = undefined; bewaarAuto(); herhaalAlles(true); }, {leeg: "kies een uitgang …", alleenSchrijfbaar: true}),
        el("select", {onchange: e => { r.modus = e.target.value; r._staat = undefined; bewaarAuto(); herhaalAlles(true); }},
          el("option", {value: "volg", selected: r.modus === "volg"}, "is aan zolang …"),
          el("option", {value: "houd", selected: r.modus === "houd"}, "houdt vast (set/reset)"))),
      el("div", {class: "sectiekop", style: "font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)"}, r.modus === "houd" ? "Zet aan wanneer" : "Aan zolang"),
      bouwCond(r.cond),
      r.modus === "houd" ? el("div", {class: "sectiekop", style: "font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-top:6px"}, "Zet uit wanneer (heeft voorrang)") : null,
      r.modus === "houd" ? bouwCond(r.reset) : null);
    container.append(kaart);
  });
  container.append(el("button", {class: "btn klein", style: "margin-top:8px", onclick: () => {
    let u = ""; for(const ctl of werk.objecten.filter(isCtl)){ const s = sigLijst(ctl).find(x => x.schrijfbaar && x.type === "bool"); if(s){ u = s.ref; break; } }
    werk.regels.push({id: nieuwId(), naam: "Regel " + (werk.regels.length + 1), actief: true, uitgang: u, modus: "volg", cond: nieuweCond(), reset: nieuweCond()});
    bewaarAuto(); herhaalAlles(true);
  }}, "+ Regel"));
}

function bouwProgrammaTab(c){
  const lijst = el("div", {class: "lijstje", id: "stappenLijst"});
  c.append(blok("Programma — voor alle apparaten samen",
    el("div", {class: "knoppen", style: "margin-bottom:9px"},
      el("button", {class: "btn ok klein", onclick: startProgramma}, "▶ Start"),
      el("button", {class: "btn err klein", onclick: stopProgramma}, "■ Stop"),
      el("button", {class: "btn klein", onclick: () => { if(!werk.programma.length || confirm("Het huidige programma vervangen door het voorbeeld?")){ laadVoorbeeld(); } }}, "Voorbeeld laden"),
      el("button", {class: "btn klein ghost", onclick: () => { if(confirm("Alle stappen wissen?")){ werk.programma = []; bewaarAuto(); herhaalAlles(true); } }}, "Wissen")),
    el("div", {class: "notitie", style: "margin-bottom:8px"}, "Eerst testen in ", el("b", {}, "Simulatie"), ". Zet daarna onderin op ", el("b", {}, "Fysiek"), " (met verbonden controllers) en druk op Start: hetzelfde programma draait dan op de echte apparaten."),
    lijst));
  renderStappen(werk.programma, lijst);
  lijst.append(stapSelectKnop(werk.programma));

  const regels = blok("Regels (zoals voorwaarden in TIA Portal)");
  bouwRegels(regels);
  c.append(regels);

  const naamVeld = el("input", {type: "text", placeholder: "naam, bijv. Boven pakplek", style: "flex:1"});
  const robotSel = el("select", {title: "Van welke robot?"}, alleRobots().map(r => el("option", {value: r.id}, r.naam)));
  const posesBlok = blok("Opgeslagen standen van de robots",
    rij("", robotSel, naamVeld, el("button", {class: "btn klein", onclick: () => {
      const rb = objById(robotSel.value); if(!rb){ toast("Geen robot gekozen."); return; }
      wpOpslaan(rb, naamVeld.value); naamVeld.value = "";
    }}, "Huidige stand opslaan")));
  if(!werk.poses.length) posesBlok.append(el("div", {class: "leeg-tekst"}, "Beweeg een robot in het tabblad Bediening naar een stand en sla hem hier op. Een stand is voor elke UR5e bruikbaar."));
  werk.poses.forEach((p, i) => posesBlok.append(el("div", {class: "rij"},
    el("span", {style: "flex:1"}, p.naam), el("span", {class: "eenheid", style: "font-family:var(--font-data)"}, p.q.map(x => Math.round(x)).join(" ")),
    el("button", {class: "btn klein", title: "Naar deze stand met de gekozen robot", onclick: () => { const rb = objById(robotSel.value); if(rb){ activeer(rb); moveTo(p.q); } }}, "→"),
    el("button", {class: "btn klein ghost", onclick: () => { werk.poses.splice(i, 1); bewaarAuto(); herhaalAlles(true); }}, "✕"))));
  c.append(posesBlok);
}

/* ============================================================
   18. Programma uitvoeren — in de simulatie, of (modus Fysiek)
       ook op de verbonden fysieke apparaten
   ============================================================ */
const run = {token: 0, bezig: false, actief: null};
class StopRun extends Error {}
function markeer(id){
  run.actief = id;
  document.querySelectorAll(".stapkaart.actief").forEach(n => n.classList.remove("actief"));
  if(id) document.querySelectorAll('[data-stap="' + id + '"]').forEach(n => n.classList.add("actief"));
}
function zetBalStap(tekst, bezig){ const b = $("#balStap"); b.textContent = tekst; b.classList.toggle("bezig", !!bezig); }
const stapRobotNaam = s => (objById(s.robot) || {naam: "?"}).naam;
function stapTekst(s){
  const d = STAPPEN[s.type].titel;
  switch(s.type){
    case "robot.pose": return stapRobotNaam(s) + " → " + s.pose;
    case "robot.object": { const o = objById(s.doel); return stapRobotNaam(s) + " → " + (o ? o.naam : "?") + " (" + (s.hoogte === "op" ? "erop" : "erboven") + ")"; }
    case "robot.grijper": return stapRobotNaam(s) + ": grijper " + (s.open ? "open" : "dicht");
    case "robot.verplaats": return stapRobotNaam(s) + " verplaatst " + s.dx + "/" + s.dy + "/" + s.dz + " mm";
    case "as.pos": return asStapTekst(s);
    case "comp.actie": { const c = objById(s.comp); return (c ? c.naam : "?") + ": " + ((compActies(c ? c.soort : "").find(a => a[0] === s.actie) || [0, s.actie])[1]); }
    case "uitgang.zet": return sigNaam(s.signaal) + " = " + (typeof s.waarde === "boolean" ? (s.waarde ? "aan" : "uit") : s.waarde);
    case "wacht.tijd": return "Wacht " + s.s + " s";
    case "wacht.cond": return "Wacht tot " + condTekst(s.cond);
    case "als": return "Als " + condTekst(s.cond);
    case "zolang": return "Zolang " + condTekst(s.cond);
    case "herhaal": return "Herhaal " + (s.n ? s.n + "×" : "oneindig");
    case "bericht": return "Bericht";
  }
  return d;
}
function condTekst(c){ return c.termen.map(t => bronLabel(t.bron) + " " + (t.op === "aan" ? "aan" : t.op === "uit" ? "uit" : t.op + " " + t.waarde)).join(c.koppel === "OF" ? " of " : " en "); }
const controleer = tok => { if(tok !== run.token) throw new StopRun(); };

async function wachtMs(ms, tok){
  const einde = performance.now() + ms;
  while(performance.now() < einde){ controleer(tok); await slaap(Math.min(50, einde - performance.now())); }
}
async function voerLijst(lijst, tok){ for(const s of lijst) await voerStap(s, tok); }

function robotVoorStap(s){
  const rb = objById(s.robot);
  if(!rb || rb.soort !== "robot") throw new Error("de robot van deze stap bestaat niet (meer) — kies een robot in de stap");
  activeer(rb);
  return rb;
}
async function voerCompActie(s, tok){
  const o = objById(s.comp);
  if(!o) throw new Error("het component van deze stap bestaat niet meer");
  if(o.soort === "lamp"){
    const aan = s.actie === "aan";
    if(o.koppel.uit) sigZet(o.koppel.uit, aan); else o.handAan = aan;
  } else if(o.soort === "cilinder"){
    const uit = s.actie === "uit";
    if(o.koppel.uit){ sigZet(o.koppel.uit, uit); if(o.koppel.terug) sigZet(o.koppel.terug, !uit); }
    else o.handDoel = uit ? 1 : 0;
    if(s.wacht !== false){
      const eind = uit ? o.koppel.eindUit : o.koppel.eindIn;
      const r = eind ? sigVan(eind) : null;
      const echteEind = r && isEcht(r.ctl);
      const t0 = performance.now();
      const max = echteEind ? 15000 : o.slagtijd*1000*3 + 1000;
      for(;;){
        controleer(tok);
        const klaar = echteEind ? sigLees(eind) === true : (uit ? cilUitgeschoven(o) : cilIngetrokken(o));
        if(klaar) break;
        if(performance.now() - t0 > max) throw new Error(o.naam + " bereikt zijn eindstand niet (" + (echteEind ? "de echte eindschakelaar blijft uit" : "time-out") + ")");
        await slaap(30);
      }
    }
  } else if(o.soort === "loopband" || o.soort === "motor"){
    const dir = s.actie === "vooruit" ? 1 : s.actie === "achteruit" ? -1 : 0;
    if(o.koppel.uit || o.koppel.terug){
      if(o.koppel.uit) sigZet(o.koppel.uit, dir === 1);
      if(o.koppel.terug) sigZet(o.koppel.terug, dir === -1);
      else if(dir === -1) throw new Error(o.naam + " heeft geen uitgang voor achteruit gekoppeld");
    } else o.handRichting = dir;
  }
}

async function voerStap(s, tok){
  controleer(tok);
  markeer(s.id);
  zetBalStap(stapTekst(s), true);
  switch(s.type){
    case "robot.pose": {
      robotVoorStap(s);
      const p = werk.poses.find(x => x.naam === s.pose);
      if(!p) throw new Error("stand “" + s.pose + "” bestaat niet");
      if(s.beweging === "P"){ const fk = fkPosQuat(p.q); await robotNaarPunt(new THREE.Vector3().fromArray(fk.pos), new THREE.Quaternion().fromArray(fk.quat), "P", p.naam); }
      else await robotBeweegJ(p.q, p.naam);
      break; }
    case "robot.object": {
      robotVoorStap(s);
      const o = objById(s.doel);
      if(!o) throw new Error("het doelobject bestaat niet meer");
      o.groep.updateMatrixWorld(true);
      const bb = bboxZonderLabel(o.groep);
      const wp = o.groep.getWorldPosition(new THREE.Vector3());
      let doel;
      if(o.soort === "blok") doel = new THREE.Vector3(wp.x, wp.y + o.h/2000, wp.z);
      else { const mid = bb.getCenter(new THREE.Vector3()); doel = new THREE.Vector3(mid.x, bb.max.y + (heldBlok ? heldBlok.h/2000 : 0), mid.z); }
      if(s.hoogte === "boven") doel.y += (s.afstand || 0)/1000;
      let quat = neerwaartseQuat();
      if(s.uitlijnen){ const yaw = new THREE.Euler().setFromQuaternion(o.groep.getWorldQuaternion(new THREE.Quaternion()), "YXZ").y; quat = uitlijnenOpYaw(quat, yaw); }
      await robotNaarPunt(doel, quat, s.beweging, o.naam);
      break; }
    case "robot.verplaats": {
      robotVoorStap(s);
      tcp.getWorldPosition(_p0);
      const doel = new THREE.Vector3(_p0.x + s.dx/1000, _p0.y + s.dz/1000, _p0.z - s.dy/1000);
      const quat = tcp.getWorldQuaternion(new THREE.Quaternion());
      await robotNaarPunt(doel, quat, "P", "verplaatsing");
      break; }
    case "robot.grijper": robotVoorStap(s); await wachtMs((s.voor === undefined ? 0.3 : s.voor)*1000, tok); await robotGrijper(s.open); await wachtMs((s.pauze === undefined ? 0.8 : s.pauze)*1000, tok); break;
    case "comp.actie": await voerCompActie(s, tok); break;
    case "as.pos": await voerAsStap(s, tok); break;
    case "uitgang.zet": sigZet(s.signaal, s.waarde); break;
    case "wacht.tijd": await wachtMs(s.s*1000, tok); break;
    case "wacht.cond": while(!evalCond(s.cond)){ controleer(tok); await slaap(40); } break;
    case "als": await voerLijst(evalCond(s.cond) ? s.dan : s.anders, tok); break;
    case "zolang": while(evalCond(s.cond)){ await voerLijst(s.kinderen, tok); controleer(tok); await slaap(20); } break;
    case "herhaal": for(let i = 0; !s.n || i < s.n; i++){ await voerLijst(s.kinderen, tok); controleer(tok); await slaap(20); } break;
    case "bericht": log("▸ " + s.tekst, "ok"); break;
  }
  markeer(null);
}

function fysiekeApparaten(){ return werk.objecten.filter(isCtl).filter(ctlVerbonden); }
async function startProgramma(){
  if(run.bezig){ return; }
  if(!werk.programma.length){ toast("Het programma is leeg. Voeg stappen toe of laad het voorbeeld."); return; }
  if(werk.modus === "fysiek"){
    const ver = fysiekeApparaten();
    if(!ver.length){ toast("Modus is Fysiek, maar er is geen controller verbonden. Verbind er een, of kies onderin Simulatie."); return; }
    const robots = alleRobots().filter(r => ctlVerbonden(ctlVan(r)));
    if(robots.length && !confirm("Dit programma stuurt de ECHTE apparaten aan (" + ver.map(c => c.naam).join(", ") + ").\n\nElke robotbeweging wordt eerst in de simulatie gedaan en daarna door de echte robot.\nLET OP: er is geen botsingsdetectie met objecten in de werkruimte.\nIs de omgeving vrij en de noodstop binnen bereik?")) return;
  }
  run.bezig = true; const tok = ++run.token;
  $("#btnStart").disabled = true; $("#btnStop").disabled = false;
  log("Programma gestart" + (werk.modus === "fysiek" ? " — FYSIEK op " + fysiekeApparaten().map(c => c.naam).join(", ") : " — simulatie") + ".", "ok");
  try{
    await voerLijst(werk.programma, tok);
    log("Programma klaar.", "ok"); zetBalStap("Programma klaar.", false);
  } catch(e){
    if(e instanceof StopRun){ log("Programma gestopt.", "warn"); zetBalStap("Programma gestopt.", false); }
    else { toast("Programma gestopt: " + e.message); zetBalStap("Gestopt door fout: " + e.message, false); }
  } finally {
    if(tok === run.token){ run.bezig = false; }
    markeer(null);
    $("#btnStart").disabled = false; $("#btnStop").disabled = true;
  }
}
function stopProgramma(){
  run.token++; run.bezig = false; stopAlleBewegingen();
  werk.objecten.forEach(o => { if(o.soort === "slede") o.asDoel = o.asPos || 0; });
  if(werk.modus === "fysiek") werk.objecten.filter(o => o.soort === "urctl" && ctlVerbonden(o)).forEach(c => c.verb.ws.send(JSON.stringify({type: "programmaStop"})));
  $("#btnStart").disabled = false; $("#btnStop").disabled = true;
}
$("#btnStart").addEventListener("click", startProgramma);
$("#btnStop").addEventListener("click", stopProgramma);

/* Modus: Simulatie of Fysiek */
function zetModusKnoppen(){
  const ver = fysiekeApparaten().length, tot = werk.objecten.filter(isCtl).length;
  $("#modusSim").classList.toggle("actief", werk.modus === "sim");
  $("#modusFysiek").classList.toggle("actief", werk.modus === "fysiek");
  $("#modusFysiek").classList.toggle("gevaar", werk.modus === "fysiek");
  $("#modusInfo").textContent = werk.modus === "fysiek"
    ? ver + " van " + tot + " controllers verbonden — die draaien echt"
    : (ver ? ver + " controller" + (ver > 1 ? "s" : "") + " verbonden maar niet actief (simulatie)" : "alleen simulatie");
}
function zetModus(m){
  if(m === werk.modus){ zetModusKnoppen(); return; }
  if(run.bezig){ toast("Stop eerst het programma voordat je van modus wisselt."); zetModusKnoppen(); return; }
  if(m === "fysiek"){
    const ctls = werk.objecten.filter(isCtl), ver = ctls.filter(ctlVerbonden), niet = ctls.filter(c => !ctlVerbonden(c));
    if(!ver.length){ toast("Er is nog geen controller verbonden. Verbind eerst een PLC of UR-controller (tabblad Verbinden van de controller)."); zetModusKnoppen(); return; }
    if(!confirm("Modus FYSIEK: programma's, regels en bediening sturen nu de ECHTE apparaten aan:\n  • " + ver.map(c => c.naam + (c.ip ? " (" + c.ip + ")" : "")).join("\n  • ")
      + (niet.length ? "\n\nBlijven simulatie (niet verbonden):\n  • " + niet.map(c => c.naam).join("\n  • ") : "")
      + "\n\nDe simulatie controleert geen botsingen. Is de omgeving vrij en de noodstop binnen bereik?")){ zetModusKnoppen(); return; }
  }
  werk.modus = m;
  log(m === "fysiek" ? "Modus: FYSIEK — de verbonden apparaten doen mee." : "Modus: Simulatie — de apparaten worden niet aangestuurd.", m === "fysiek" ? "warn" : "ok");
  herhaalAlles(true);
}
$("#modusSim").addEventListener("click", () => zetModus("sim"));
$("#modusFysiek").addEventListener("click", () => zetModus("fysiek"));
$("#bekabelingAan").addEventListener("change", e => { werk.bekabeling = e.target.checked; bewaarAuto(); });

/* ============================================================
   19. Regels
   ============================================================ */
function zetRegelsAan(aan){
  werk.regelsAan = aan;
  $("#regelsAan").checked = aan;
  const c2 = $("#regelsAan2"); if(c2) c2.checked = aan;
  werk.regels.forEach(r => { r._staat = undefined; r._fout = false; });
  log(aan ? "Regels actief." : "Regels gestopt.", aan ? "ok" : "warn");
  bewaarAuto();
}
$("#regelsAan").addEventListener("change", e => zetRegelsAan(e.target.checked));

function tickRegels(){
  if(!werk.regelsAan) return;
  werk.regels.forEach(r => {
    if(!r.actief || !r.uitgang) return;
    try{
      let waarde;
      if(r.modus === "houd"){
        if(r._staat === undefined) r._staat = sigLees(r.uitgang) === true;
        if(evalCond(r.reset)) r._staat = false; else if(evalCond(r.cond)) r._staat = true;
        waarde = r._staat;
      } else waarde = evalCond(r.cond);
      if(sigLees(r.uitgang) !== waarde) sigZet(r.uitgang, waarde);
      r._fout = false;
    } catch(e){
      if(!r._fout){ log("Regel “" + r.naam + "”: " + e.message, "err"); r._fout = true; }
    }
  });
}
setInterval(tickRegels, 100);

/* ============================================================
   20. Voorbeeldprogramma
   ------------------------------------------------------------
   Past bij de standaardopstelling: robot 1 zet het blokje op de
   aanvoertafel, de cilinder duwt het op de loopband, de band loopt
   tot de inductieve sensor aan het eind het blokje ziet, robot 2
   zet het op de doelplek en de lamp brandt even.
   ============================================================ */
function laadVoorbeeld(){
  const S = (type, extra) => Object.assign(maakStap(type), extra || {});
  const robots = alleRobots(), blokje = objVanSoort("blok")[0];
  const zoneNamen = n => objVanSoort("zone").find(z => z.naam === n);
  const cil = objVanSoort("cilinder")[0], band = objVanSoort("loopband")[0], lamp = objVanSoort("lamp")[0];
  const sensoren = objVanSoort("sensor");
  const sensorEind = sensoren.find(s => s.naam === "Inductieve sensor 2") || sensoren[sensoren.length - 1];
  if(!robots.length || !blokje || !objVanSoort("zone").length){ toast("Voor het voorbeeld heb je minstens een robot, een blokje en een doelplek nodig (+ Toevoegen)."); return; }
  if(!werk.poses.some(p => p.naam === "Home")) werk.poses.unshift({naam: "Home", q: PRESETS.home.slice()});
  const r1 = robots[0], r2 = robots[1] || robots[0];
  const doelplek = zoneNamen("Doelplek") || objVanSoort("zone")[0];
  const aanvoer = zoneNamen("Aanvoer");
  const pak = (rb, doel) => [
    S("robot.grijper", {robot: rb.id, open: true}),
    S("robot.object", {robot: rb.id, doel: doel.id, hoogte: "boven", afstand: 100, uitlijnen: true, beweging: "auto"}),
    S("robot.object", {robot: rb.id, doel: doel.id, hoogte: "op", afstand: 0, uitlijnen: true, beweging: "P"}),
    S("robot.grijper", {robot: rb.id, open: false}),
    S("robot.verplaats", {robot: rb.id, dx: 0, dy: 0, dz: 150}),
  ];
  const zet = (rb, doel) => [
    S("robot.object", {robot: rb.id, doel: doel.id, hoogte: "boven", afstand: 150, uitlijnen: true, beweging: "auto"}),
    S("robot.object", {robot: rb.id, doel: doel.id, hoogte: "op", afstand: 0, uitlijnen: true, beweging: "P"}),
    S("robot.grijper", {robot: rb.id, open: true}),
    S("robot.verplaats", {robot: rb.id, dx: 0, dy: 0, dz: 150}),
  ];
  const stappen = [];
  stappen.push(S("bericht", {tekst: "Start: alle robots naar Home"}));
  robots.forEach(rb => stappen.push(S("robot.pose", {robot: rb.id, pose: "Home", beweging: "J"})));
  if(cil && band && aanvoer && sensorEind){
    stappen.push(S("bericht", {tekst: r1.naam + " zet het blokje op de aanvoertafel"}));
    stappen.push(...pak(r1, blokje), ...zet(r1, aanvoer), S("robot.pose", {robot: r1.id, pose: "Home", beweging: "J"}));
    stappen.push(S("bericht", {tekst: cil.naam + " duwt het blokje op de loopband"}));
    stappen.push(S("comp.actie", {comp: cil.id, actie: "uit", wacht: true}), S("comp.actie", {comp: cil.id, actie: "in", wacht: true}));
    stappen.push(S("bericht", {tekst: band.naam + " loopt tot " + sensorEind.naam + " het blokje ziet"}));
    stappen.push(S("comp.actie", {comp: band.id, actie: "vooruit"}));
    stappen.push(S("wacht.cond", {cond: {koppel: "EN", termen: [{bron: "sensor:" + sensorEind.id, op: "aan", waarde: 0}]}}));
    stappen.push(S("comp.actie", {comp: band.id, actie: "stop"}));
    stappen.push(S("bericht", {tekst: r2.naam + " pakt het blokje van de band"}));
    stappen.push(...pak(r2, blokje), ...zet(r2, doelplek), S("robot.pose", {robot: r2.id, pose: "Home", beweging: "J"}));
  } else {
    stappen.push(...pak(r1, blokje), ...zet(r2, doelplek), S("robot.pose", {robot: r2.id, pose: "Home", beweging: "J"}));
  }
  if(lamp){ stappen.push(S("comp.actie", {comp: lamp.id, actie: "aan"}), S("wacht.tijd", {s: 1.5}), S("comp.actie", {comp: lamp.id, actie: "uit"})); }
  stappen.push(S("bericht", {tekst: "Klaar"}));
  werk.programma = stappen;
  if(!werk.regels.length && lamp && sensoren.length){
    werk.regels.push({id: nieuwId(), naam: "Lamp bij sensor 1", actief: true, uitgang: lamp.koppel.uit || "", modus: "volg",
      cond: {koppel: "EN", termen: [{bron: "sensor:" + sensoren[0].id, op: "aan", waarde: 0}]},
      reset: nieuweCond()});
  }
  bewaarAuto(); herhaalAlles(true);
  log("Voorbeeldprogramma geladen. Zet het blokje terug op de voorraad om opnieuw te starten.", "ok");
}
