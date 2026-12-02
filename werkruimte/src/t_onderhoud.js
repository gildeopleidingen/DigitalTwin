/* ============================================================
   Onderhoud — datasheet-kaart per onderdeel + live metingen
   ------------------------------------------------------------
   Fase 1: elk component krijgt een datasheet-kaart (o.datasheet).
           Waarden komen er op twee manieren in: invullen, of een PDF
           uploaden. Uit een PDF komen alleen VOORSTELLEN; de maker
           bevestigt ze. Elke waarde heeft een status:
             bevestigd · voorstel · referentie · aanname
   Fase 2: een meetbron (bridge/meet-bridge.js) stuurt metingen
           (stroom, spanning, encoder, bandsnelheid). De twin legt
           die naast de datasheet.
   De gezondheidsscore zelf (fase 3) komt hierna.
   o.datasheet wordt vanzelf mee opgeslagen (serialiseer neemt alle
   eigenschappen mee).
   ============================================================ */

const DS_STATUS = {
  bevestigd: {tekst: "bevestigd", kleur: "#3ECF8E"},
  voorstel:  {tekst: "voorstel",  kleur: "#F5A623"},
  referentie:{tekst: "referentie",kleur: "#5AB8D4"},
  aanname:   {tekst: "aanname",   kleur: "#B28CFF"},
};
const DS_MAX_PDF = 3 * 1024 * 1024;   // grotere PDF's bewaren we niet mee (alleen de naam), zodat het opslaan niet vol loopt

/* Velden per sjabloon. zoek = patronen voor het uitlezen van een PDF (NL / EN / DE); groep 1 is de waarde.
   paar = één patroon dat twee velden vult (bijv. temperatuurbereik). */
