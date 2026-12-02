
/* ============================================================
   9. Controllers, extensies en signalen
   ------------------------------------------------------------
   Controller  = PLC (S7-1200) of UR-controller (control box).
   Extensie    = module op een PLC (DC/RLY, IO-Link master, …).
   Component   = lamp, sensor, cilinder, loopband, robot: hangt
                 aan een controller of extensie en gebruikt daar
                 één of meer signalen van.
   Een signaal is gekoppeld met een verwijzing "controllerId|naam",
   bijv. "o3|Q0.1". Dezelfde verwijzing gebruikt het programma.
   ============================================================ */
const CTL_SOORTEN = ["plc", "urctl"];
const isCtl = o => !!o && CTL_SOORTEN.includes(o.soort);
const isExt = o => !!o && o.soort === "ext";
const isComp = o => !!o && ["robot", "sensor", "lamp", "cilinder", "loopband", "motor", "slede"].includes(o.soort);
const isApparaat = o => isCtl(o) || isExt(o) || isComp(o);
const CTL_KLEUREN = ["#3ECF8E", "#5AB8D4", "#F5A623", "#C77DFF", "#FF7A59", "#6FD3C4"];
const extVan = ctl => werk.objecten.filter(o => isExt(o) && o.ouder === ctl.id);
const compVan = (ouder) => werk.objecten.filter(o => isComp(o) && o.ouder === ouder.id);
const robotVanCtl = ctl => alleRobots().find(r => r.ouder === ctl.id) || null;

function ctlVan(o){
  if(!o) return null;
  if(isCtl(o)) return o;
  const p = o.ouder ? objById(o.ouder) : null;
  return p ? ctlVan(p) : null;
}
function ctlKleur(ctl){
  const i = werk.objecten.filter(isCtl).indexOf(ctl);
  return CTL_KLEUREN[(i < 0 ? 0 : i) % CTL_KLEUREN.length];
}

const EXT_TYPES = {
  relais:   {titel: "DC/RLY-module (SM 1223)", kort: "DC/RLY",   diBits: 8, doBits: 8, b: 60,  kleur: "#F5A623"},
  iolink:   {titel: "IO-Link master (SM 1278)", kort: "IO-Link", poorten: 4, bytesPerPoort: 1, b: 90, kleur: "#5AB8D4"},
  digitaal: {titel: "Digitale I/O-module",      kort: "I/O",     diBits: 8, doBits: 8, b: 60,  kleur: "#8B95A5"},
};
function extBits(e){
  if(e.extType === "iolink"){ const n = Math.max(1, e.poorten|0)*Math.max(1, e.bytesPerPoort|0)*8; return {di: n, do: n}; }
  return {di: Math.max(0, e.diBits|0), do: Math.max(0, e.doBits|0)};
}
/* eerste vrije byte voor ingangen/uitgangen op deze PLC (na de CPU en bestaande extensies) */
function volgendeBytes(plcObj, behalve){
  let di = 2, dout = 2;
  extVan(plcObj).forEach(e => {
    if(e === behalve) return;
    const b = extBits(e);
    di = Math.max(di, (e.diByte|0) + Math.ceil(b.di/8));
    dout = Math.max(dout, (e.doByte|0) + Math.ceil(b.do/8));
  });
  return {di, do: dout};
}

/* ------------------------------------------------------------
   Signaalcatalogus van een controller (CPU/UR-IO + extensies)
   ------------------------------------------------------------ */
