/* ============================================================
   PLC → MEET-BRIDGE doorgeefscript
   ============================================================
   Leest de PLC-waarden die plc-bridge.js al uitzendt (ws://localhost:9190)
   en stuurt ze als echte metingen naar de meet-bridge (POST /meting).
   plc-bridge.js en meet-bridge.js zelf blijven daardoor onaangeroerd.

     S7-1200 ──► plc-bridge (9190) ──► dit script ──► meet-bridge (9100) ──► twin + logboek

   Wat er gemeten wordt (testopstelling loopband, DOGA-motor):
     motor.stroom   analoge ingang met een stroomsensor           → A
     motor.encoder  HSC-teller op de Hall-encoder (motoras)       → puls/s
     band.snelheid  teller op de bandsensor (markering op de band) → cm/s

   Gebruik
        node plc-meet-doorgeef.js            (start eerst plc-bridge.js en meet-bridge.js)
   Adressen aanpasbaar met PLC_URL en MEET_URL (omgevingsvariabelen).

   LET OP: de signaalnamen hieronder moeten precies zo in de SIGNALEN-lijst van
   plc-bridge.js staan. Ontbreekt er een, dan meldt dit script dat bij het starten.
   ============================================================ */
const WebSocket = require("ws");

const PLC_URL = process.env.PLC_URL || "ws://localhost:9190";
const MEET_URL = process.env.MEET_URL || "http://localhost:9100/meting";

/* ---- KOPPELINGEN: PAS DIT AAN NAAR DE ECHTE OPSTELLING ----
   soort "analoog": waarde = echt[0] + (ruw - ruw[0]) / (ruw[1] - ruw[0]) * (echt[1] - echt[0])
   soort "teller":  waarde = (verschil in tellerstand) / (verstreken seconden) * factor
                    Een tellerstand die terugloopt (overloop of reset) wordt overgeslagen.          */
const KOPPELINGEN = [
  // Stroomsensor op AI0. Bereik nog invullen: nu 0-10 V (0..27648) = 0-5 A.   <-- CONTROLEREN
  { signaal: "AI0 (IW64)", kanaal: "motor.stroom", eenheid: "A", soort: "analoog", ruw: [0, 27648], echt: [0, 5] },
  // HSC1 telt de encoderpulsen (ID1000, signaal staat in plc-bridge.js).
  { signaal: "HSC1 teller", kanaal: "motor.encoder", eenheid: "puls/s", soort: "teller", factor: 1 },
  // HSC2 telt de markeringen van de bandsensor. factor = cm band per puls (afstand tussen markeringen). <-- INVULLEN
  { signaal: "Bandteller", kanaal: "band.snelheid", eenheid: "cm/s", soort: "teller", factor: 100 },
];

const vorige = new Map();   // signaal -> {w, t}

function reken(k, ruw, t) {
  const w = Number(ruw);
  if (!isFinite(w)) return null;
  if (k.soort === "analoog") return k.echt[0] + (w - k.ruw[0]) / (k.ruw[1] - k.ruw[0]) * (k.echt[1] - k.echt[0]);
  if (k.soort === "teller") {
    const v = vorige.get(k.signaal);
    vorige.set(k.signaal, { w, t });
    if (!v || t <= v.t || w < v.w) return null;     // eerste stand, of overloop/reset
    return (w - v.w) / ((t - v.t) / 1000) * (k.factor || 1);
  }
  return w;
}

let bezig = false, fouten = 0;
async function stuur(metingen) {
  if (bezig || !metingen.length) return;    // vorige POST nog onderweg: deze overslaan
  bezig = true;
  try {
    const r = await fetch(MEET_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ metingen }) });
    if (!r.ok) throw new Error("HTTP " + r.status);
    if (fouten) console.log("[doorgeef] meet-bridge weer bereikbaar");
    fouten = 0;
  } catch (e) {
    if (fouten++ % 20 === 0) console.log(`[doorgeef] meet-bridge niet bereikbaar (${MEET_URL}): ${e.message}`);
  } finally { bezig = false; }
}

function verbind() {
  const ws = new WebSocket(PLC_URL);
  ws.on("open", () => console.log(`[doorgeef] verbonden met plc-bridge ${PLC_URL}`));
  ws.on("message", raw => {
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (m.type === "signalen" && Array.isArray(m.lijst)) {
      const namen = new Set(m.lijst.map(s => s.naam));
      for (const k of KOPPELINGEN)
        console.log(`[doorgeef] ${namen.has(k.signaal) ? "ok      " : "ONTBREEKT"} ${k.signaal} → ${k.kanaal}`);
    }
    if (m.type === "plcData" && m.verbonden && m.signalen) {
      const t = Date.now(), metingen = [];
      for (const k of KOPPELINGEN) {
        if (!(k.signaal in m.signalen)) continue;
        const w = reken(k, m.signalen[k.signaal], t);
        if (w !== null && isFinite(w)) metingen.push({ kanaal: k.kanaal, waarde: Math.round(w * 10000) / 10000, eenheid: k.eenheid });
      }
      stuur(metingen);
    }
  });
  ws.on("close", () => { console.log("[doorgeef] plc-bridge weg, opnieuw over 3 s"); vorige.clear(); setTimeout(verbind, 3000); });
  ws.on("error", () => {});
}

if (require.main === module) {
  console.log("[doorgeef] PLC → meet-bridge");
  verbind();
}
module.exports = { reken, KOPPELINGEN };