const DS_VELDEN = {
  motor: [
    {k: "type", label: "Typenummer", tekst: true, zoek: [
      /(?:typenbezeichnung|typenummer|typ(?:e)?\s*(?:no|nr|number|designation|code)?|artikel(?:nummer)?|article\s*(?:no|number|nr)?|product\s*(?:no|number|code)|art\.?\s*-?\s*(?:nr|no)\.?|bestell(?:nummer|nr\.?|code)?|order\s*(?:no|number|code)|part\s*(?:no|number)|item\s*(?:no|number)|model(?:l)?|ident\.?\s*-?\s*(?:nr|no)\.?)[.:#=\s]*([A-Z0-9][\w\-\/\.]{2,}(?:\s[\w\-\/\.]*\d[\w\-\/\.]*){0,2})/i,
      /\b(\d{2,4}\.\d{3,5}\.\w{2,4}\.\d{2})\b/]},
    {k: "spanning", label: "Nominale spanning", eenh: "V", zoek: [
      /(?:nenn|nominal|rated|nominale|bedrijfs|betriebs|operating)\w*[\s\-]*(?:spannung|voltage|spanning)[^\d]{0,40}(\d+(?:[.,]\d+)?)\s*(?:V\b|volt|VDC)/i,
      /(\d+(?:[.,]\d+)?)\s*V\s*(?:DC|=|gleichstrom)/i]},
    {k: "stroom_nom", label: "Nominale stroom", eenh: "A", zoek: [
      /(?:nenn|nominal|rated|nominale|dauer|continuous)\w*[\s\-]*(?:strom|current|stroom)[^\d]{0,40}(\d+(?:[.,]\d+)?)\s*A\b/i]},
    {k: "stroom_max", label: "Max. stroom / aanloopstroom", eenh: "A", zoek: [
      /(?:blockier|stall|locked|max(?:imum|imal|imale)?|spitzen|peak|aanloop|anlauf|start)\w*[\s\-]*(?:strom|current|stroom)[^\d]{0,40}(\d+(?:[.,]\d+)?)\s*A\b/i]},
    {k: "toerental", label: "Nominaal toerental (uitgaande as)", eenh: "rpm", zoek: [
      /(?:drehzahl|speed|toerental|rpm)[^\d]{0,40}(\d+(?:[.,]\d+)?)\s*(?:U\/min|rpm|min-1|min⁻¹|1\/min)/i,
      /(\d+(?:[.,]\d+)?)\s*(?:U\/min|rpm|min-1|min⁻¹|1\/min)/i]},
    {k: "overbrenging", label: "Overbrenging", eenh: ": 1", zoek: [
      /(?:untersetzung|übersetzung|gear\s*ratio|reduction|overbrenging|ratio)[^\d]{0,30}(\d+(?:[.,]\d+)?)\s*(?::|zu|to)\s*1\b/i,
      /\bi\s*=\s*(\d+(?:[.,]\d+)?)/i]},
    {k: "koppel", label: "Nominaal koppel", eenh: "Nm", zoek: [
      /(?:drehmoment|torque|koppel)[^\d]{0,40}(\d+(?:[.,]\d+)?)\s*Nm/i,
      /(\d+(?:[.,]\d+)?)\s*Nm\b/i]},
    {k: "pulsen", label: "Encoder: pulsen per omwenteling (motoras)", eenh: "p/omw", zoek: [
      /(\d+)\s*(?:impulse|pulses|pulsen|puls|ppr|imp)\w*\s*(?:\/|per|pro)?\s*(?:umdrehung|revolution|omwenteling|rev|U)?/i]},
    {k: "levensduur", label: "Levensduur", eenh: "uur", zoek: [
      /(?:lebensdauer|life(?:time)?|service\s*life|levensduur)[^\d]{0,40}(\d[\d.,]*)\s*(?:h\b|std|stunden|hours|uur|uren)/i]},
    {paar: ["temp_min", "temp_max"], label: "Temperatuurbereik", eenh: "°C", zoek: [
      /(-?\d+)\s*(?:°\s*C)?\s*(?:\.\.\.|…|bis|to|tot|–|-)\s*\+?(\d+)\s*°\s*C/i]},
    {k: "temp_min", label: "Temperatuur min.", eenh: "°C", verberg: true},
    {k: "temp_max", label: "Temperatuur max.", eenh: "°C", verberg: true},
  ],
  sensor: [
    {k: "type", label: "Typenummer", tekst: true, zoek: [
      /(?:typenbezeichnung|typenummer|typ(?:e)?\s*(?:no|nr|number|designation|code)?|artikel(?:nummer)?|article\s*(?:no|number|nr)?|product\s*(?:no|number|code)|art\.?\s*-?\s*(?:nr|no)\.?|bestell(?:nummer|nr\.?|code)?|order\s*(?:no|number|code)|part\s*(?:no|number)|item\s*(?:no|number)|model(?:l)?|ident\.?\s*-?\s*(?:nr|no)\.?)[.:#=\s]*([A-Z0-9][\w\-\/\.]{2,}(?:\s[\w\-\/\.]*\d[\w\-\/\.]*){0,2})/i,
      /\b(\d{2,4}\.\d{3,5}\.\w{2,4}\.\d{2})\b/]},
    {k: "spanning", label: "Voedingsspanning", eenh: "V", zoek: [
      /(?:betriebs|operating|supply|voedings|nenn|rated)\w*[\s\-]*(?:spannung|voltage|spanning)[^\d]{0,40}(\d+(?:[.,]\d+)?)\s*(?:V\b|VDC)/i]},
    {k: "stroom_nom", label: "Stroomopname", eenh: "mA", zoek: [
      /(?:stromaufnahme|current\s*consumption|stroomopname|no-load\s*current|leerlaufstrom)[^\d]{0,40}(\d+(?:[.,]\d+)?)\s*mA/i]},
    {k: "bereik", label: "Schakelafstand / bereik", eenh: "mm", zoek: [
      /(?:schaltabstand|sensing\s*(?:range|distance)|nominal\s*(?:sensing\s*)?(?:range|distance)|schakelafstand|bereik)[^\d]{0,40}(\d+(?:[.,]\d+)?)\s*mm/i]},
    {k: "frequentie", label: "Schakelfrequentie", eenh: "Hz", zoek: [
      /(?:schaltfrequenz|switching\s*frequency|schakelfrequentie)[^\d]{0,40}(\d+(?:[.,]\d+)?)\s*(?:Hz|kHz)/i]},
    {k: "levensduur", label: "Levensduur", eenh: "uur", zoek: [
      /(?:lebensdauer|life(?:time)?|service\s*life|levensduur|MTTF)[^\d]{0,40}(\d[\d.,]*)\s*(?:h\b|std|stunden|hours|uur|uren)/i]},
    {paar: ["temp_min", "temp_max"], label: "Temperatuurbereik", eenh: "°C", zoek: [
      /(-?\d+)\s*(?:°\s*C)?\s*(?:\.\.\.|…|bis|to|tot|–|-)\s*\+?(\d+)\s*°\s*C/i]},
    {k: "temp_min", label: "Temperatuur min.", eenh: "°C", verberg: true},
    {k: "temp_max", label: "Temperatuur max.", eenh: "°C", verberg: true},
  ],
  band: [
    {k: "type", label: "Typenummer", tekst: true, zoek: [
      /(?:typenbezeichnung|typenummer|typ(?:e)?\s*(?:no|nr|number|designation|code)?|artikel(?:nummer)?|article\s*(?:no|number|nr)?|product\s*(?:no|number|code)|art\.?\s*-?\s*(?:nr|no)\.?|bestell(?:nummer|nr\.?|code)?|order\s*(?:no|number|code)|part\s*(?:no|number)|item\s*(?:no|number)|model(?:l)?|ident\.?\s*-?\s*(?:nr|no)\.?)[.:#=\s]*([A-Z0-9][\w\-\/\.]{2,}(?:\s[\w\-\/\.]*\d[\w\-\/\.]*){0,2})/i,
      /\b(\d{2,4}\.\d{3,5}\.\w{2,4}\.\d{2})\b/]},
    {k: "snelheid_nom", label: "Nominale bandsnelheid", eenh: "cm/s"},
    {k: "rolomtrek", label: "Omtrek aandrijfrol", eenh: "mm"},
    {k: "max_last", label: "Max. belasting", eenh: "kg", zoek: [
      /(?:max(?:imum|imal|imale)?\s*(?:last|load|belasting|tragkraft)|tragfähigkeit|load\s*capacity)[^\d]{0,40}(\d+(?:[.,]\d+)?)\s*kg/i]},
    {k: "levensduur", label: "Levensduur", eenh: "uur", zoek: [
      /(?:lebensdauer|life(?:time)?|service\s*life|levensduur)[^\d]{0,40}(\d[\d.,]*)\s*(?:h\b|std|stunden|hours|uur|uren)/i]},
  ],
  cilinder: [
    {k: "type", label: "Typenummer", tekst: true, zoek: [
      /(?:typenbezeichnung|typenummer|typ(?:e)?\s*(?:no|nr|number|designation|code)?|artikel(?:nummer)?|article\s*(?:no|number|nr)?|product\s*(?:no|number|code)|art\.?\s*-?\s*(?:nr|no)\.?|bestell(?:nummer|nr\.?|code)?|order\s*(?:no|number|code)|part\s*(?:no|number)|item\s*(?:no|number)|model(?:l)?|ident\.?\s*-?\s*(?:nr|no)\.?)[.:#=\s]*([A-Z0-9][\w\-\/\.]{2,}(?:\s[\w\-\/\.]*\d[\w\-\/\.]*){0,2})/i,
      /\b(\d{2,4}\.\d{3,5}\.\w{2,4}\.\d{2})\b/]},
    {k: "druk_nom", label: "Werkdruk", eenh: "bar", zoek: [
      /(?:betriebsdruck|operating\s*pressure|werkdruk|nenndruck)[^\d]{0,40}(\d+(?:[.,]\d+)?)\s*bar/i]},
    {k: "slag", label: "Slag", eenh: "mm", zoek: [
      /(?:hub|stroke|slag)[^\d]{0,40}(\d+(?:[.,]\d+)?)\s*mm/i]},
    {k: "levensduur", label: "Levensduur", eenh: "cycli", zoek: [
      /(?:lebensdauer|life(?:time)?|service\s*life|levensduur)[^\d]{0,40}(\d[\d.,]*)\s*(?:Mio|million|cycl|Zyklen|cycles)/i]},
  ],
  algemeen: [
    {k: "type", label: "Typenummer", tekst: true, zoek: [
      /(?:typenbezeichnung|typenummer|typ(?:e)?\s*(?:no|nr|number|designation|code)?|artikel(?:nummer)?|article\s*(?:no|number|nr)?|product\s*(?:no|number|code)|art\.?\s*-?\s*(?:nr|no)\.?|bestell(?:nummer|nr\.?|code)?|order\s*(?:no|number|code)|part\s*(?:no|number)|item\s*(?:no|number)|model(?:l)?|ident\.?\s*-?\s*(?:nr|no)\.?)[.:#=\s]*([A-Z0-9][\w\-\/\.]{2,}(?:\s[\w\-\/\.]*\d[\w\-\/\.]*){0,2})/i,
      /\b(\d{2,4}\.\d{3,5}\.\w{2,4}\.\d{2})\b/]},
    {k: "spanning", label: "Nominale spanning", eenh: "V", zoek: [
      /(?:nenn|nominal|rated|nominale|betriebs|operating)\w*[\s\-]*(?:spannung|voltage|spanning)[^\d]{0,40}(\d+(?:[.,]\d+)?)\s*(?:V\b|VDC)/i]},
    {k: "stroom_nom", label: "Nominale stroom", eenh: "A", zoek: [
      /(?:nenn|nominal|rated|nominale)\w*[\s\-]*(?:strom|current|stroom)[^\d]{0,40}(\d+(?:[.,]\d+)?)\s*A\b/i]},
    {k: "levensduur", label: "Levensduur", eenh: "uur", zoek: [
      /(?:lebensdauer|life(?:time)?|service\s*life|levensduur)[^\d]{0,40}(\d[\d.,]*)\s*(?:h\b|std|stunden|hours|uur|uren)/i]},
    {paar: ["temp_min", "temp_max"], label: "Temperatuurbereik", eenh: "°C", zoek: [
      /(-?\d+)\s*(?:°\s*C)?\s*(?:\.\.\.|…|bis|to|tot|–|-)\s*\+?(\d+)\s*°\s*C/i]},
    {k: "temp_min", label: "Temperatuur min.", eenh: "°C", verberg: true},
    {k: "temp_max", label: "Temperatuur max.", eenh: "°C", verberg: true},
  ],
};
const DS_SJABLOON_NAAM = {motor: "Motor", sensor: "Sensor", band: "Loopband", cilinder: "Cilinder", algemeen: "Algemeen onderdeel"};
const dsSjabloonVoor = o => o.soort === "motor" ? "motor" : o.soort === "sensor" ? "sensor" : o.soort === "loopband" ? "band" : o.soort === "cilinder" ? "cilinder" : "algemeen";
const dsMetDatasheet = o => !!o && ["motor", "sensor", "loopband", "cilinder", "lamp", "slede"].includes(o.soort);

function dsKaart(o){
  if(!o.datasheet) o.datasheet = {sjabloon: dsSjabloonVoor(o), velden: {}, bron: "", pdfNaam: "", pdfB64: ""};
  if(!o.datasheet.velden) o.datasheet.velden = {};
  return o.datasheet;
}
const dsVeldenVan = sj => (DS_VELDEN[sj] || DS_VELDEN.algemeen).filter(v => v.k);
const dsWaarde = (o, k) => { const v = o.datasheet && o.datasheet.velden[k]; return v && v.w !== "" && v.w !== undefined && v.w !== null ? v.w : null; };
const dsGetal = (o, k) => { const w = dsWaarde(o, k); const n = typeof w === "number" ? w : parseFloat(String(w).replace(",", ".")); return isFinite(n) ? n : null; };

/* ---------- getal uit tekst ('10.000' = 10000, '2,5' = 2.5) ---------- */
function dsParseGetal(s){
  s = String(s).trim();
  if(/^\d{1,3}([.,]\d{3})+$/.test(s)) return parseFloat(s.replace(/[.,]/g, ""));
  const n = parseFloat(s.replace(",", "."));
  return isFinite(n) ? n : null;
}

/* ---------- voorstellen uit de tekst van een PDF ----------
   paginas = array met de tekst per pagina. Geeft voor elk veld hooguit één voorstel,
   met de plek (pagina + stukje tekst) erbij, zodat de maker kan controleren. */
function dsZoekVoorstellen(paginas, sjabloon, bestandsnaam){
  const velden = DS_VELDEN[sjabloon] || DS_VELDEN.algemeen;
  const uit = {};
  const snip = (t, m) => {
    const a = Math.max(0, m.index - 30), b = Math.min(t.length, m.index + m[0].length + 30);
    return (a > 0 ? "…" : "") + t.slice(a, b).replace(/\s+/g, " ").trim() + (b < t.length ? "…" : "");
  };
  for(const v of velden){
    if(!v.zoek) continue;
    let gevonden = false;
    for(const re of v.zoek){
      for(let p = 0; p < paginas.length && !gevonden; p++){
        const t = paginas[p].replace(/[ \t]+/g, " ");
        const m = re.exec(t);
        if(!m) continue;
        if(v.paar){
          const a = dsParseGetal(m[1]), b = dsParseGetal(m[2]);
          if(a === null || b === null) continue;
          uit[v.paar[0]] = {w: a, status: "voorstel", noot: "p." + (p + 1) + ": " + snip(t, m)};
          uit[v.paar[1]] = {w: b, status: "voorstel", noot: "p." + (p + 1) + ": " + snip(t, m)};
        } else {
          let w;
          if(v.tekst){
            w = m[1].trim().replace(/\s{2,}.*/, "");
            if(!/\d/.test(w) || w.length < 4) continue;
          } else {
            w = dsParseGetal(m[1]);
            if(w === null) continue;
          }
          if(/kHz/i.test(m[0]) && v.eenh === "Hz") w *= 1000;
          if(v.eenh === "cycli" && /Mio|million/i.test(m[0])) w *= 1e6;
          uit[v.k] = {w, status: "voorstel", noot: "p." + (p + 1) + ": " + snip(t, m)};
        }
        gevonden = true;
      }
      if(gevonden) break;
    }
  }
  if(!uit.type && bestandsnaam){
    const stam = String(bestandsnaam).replace(/\.pdf$/i, "").replace(/[_]+/g, " ").trim();
    if(stam) uit.type = {w: stam, status: "voorstel", noot: "bestandsnaam van de PDF; geen typenummer in de tekst gevonden"};
  }
  return uit;
}

/* ---------- PDF lezen (pdf.js, pas geladen als je een PDF uploadt) ----------
   Eerst naast dit bestand (pdf.min.js + pdf.worker.min.js, werkt offline), anders van het internet. */
let dsPdfJsBelofte = null;
function dsLaadScript(src){
  return new Promise((ok, fout) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => fout(new Error("laden mislukt: " + src)); document.head.append(s); });
}
function dsLaadPdfJs(){
  if(window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if(dsPdfJsBelofte) return dsPdfJsBelofte;
  const bronnen = [["pdf.min.js", "pdf.worker.min.js"],
    ["https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js", "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"]];
  dsPdfJsBelofte = (async () => {
    for(const [lib, worker] of bronnen){
      try{
        await dsLaadScript(lib);
        await dsLaadScript(worker);              // de werker als gewoon script: dan draait hij in de pagina zelf en werkt het ook vanaf een lokaal bestand
        if(window.pdfjsLib){ window.pdfjsLib.GlobalWorkerOptions.workerSrc = worker; return window.pdfjsLib; }
      } catch(e){ /* volgende bron */ }
    }
    dsPdfJsBelofte = null;
    throw new Error("De PDF-lezer kon niet geladen worden (geen internet en pdf.min.js staat niet naast dit bestand). Vul de waarden handmatig in.");
  })();
  return dsPdfJsBelofte;
}
async function dsLeesPdf(buffer){
  const lib = await dsLaadPdfJs();
  const doc = await lib.getDocument({data: new Uint8Array(buffer.slice(0))}).promise;
  const paginas = [];
  for(let i = 1; i <= Math.min(doc.numPages, 60); i++){
    const pg = await doc.getPage(i);
    const tc = await pg.getTextContent();
    let regel = "", laatsteY = null;
    for(const it of tc.items){
      const y = it.transform ? Math.round(it.transform[5]) : null;
      if(laatsteY !== null && y !== null && Math.abs(y - laatsteY) > 2) regel += "\n";
      regel += it.str + " ";
      if(y !== null) laatsteY = y;
    }
    paginas.push(regel);
  }
  return paginas;
}
function dsBufferNaarB64(buf){
  let s = ""; const b = new Uint8Array(buf), n = 0x8000;
  for(let i = 0; i < b.length; i += n) s += String.fromCharCode.apply(null, b.subarray(i, i + n));
  return btoa(s);
}

/* ---------- voorbeeldkaart: de motor van de testopstelling ---------- */
function dsVoorbeeldDoga(o){
  const d = dsKaart(o); d.sjabloon = "motor";
  const z = (k, w, status, noot) => { d.velden[k] = {w, status, noot}; };
  z("type", "DOGA 111.9172.3B.00 / 3064 (serie 810732)", "bevestigd", "label op de motor");
  z("spanning", 24, "voorstel", "verkoperspagina van exact dit type; de voeding is ook 24 V");
  z("stroom_nom", 2.5, "voorstel", "verkoper: 2,5 A (nominaal of maximaal staat er niet bij)");
  z("toerental", 40, "voorstel", "verkoper: 40 rpm");
  z("overbrenging", 62, "referentie", "62:1 bij het verwante type 111.9172.30.00; voor dit type nog niet bevestigd");
  z("koppel", 5, "voorstel", "verkoper: 5 Nm");
  z("pulsen", 16, "voorstel", "verkoper: Hall-encoder, 2 kanalen (90°), 16 pulsen per omwenteling van de motoras, open collector");
  z("levensduur", 2000, "aanname", "borstelmotoren halen globaal 1.000–3.000 uur; midden genomen");
  d.bron = "https://static.rapidonline.com/pdf/560993t_v1.pdf (verwant type 111.9172.30.00)";
}

/* ---------- UI: datasheet-kaart in het tabblad Eigenschappen ---------- */
function dsVeldRij(o, v, opnieuw){
  const d = dsKaart(o);
  const rec = d.velden[v.k] || (d.velden[v.k] = {w: "", status: "bevestigd", noot: ""});
  const inp = el("input", {type: v.tekst ? "text" : "number", step: "any", value: rec.w === null || rec.w === undefined ? "" : rec.w, style: "flex:1;min-width:0",
    placeholder: v.tekst ? "bijv. typenummer" : "—",
    onchange: e => {
      const t = e.target.value.trim();
      rec.w = t === "" ? "" : (v.tekst ? t : dsParseGetal(t));
      if(rec.w === null) rec.w = "";
      if(rec.w !== "" && (rec.status === "voorstel" || !rec.status)) rec.status = "bevestigd";
      rec.noot = rec.noot && rec.status !== "bevestigd" ? rec.noot : (rec.status === "bevestigd" ? "" : rec.noot);
      bewaarAuto(); opnieuw();
    }});
  const st = DS_STATUS[rec.status] || DS_STATUS.bevestigd;
  const sel = el("select", {style: "width:auto;color:" + st.kleur, title: "Status van deze waarde",
    onchange: e => { rec.status = e.target.value; bewaarAuto(); opnieuw(); }},
    ...Object.entries(DS_STATUS).map(([k, s]) => el("option", {value: k, selected: k === rec.status}, s.tekst)));
  const knoppen = rec.status === "voorstel" && rec.w !== "" ? [
    el("button", {class: "mini", title: "Waarde bevestigen", onclick: () => { rec.status = "bevestigd"; rec.noot = ""; bewaarAuto(); opnieuw(); }}, "✓"),
    el("button", {class: "mini", title: "Voorstel verwijderen", onclick: () => { rec.w = ""; rec.noot = ""; rec.status = "bevestigd"; bewaarAuto(); opnieuw(); }}, "✕")] : [];
  const regel = rij(v.label, inp, el("span", {class: "eenheid"}, v.eenh || ""), sel, ...knoppen);
  if(rec.noot) return el("div", {}, regel, el("div", {class: "notitie ds-noot", title: rec.noot}, "↳ " + rec.noot));
  return regel;
}
function datasheetBlok(o){
  const d = dsKaart(o);
  const opnieuw = () => herhaalAlles(true);
  const sj = d.sjabloon || dsSjabloonVoor(o);
  const velden = DS_VELDEN[sj] || DS_VELDEN.algemeen;
  const sjSel = el("select", {onchange: e => { d.sjabloon = e.target.value; bewaarAuto(); opnieuw(); }},
    ...Object.entries(DS_SJABLOON_NAAM).map(([k, n]) => el("option", {value: k, selected: k === sj}, n)));
  const zichtbaar = dsVeldenVan(sj);
  const gevuld = zichtbaar.filter(v => dsWaarde(o, v.k) !== null);
  const bevestigd = gevuld.filter(v => (d.velden[v.k].status || "bevestigd") === "bevestigd").length;
  const voorstellen = gevuld.filter(v => d.velden[v.k].status === "voorstel").length;
  const samenvatting = el("div", {class: "notitie", style: "margin-bottom:8px"},
    el("b", {}, bevestigd + " van " + zichtbaar.length), " waarden bevestigd" + (voorstellen ? " · " + voorstellen + " voorstel" + (voorstellen === 1 ? "" : "len") + " wachten op jouw controle" : "") + ".");
  const status = el("div", {class: "notitie", id: "dsUploadStatus"});
  const bestand = el("input", {type: "file", accept: "application/pdf,.pdf", style: "display:none", onchange: async e => {
    const f = e.target.files && e.target.files[0]; if(!f) return;
    status.textContent = "PDF lezen…";
    try{
      const buf = await f.arrayBuffer();
      const paginas = await dsLeesPdf(buf);
      const tekst = paginas.join("").trim();
      if(!tekst){ status.textContent = "Geen tekst in deze PDF gevonden (gescand?). Vul de waarden handmatig in."; return; }
      const voorstel = dsZoekVoorstellen(paginas, sj, f.name);
      let n = 0;
      for(const [k, rec] of Object.entries(voorstel)){
        const bestaand = d.velden[k];
        if(bestaand && bestaand.w !== "" && bestaand.status === "bevestigd") continue;     // een bevestigde waarde overschrijven we niet
        d.velden[k] = rec; n++;
      }
      d.pdfNaam = f.name;
      d.pdfB64 = buf.byteLength <= DS_MAX_PDF ? dsBufferNaarB64(buf) : "";
      bewaarAuto();
      toast(n ? n + " voorstel" + (n === 1 ? "" : "len") + " uit de PDF gehaald. Controleer ze en bevestig met ✓." : "Geen waarden herkend in deze PDF. Vul ze handmatig in.");
      if(!d.pdfB64) toast("De PDF is groter dan " + Math.round(DS_MAX_PDF/1024) + " kB en wordt niet mee opgeslagen. Bewaar het bestand zelf naast de werkruimte.");
      opnieuw();
    } catch(err){ status.textContent = "✗ " + err.message; }
  }});
  const rigIn = el("input", {type: "file", accept: ".json,application/json", style: "display:none", onchange: async e => {
    const f = e.target.files && e.target.files[0]; if(!f) return;
    try{
      const j = JSON.parse(await f.text());
      const ds = j.datasheet || (Array.isArray(j.componenten) && (j.componenten.find(c => c.datasheet) || {}).datasheet);
      if(!ds || !ds.velden) throw new Error("geen datasheet in dit bestand. Vul hem eerst in de componentbouwer in.");
      o.datasheet = ds; bewaarAuto(); toast("Datasheet geladen uit de componentbouwer."); opnieuw();
    } catch(err){ status.textContent = "✗ " + err.message; }
    e.target.value = "";
  }});
  const kopieKnop = d.pdfB64 ? el("button", {class: "mini", onclick: () => {
    const bin = atob(d.pdfB64), b = new Uint8Array(bin.length); for(let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([b], {type: "application/pdf"})); window.open(url, "_blank"); setTimeout(() => URL.revokeObjectURL(url), 60000);
  }}, "Open PDF") : null;
  const b = blok("Datasheet",
    rij("Soort kaart", sjSel),
    samenvatting,
    ...velden.filter(v => v.k && !v.verberg).map(v => dsVeldRij(o, v, opnieuw)),
    sj === "motor" || sj === "sensor" || sj === "algemeen" ? dsTempRij(o, opnieuw) : null,
    rij("Bron (link)", el("input", {type: "text", value: d.bron || "", placeholder: "link naar de datasheet", style: "flex:1", spellcheck: "false", onchange: e => { d.bron = e.target.value.trim(); bewaarAuto(); }})),
    rij("", el("button", {onclick: () => bestand.click()}, "PDF uploaden…"), kopieKnop, d.pdfNaam ? el("span", {class: "notitie"}, d.pdfNaam + (d.pdfB64 ? "" : " (niet mee opgeslagen)")) : null),
    bestand, status,
    rij("", el("button", {class: "mini", title: "Leest de datasheet uit een rig- of sessiebestand van de componentbouwer", onclick: () => rigIn.click()}, "Laden uit bouwer (.json)"), rigIn),
    o.soort === "motor" ? rij("", el("button", {class: "mini", title: "Vult de kaart in met de gegevens van de motor uit de testopstelling", onclick: () => { dsVoorbeeldDoga(o); bewaarAuto(); opnieuw(); }}, "Voorbeeld: DOGA-motor testopstelling")) : null,
    el("div", {class: "notitie"}, "Uit een PDF komen alleen ", el("b", {}, "voorstellen"), ". Jij controleert ze met ✓ of past ze aan. ",
      el("b", {}, "Referentie"), " = waarde van een verwant type, ", el("b", {}, "aanname"), " = een schatting. Alleen bevestigde waarden tellen volledig mee in de gezondheid."));
  return b;
}
function dsTempRij(o, opnieuw){
  const d = dsKaart(o);
  const mk = k => { const r = d.velden[k] || (d.velden[k] = {w: "", status: "bevestigd", noot: ""}); return el("input", {type: "number", step: "any", style: "width:70px", value: r.w, onchange: e => { const n = dsParseGetal(e.target.value); r.w = n === null ? "" : n; if(r.w !== "") { r.status = "bevestigd"; r.noot = ""; } bewaarAuto(); opnieuw(); }}); };
  const st = d.velden.temp_min && d.velden.temp_min.status !== "bevestigd" && d.velden.temp_min.w !== "" ? DS_STATUS[d.velden.temp_min.status] : null;
  return rij("Temperatuurbereik", mk("temp_min"), el("span", {class: "eenheid"}, "tot"), mk("temp_max"), el("span", {class: "eenheid"}, "°C"),
    st ? el("span", {style: "color:" + st.kleur, class: "notitie"}, st.tekst) : null);
}

/* ============================================================
   Metingen (fase 2)
   ============================================================ */
const meet = {url: "ws://localhost:9100", ws: null, status: "uit", kanalen: {}, bron: "", scenario: "", scenarios: [], laatste: 0};
try{ meet.url = localStorage.getItem("robolab_meetbron") || meet.url; } catch(e){}

function meetVerbind(){
  if(meet.ws){ try{ meet.ws.close(); }catch(e){} meet.ws = null; }
  let ws;
  try{ ws = new WebSocket(meet.url); } catch(err){ toast("Ongeldig adres: " + err.message); return; }
  meet.ws = ws; meet.status = "bezig";
  ws.onopen = () => { meet.status = "verbonden"; log("Meetbron verbonden: " + meet.url, "ok"); herhaalAlles(true); };
  ws.onclose = () => { if(meet.ws === ws){ meet.status = "uit"; meet.ws = null; herhaalAlles(); } };
  ws.onerror = () => { if(meet.ws === ws) meet.status = "fout"; };
  ws.onmessage = ev => {
    let m; try{ m = JSON.parse(ev.data); } catch(e){ return; }
    if(m.type === "hallo"){ meet.bron = m.bron || ""; meet.scenario = m.scenario || ""; meet.scenarios = m.scenarios || []; herhaalAlles(); }
    else if(m.type === "scenario"){ meet.scenario = m.naam || ""; }
    else if(m.type === "metingen" && m.kanalen){
      const nu = performance.now();
      for(const [k, v] of Object.entries(m.kanalen)) meet.kanalen[k] = {w: v.w, eenh: v.e || "", t: nu, echt: !!v.echt};
      meet.laatste = nu;
    }
  };
}
function meetStop(){ if(meet.ws){ try{ meet.ws.close(); }catch(e){} } meet.ws = null; meet.status = "uit"; }
const meetVers = k => { const r = meet.kanalen[k]; return r && performance.now() - r.t < 3000 ? r : null; };
function meetStuur(obj){ if(meet.ws && meet.ws.readyState === 1) meet.ws.send(JSON.stringify(obj)); }

/* Meetkanalen per onderdeel: o.meet = {stroom, spanning, encoder, snelheid} → naam van het kanaal */
const MEET_GROOTHEDEN = {
  motor: [["stroom", "Stroom (A)"], ["spanning", "Spanning (V)"], ["encoder", "Encoder (puls/s)"]],
  band: [["snelheid", "Bandsnelheid (cm/s)"]],
};
function meetKanaalDefault(o, g){
  const voorvoegsel = o.soort === "motor" ? "motor." : o.soort === "loopband" ? "band." : null;
  if(!voorvoegsel) return "";
  const k = voorvoegsel + g;
  return k in meet.kanalen ? k : "";
}
const meetKanaal = (o, g) => (o.meet && o.meet[g]) || meetKanaalDefault(o, g);

/* Beoordeling van één meting t.o.v. de datasheet. Geeft {oordeel: ok|let op|fout|geen, tekst} */
function meetOordeel(g, live, o){
  const tol = (w, ref, lo, hi) => ref ? (w >= ref*lo && w <= ref*hi) : null;
  if(g === "stroom"){
    const nom = dsGetal(o, "stroom_nom"), mx = dsGetal(o, "stroom_max");
    if(nom === null) return {oordeel: "geen", tekst: "geen nominale stroom in de datasheet"};
    const grens = mx !== null ? mx : nom*1.4;
    if(live > grens) return {oordeel: "fout", tekst: "boven het maximum (" + rond(grens, 2) + " A)"};
    if(live > nom*1.2) return {oordeel: "let op", tekst: "meer dan 120% van nominaal"};
    return {oordeel: "ok", tekst: Math.round(live/nom*100) + "% van nominaal"};
  }
  if(g === "spanning"){
    const nom = dsGetal(o, "spanning");
    if(nom === null) return {oordeel: "geen", tekst: "geen nominale spanning in de datasheet"};
    const t = tol(live, nom, 0.9, 1.1);
    return t ? {oordeel: "ok", tekst: "binnen ±10%"} : {oordeel: live < nom*0.75 || live > nom*1.25 ? "fout" : "let op", tekst: Math.round(live/nom*100) + "% van nominaal"};
  }
  if(g === "toerental"){
    const nom = dsGetal(o, "toerental");
    if(nom === null) return {oordeel: "geen", tekst: "geen nominaal toerental in de datasheet"};
    if(live < nom*0.05) return {oordeel: "fout", tekst: "staat stil"};
    const t = tol(live, nom, 0.85, 1.15);
    return t ? {oordeel: "ok", tekst: "binnen ±15% van nominaal"} : {oordeel: "let op", tekst: Math.round(live/nom*100) + "% van nominaal"};
  }
  if(g === "snelheid"){
    const nom = dsGetal(o, "snelheid_nom");
    if(nom === null) return {oordeel: "geen", tekst: "geen nominale snelheid ingevuld"};
    if(live < nom*0.05) return {oordeel: "fout", tekst: "band staat stil"};
    const t = tol(live, nom, 0.85, 1.15);
    return t ? {oordeel: "ok", tekst: "binnen ±15% van nominaal"} : {oordeel: "let op", tekst: Math.round(live/nom*100) + "% van nominaal"};
  }
  return {oordeel: "geen", tekst: ""};
}
const MEET_KLEUR = {ok: "#3ECF8E", "let op": "#F5A623", fout: "#FF5C5C", geen: "#8B95A5"};

/* Afgeleide waarde: toerental van de uitgaande as uit de encoder (puls/s) */
function meetAsToerental(o, encoderHz){
  const ppr = dsGetal(o, "pulsen"), i = dsGetal(o, "overbrenging");
  if(!ppr || !i) return null;
  return encoderHz*60/ppr/i;
}

let meetLiveVelden = [];    // {cel, lees} — de waarden worden elke 300 ms ververst zonder het paneel opnieuw te bouwen
function liveBlok(o){
  if(!(o.soort === "motor" || o.soort === "loopband")) return null;
  const gr = MEET_GROOTHEDEN[o.soort === "motor" ? "motor" : "band"];
  if(!o.meet) o.meet = {};
  const opties = Object.keys(meet.kanalen).sort();
  const rijen = [];
  gr.forEach(([g, label]) => {
    const sel = el("select", {style: "flex:1;min-width:0", onchange: e => { o.meet[g] = e.target.value; bewaarAuto(); herhaalAlles(true); }},
      el("option", {value: ""}, "— kanaal kiezen —"),
      ...opties.map(k => el("option", {value: k, selected: k === meetKanaal(o, g)}, k)));
    const waarde = el("span", {class: "ds-live"}, "—");
    rijen.push(rij(label, sel));
    rijen.push(el("div", {class: "ds-meetrij"}, waarde));
    meetLiveVelden.push({cel: waarde, lees: () => {
      const kn = meetKanaal(o, g), r = kn ? meetVers(kn) : null;
      if(!kn) return {t: "geen kanaal gekozen", c: MEET_KLEUR.geen};
      if(!r) return {t: "geen verse meting", c: MEET_KLEUR.geen};
      let tekst = rond(r.w, 2) + " " + r.eenh, oordeel = null;
      if(g === "stroom") oordeel = meetOordeel("stroom", r.w, o);
      else if(g === "spanning") oordeel = meetOordeel("spanning", r.w, o);
      else if(g === "encoder"){
        const as = meetAsToerental(o, r.w);
        if(as === null) tekst += " (vul pulsen per omwenteling en overbrenging in voor het toerental)";
        else { tekst += " → as " + rond(as, 1) + " rpm"; oordeel = meetOordeel("toerental", as, o); }
      }
      else if(g === "snelheid") oordeel = meetOordeel("snelheid", r.w, o);
      return oordeel ? {t: tekst + " · " + oordeel.oordeel + (oordeel.tekst ? " (" + oordeel.tekst + ")" : ""), c: MEET_KLEUR[oordeel.oordeel]} : {t: tekst, c: MEET_KLEUR.geen};
    }});
  });
  const bevestigd = (d => d ? Object.values(d.velden).filter(v => v.w !== "" && v.status === "bevestigd").length : 0)(o.datasheet);
  return blok("Live metingen",
    el("div", {class: "notitie", style: "margin-bottom:6px"}, meet.status === "verbonden" ? "Meetbron verbonden (" + (meet.bron || "onbekend") + ")." : "Geen meetbron verbonden. Maak verbinding in het Overzicht (kies links niets)."),
    ...rijen,
    el("div", {class: "notitie"}, "De beoordeling gebruikt de datasheet-waarden. Op dit moment zijn er ", el("b", {}, String(bevestigd)), " bevestigd. De gezondheidsscore komt in de volgende fase."));
}
function onderhoudBlokken(c, o){
  if(!dsMetDatasheet(o)) return;
  meetLiveVelden = [];
  /* direct onder het blok "Algemeen", zodat je niet door de plaatsingsvelden hoeft te scrollen */
  const nodes = [datasheetBlok(o), liveBlok(o)].filter(Boolean);
  const voor = c.children[1] || null;
  nodes.forEach(n => c.insertBefore(n, voor));
}
setInterval(() => {
  for(const v of meetLiveVelden){
    if(!v.cel.isConnected) continue;
    const r = v.lees(); v.cel.textContent = r.t; v.cel.style.color = r.c;
  }
}, 300);

/* Overzicht (niets gekozen): de meetbron + welke onderdelen een datasheet hebben */
function onderhoudOverzicht(c){
  const url = el("input", {type: "text", value: meet.url, style: "flex:1", spellcheck: "false", placeholder: "ws://localhost:9100", onchange: e => { meet.url = e.target.value.trim(); try{ localStorage.setItem("robolab_meetbron", meet.url); }catch(err){} }});
  const led = meet.status === "verbonden" ? statusRegel("aan", "verbonden") : meet.status === "bezig" ? statusRegel("", "verbinden…") : meet.status === "fout" ? statusRegel("", "niet bereikbaar") : statusRegel("", "niet verbonden");
  const scen = meet.status === "verbonden" && meet.scenarios.length ? el("div", {class: "rij", style: "flex-wrap:wrap"},
    ...meet.scenarios.map(s => el("button", {class: "mini" + (s === meet.scenario ? " actief" : ""), onclick: () => { meetStuur({type: "scenario", naam: s}); meet.scenario = s; herhaalAlles(true); }}, s))) : null;
  const comps = werk.objecten.filter(dsMetDatasheet);
  const tel = comps.map(o => {
    const sj = (o.datasheet && o.datasheet.sjabloon) || dsSjabloonVoor(o);
    const z = dsVeldenVan(sj), gevuld = z.filter(v => dsWaarde(o, v.k) !== null);
    const bev = gevuld.filter(v => o.datasheet.velden[v.k].status === "bevestigd").length;
    return el("tr", {onclick: () => selecteer(o.id, "eigenschappen")}, el("td", {}, SOORTEN[o.soort].icoon + " " + o.naam), el("td", {}, o.datasheet ? gevuld.length + " / " + z.length : "geen kaart"), el("td", {}, o.datasheet ? String(bev) : "—"));
  });
  c.append(blok("Onderhoud: meetbron",
    el("div", {class: "notitie", style: "margin-bottom:8px"}, "De meetbron stuurt stroom, spanning, encoder en bandsnelheid. Start ", el("b", {}, "node meet-bridge.js"), " (map bridge) en maak verbinding."),
    rij("Adres", url, el("button", {onclick: () => meetVerbind()}, "Verbind"), meet.status === "verbonden" ? el("button", {onclick: () => { meetStop(); herhaalAlles(true); }}, "Stop") : null),
    rij("", led),
    scen,
    meet.status === "verbonden" ? el("div", {class: "notitie"}, "Bron: ", el("b", {}, meet.bron || "onbekend"), meet.scenario ? " · scenario: " + meet.scenario : "", " · ", Object.keys(meet.kanalen).length + " kanalen") : null));
  if(typeof meetlogBlok === "function") meetlogBlok(c);
  if(comps.length) c.append(blok("Onderhoud: datasheets",
    el("table", {class: "tabel"}, el("thead", {}, el("tr", {}, ...["Onderdeel", "Gevuld", "Bevestigd"].map(t => el("th", {}, t)))), el("tbody", {}, ...tel)),
    el("div", {class: "notitie"}, "Klik op een onderdeel om zijn datasheet-kaart te openen.")));
}

/* stijl */
(() => {
  const s = document.createElement("style");
  s.textContent = ".ds-noot{margin:-4px 0 8px 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}" +
    ".ds-live{font-family:var(--font-data);font-size:12px}.ds-meetrij{margin:-2px 0 8px 4px}" +
    "button.mini{padding:3px 8px;font-size:11.5px}button.mini.actief{background:var(--accent);color:#fff;border-color:var(--accent)}";
  document.head.append(s);
})();
