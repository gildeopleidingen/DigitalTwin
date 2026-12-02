/* ============================================================
   MEET-BRIDGE — metingen voor de onderhoudsfunctie van de twin
   ============================================================
   Losstaand van ur5-bridge.js en plc-bridge.js: eigen proces, eigen poort (9100).

   Wat hij doet
     • Stuurt 5× per seconde de metingen naar de twin (WebSocket):
         motor.stroom (A) · motor.spanning (V) · motor.encoder (puls/s) · band.snelheid (cm/s)
     • Standaard zijn dat NAGEBOOTSTE waarden (simulator) met scenario's, zodat je
       de twin kunt testen zonder hardware:
         gezond · belasting · blokkade · slip · spanning_laag · uit
       De twin schakelt het scenario met een bericht {type:"scenario", naam:"slip"}.
     • Echte metingen: stuur ze met een HTTP POST naar  /meting  (bijv. vanuit een ESP32 of Arduino):
         POST http://<laptop>:9100/meting
         {"kanaal":"motor.stroom","waarde":1.12,"eenheid":"A"}
       of meerdere tegelijk: {"metingen":[{"kanaal":"...","waarde":0,"eenheid":"..."}, ...]}
       Een kanaal met echte data (laatste 3 s) gaat voor op de simulator. Zo kun je kanaal voor kanaal
       van simulatie naar echt, zonder iets in de twin te veranderen.

     • Logboek (CSV): elke minuut per kanaal het gemiddelde, minimum en maximum, apart voor
       echte en nagebootste waarden. Eén bestand per dag in de map meetlog/ naast dit script:
         meetlog/meet-2026-12-02.csv   (puntkomma, decimale komma: opent direct in Excel NL)
       Nagebootste waarden worden alleen gelogd als er een twin verbonden is. Echte altijd.
       Notities (bijv. "rem aangebracht") komen als regel in hetzelfde logboek:
         POST /notitie  {"tekst":"rem aangebracht"}   of via de twin.
       Terugvinden (de twin gebruikt dit voor het scherm "Meetlogboek"):
         GET /log/dagen                                   lijst met dagen
         GET /log?van=2026-12-01&tot=2026-12-02&kanaal=motor.stroom&bron=echt   rijen als JSON
         GET /log.csv?...                                 dezelfde filters, als CSV-bestand

   Gebruik
        npm install ws          (eenmalig, in deze map)
        node meet-bridge.js [poort] [logmap]
   Instellingen van de nagebootste opstelling staan in SIM hieronder
   (24 V, 40 rpm uitgaande as, overbrenging 62:1, encoder 16 p/omw, rol Ø 50 mm).
   ============================================================ */
const http = require("http");
const fs = require("fs");
const path = require("path");
const WebSocket = require("ws");

const POORT = parseInt(process.argv[2], 10) || 9100;
const LOGMAP = path.resolve(process.argv[3] || path.join(__dirname, "meetlog"));
const HZ = 5;
const SIM = {
  spanning: 24, stroom_gezond: 1.1,
  toerental_as: 40,            // rpm uitgaande as
  overbrenging: 62, pulsen: 16,
  rolomtrek_mm: 157,           // Ø 50 mm
};
const SCENARIOS = ["gezond", "belasting", "blokkade", "slip", "spanning_laag", "uit"];
let scenario = "gezond";

const ruis = (w, pct) => w * (1 + (Math.random() - 0.5) * 2 * pct);

