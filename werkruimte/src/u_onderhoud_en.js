/* Engelse teksten voor het onderhoudsonderdeel (t_onderhoud.js) */
Object.assign(VERT_EN, {
"Datasheet":"Datasheet","Soort kaart":"Card type","Motor":"Motor","Sensor":"Sensor","Loopband":"Conveyor","Cilinder":"Cylinder","Algemeen onderdeel":"General component",
"Typenummer":"Type number","Nominale spanning":"Rated voltage","Voedingsspanning":"Supply voltage","Nominale stroom":"Rated current","Max. stroom / aanloopstroom":"Max. / starting current",
"Nominaal toerental (uitgaande as)":"Rated speed (output shaft)","Overbrenging":"Gear ratio","Nominaal koppel":"Rated torque","Encoder: pulsen per omwenteling (motoras)":"Encoder: pulses per revolution (motor shaft)",
"Levensduur":"Service life","Temperatuurbereik":"Temperature range","Temperatuur min.":"Temperature min.","Temperatuur max.":"Temperature max.","Stroomopname":"Current consumption","Schakelafstand / bereik":"Sensing range",
"Schakelfrequentie":"Switching frequency","Nominale bandsnelheid":"Rated belt speed","Omtrek aandrijfrol":"Drive roller circumference","Max. belasting":"Max. load","Werkdruk":"Operating pressure","Slag":"Stroke",
"bevestigd":"confirmed","voorstel":"suggestion","referentie":"reference","aanname":"assumption","Status van deze waarde":"Status of this value","Waarde bevestigen":"Confirm value","Voorstel verwijderen":"Remove suggestion",
"Bron (link)":"Source (link)","link naar de datasheet":"link to the datasheet","PDF uploaden…":"Upload PDF…","Open PDF":"Open PDF","Laden uit bouwer (.json)":"Load from builder (.json)","Leest de datasheet uit een rig- of sessiebestand van de componentbouwer":"Reads the datasheet from a rig or session file from the component builder","Datasheet geladen uit de componentbouwer.":"Datasheet loaded from the component builder.","geen datasheet in dit bestand. Vul hem eerst in de componentbouwer in.":"no datasheet in this file. Fill it in the component builder first.","tot":"to","bijv. typenummer":"e.g. type number",
"Voorbeeld: DOGA-motor testopstelling":"Example: DOGA motor test setup","Vult de kaart in met de gegevens van de motor uit de testopstelling":"Fills the card with the data of the motor in the test setup",
"PDF lezen…":"Reading PDF…","Geen tekst in deze PDF gevonden (gescand?). Vul de waarden handmatig in.":"No text found in this PDF (scanned?). Enter the values manually.",
"Geen waarden herkend in deze PDF. Vul ze handmatig in.":"No values recognised in this PDF. Enter them manually.",
"De PDF-lezer kon niet geladen worden (geen internet en pdf.min.js staat niet naast dit bestand). Vul de waarden handmatig in.":"The PDF reader could not be loaded (no internet and pdf.min.js is not next to this file). Enter the values manually.",
"Uit een PDF komen alleen ":"A PDF only gives ","voorstellen":"suggestions",". Jij controleert ze met ✓ of past ze aan. ":". You check them with ✓ or change them. ","Referentie":"Reference"," = waarde van een verwant type, ":" = value of a related type, ","Aanname":"Assumption"," = een schatting. Alleen bevestigde waarden tellen volledig mee in de gezondheid.":" = an estimate. Only confirmed values count fully towards health.",
" waarden bevestigd":" values confirmed","Live metingen":"Live measurements","Stroom (A)":"Current (A)","Spanning (V)":"Voltage (V)","Encoder (puls/s)":"Encoder (pulses/s)","Bandsnelheid (cm/s)":"Belt speed (cm/s)",
"— kanaal kiezen —":"— choose channel —","Onderhoud: meetbron":"Maintenance: measurement source","Onderhoud: datasheets":"Maintenance: datasheets","Adres":"Address","Verbind":"Connect","Stop":"Stop",
"verbonden":"connected","verbinden…":"connecting…","niet bereikbaar":"not reachable","niet verbonden":"not connected","Onderdeel":"Component","Gevuld":"Filled","Bevestigd":"Confirmed","geen kaart":"no card",
"Klik op een onderdeel om zijn datasheet-kaart te openen.":"Click a component to open its datasheet card.","geen kanaal gekozen":"no channel chosen","geen verse meting":"no fresh measurement",
"De gezondheidsscore komt in de volgende fase.":"The health score comes in the next phase.","Meetbron verbonden":"Measurement source connected"," · scenario: ":" · scenario: "
,
"Onderhoud: meetlogboek":"Maintenance: measurement log","Meetlogboek":"Measurement log","Logboek openen":"Open log","Notitie":"Note","Opslaan":"Save","Sluiten":"Close",
"De meet-bridge bewaart elke minuut gemiddelde, minimum en maximum per kanaal, in een CSV-bestand per dag (map meetlog). Leg vast wat je doet met een notitie, dan zie je het later terug in de grafiek.":"The measurement bridge stores the average, minimum and maximum per channel every minute, in one CSV file per day (folder meetlog). Record what you do with a note, so you can find it in the chart later.",
"bijv. rem aangebracht":"e.g. brake applied","bijv. rem, slip, stroom":"e.g. brake, slip, current",
"Notitie opgeslagen in het logboek":"Note saved in the log","Meet-bridge niet bereikbaar. Notitie niet opgeslagen.":"Measurement bridge not reachable. Note not saved.",
"Van":"From","Tot en met":"Up to and including","Kanaal":"Channel","Bron":"Source","Notities":"Notes","Zoeken":"Search",
"alle kanalen":"all channels","echt en nagebootst":"real and simulated","alleen echt":"real only","alleen nagebootst":"simulated only","tonen":"show","verbergen":"hide","alleen notities":"notes only",
"Vandaag":"Today","7 dagen":"7 days","30 dagen":"30 days","Vernieuwen":"Refresh","Download CSV":"Download CSV",
"Tijd":"Time","Gem":"Avg","Min":"Min","Max":"Max","Eenheid":"Unit","Scenario / notitie":"Scenario / note","notitie":"note","scenario":"scenario",
"echt gemeten":"measured","nagebootst":"simulated","echt":"real",
"Lijn = gemiddelde per minuut, vlak = minimum tot maximum. Grijze strook = pauze zonder metingen.":"Line = average per minute, band = minimum to maximum. Grey strip = pause without measurements.",
"Kies één kanaal om een grafiek te zien.":"Choose one channel to see a chart.","Geen meetwaarden voor dit kanaal in deze periode.":"No measurements for this channel in this period.",
"Klik om alleen dit kanaal te tonen":"Click to show only this channel","regels":"rows","laden…":"loading…",
", de nieuwste ":", the newest "," staan in de tabel (de download bevat alles)":" are in the table (the download contains everything)",
". Te veel regels: maak de periode korter.":". Too many rows: choose a shorter period.",
"Geen logboek bereikbaar op ":"No log reachable at ",". Start de meet-bridge en controleer het adres.":". Start the measurement bridge and check the address."
});
vertHerbouw();
if(TAAL === "en") taalToepassen();
