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

   Gebruik
        npm install ws          (eenmalig, in deze map)
        node meet-bridge.js [poort]
   Instellingen van de nagebootste opstelling staan in SIM hieronder
   (24 V, 40 rpm uitgaande as, overbrenging 62:1, encoder 16 p/omw, rol Ø 50 mm).
   ============================================================ */
const http = require("http");
const WebSocket = require("ws");

const POORT = parseInt(process.argv[2], 10) || 9100;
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
  res.writeHead(200, { "Content-Type": "text/plain", ...kop });
  res.end("Meet-bridge — WebSocket op deze poort; echte metingen: POST /meting\n");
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
      stuurAlle({ type: "scenario", naam: scenario });
    }
  });
});

setInterval(() => {
  if (wss.clients.size) stuurAlle({ type: "metingen", t: Date.now(), kanalen: nuttig() });
}, 1000 / HZ);

server.listen(POORT, () => console.log(`[meet] meet-bridge actief op ws://localhost:${POORT}  (scenario: ${scenario})`));