function bouwSignalen(ctl){
  const lijst = [];
  const voeg = s => { s.ctlId = ctl.id; s.ref = ctl.id + "|" + s.naam; lijst.push(s); };
  const pre = g => g === "ingang" ? "I" : "Q";
  const bits = (eigenaar, groep, gebied, byte0, aantal, schrijfbaar, rijnaam) => {
    for(let i = 0; i < aantal; i++){
      const byte = byte0 + Math.floor(i/8), bit = i % 8;
      voeg({naam: pre(gebied) + byte + "." + bit, eigenaar, groep, gebied, type: "bool", adres: byte, bit, schrijfbaar,
        rijnaam: rijnaam ? rijnaam(byte, i) : undefined});
    }
  };
  if(ctl.soort === "plc"){
    bits(ctl.id, "CPU ingangen", "ingang", 0, 14, false);
    bits(ctl.id, "CPU uitgangen", "uitgang", 0, 10, true);
    [["AI0 (IW64)", "ingang", 64, false], ["AI1 (IW66)", "ingang", 66, false], ["AQ0 (QW80)", "uitgang", 80, true], ["AQ1 (QW82)", "uitgang", 82, true]]
      .forEach(([naam, gebied, adres, schrijfbaar]) => voeg({naam, eigenaar: ctl.id, groep: "CPU analoog", gebied, type: "int", adres, schrijfbaar}));
    extVan(ctl).forEach(e => {
      const t = EXT_TYPES[e.extType] || EXT_TYPES.digitaal;
      const b = extBits(e);
      const rn = (gebied, byte0) => e.extType === "iolink"
        ? (byte, i) => "P" + (Math.floor((byte - byte0)/Math.max(1, e.bytesPerPoort|0)) + 1) + " " + pre(gebied) + byte + ".x"
        : null;
      bits(e.id, e.naam + " — ingangen", "ingang", e.diByte|0, b.di, false, rn("ingang", e.diByte|0));
      bits(e.id, e.naam + " — " + (e.extType === "relais" ? "relais-uitgangen" : "uitgangen"), "uitgang", e.doByte|0, b.do, true, rn("uitgang", e.doByte|0));
    });
  } else if(ctl.soort === "urctl"){
    [["DI", "ingang", false, "Standaard ingang"], ["CI", "ingang", false, "Configureerbare ingang"],
     ["DO", "uitgang", true, "Standaard uitgang"], ["CO", "uitgang", true, "Configureerbare uitgang"]].forEach(([voor, gebied, schrijfbaar, rijnaam], rij) => {
      for(let n = 0; n < 8; n++) voeg({naam: voor + n, eigenaar: ctl.id, groep: "Digitale I/O", gebied, type: "bool", adres: rij, bit: n, schrijfbaar, rijnaam: voor});
    });
  }
  return lijst;
}
function sigLijst(ctl){ if(!ctl) return []; if(!ctl._sig){ ctl._sig = bouwSignalen(ctl); ctl._sigMap = {}; ctl._sig.forEach(s => ctl._sigMap[s.naam] = s); } return ctl._sig; }
function sigInvalideer(ctl){ if(ctl){ ctl._sig = null; ctl._sigMap = null; } }
function sigMapVan(ctl){ sigLijst(ctl); return ctl._sigMap; }
function parseRef(ref){ const i = (ref || "").indexOf("|"); return i < 0 ? null : {ctlId: ref.slice(0, i), naam: ref.slice(i + 1)}; }
function sigVan(ref){
  const p = parseRef(ref); if(!p) return null;
  const c = objById(p.ctlId); if(!c || !isCtl(c)) return null;
  const s = sigMapVan(c)[p.naam];
  return s ? {ctl: c, sig: s} : null;
}
function sigNaam(ref){
  const r = sigVan(ref);
  if(r) return (werk.objecten.filter(isCtl).length > 1 ? r.ctl.naam + " · " : "") + r.sig.naam;
  const p = parseRef(ref); return p ? p.naam + " (ontbreekt)" : "?";
}
const sigIsBool = ref => { const r = sigVan(ref); return !!r && r.sig.type === "bool"; };

/* ------------------------------------------------------------
   Waarden lezen en schrijven: virtueel of fysiek
   ------------------------------------------------------------ */