/* Eén stand van de nagebootste opstelling bij het gekozen scenario */
function simuleer() {
  const as0 = SIM.toerental_as;
  let U = SIM.spanning, I = SIM.stroom_gezond, asRpm = as0, slip = 0;
  switch (scenario) {
    case "belasting":      I = 1.9; asRpm = as0 * 0.9; break;
    case "blokkade":       I = 3.8; asRpm = 0; break;
    case "slip":           slip = 0.45; break;
    case "spanning_laag":  U = 18; I = 1.0; asRpm = as0 * 0.75; break;
    case "uit":            U = 0.1; I = 0; asRpm = 0; break;
  }
  const motorRpm = asRpm * SIM.overbrenging;
  const encoderHz = motorRpm / 60 * SIM.pulsen;
  const bandCms = (asRpm / 60 * SIM.rolomtrek_mm / 10) * (1 - slip);
  const stil = asRpm === 0;
  return {
    "motor.stroom":    { w: Math.max(0, ruis(I, 0.04)),       e: "A" },
    "motor.spanning":  { w: Math.max(0, ruis(U, 0.005)),      e: "V" },
    "motor.encoder":   { w: stil ? 0 : ruis(encoderHz, 0.01), e: "puls/s" },
    "band.snelheid":   { w: stil ? 0 : ruis(bandCms, 0.02),   e: "cm/s" },
  };
}

/* Echte metingen (via HTTP) gaan 3 s lang voor op de simulator */
const echt = new Map();   // kanaal -> {w, e, t}
function nuttig() {
  const nu = Date.now(), uit = simuleer();
  for (const [k, r] of echt) {
    if (nu - r.t < 3000) uit[k] = { w: r.w, e: r.e, echt: true };
    else echt.delete(k);
  }
  return uit;
}

/* ============================================================
   Logboek: samenvatting per minuut naar meetlog/meet-JJJJ-MM-DD.csv
   ============================================================ */
const CSV_KOP = "tijd;kanaal;gem;min;max;aantal;eenheid;bron;scenario;notitie";
const twee = n => String(n).padStart(2, "0");
const dagVan = d => `${d.getFullYear()}-${twee(d.getMonth() + 1)}-${twee(d.getDate())}`;
const tijdVan = d => `${dagVan(d)} ${twee(d.getHours())}:${twee(d.getMinutes())}`;
const csvGetal = w => (Math.round(w * 10000) / 10000).toString().replace(".", ",");
const csvTekst = t => String(t || "").replace(/[;\r\n]/g, " ").slice(0, 200);
const logBestand = dag => path.join(LOGMAP, `meet-${dag}.csv`);

function logSchrijf(regels, d) {
  if (!regels.length) return;
  try {
    fs.mkdirSync(LOGMAP, { recursive: true });
    const f = logBestand(dagVan(d));
    const kop = fs.existsSync(f) ? "" : CSV_KOP + "\r\n";
    fs.appendFileSync(f, kop + regels.join("\r\n") + "\r\n");
  } catch (e) { console.log("[meet/log] schrijven mislukt:", e.message); }
}

/* emmers per minuut: sleutel "kanaal|bron" */
let emmerMinuut = null, emmers = new Map();
function logVerzamel(kanalen, simLoggen) {
  const nu = new Date(), minuut = tijdVan(nu);
  if (emmerMinuut && emmerMinuut !== minuut) logLeeg();
  emmerMinuut = minuut;
  for (const [k, r] of Object.entries(kanalen)) {
    const bron = r.echt ? "echt" : "sim";
    if (bron === "sim" && !simLoggen) continue;
    const sl = k + "|" + bron;
    let e = emmers.get(sl);
    if (!e) { e = { kanaal: k, bron, som: 0, min: Infinity, max: -Infinity, n: 0, eenheid: r.e || "", scenario: bron === "sim" ? scenario : "" }; emmers.set(sl, e); }
    e.som += r.w; e.n++; if (r.w < e.min) e.min = r.w; if (r.w > e.max) e.max = r.w;
  }
}
function logLeeg() {
  if (!emmerMinuut || !emmers.size) { emmers = new Map(); return; }
  const d = new Date();
  const regels = [...emmers.values()].map(e =>
    [emmerMinuut, e.kanaal, csvGetal(e.som / e.n), csvGetal(e.min), csvGetal(e.max), e.n, csvTekst(e.eenheid), e.bron, e.scenario, ""].join(";"));
  logSchrijf(regels, d);
  emmers = new Map();
}
/* een gebeurtenis (notitie of scenariowissel) direct als eigen regel */
function logGebeurtenis(soort, tekst) {
  const d = new Date();
  logSchrijf([[tijdVan(d), soort, "", "", "", "", "", soort === "scenario" ? "sim" : "notitie", soort === "scenario" ? scenario : "", csvTekst(tekst)].join(";")], d);
}

