/* ============================================================
   Foutmeldingen met uitleg + controle van geïmporteerde bestanden
   ============================================================ */
const FOUT_HINTS = [
  [/programma is niet gestart|running: false/i, "Zet de robot op Remote control, de schakelaar op Real Robot en laat de remmen los (Power on, Brake release)."],
  [/laden mislukt|file not found|not found/i, "Het bestand moet op de pendant in de map /programs staan. Controleer de naam: hoofdletters tellen mee."],
  [/afspelen mislukt/i, "Staat de robot in Remote control en zijn de remmen los?"],
  [/robot bleef bezig|popup/i, "Kijk op de pendant: mogelijk staat er een popup of een protective stop. Sluit die en probeer opnieuw."],
  [/niet tot stilstand/i, "Kijk of de robot in een protective stop staat of nog beweegt."],
  [/robot niet verbonden|echte robot is niet verbonden|geen controller verbonden/i, "Start de bridge (node ur5-bridge.js) en verbind de UR-controller in het tabblad Verbinden."],
  [/robot gaf geen antwoord/i, "Controleer of de bridge nog draait en de robot aan staat. Stop het programma en probeer opnieuw."],
  [/URScript versturen mislukt|ECONNREFUSED|EHOSTUNREACH/i, "Controleer het IP-adres van de robot en de netwerkkabel (zelfde subnet). Gebruik de Netwerkcheck in het tabblad Verbinden."],
  [/Modbus|grijper.*time-out|ETIMEDOUT/i, "Controleer het IP-adres van de Eye Box en de kabel. Gebruik anders ‘Grijper resetten’ of ‘Stroom uit/aan’ bij Grijper aansturen."],
  [/veiligheidsschakelaar/i, "De grijper is tegen iets aangelopen. Gebruik ‘Grijper resetten’ of ‘Stroom uit/aan’ bij Grijper aansturen."],
  [/geen uitgang voor achteruit/i, "Koppel bij Verbinden ook een tweede uitgang voor achteruit of linksom."],
  [/eindstand niet/i, "Controleer de uitgang van de cilinder, de eindschakelaar en de slagtijd."],
  [/Er draait al een programma/i, "Wacht tot het huidige programma klaar is, of druk op Stop."],
  [/Poort .* bezet|EADDRINUSE/i, "Er draait al een bridge. Sluit die (Ctrl+C) of gebruik een andere poort."],
];
function foutUitleg(msg){
  if(typeof msg !== "string" || msg.includes(" → ")) return msg;
  const h = FOUT_HINTS.find(([re]) => re.test(msg));
  return h ? msg + " → " + h[1] : msg;
}

/* ---------- Importcontrole ---------- */
const IMPORT_GETALLEN = {x: 100000, y: 100000, z: 100000, rx: 3600, ry: 3600, rz: 3600, b: 20000, d: 20000, h: 20000};
const STAP_KINDEREN = ["dan", "anders", "kinderen"];
/* Controleert en repareert een geladen bestand. Gooit een Error met duidelijke uitleg als het onbruikbaar is. */
function valideerWerkruimte(d){
  const waarsch = [];
  if(!d || typeof d !== "object" || Array.isArray(d)) throw new Error("dit is geen RoboLab-werkruimte (het bestand bevat geen object). Kies een bestand dat je met ‘Opstelling opslaan’ hebt gemaakt.");
  if(!Array.isArray(d.objecten) && !Array.isArray(d.programma) && !Array.isArray(d.apparaten) && !d.versie) throw new Error("dit lijkt geen RoboLab-werkruimte: er staan geen objecten of programma in. Kies een bestand dat je met ‘Opstelling opslaan’ hebt gemaakt.");
  if(d.versie && +d.versie > 2) waarsch.push("dit bestand komt uit een nieuwere versie (" + d.versie + "); sommige onderdelen kunnen ontbreken.");
  if(d.objecten !== undefined && !Array.isArray(d.objecten)) throw new Error("het veld ‘objecten’ heeft een onverwacht formaat.");
  if(Array.isArray(d.objecten) && d.objecten.length > 500) throw new Error("het bestand bevat " + d.objecten.length + " objecten; dat is meer dan de twin aankan (max. 500).");
  if(Array.isArray(d.objecten)){
    const ids = new Set(); let onbekend = 0, kapot = 0, gerepareerd = 0;
    d.objecten = d.objecten.filter(od => {
      if(!od || typeof od !== "object" || Array.isArray(od)){ kapot++; return false; }
      if(!SOORTEN[od.soort] && (d.versie || 1) >= 2){ onbekend++; return false; }
      Object.entries(IMPORT_GETALLEN).forEach(([k, max]) => {
        if(od[k] === undefined) return;
        const n = Number(od[k]);
        if(!Number.isFinite(n)){ delete od[k]; gerepareerd++; }
        else if(Math.abs(n) > max){ od[k] = Math.sign(n)*max; gerepareerd++; }
        else od[k] = n;
      });
      ["b", "d", "h"].forEach(k => { if(od[k] !== undefined && od[k] <= 0 && !(k === "h" && od.soort === "robot")){ od[k] = 1; gerepareerd++; } });
      if(od.id !== undefined){ if(ids.has(od.id)){ kapot++; return false; } ids.add(od.id); }
      return true;
    });
    if(onbekend) waarsch.push(onbekend + " object(en) van een onbekend soort overgeslagen.");
    if(kapot) waarsch.push(kapot + " ongeldig of dubbel object overgeslagen.");
    if(gerepareerd) waarsch.push(gerepareerd + " ongeldige waarde(n) gecorrigeerd of op een standaardwaarde gezet.");
    ["ouder"].forEach(() => {});
    d.objecten.forEach(od => { if(od.ouder && !ids.has(od.ouder) && ids.size){ od.ouder = ""; od.koppel = {}; waarsch.push("‘" + (od.naam || od.soort) + "’ verwees naar een controller die niet in het bestand staat; losgekoppeld."); } });
  }
  if(d.programma !== undefined && !Array.isArray(d.programma)){ waarsch.push("het programma had een onverwacht formaat en is leeg gelaten."); d.programma = []; }
  if(Array.isArray(d.programma) && (d.versie || 1) >= 2){
    let weg = 0;
    const schoon = lijst => (Array.isArray(lijst) ? lijst : []).filter(s => {
      if(!s || typeof s !== "object" || !STAPPEN[s.type]){ weg++; return false; }
      STAP_KINDEREN.forEach(k => { if(s[k] !== undefined) s[k] = schoon(s[k]); });
      return true;
    });
    d.programma = schoon(d.programma);
    if(weg) waarsch.push(weg + " programmastap(pen) met een onbekend type overgeslagen.");
  }
  if(d.poses !== undefined){
    const ok = Array.isArray(d.poses) ? d.poses.filter(p => p && Array.isArray(p.q) && p.q.length === 6 && p.q.every(Number.isFinite)) : [];
    if(!Array.isArray(d.poses) || ok.length !== d.poses.length) waarsch.push("ongeldige robotstanden overgeslagen.");
    d.poses = ok;
  }
  if(d.snelheid !== undefined && !(Number.isFinite(+d.snelheid) && +d.snelheid >= 10 && +d.snelheid <= 100)) d.snelheid = 50;
  return waarsch;
}
function leesWerkruimteTekst(tekst){
  let d;
  try{ d = JSON.parse(tekst); }
  catch(e){ throw new Error("dit is geen geldig JSON-bestand (" + e.message + "). Het bestand is beschadigd of geen RoboLab-bestand."); }
  return d;
}