const ctlVerbonden = ctl => !!(ctl && ctl.verb.ws && ctl.verb.ws.readyState === WebSocket.OPEN && ctl.verb.toestand === "verbonden");
const isEcht = ctl => !!ctl && werk.modus === "fysiek" && ctlVerbonden(ctl);
/* de twin laat de echte waarden zien: in Fysiek altijd, in Simulatie als "Twin volgt het fysieke apparaat" aanstaat */
const volgEcht = ctl => !!ctl && ctlVerbonden(ctl) && (werk.modus === "fysiek" || !!ctl.verb.volgt);
function sigLees(ref){
  const r = sigVan(ref); if(!r) return false;
  const w = (volgEcht(r.ctl) ? r.ctl.verb.echt : r.ctl.virt)[r.sig.naam];
  return w === undefined || w === null ? (r.sig.type === "bool" ? false : 0) : w;
}
/* alleen de simulatie zet ingangen (sensoren, eindschakelaars) */
function sigZetSim(ref, waarde){ const r = sigVan(ref); if(r && !volgEcht(r.ctl)) r.ctl.virt[r.sig.naam] = waarde; }
function sigZet(ref, waarde){
  const r = sigVan(ref);
  if(!r) throw new Error("signaal “" + (parseRef(ref) || {naam: ref}).naam + "” bestaat niet (meer) — is de controller of extensie verwijderd?");
  if(isEcht(r.ctl)){
    if(!r.sig.schrijfbaar) throw new Error("“" + r.sig.naam + "” is een ingang en kan niet worden geschreven");
    const v = r.ctl.verb;
    if(r.ctl.soort === "plc") v.ws.send(JSON.stringify({type: "schrijf", naam: r.sig.naam, waarde}));
    else v.ws.send(JSON.stringify({type: "ioCommando", soort: r.sig.naam.startsWith("CO") ? "extensie" : "standaard", nummer: r.sig.bit, waarde: !!waarde}));
    v.echt[r.sig.naam] = waarde;               // meteen tonen; de bridge bevestigt bij de volgende poll
  } else {
    r.ctl.virt[r.sig.naam] = waarde;
  }
}
/* wie gebruikt dit signaal? (voor tabel en keuzelijsten) */
function sigGebruikers(ref){
  const res = [];
  werk.objecten.forEach(o => { if(isComp(o) && o.koppel) Object.entries(o.koppel).forEach(([rol, r]) => { if(r === ref) res.push(o.naam + (rol === "in" || rol === "uit" ? "" : " (" + rol + ")")); }); });
  return res;
}

/* Alle signalen van alle controllers voor een keuzelijst: gebied "ingang"/"uitgang", alleen bool */
function signaalSelect(gebied, huidig, onChange, opties = {}){
  const sel = el("select", {onchange: e => onChange(e.target.value)});
  sel.append(el("option", {value: ""}, opties.leeg || "— niet gekoppeld —"));
  const ctls = werk.objecten.filter(isCtl);
  const voorkeur = opties.voorkeurCtl;
  ctls.sort((a, b) => (a.id === voorkeur ? -1 : 0) - (b.id === voorkeur ? -1 : 0));
  ctls.forEach(ctl => {
    const groepen = {};
    sigLijst(ctl).filter(s => s.gebied === gebied && (opties.alleTypes || s.type === "bool") && (!opties.alleenSchrijfbaar || s.schrijfbaar)).forEach(s => { (groepen[s.groep] = groepen[s.groep] || []).push(s); });
    Object.entries(groepen).forEach(([g, l]) => {
      sel.append(el("optgroup", {label: (ctls.length > 1 ? ctl.naam + " · " : "") + g}, l.map(s => {
        const geb = sigGebruikers(s.ref).filter(n => n !== opties.zelf);
        return el("option", {value: s.ref, selected: s.ref === huidig}, s.naam + (geb.length ? "   ▸ " + geb.join(", ") : ""));
      })));
    });
  });
  if(huidig && !sigVan(huidig)) sel.append(el("option", {value: huidig, selected: true}, sigNaam(huidig)));
  return sel;
}
function eersteVrijeSignaal(ctl, gebied, voorkeurEigenaar){
  const lijst = sigLijst(ctl).filter(s => s.gebied === gebied && s.type === "bool");
  const vrij = s => !sigGebruikers(s.ref).length;
  return (lijst.find(s => s.eigenaar === voorkeurEigenaar && vrij(s)) || lijst.find(vrij) || {}).ref || "";
}

/* ------------------------------------------------------------
   Verbinding met de bridge van een controller
   ------------------------------------------------------------ */