/* lezen met filters: van/tot (JJJJ-MM-DD), kanaal (exact, of leeg), bron (echt|sim|notitie|leeg) */
function logDagen() {
  try { return fs.readdirSync(LOGMAP).map(f => (f.match(/^meet-(\d{4}-\d{2}-\d{2})\.csv$/) || [])[1]).filter(Boolean).sort(); }
  catch (e) { return []; }
}
function logLees(f) {
  const dagOk = s => /^\d{4}-\d{2}-\d{2}$/.test(s || "");
  const dagen = logDagen().filter(d => (!dagOk(f.van) || d >= f.van) && (!dagOk(f.tot) || d <= f.tot));
  const rijen = []; let afgekapt = false;
  const MAX = 50000;
  /* de lopende minuut staat nog niet in het bestand: die voegen we achteraan toe */
  const vandaag = dagVan(new Date());
  const lopend = emmerMinuut && (!dagOk(f.tot) || vandaag <= f.tot) && (!dagOk(f.van) || vandaag >= f.van)
    ? [...emmers.values()].map(e => [emmerMinuut, e.kanaal, csvGetal(e.som / e.n), csvGetal(e.min), csvGetal(e.max), e.n, csvTekst(e.eenheid), e.bron, e.scenario, ""].join(";")) : [];
  const bronnen = dagen.map(dag => { try { return fs.readFileSync(logBestand(dag), "utf8"); } catch (e) { return ""; } });
  bronnen.push(lopend.join("\n"));
  for (const tekst of bronnen) {
    for (const lijn of tekst.split(/\r?\n/)) {
      if (!lijn || lijn.startsWith("tijd;")) continue;
      const c = lijn.split(";");
      const r = { tijd: c[0], kanaal: c[1], gem: c[2], min: c[3], max: c[4], aantal: c[5], eenheid: c[6], bron: c[7], scenario: c[8], notitie: c[9] || "" };
      const isNotitie = r.bron === "notitie" || r.kanaal === "scenario";
      if (f.kanaal && r.kanaal !== f.kanaal && !(isNotitie && f.notities !== "nee")) continue;
      if (f.bron && r.bron !== f.bron && !(isNotitie && f.notities !== "nee")) continue;
      if (f.notities === "nee" && isNotitie) continue;
      if (f.notities === "alleen" && !isNotitie) continue;
      if (rijen.length >= MAX) { afgekapt = true; break; }
      rijen.push(r);
    }
    if (afgekapt) break;
  }
  return { rijen, afgekapt, dagen: logDagen() };
}
const logNaarCsv = rijen => CSV_KOP + "\r\n" + rijen.map(r => [r.tijd, r.kanaal, r.gem, r.min, r.max, r.aantal, r.eenheid, r.bron, r.scenario, r.notitie].join(";")).join("\r\n") + "\r\n";