function ctlStatus(ctl){
  const t = ctl && ctl.verb ? ctl.verb.toestand : "sim";
  if(t === "verbonden") return {klasse: "aan", tekst: ctl.soort === "plc" ? "Verbonden met de echte PLC" : "Verbonden met de robot-bridge" + (ctl.verb.robotStatus ? " (robot: " + ctl.verb.robotStatus + ")" : "")};
  if(t === "verbinden") return {klasse: "sim", tekst: "Verbinden …"};
  if(t === "bridge") return {klasse: "sim", tekst: "Bridge verbonden, wacht op de PLC …"};
  if(t === "verbroken") return {klasse: "fout", tekst: "Bridge verbonden, maar de PLC is niet bereikbaar"};
  return {klasse: "sim", tekst: "Niet verbonden (simulatie)"};
}
function ctlVerbind(ctl){
  const v = ctl.verb;
  if(v.ws){ v.ws.close(); return; }
  ctl.url = (ctl.url || "").trim();
  if(!/^wss?:\/\//.test(ctl.url)){ toast("Vul een bridge-adres in dat met ws:// begint, bijv. ws://localhost:" + (ctl.soort === "plc" ? "9190" : "9090")); return; }
  log("Verbinden met <b>" + ctl.naam + "</b> via " + ctl.url + " …");
  v.toestand = "verbinden"; v.melding = ""; herhaalAlles();
  let ws;
  try{ ws = new WebSocket(ctl.url); } catch(err){ toast("Ongeldig adres: " + err.message); v.toestand = "sim"; herhaalAlles(); return; }
  v.ws = ws;
  ws.onopen = () => {
    v.toestand = ctl.soort === "urctl" ? "verbonden" : "bridge";
    if(ctl.soort === "urctl") log(ctl.naam + ": robot-bridge verbonden.", "ok");
    herhaalAlles();
  };
  ws.onerror = () => {
    v.melding = "Kon niet verbinden met " + ctl.url + " — draait " + (ctl.soort === "plc" ? "plc-bridge.js" : "ur5-bridge.js") + "?";
    log(ctl.naam + ": " + v.melding, "err"); herhaalAlles();
  };
  ws.onclose = () => {
    v.ws = null; v.toestand = "sim"; v.echteLijst = []; v.echt = {}; v.volgt = false;
    if(v.wacht){ v.wacht.reject(new Error("verbinding met de robot verbroken")); v.wacht = null; }
    log(ctl.naam + ": bridge verbroken — terug naar simulatie.", "warn"); herhaalAlles();
  };
  ws.onmessage = ev => {
    let msg; try{ msg = JSON.parse(ev.data); } catch{ return; }
    if(ctl.soort === "plc") plcBericht(ctl, msg); else urBericht(ctl, msg);
  };
}
function plcBericht(ctl, msg){
  const v = ctl.verb;
  if(msg.type === "signalen"){ v.echteLijst = msg.lijst || []; herhaalAlles(); }
  else if(msg.type === "status"){
    v.toestand = msg.plc === "verbonden" ? "verbonden" : "verbroken";
    if(v.toestand === "verbonden") log(ctl.naam + ": PLC verbonden.", "ok"); else log(ctl.naam + ": bridge verbonden, maar de PLC zelf is niet bereikbaar.", "warn");
    herhaalAlles();
  }
  else if(msg.type === "plcData"){
    const oud = v.toestand;
    if(msg.plcVerbonden === true || msg.verbonden === true) v.toestand = "verbonden";
    else if(msg.plcVerbonden === false) v.toestand = "verbroken";
    v.echt = msg.signalen || {};
    if(oud !== v.toestand) herhaalAlles();
  }
  else if(msg.type === "error"){ v.melding = foutUitleg(msg.message || ""); log(ctl.naam + ": " + v.melding, "err"); }
}
/* De twin volgt de echte robot: altijd in Fysiek; in Simulatie als "Twin volgt" aanstaat en er geen simulatieprogramma draait */
const volgStroomActief = ctl => !!ctl && ctlVerbonden(ctl) && (werk.modus === "fysiek" || (!!ctl.verb.volgt && !run.bezig));
function urBericht(ctl, msg){
  const v = ctl.verb;
  const rb = robotVanCtl(ctl);
  if(msg.type === "joints" && rb){
    v.jointsTijd = performance.now();
    if(volgStroomActief(ctl)) rb.rob.volgDoel = msg.q.map(r => r*R2D);       // de animatielus schuift er zacht naartoe
  }
  else if(msg.type === "status"){ v.robotStatus = msg.robot; log(ctl.naam + " — robot: <b>" + msg.robot + "</b>", msg.robot === "verbonden" ? "ok" : "warn"); herhaalAlles(); }
  else if(msg.type === "grijperstatus"){
    v.grijperMM = msg.breedteMM;
    if(typeof msg.open === "boolean" && rb && volgStroomActief(ctl) && !run.bezig){ activeer(rb); setGripper(msg.open); }
  }
  else if(msg.type === "grijperreset"){
    log(ctl.naam + " — grijper: " + msg.tekst, msg.ok === false ? "err" : msg.fase === "klaar" ? "ok" : "warn");
    if(msg.fase !== "bezig" || msg.ok === false) toast((msg.fase === "klaar" ? "✓ " : "⚠ ") + msg.tekst);
  }
  else if(msg.type === "io"){
    v.rtde = !!msg.rtdeVerbonden;
    const zet = (voor, arr) => (arr || []).forEach((w, i) => { v.echt[voor + i] = !!w; });
    zet("DI", msg.standaardIn); zet("CI", msg.extensieIn); zet("DO", msg.standaardUit); zet("CO", msg.extensieUit);
  }
  else if(msg.type === "asKlaar"){ if(typeof asKlaarOntvangen === "function") asKlaarOntvangen(msg.id); }
  else if(msg.type === "asPositie"){ if(typeof asEchtePositie === "function") asEchtePositie(ctl, msg.mm); }
  else if(msg.type === "error") log(ctl.naam + ": " + foutUitleg(msg.message), "err");
  else if(msg.type === "dashboard") log(ctl.naam + " — robot: <b>" + msg.antwoord + "</b>", /fout|fail|not|cannot/i.test(msg.antwoord) ? "warn" : "ok");
  else if(msg.type === "progvoortgang" && v.wacht){
    if(msg.status === "klaar"){ const w = v.wacht; v.wacht = null; w.resolve(); }
    else if(msg.status === "fout"){ const w = v.wacht; v.wacht = null; w.reject(new Error("robot: " + msg.fout)); }
  }
  else if(msg.type === "netcheck"){
    log("Netwerkcheck voor robot <b>" + msg.robotIP + "</b>:");
    msg.resultaten.forEach(x => log((x.ok ? "✔ " : "✘ ") + x.naam + (x.info ? " — " + x.info : ""), x.ok ? "ok" : "err"));
  }
}
/* de te starten bridge-commando's, op basis van wat in de twin is ingevuld */
function startCommandos(){
  const res = [];
  const urs = werk.objecten.filter(o => o.soort === "urctl");
  if(urs.length){
    const poort = u => +((u.url || "").match(/:(\d+)/) || [])[1] || 0;
    const ips = urs.map(u => u.ip || "<ip " + u.naam + ">");
    res.push({titel: "Robot-bridge (alle UR-controllers, poorten oplopend vanaf 9090)", cmd: "node ur5-bridge.js " + ips.join(" "),
      opm: urs.map(u => u.naam + " → " + (u.url || "?") + (poort(u) && poort(u) !== 9090 + urs.indexOf(u) ? "  (let op: de bridge gebruikt 9090 + volgnummer)" : "")).join("  ·  ")});
  }
  werk.objecten.filter(o => o.soort === "plc").forEach(p => {
    const poort = +((p.url || "").match(/:(\d+)/) || [])[1] || 9190;
    res.push({titel: "PLC-bridge voor " + p.naam, cmd: (poort !== 9190 ? "WS_POORT=" + poort + " " : "") + "node plc-bridge.js " + (p.ip || "<ip " + p.naam + ">"), opm: p.url || ""});
  });
  return res;
}

/* ------------------------------------------------------------
   Tabel met in-/uitgangen van een controller (of één extensie):
   bits in een matrix (rij = byte, kolom = bit), rest als rij.
   ------------------------------------------------------------ */
function bouwCtlTabel(container, ctl, alleenEigenaar){
  container.innerHTML = "";
  container._ctl = ctl; container._eigenaar = alleenEigenaar || null;
  const lijst = sigLijst(ctl).filter(s => !alleenEigenaar || s.eigenaar === alleenEigenaar);
  if(!lijst.length){ container.append(el("div", {class: "leeg-tekst"}, "Geen signalen.")); return; }
  const groepen = [];
  lijst.forEach(sig => {
    let g = groepen.find(x => x.naam === sig.groep);
    if(!g){ g = {naam: sig.groep, bits: [], rest: []}; groepen.push(g); }
    (sig.type === "bool" ? g.bits : g.rest).push(sig);
  });
  const echt = isEcht(ctl);
  groepen.forEach(g => {
    if(g.naam) container.append(el("div", {class: "plc-groep"}, g.naam));
    if(g.bits.length){
      const mx = el("div", {class: "plc-matrix"}, el("span"));
      for(let b = 0; b < 8; b++) mx.append(el("span", {class: "plc-mx-kop"}, b));
      [...new Set(g.bits.map(s => s.gebied + ":" + s.adres))].forEach(sl => {
        const rijBits = g.bits.filter(s => s.gebied + ":" + s.adres === sl);
        const eerste = rijBits[0];
        mx.append(el("span", {class: "plc-mx-rij"}, eerste.rijnaam || ((eerste.gebied === "ingang" ? "I" : "Q") + eerste.adres + ".x")));
        for(let b = 0; b < 8; b++){
          const sig = rijBits.find(s => s.bit === b);
          if(!sig){ mx.append(el("button", {class: "plc-cel leeg", disabled: true})); continue; }
          const gebr = sigGebruikers(sig.ref);
          const klik = sig.schrijfbaar || !echt;            // ingangen kun je alleen in de simulatie "indrukken"
          mx.append(el("button", {
            class: "plc-cel " + (sig.schrijfbaar ? "uit" : "in") + (klik ? " klik" : "") + (gebr.length ? " bezet" : ""),
            "data-ref": sig.ref,
            title: sig.naam + (gebr.length ? " — gebruikt door: " + gebr.join(", ") : " — vrij") + (sig.schrijfbaar ? "" : (echt ? " (alleen lezen)" : " (klik = simuleer ingang)")),
            disabled: !klik,
            onclick: () => { try{ sigIsBool(sig.ref); (sig.schrijfbaar ? sigZet : sigZetSim)(sig.ref, !sigLees(sig.ref)); } catch(e){ toast(e.message); } ververCtlTabel(container); },
          }, "0"));
        }
      });
      container.append(mx);
    }
    g.rest.forEach(sig => {
      const rij = el("div", {class: "plc-rij", "data-ref": sig.ref},
        el("span", {class: "naam"}, sig.naam), el("span", {class: "waarde", "data-w": "1"}, "–"));
      if(sig.schrijfbaar || !echt){
        const inv = el("input", {type: "number", step: "1"});
        rij.append(inv, el("button", {class: "btn klein", onclick: () => {
          if(inv.value === "") return;
          try{ (sig.schrijfbaar ? sigZet : sigZetSim)(sig.ref, +inv.value); } catch(e){ toast(e.message); }
          ververCtlTabel(container);
        }}, "Stuur"));
      }
      container.append(rij);
    });
  });
  ververCtlTabel(container);
}
function ververCtlTabel(container){
  const ctl = container._ctl; if(!ctl) return;
  container.querySelectorAll(".plc-cel[data-ref]").forEach(c => {
    const aan = sigLees(c.dataset.ref) === true;
    c.classList.toggle("aan", aan); c.textContent = aan ? "1" : "0";
  });
  container.querySelectorAll(".plc-rij[data-ref]").forEach(r => {
    const v = sigLees(r.dataset.ref);
    r.querySelector("[data-w]").textContent = v === undefined || v === null ? "–" : (typeof v === "number" && !Number.isInteger(v) ? v.toFixed(2) : String(v));
  });
}