const server = http.createServer((req, res) => {
  const kop = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
  if (req.method === "OPTIONS") { res.writeHead(204, kop); res.end(); return; }
  if (req.method === "POST" && /^\/meting\/?$/.test(req.url || "")) {
    let body = "";
    req.on("data", d => { body += d; if (body.length > 20000) req.destroy(); });
    req.on("end", () => {
      try {
        const j = JSON.parse(body);
        const lijst = Array.isArray(j.metingen) ? j.metingen : [j];
        let n = 0;
        for (const m of lijst) {
          const w = Number(m.waarde);
          if (typeof m.kanaal === "string" && /^[\w.\-]{1,40}$/.test(m.kanaal) && isFinite(w)) {
            echt.set(m.kanaal, { w, e: typeof m.eenheid === "string" ? m.eenheid.slice(0, 12) : "", t: Date.now() }); n++;
          }
        }
        res.writeHead(200, { "Content-Type": "application/json", ...kop }); res.end(JSON.stringify({ ok: true, aangenomen: n }));
      } catch (e) { res.writeHead(400, { "Content-Type": "application/json", ...kop }); res.end(JSON.stringify({ ok: false, fout: "ongeldige JSON" })); }
    });
    return;
  }
  if (req.method === "POST" && /^\/notitie\/?$/.test(req.url || "")) {
    let body = "";
    req.on("data", d => { body += d; if (body.length > 5000) req.destroy(); });
    req.on("end", () => {
      try {
        const t = String(JSON.parse(body).tekst || "").trim();
        if (!t) throw new Error("leeg");
        logGebeurtenis("notitie", t); stuurAlle({ type: "notitie", tekst: t });
        res.writeHead(200, { "Content-Type": "application/json", ...kop }); res.end(JSON.stringify({ ok: true }));
      } catch (e) { res.writeHead(400, { "Content-Type": "application/json", ...kop }); res.end(JSON.stringify({ ok: false, fout: "stuur {\"tekst\":\"...\"}" })); }
    });
    return;
  }
  if (req.method === "GET" && /^\/log(\/dagen|\.csv)?\/?(\?|$)/.test(req.url || "")) {
    const u = new URL(req.url, "http://x");
    if (u.pathname.startsWith("/log/dagen")) {
      res.writeHead(200, { "Content-Type": "application/json", ...kop }); res.end(JSON.stringify({ dagen: logDagen(), map: LOGMAP })); return;
    }
    const f = { van: u.searchParams.get("van"), tot: u.searchParams.get("tot"), kanaal: u.searchParams.get("kanaal") || "", bron: u.searchParams.get("bron") || "", notities: u.searchParams.get("notities") || "" };
    const uit = logLees(f);
    if (u.pathname.startsWith("/log.csv")) {
      res.writeHead(200, { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="meetlog-${f.van || "begin"}-${f.tot || "nu"}.csv"`, ...kop });
      res.end("\ufeff" + logNaarCsv(uit.rijen)); return;
    }
    res.writeHead(200, { "Content-Type": "application/json", ...kop }); res.end(JSON.stringify(uit)); return;
  }
  res.writeHead(200, { "Content-Type": "text/plain", ...kop });
  res.end("Meet-bridge — WebSocket op deze poort; echte metingen: POST /meting; notitie: POST /notitie; logboek: GET /log, /log.csv, /log/dagen\n");
});

const wss = new WebSocket.Server({ server });
const stuurAlle = obj => { const d = JSON.stringify(obj); wss.clients.forEach(c => { if (c.readyState === WebSocket.OPEN) c.send(d); }); };

wss.on("connection", ws => {
  ws.send(JSON.stringify({ type: "hallo", bron: "simulator (+ echte metingen via POST /meting)", scenario, scenarios: SCENARIOS }));
  ws.on("message", raw => {
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (m.type === "scenario" && SCENARIOS.includes(m.naam)) {
      scenario = m.naam;
      console.log("[meet] scenario:", scenario);
      logLeeg(); emmerMinuut = null;
      logGebeurtenis("scenario", "scenario " + scenario);
      stuurAlle({ type: "scenario", naam: scenario });
    }
    if (m.type === "notitie" && typeof m.tekst === "string" && m.tekst.trim()) {
      logGebeurtenis("notitie", m.tekst.trim());
      stuurAlle({ type: "notitie", tekst: m.tekst.trim().slice(0, 200) });
    }
  });
});

setInterval(() => {
  const kanalen = nuttig();
  logVerzamel(kanalen, wss.clients.size > 0);
  if (wss.clients.size) stuurAlle({ type: "metingen", t: Date.now(), kanalen });
}, 1000 / HZ);

/* bij stoppen (Ctrl+C) de lopende minuut nog wegschrijven */
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => { logLeeg(); process.exit(0); });

server.listen(POORT, () => console.log(`[meet] meet-bridge actief op ws://localhost:${POORT}  (scenario: ${scenario})\n[meet] logboek: ${LOGMAP}`));
