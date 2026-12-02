/* ============================================================
   Taal NL / EN — vertaalt de bestaande Nederlandse teksten bij het tonen.
   De bron blijft Nederlands; in EN-modus wordt elke tekst in de pagina
   (en elke nieuwe tekst die verschijnt) via deze lijst vertaald.
   ============================================================ */
const VERT_EN = {
"QR-code (AR-kalibratie)":"QR code (AR calibration)","QR-code voor AR-kalibratie":"QR code for AR calibration","Grootte (zijde)":"Size (side)","Code-naam":"Code name","Toon / print QR-code":"Show / print QR code","Zet rechtop":"Stand upright","Leg plat":"Lay flat","QR-code":"QR code",
"Print de code op de exacte grootte, plak hem op deze plek in de echte ruimte en scan hem met de AR-bril: de bril kalibreert dan zelf. De ingestelde grootte moet gelijk zijn aan de geprinte grootte (meet na!). Kies 20 cm voor de beste nauwkeurigheid.":"Print the code at exact size, stick it at this spot in the real room and scan it with the AR headset: the headset then calibrates itself. The size set here must equal the printed size (measure it!). Choose 20 cm for the best accuracy.",
"Plat: de pijl wijst naar achteren (+Y) en de code kijkt omhoog. Rechtop: de code kijkt naar voren (−Y). Draai met Rz om de richting te kiezen.":"Flat: the arrow points to the back (+Y) and the code faces up. Upright: the code faces the front (−Y). Turn with Rz to choose the direction.",
"Pop-up geblokkeerd: sta pop-ups toe voor deze pagina.":"Pop-up blocked: allow pop-ups for this page.",
"staat vast. Maak hem eerst los (slotje of toets L).":"is locked. Unlock it first (lock icon or key L).","vastgezet":"locked","losgemaakt":"unlocked",
"Klik om te verbergen":"Click to hide","TCP-offset X":"TCP offset X","TCP-offset Y":"TCP offset Y","TCP-offset Z (langs de gripper)":"TCP offset Z (along the gripper)",
"Verschuift het TCP (werkpunt) ten opzichte van de flens, in het assenstelsel van de flens. Z = langs de gripper (0 = tussen de vingertoppen). Alleen in de twin: stel het TCP op de echte robot in via de pendant.":"Shifts the TCP (working point) relative to the flange, in the flange coordinate system. Z = along the gripper (0 = between the fingertips). Twin only: set the TCP on the real robot via the pendant.",
"De opties voor de echte robot (twin volgt, robotbeheer) staan nu bij de robot zelf: kies ":"The options for the real robot (twin follows, robot management) are now on the robot itself: choose ",
", tabblad Verbinden.":", Connect tab.",
" en de gripper gaat ":" and the gripper goes ",
"1 Freedrive aan en de arm met de hand in positie zetten (de twin beweegt mee) · 2 Waypoint opslaan · 3 Grijper bedienen waar nodig (blok hieronder) · 4 Volgende plek. Daarna alles als programma toevoegen.":"1 Freedrive on and put the arm in position by hand (the twin follows) · 2 Save waypoint · 3 Operate the gripper where needed (block below) · 4 Next spot. Then add everything as a program.",
"✓ in programma":"✓ in program","Staat al in het programma — klik om de markering weg te halen":"Already in the program — click to remove the mark",
"Voegt alleen de waypoints toe die nog niet in het programma staan":"Adds only the waypoints that are not in the program yet","Alles opnieuw":"Add all again","Voegt alle waypoints van deze robot opnieuw toe":"Adds all waypoints of this robot again",
"Nieuwe waypoints → programma (":"New waypoints → program (","Alle waypoints staan al in het programma.":"All waypoints are already in the program.",
"pauze":"pause","Wachttijd na de grijpactie, zodat de volgende stap pas begint als de grijper klaar is":"Wait time after the grip action, so the next step starts only when the gripper is done","Wachttijd na de grijpactie (s)":"Wait time after the grip action (s)",
"Grijper aansturen":"Gripper control","Via":"Via","UR-controller (OnRobot-URCap)":"UR controller (OnRobot URCap)","Eye Box (Modbus, robot met camera)":"Eye Box (Modbus, robot with camera)",
"Programma open":"Program open","Programma dicht":"Program closed",
"De grijper hangt aan de controller van deze robot. Maak op de pendant twee programma’s met de OnRobot Grip-node (open en dicht), sla ze op onder deze namen en zet de robot op Remote. De bridge laadt en start ze via het dashboard. Meldt de pendant ‘waiting for valid OnRobot RG ID timed out’? Kies dan ‘Digitaal signaal’: daarbij blijft één programma draaien.":"The gripper is connected to this robot’s controller. On the pendant, create two programs with the OnRobot Grip node (open and close), save them under these names and set the robot to Remote. The bridge loads and starts them via the dashboard. Does the pendant report ‘waiting for valid OnRobot RG ID timed out’? Then choose ‘Digital signal’: one program stays running.",
"De grijper wordt rechtstreeks via Modbus aangestuurd naar de Eye Box (GRIJPER_IP in de bridge, standaard 192.168.1.1). Kies dit alleen voor de robot met de camera.":"The gripper is controlled directly via Modbus to the Eye Box (GRIJPER_IP in the bridge, default 192.168.1.1). Only choose this for the robot with the camera.",
"Plaats ten opzichte van een ander object":"Position relative to another object","Uitlijnen op":"Align to","Punt van dit object":"Point of this object","Op punt van ander":"On point of other","Verschuiving X":"Offset X","Verschuiving Y":"Offset Y",
"Draaiing (Rz) van het andere object overnemen":"Copy rotation (Rz) of the other object","Toepassen":"Apply","Er is nog geen ander object om op uit te lijnen.":"There is no other object to align to yet.",
"Hoek links-achter":"Corner left-back","Midden achter":"Middle back","Hoek rechts-achter":"Corner right-back","Midden links":"Middle left","Midden":"Center","Midden rechts":"Middle right","Hoek links-voor":"Corner left-front","Midden voor":"Middle front","Hoek rechts-voor":"Corner right-front",
"De verschuiving gaat in de richtingen van het andere object. Voor een UR5e-voet is het punt altijd het midden van de basis, dus “Midden” op “Midden” zet de robot precies in het midden van bijvoorbeeld een tafel. Slepen met de muis trekt de punten ook aan (oranje stip); houd Alt ingedrukt om dat uit te zetten.":"The offset follows the directions of the other object. For a UR5e the point is always the center of the base, so “Center” on “Center” puts the robot exactly in the middle of a table, for example. Dragging with the mouse also snaps to the points (orange dot); hold Alt to turn that off.",
"Alles vastzetten":"Lock all","Alles losmaken":"Unlock all","Zet alle apparaten en objecten vast, zodat je niets per ongeluk verschuift":"Locks all devices and objects so you don’t move anything by accident","Vastgezet — klik om los te maken":"Locked — click to unlock","Klik om vast te zetten (toets L)":"Click to lock (key L)",
"Digitaal signaal naar pendant-programma (OnRobot RG2 via gereedschapsaansluiting)":"Digital signal to pendant program (OnRobot RG2 via tool connector)","Uitgang":"Output","Standaard DO":"Standard DO","Configureerbare DO":"Configurable DO","Tool DO":"Tool DO","Uitgang aan = grijper dicht, uit = open. Maak op de pendant één programma met een Thread (of Loop) dat de bijbehorende ingang leest en de OnRobot Grip-node open of dicht uitvoert. Laat dat programma draaien. De twin zet alleen de uitgang. Het OnRobot-apparaat meldt zich zo maar één keer, bij het starten van dat programma.":"Output on = gripper closed, off = open. On the pendant make one program with a Thread (or Loop) that reads the matching input and runs the OnRobot Grip node open or closed. Keep that program running. The twin only sets the output. The OnRobot device then registers only once, when that program starts.","wacht voor":"wait before","wacht na":"wait after","Wachttijd vóór de grijpactie, zodat de arm stilstaat":"Wait before the gripper action so the arm is still","Wachttijd vóór de grijpactie (s)":"Wait before the gripper action (s)","Grijper resetten":"Reset gripper","Stroom uit/aan":"Power off/on","Zet de gereedschapsspanning van de robot 4 s uit en weer aan (24 V)":"Switches the robot tool voltage off for 4 s and back on (24 V)","Stroom uit/aan… dit kan tot 75 s duren.":"Power off/on… this can take up to 75 s.","Bouwt de Modbus-verbinding opnieuw op en stuurt een stopcommando":"Rebuilds the Modbus connection and sends a stop command","Grijper resetten…":"Resetting gripper…","Motor (draait objecten)":"Motor (rotates objects)","Motor (draaitafel / as)":"Motor (turntable / shaft)","Motor":"Motor","Uitgang rechtsom":"Output clockwise","Uitgang linksom":"Output counter-clockwise","Toerental":"Speed","↺ Linksom":"↺ Counter-clockwise","↻ Rechtsom":"↻ Clockwise","De motor draait zolang de gekoppelde uitgang aan is.":"The motor runs as long as the linked output is on.","Niet gekoppeld: de knoppen bedienen de motor direct in de twin.":"Not linked: the buttons operate the motor directly in the twin.","Diameter schijf":"Disc diameter","Draaias":"Rotation axis","verticaal (Z) — draaitafel":"vertical (Z) — turntable","lokale X (horizontaal)":"local X (horizontal)","lokale Y (horizontaal)":"local Y (horizontal)","Blokjes op de schijf":"Blocks on the disc","draaien mee":"rotate along","Kies hieronder welke objecten meedraaien om de as van de motor. Een blokje dat op de schijf staat draait bij een verticale as vanzelf mee.":"Choose below which objects rotate around the motor shaft. A block standing on the disc rotates along automatically with a vertical axis.","Nog geen objecten om mee te draaien.":"No objects to rotate yet.","Uitgang: rechtsom draaien":"Output: rotate clockwise","Uitgang: linksom draaien (optioneel)":"Output: rotate counter-clockwise (optional)","rechtsom draaien":"rotate clockwise","linksom draaien":"rotate counter-clockwise","Lamp, cilinder, loopband of motor bedienen":"Operate lamp, cylinder, conveyor or motor","rechtsom":"clockwise","linksom":"counter-clockwise","kiezen (robot, cilinder, loopband, motor, sensor, lamp) en bij":"choose (robot, cylinder, conveyor, motor, sensor, lamp) and under","▤ Lijst":"▤ List","⚙ Paneel":"⚙ Panel","Apparatenlijst tonen of verbergen":"Show or hide the device list","Eigenschappen en bediening tonen of verbergen":"Show or hide properties and controls","Zet de robot op Remote control, de schakelaar op Real Robot en laat de remmen los (Power on, Brake release).":"Set the robot to Remote control, the switch to Real Robot and release the brakes (Power on, Brake release).","Het bestand moet op de pendant in de map /programs staan. Controleer de naam: hoofdletters tellen mee.":"The file must be on the pendant in the /programs folder. Check the name: capitals count.","Staat de robot in Remote control en zijn de remmen los?":"Is the robot in Remote control and are the brakes released?","Kijk op de pendant: mogelijk staat er een popup of een protective stop. Sluit die en probeer opnieuw.":"Check the pendant: there may be a popup or a protective stop. Close it and try again.","Kijk of de robot in een protective stop staat of nog beweegt.":"Check whether the robot is in a protective stop or still moving.","Start de bridge (node ur5-bridge.js) en verbind de UR-controller in het tabblad Verbinden.":"Start the bridge (node ur5-bridge.js) and connect the UR controller in the Connect tab.","Controleer of de bridge nog draait en de robot aan staat. Stop het programma en probeer opnieuw.":"Check that the bridge is still running and the robot is on. Stop the program and try again.","Controleer het IP-adres van de robot en de netwerkkabel (zelfde subnet). Gebruik de Netwerkcheck in het tabblad Verbinden.":"Check the robot IP address and the network cable (same subnet). Use the network check in the Connect tab.","Controleer het IP-adres van de Eye Box en de kabel. Gebruik anders ‘Grijper resetten’ of ‘Stroom uit/aan’ bij Grijper aansturen.":"Check the Eye Box IP address and the cable. Otherwise use ‘Reset gripper’ or ‘Power off/on’ under Gripper control.","De grijper is tegen iets aangelopen. Gebruik ‘Grijper resetten’ of ‘Stroom uit/aan’ bij Grijper aansturen.":"The gripper hit something. Use ‘Reset gripper’ or ‘Power off/on’ under Gripper control.","Koppel bij Verbinden ook een tweede uitgang voor achteruit of linksom.":"Under Connect, also link a second output for reverse or counter-clockwise.","Controleer de uitgang van de cilinder, de eindschakelaar en de slagtijd.":"Check the cylinder output, the end switch and the stroke time.","Wacht tot het huidige programma klaar is, of druk op Stop.":"Wait until the current program has finished, or press Stop.","Er draait al een bridge. Sluit die (Ctrl+C) of gebruik een andere poort.":"A bridge is already running. Close it (Ctrl+C) or use another port.","Importcontrole:":"Import check:","dit is geen geldig JSON-bestand":"this is not a valid JSON file","Het bestand is beschadigd of geen RoboLab-bestand.":"The file is damaged or not a RoboLab file.","dit is geen RoboLab-werkruimte (het bestand bevat geen object). Kies een bestand dat je met ‘Opstelling opslaan’ hebt gemaakt.":"this is not a RoboLab workspace (the file contains no object). Choose a file you made with ‘Save setup’.","dit lijkt geen RoboLab-werkruimte: er staan geen objecten of programma in. Kies een bestand dat je met ‘Opstelling opslaan’ hebt gemaakt.":"this does not look like a RoboLab workspace: it has no objects or program. Choose a file you made with ‘Save setup’.","object(en) van een onbekend soort overgeslagen.":"object(s) of an unknown kind skipped.","ongeldig of dubbel object overgeslagen.":"invalid or duplicate object skipped.","ongeldige waarde(n) gecorrigeerd of op een standaardwaarde gezet.":"invalid value(s) corrected or set to a default.","programmastap(pen) met een onbekend type overgeslagen.":"program step(s) of an unknown type skipped.","ongeldige robotstanden overgeslagen.":"invalid robot poses skipped.","losgekoppeld.":"disconnected.","☰ Menu":"☰ Menu","← Hoofdmenu":"← Main menu","Klik om in of uit te klappen":"Click to collapse or expand","Blokken in dit paneel in- of uitklappen":"Collapse or expand the blocks in this panel","Alles inklappen":"Collapse all","Alles uitklappen":"Expand all","Eigen URScript (rechtstreeks, geen bestanden)":"Own URScript (direct, no files)","Script open":"Script open","Script dicht":"Script closed","Wachttijd":"Wait time",
"De bridge stuurt deze URScript rechtstreeks naar de controller (poort 30002) en wacht daarna de ingestelde tijd. Geschikt voor een grijper die met een digitale uitgang of een eigen script werkt. Voor de OnRobot-URCap zelf is nog geen werkende rechtstreekse route bevestigd: die gebruikt programma’s op de pendant.":"The bridge sends this URScript directly to the controller (port 30002) and then waits the set time. Suitable for a gripper that works with a digital output or its own script. For the OnRobot URCap itself no working direct route has been confirmed: it uses programs on the pendant.",
// vastzetten, ongedaan maken, schakelaar, lege start
"Vastzetten":"Lock","Losmaken":"Unlock","Vastgezet":"Locked","Schakelaar":"Switch","Ongedaan maken (Ctrl+Z)":"Undo (Ctrl+Z)","Opnieuw (Ctrl+Y)":"Redo (Ctrl+Y)",
"Schuif naar rechts = uitschuiven":"Slide right = extend","AAN · uitschuiven":"ON · extend","UIT · terugtrekken":"OFF · retract","Toets L":"Key L",
"Vorige sessie herstellen":"Restore previous session","De werkruimte van je vorige bezoek terughalen":"Bring back the workspace of your previous visit",
"Dit object staat vast. Maak het los (knop onderaan, slotje in de lijst of toets L) om het te verplaatsen.":"This object is locked. Unlock it (button below, lock icon in the list or key L) to move it.",
"Niets om ongedaan te maken.":"Nothing to undo.","Niets om opnieuw te doen.":"Nothing to redo.","Stop eerst het programma.":"Stop the program first.",
// kop en onderbalk
"← Menu":"← Menu","Camera reset":"Reset camera","Opstelling opslaan":"Save setup","Openen":"Open",
"— Werkruimte":"— Workspace","Opstelling":"Setup",
"Slepen op een object = verplaatsen · Slepen op de achtergrond = draaien · Rechtermuisknop = pannen · Wiel = zoomen":"Drag an object = move · Drag the background = rotate · Right mouse button = pan · Wheel = zoom",
"▶ Start programma":"▶ Start program","■ Stop":"■ Stop","Programma staat stil.":"Program is idle.",
"Simulatie":"Simulation","Fysiek":"Physical","Vrije stand":"Free move","Regels actief":"Rules active","Bekabeling":"Wiring","Snelheid":"Speed",
"Simulatie: alles virtueel. Fysiek: de verbonden controllers sturen de echte apparaten.":"Simulation: everything virtual. Physical: the connected controllers drive the real devices.",
"Sleep de gripper van een robot met de muis, of gebruik de pijlen in het tabblad Bediening.":"Drag a robot's gripper with the mouse, or use the buttons in the Control tab.",
"Gekleurde lijnen van elk component naar zijn controller":"Coloured lines from each component to its controller",
// objectsoorten
"PLC (S7-1200)":"PLC (S7-1200)","Extensiemodule":"Extension module","Robotarm UR5e":"UR5e robot arm","Sensor":"Sensor","Lamp / indicator":"Lamp / indicator",
"Cilinder":"Cylinder","Loopband":"Conveyor","Blokje":"Block","Tafel":"Table","Doelplek (vlak)":"Target spot (area)","Extensie":"Extension","Lamp":"Lamp","Doelplek":"Target spot","Model":"Model",
"Inductieve sensor":"Inductive sensor","Optische sensor":"Optical sensor","Control box":"Control box",
"Ingang (sensorsignaal)":"Input (sensor signal)","Uitgang (lamp aan)":"Output (lamp on)","Uitgang: uitschuiven":"Output: extend","Uitgang: terugtrekken (optioneel)":"Output: retract (optional)",
"Ingang: eindschakelaar uit (optioneel)":"Input: end switch extended (optional)","Ingang: eindschakelaar in (optioneel)":"Input: end switch retracted (optional)",
"Uitgang: vooruit":"Output: forward","Uitgang: achteruit (optioneel)":"Output: reverse (optional)",
// standaardnamen
"UR-controller 1":"UR controller 1","UR-controller 2":"UR controller 2","PLC 1":"PLC 1","IO-Link master":"IO-Link master","Aanvoertafel":"Feed table","Voorraad":"Stock","Aanvoer":"Feed",
"Blokje 1":"Block 1","Signaallamp":"Signal lamp","Cilinder 1":"Cylinder 1","Loopband 1":"Conveyor 1","Inductieve sensor 1":"Inductive sensor 1","Inductieve sensor 2":"Inductive sensor 2","DC/RLY-module":"DC/RLY module",
"DC/RLY-module (SM 1223)":"DC/RLY module (SM 1223)","IO-Link master (SM 1278)":"IO-Link master (SM 1278)","Digitale I/O-module":"Digital I/O module",
"UR-controller (voor een UR5e)":"UR controller (for a UR5e)","1 · Controller":"1 · Controller","2 · Extensie op een PLC":"2 · Extension on a PLC","3 · Component":"3 · Component","Objecten":"Objects","CAD-model (STEP/STL) …":"CAD model (STEP/STL) …","+ Toevoegen":"+ Add",
"Controllers en wat eraan hangt":"Controllers and what is attached","Nog geen controller. Kies + Toevoegen → PLC of UR-controller.":"No controller yet. Choose + Add → PLC or UR controller.",
"Nog niet aangesloten":"Not connected yet","Nog geen objecten.":"No objects yet.","Een extensie hoort bij een PLC — voeg eerst een PLC toe.":"An extension belongs to a PLC — add a PLC first.",
"toegevoegd":"added","en aangesloten op":"and connected to"," — nog niet aangesloten, kies dat in het tabblad Verbinden.":" — not connected yet, choose that in the Connect tab.",
"verbonden · simulatie":"connected · simulation","geen IP":"no IP","niet gekoppeld":"not linked","geen UR-controller":"no UR controller","in de grijper van":"in the gripper of","metaal":"metal","kunststof":"plastic",
// tabs
"Overzicht":"Overview","Programma":"Program","Verbinden":"Connect","Bediening":"Control","Eigenschappen":"Properties","Opstelling & programma":"Setup & program",
"Kies links een apparaat voor Verbinden en Bediening":"Choose a device on the left for Connect and Control",
// overzicht
"bijv. 192.168.0.10":"e.g. 192.168.0.10","Dit is geen geldig IP-adres (vier getallen van 0–255, bijv. 192.168.0.10).":"This is not a valid IP address (four numbers from 0–255, e.g. 192.168.0.10).",
"bijv. PLC-Station-1":"e.g. PLC-Station-1","— nergens aangesloten —":"— not connected anywhere —","Apparaat":"Device","Apparaatnaam":"Device name","Hangt aan":"Attached to",
"Dit component gebruikt het IP-adres van zijn controller":"This component uses the IP address of its controller","niet aangesloten":"not connected",
"Alle apparaten in de opstelling":"All devices in the setup","Nog niets. Voeg links een controller toe.":"Nothing yet. Add a controller on the left.",
"Vul bij elk fysiek apparaat de":"For each physical device, enter the","in zoals het in de werkplaats heet (bijv. het label op de kast) en bij controllers en extensies het":"as it is called in the workshop (e.g. the label on the cabinet) and, for controllers and extensions, the",
". Componenten (lamp, cilinder, …) tonen het IP-adres van hun controller. Klik een regel om het apparaat te openen.":". Components (lamp, cylinder, …) show the IP address of their controller. Click a row to open the device.",
"Zo bouw je de opstelling na":"How to build the setup","toevoegen: een PLC of een UR-controller (+ Toevoegen, links bovenaan).":"add: a PLC or a UR controller (+ Add, top left).",
"(DC/RLY, IO-Link) erbij op de PLC. Controleer de byte-adressen met TIA Portal.":"(DC/RLY, IO-Link) on the PLC. Check the byte addresses in TIA Portal.","Controller":"Controller",
"kiezen (robot, cilinder, loopband, sensor, lamp) en bij":"choose (robot, cylinder, conveyor, sensor, lamp) and under","aan een controller of extensie hangen en een in- of uitgang kiezen.":"attach to a controller or extension and choose an input or output.",
"Component":"Component","Blokjes en tafels neerzetten; cilinders duwen ze, loopbanden vervoeren ze, robots pakken ze.":"Place blocks and tables; cylinders push them, conveyors carry them, robots pick them up.",
"Programma schrijven in het tabblad":"Write a program in the","en testen in":"tab and test it in","met hun bridge, onderin op":"with their bridge, then switch to","zetten en het programma afspelen op de echte apparaten.":"at the bottom and play the program on the real devices.",
"Bridges starten (op de pc naast de apparaten)":"Start bridges (on the PC next to the devices)","Hier hangt aan (":"Attached here (","Nog niets — voeg een extensie of component toe.":"Nothing yet — add an extension or component.","Nog geen componenten.":"No components yet.",
// verbinden
"Fysiek apparaat":"Physical device","Het IP-adres van de S7-1200 (zoals in TIA Portal). De naam en het IP-adres staan ook boven het apparaat in het 3D-beeld.":"The IP address of the S7-1200 (as in TIA Portal). The name and IP address also appear above the device in the 3D view.",
"Het IP-adres van de UR-robot (te zien op de pendant). De naam en het IP-adres staan ook boven het apparaat in het 3D-beeld.":"The IP address of the UR robot (shown on the pendant). The name and IP address also appear above the device in the 3D view.",
"Verbinding met de bridge":"Connection to the bridge","Verbreken":"Disconnect","Start eerst de bridge:":"Start the bridge first:",
"Modus is Fysiek: zodra deze controller verbonden is, lezen en schrijven programma's en bediening de echte apparaten.":"Mode is Physical: once this controller is connected, programs and controls read and write the real devices.",
"Modus is Simulatie: ook mét verbinding blijft alles in de simulatie. Zet onderin op Fysiek om de echte apparaten mee te laten doen.":"Mode is Simulation: even with a connection everything stays in the simulation. Switch to Physical at the bottom to include the real devices.",
"CPU stoppen/starten":"Stop/start CPU","STOP/START via het netwerk wordt door de S7-1200/1500 geweigerd. Gebruik een STP-instructie in je PLC-programma, de webserver van de CPU of TIA Portal.":"STOP/START over the network is refused by the S7-1200/1500. Use an STP instruction in your PLC program, the CPU web server or TIA Portal.",
"Niet verbonden.":"Not connected.","Hoe werkt":"How does","samen met de echte robot?":"work with the real robot?","Twin volgt de echte robot":"Twin follows the real robot",
"Het programma stuurt de echte robot pas aan als de modus onderin op":"The program only drives the real robot when the mode at the bottom is set to","staat — eerst voert de simulatie de stap uit, daarna de robot.":"— the simulation runs the step first, then the robot.",
"Robotbeheer":"Robot management","Wissel IP":"Switch IP","bridge schakelt naar":"bridge switches to","(vul eerst het IP-adres in)":"(enter the IP address first)","Vul eerst een geldig IP-adres in.":"Enter a valid IP address first.","Wissel":"Switch",
"Robot inschakelen en remmen lossen?\n\nDe robot komt onder spanning en kan daarna bewegen. Is de omgeving vrij en de noodstop binnen bereik?":"Power on the robot and release the brakes?\n\nThe robot will be energised and can then move. Is the area clear and the emergency stop within reach?",
"Inschakelen + remmen lossen gestart …":"Power on + brake release started …","Inschakelen + remmen lossen":"Power on + release brakes","Uitschakelen":"Power off","Status":"Status","Netwerkcheck gestart …":"Network check started …","Netwerkcheck":"Network check",
"Freedrive AAN? De robot wordt slap. Ondersteun de arm en houd de noodstop binnen bereik.":"Freedrive ON? The robot goes limp. Support the arm and keep the emergency stop within reach.","Freedrive aan":"Freedrive on","Freedrive uit":"Freedrive off",
"Aangesloten op":"Connected to","Een extensie praat via zijn PLC met de bridge; hij heeft geen eigen verbinding. Hij staat in het 3D-beeld automatisch naast de PLC.":"An extension talks to the bridge through its PLC; it has no connection of its own. In the 3D view it automatically sits next to the PLC.",
"Module":"Module","Type":"Type","Eerste ingangsbyte":"First input byte","Eerste uitgangsbyte":"First output byte","Poorten":"Ports","Bytes per poort":"Bytes per port","in en uit":"in and out","Aantal ingangen":"Number of inputs","Aantal uitgangen":"Number of outputs",
"Controleer de adressen in TIA Portal (apparaatweergave → I/O-adressen) zodat ze overeenkomen met de echte module. De byte-adressen bepalen ook welke signalen plc-bridge.js moet kennen (MODULESIGNALEN in plc-bridge.js).":"Check the addresses in TIA Portal (device view → I/O addresses) so they match the real module. The byte addresses also decide which signals plc-bridge.js must know (MODULESIGNALEN in plc-bridge.js).",
"Optioneel. Een IO-Link master heeft vaak een eigen IP-adres; een DC/RLY-module niet.":"Optional. An IO-Link master often has its own IP address; a DC/RLY module does not.",
"Controller / extensie":"Controller / extension","Een robot hoort aan een UR-controller. Voeg die eerst toe.":"A robot belongs to a UR controller. Add one first.","Kies waar dit component op is aangesloten.":"Choose what this component is connected to.",
"De verbinding met de echte robot loopt via de UR-controller. Ga naar de controller om te verbinden.":"The connection to the real robot runs through the UR controller. Go to the controller to connect.",
"Signalen":"Signals","Een signaal dat al door een ander component wordt gebruikt, staat in de lijst met  ▸ naam erachter.":"A signal already used by another component appears in the list with  ▸ name behind it.",
"Kies een":"Choose an","van de controller. Zonder signaal werkt het component alleen met de knoppen in het tabblad Bediening.":"of the controller. Without a signal the component only works with the buttons in the Control tab.","nog niet ingevuld bij":"not yet filled in for",
"Dit component heeft geen eigen IP-adres: het hangt aan":"This component has no IP address of its own: it is attached to","een controller":"a controller",". Geef het de naam die het fysiek heeft (bijv. op een label op de machine).":". Give it the name it has physically (e.g. on a label on the machine).",
"Verbonden met de echte robot":"Connected to the real robot","Verbonden met de echte PLC":"Connected to the real PLC","Verbonden met de robot-bridge":"Connected to the robot bridge","Verbinden …":"Connecting …",
"Bridge verbonden, wacht op de PLC …":"Bridge connected, waiting for the PLC …","Bridge verbonden, maar de PLC is niet bereikbaar":"Bridge connected, but the PLC is not reachable","Niet verbonden (simulatie)":"Not connected (simulation)",
"Vul een bridge-adres in dat met ws:// begint, bijv. ws://localhost:":"Enter a bridge address starting with ws://, e.g. ws://localhost:","Verbinden met":"Connecting to","via":"via","Ongeldig adres:":"Invalid address:",
": robot-bridge verbonden.":": robot bridge connected.","Kon niet verbinden met":"Could not connect to","— draait":"— is","verbinding met de robot verbroken":"connection to the robot lost",
": bridge verbroken — terug naar simulatie.":": bridge disconnected — back to simulation.",": PLC verbonden.":": PLC connected.",": bridge verbonden, maar de PLC zelf is niet bereikbaar.":": bridge connected, but the PLC itself is not reachable.",
"Netwerkcheck voor robot":"Network check for robot","Robot-bridge (alle UR-controllers, poorten oplopend vanaf 9090)":"Robot bridge (all UR controllers, ports ascending from 9090)","(let op: de bridge gebruikt 9090 + volgnummer)":"(note: the bridge uses 9090 + sequence number)","PLC-bridge voor":"PLC bridge for",
// bediening
"In- en uitgangen":"Inputs and outputs","Fysiek: klik een uitgang om hem te schakelen. Ingangen zijn alleen-lezen. Blauw omrand = gebruikt door een component (zweef erover voor de naam).":"Physical: click an output to switch it. Inputs are read-only. Blue outline = used by a component (hover for the name).",
"Simulatie: klik een uitgang of een ingang om hem te schakelen. Omrand = gebruikt door een component.":"Simulation: click an output or input to switch it. Outlined = used by a component.",
"Deze extensie is nergens op aangesloten.":"This extension is not connected to anything.","in- en uitgangen":"inputs and outputs","Zelfde regels als bij de PLC:":"Same rules as for the PLC:","fysiek, alleen uitgangen bedienbaar.":"physical, only outputs can be controlled.","simulatie, alles bedienbaar.":"simulation, everything can be controlled.",
"Gewrichten":"Joints","Basis":"Base","Schouder":"Shoulder","Elleboog":"Elbow","Pols 1":"Wrist 1","Pols 2":"Wrist 2","Pols 3":"Wrist 3",
"Sleep de gripper in het 3D-beeld (Shift = omhoog/omlaag). Of gebruik de knoppen: de gripper beweegt in het vlak van de robotvoet, de stand van de gripper blijft gelijk.":"Drag the gripper in the 3D view (Shift = up/down). Or use the buttons: the gripper moves in the frame of the robot base, the gripper orientation stays the same.",
"Stap (mm)":"Step (mm)","Stap (°)":"Step (°)","Daar kan de robot niet komen (buiten bereik of singulier).":"The robot cannot reach there (out of reach or singular).",
"In Fysiek-modus beweegt alleen de twin. Gebruik “Stuur huidige stand naar de robot” om de echte robot te laten volgen.":"In Physical mode only the twin moves. Use “Send current pose to the robot” to make the real robot follow.",
"Standen":"Poses","Home":"Home","Nulstand":"Zero pose","Naar pose":"Go to pose","Eigen standen sla je op in het tabblad":"You save your own poses in the","Grijper":"Gripper","Openen ":"Open ","Sluiten":"Close",
"Naar de echte robot":"To the real robot","De echte":"The real","gaat bewegen naar de huidige stand van de twin.":"will move to the current pose of the twin.","Is de omgeving vrij en de noodstop binnen bereik?":"Is the area clear and the emergency stop within reach?","Verstuurd:":"Sent:",
"Stuur huidige stand naar de robot":"Send current pose to the robot","Verbind de UR-controller (tabblad Verbinden van de controller) om de echte robot te bedienen.":"Connect the UR controller (Connect tab of the controller) to operate the real robot.",
"Signaal":"Signal","Waarde":"Value","Simuleer: schakel de sensor":"Simulate: switch the sensor","Een metalen blokje binnen":"A metal block within","mm van de blauwe voorkant (de bol) schakelt de sensor. Kunststof blokjes ziet hij niet.":"mm of the blue front (the ball) switches the sensor. It does not see plastic blocks.",
"Een blokje binnen":"A block within","mm van de sensorkop (de bol) schakelt de sensor.":"mm of the sensor head (the ball) switches the sensor.","Fysiek: de sensor toont het echte ingangssignaal.":"Physical: the sensor shows the real input signal.",
"Uitgang":"Output","Stand":"State","Schakel uitgang":"Switch output","Schakel lamp (niet gekoppeld)":"Switch lamp (not linked)","beweegt (":"moving (","Eindsch. uit":"End sw. extended","Eindsch. in":"End sw. retracted",
"Uitschuiven":"Extend","Terugtrekken":"Retract","De cilinder duwt blokjes die in zijn weg staan vooruit.":"The cylinder pushes blocks in its way forward.","Vooruit":"Forward","Achteruit":"Reverse","Stop":"Stop",
"Blokjes die op de band liggen reizen mee; aan het eind vallen ze eraf.":"Blocks lying on the belt travel along; at the end they fall off.","Dit object heeft niets te bedienen.":"This object has nothing to control.",
"AAN":"ON","uit":"off","aan":"on","vooruit":"forward","achteruit":"reverse","stil":"stopped","uitgeschoven":"extended","ingetrokken":"retracted","vast":"held","open":"open","dicht":"closed","dicht (blokje vast)":"closed (block held)",
// eigenschappen
"Algemeen":"General","Naam":"Name","Plaats in de werkruimte":"Position in the workspace","Een extensie staat automatisch rechts naast zijn PLC en beweegt mee als je de PLC verplaatst.":"An extension automatically sits to the right of its PLC and moves along when you move the PLC.",
"Z (onderkant)":"Z (bottom)","Draaiing":"Rotation","Ook te verplaatsen door te slepen in het 3D-beeld. Houd":"Can also be moved by dragging in the 3D view. Hold","ingedrukt om omhoog/omlaag te slepen,":"to drag up/down,","voor rasterloos.":"for free (no grid).",
" De werkrichting van dit component is de lokale X-as: draai het met Draaiing.":" The working direction of this component is the local X axis: turn it with Rotation.",
"Afmeting":"Dimensions","Kleur":"Colour","Montage":"Mounting","Sokkelhoogte":"Pedestal height","0 = de robot staat direct op het vlak waarop hij is neergezet (bijv. een tafel).":"0 = the robot stands directly on the surface where it was placed (e.g. a table).",
"Breedte":"Width","Diepte":"Depth","Hoogte":"Height","Materiaal":"Material","metaal (inductieve sensoren zien het)":"metal (inductive sensors see it)","kunststof (niet inductief)":"plastic (not inductive)",
"Inductief (metaal, kort bereik)":"Inductive (metal, short range)","Optisch / algemeen":"Optical / general","Detectie":"Detection","Blokje in bereik":"Block in range","Handmatig (zelf schakelen)":"Manual (switch yourself)","Bereik":"Range",
"Het bereik wordt gemeten vanaf de voorkant (+X, de lichtblauwe ring) tot het oppervlak van het blokje. Draai de sensor met Draaiing zodat hij naar het blokje wijst.":"The range is measured from the front (+X, the light blue ring) to the surface of the block. Turn the sensor with Rotation so it points at the block.",
"Het bereik wordt gemeten vanaf de sensorkop tot het oppervlak van het blokje.":"The range is measured from the sensor head to the surface of the block.","Lengte lijf":"Body length","Boring":"Bore","Asshoogte":"Axis height","Slag":"Stroke","Slagtijd":"Stroke time",
"De stang schuift uit in de lokale +X-richting. Zet de cilinder op dezelfde hoogte als het blokje (asshoogte ≈ halve blokhoogte plus de hoogte van de ondergrond).":"The rod extends in the local +X direction. Put the cylinder at the same height as the block (axis height ≈ half the block height plus the height of the surface).",
"Lengte":"Length","Vooruit = lokale +X-richting (de pijl op de band). Draai de band met Draaiing.":"Forward = local +X direction (the arrow on the belt). Turn the belt with Rotation.","Acties":"Actions","Dupliceren":"Duplicate","Verwijderen":"Delete",
"verwijderen?":"delete?","Er hangen":"There are","dingen aan; extensies worden mee verwijderd, componenten blijven staan maar zijn dan niet meer aangesloten.":"things attached; extensions are deleted too, components stay but are no longer connected.",
// programma
"Programma — voor alle apparaten samen":"Program — for all devices together","▶ Start":"▶ Start","Voorbeeld laden":"Load example","Wissen":"Clear","Het huidige programma vervangen door het voorbeeld?":"Replace the current program with the example?","Alle stappen wissen?":"Clear all steps?",
"Eerst testen in":"First test in",". Zet daarna onderin op":". Then switch to"," (met verbonden controllers) en druk op Start: hetzelfde programma draait dan op de echte apparaten.":" (with connected controllers) at the bottom and press Start: the same program then runs on the real devices.",
"Regels (zoals voorwaarden in TIA Portal)":"Rules (like conditions in TIA Portal)","draaien continu, naast het programma":"run continuously, alongside the program","Nog geen regels.":"No rules yet.","naam, bijv. Boven pakplek":"name, e.g. Above pick spot",
"+ Regel":"+ Rule","is aan zolang …":"is on while …","houdt vast (set/reset)":"latches (set/reset)","Zet aan wanneer":"Turn on when","Aan zolang":"On while","Zet uit wanneer (heeft voorrang)":"Turn off when (takes priority)",
"Van welke robot?":"Which robot?","Opgeslagen standen van de robots":"Saved robot poses","Geen robot gekozen.":"No robot selected.","Huidige stand opslaan":"Save current pose","Beweeg een robot in het tabblad Bediening naar een stand en sla hem hier op. Een stand is voor elke UR5e bruikbaar.":"Move a robot to a pose in the Control tab and save it here. A pose can be used by every UR5e.",
"Naar deze stand met de gekozen robot":"Go to this pose with the selected robot",
"Robot → stand":"Robot → pose","Robot → object":"Robot → object","Robot verplaats":"Robot move","Zet uitgang":"Set output","Wacht":"Wait","Wacht tot":"Wait until","Als":"If","Zolang":"While","Herhaal":"Repeat","Bericht":"Message","Klaar":"Done","Robot":"Robot",
"Naar een opgeslagen stand":"To a saved pose","Naar een blokje / doelplek / tafel":"To a block / target spot / table","Rechte verplaatsing (bijv. optillen)":"Straight move (e.g. lifting)","Grijper open / dicht":"Gripper open / closed","Componenten":"Components","Lamp, cilinder of loopband bedienen":"Operate lamp, cylinder or conveyor",
"Een uitgang van een PLC / UR-controller zetten":"Set an output of a PLC / UR controller","Wachten":"Waiting","Even wachten":"Wait a moment","Wacht tot een conditie waar is":"Wait until a condition is true","Besturing":"Flow control","Als … dan … anders":"If … then … else","als … dan … anders":"if … then … else","wacht tot":"wait until",
"Zolang een conditie waar is":"While a condition is true","Herhaal (n× of oneindig)":"Repeat (n× or forever)","Bericht in het logboek":"Message in the log","Dan":"Then","Anders":"Else","+ stap toevoegen …":"+ add step …","Welke robot voert dit uit?":"Which robot performs this?",
"(robot ontbreekt)":"(robot missing)","(sla eerst een stand op)":"(save a pose first)","erop / pakken":"on it / pick up","Hoogte erboven (mm)":"Height above (mm)","Beweegtype":"Move type","(component ontbreekt)":"(component missing)","Wacht tot de cilinder zijn eindstand heeft bereikt":"Wait until the cylinder has reached its end position",
"wacht tot klaar":"wait until done","kies een uitgang …":"choose an output …","keer (0 = oneindig)":"times (0 = forever)","Omhoog":"Up","Omlaag":"Down","Voorwaarde verwijderen":"Remove condition","+ voorwaarde":"+ condition","kies …":"choose …","is aan":"is on","is uit":"is off",
"Sensoren":"Sensors","Cilinders":"Cylinders","Robots":"Robots","is uitgeschoven":"is extended","is ingetrokken":"is retracted","houdt blokje vast":"is holding a block",": grijper open":": gripper open",": grijper is open":": gripper is open",
"een sensor uit de conditie bestaat niet meer":"a sensor in the condition no longer exists","het signaal van sensor “":"the signal of sensor “","” bestaat niet meer":"” no longer exists","” bestaat niet (meer)":"” does not exist (any more)","een cilinder uit de conditie bestaat niet meer":"a cylinder in the condition no longer exists","een robot uit de conditie bestaat niet meer":"a robot in the condition no longer exists","onbekende bron":"unknown source",
"de robot van deze stap bestaat niet (meer) — kies een robot in de stap":"the robot of this step does not exist (any more) — choose a robot in the step","het component van deze stap bestaat niet meer":"the component of this step no longer exists","bereikt zijn eindstand niet (":"does not reach its end position (","de echte eindschakelaar blijft uit":"the real end switch stays off","heeft geen uitgang voor achteruit gekoppeld":"has no reverse output linked","stand “":"pose “","het doelobject bestaat niet meer":"the target object no longer exists",
"Het programma is leeg. Voeg stappen toe of laad het voorbeeld.":"The program is empty. Add steps or load the example.","Modus is Fysiek, maar er is geen controller verbonden. Verbind er een, of kies onderin Simulatie.":"Mode is Physical, but no controller is connected. Connect one, or choose Simulation at the bottom.",
"Dit programma stuurt de ECHTE apparaten aan (":"This program drives the REAL devices (",").\n\nElke robotbeweging wordt eerst in de simulatie gedaan en daarna door de echte robot.\nLET OP: er is geen botsingsdetectie met objecten in de werkruimte.\nIs de omgeving vrij en de noodstop binnen bereik?":").\n\nEvery robot move is first done in the simulation and then by the real robot.\nNOTE: there is no collision detection with objects in the workspace.\nIs the area clear and the emergency stop within reach?",
"Programma gestart":"Program started"," — FYSIEK op":" — PHYSICAL on"," — simulatie":" — simulation","Programma klaar.":"Program finished.","Programma gestopt.":"Program stopped.","Programma gestopt:":"Program stopped:","Gestopt door fout:":"Stopped by error:",
" controllers verbonden — die draaien echt":" controllers connected — these run for real"," verbonden maar niet actief (simulatie)":" connected but not active (simulation)","alleen simulatie":"simulation only","Stop eerst het programma voordat je van modus wisselt.":"Stop the program before switching mode.",
"Er is nog geen controller verbonden. Verbind eerst een PLC of UR-controller (tabblad Verbinden van de controller).":"No controller is connected yet. Connect a PLC or UR controller first (Connect tab of the controller).",
"Modus FYSIEK: programma's, regels en bediening sturen nu de ECHTE apparaten aan:\n  • ":"PHYSICAL mode: programs, rules and controls now drive the REAL devices:\n  • ","\n\nBlijven simulatie (niet verbonden):\n  • ":"\n\nStay simulation (not connected):\n  • ","\n\nDe simulatie controleert geen botsingen. Is de omgeving vrij en de noodstop binnen bereik?":"\n\nThe simulation does not check for collisions. Is the area clear and the emergency stop within reach?",
"Modus: FYSIEK — de verbonden apparaten doen mee.":"Mode: PHYSICAL — the connected devices take part.","Modus: Simulatie — de apparaten worden niet aangestuurd.":"Mode: Simulation — the devices are not driven.","Regels actief.":"Rules active.","Regels gestopt.":"Rules stopped.","Regel “":"Rule “",
"Voor het voorbeeld heb je minstens een robot, een blokje en een doelplek nodig (+ Toevoegen).":"For the example you need at least a robot, a block and a target spot (+ Add).","Start: alle robots naar Home":"Start: all robots to Home","zet het blokje op de aanvoertafel":"puts the block on the feed table","duwt het blokje op de loopband":"pushes the block onto the conveyor",
"loopt tot":"runs until","het blokje ziet":"sees the block","pakt het blokje van de band":"picks the block off the belt","Lamp bij sensor 1":"Lamp at sensor 1","Voorbeeldprogramma geladen. Zet het blokje terug op de voorraad om opnieuw te starten.":"Example program loaded. Put the block back on the stock to start again.",
"Rechte beweging (MoveP) van":"Straight move (MoveP) of","gestopt: doel onbereikbaar of singulier.":"stopped: target unreachable or singular.","Robot niet verbonden — commando niet verstuurd.":"Robot not connected — command not sent.","robot niet verbonden":"robot not connected","robot gaf geen antwoord (time-out)":"robot gave no answer (time-out)","beweging onderbroken":"move interrupted",
"rechte beweging (MoveP) naar":"straight move (MoveP) to","lukt niet":"failed","doel “":"target “","” is voor de robot onbereikbaar (":"” is unreachable for the robot (","mm afwijking)":"mm deviation)","losgelaten door":"released by","vastgepakt door":"picked up by",
// signalen/ctl
"CPU ingangen":"CPU inputs","CPU uitgangen":"CPU outputs","CPU analoog":"CPU analogue","— ingangen":"— inputs","Standaard ingang":"Standard input","Configureerbare ingang":"Configurable input","Standaard uitgang":"Standard output","Configureerbare uitgang":"Configurable output","Digitale I/O":"Digital I/O",
"signaal “":"signal “","” bestaat niet (meer) — is de controller of extensie verwijderd?":"” does not exist (any more) — was the controller or extension removed?","” is een ingang en kan niet worden geschreven":"” is an input and cannot be written","— niet gekoppeld —":"— not linked —","Geen signalen.":"No signals.",
" — gebruikt door:":" — used by:"," — vrij":" — free"," (alleen lezen)":" (read-only)"," (klik = simuleer ingang)":" (click = simulate input)","Stuur":"Send",
"Onbekend bestandstype: .":"Unknown file type: .","De CAD-kernel is nog niet klaar of ontbreekt (occt-import-js.js naast dit bestand). STL werkt altijd.":"The CAD kernel is not ready yet or is missing (occt-import-js.js next to this file). STL always works.","wordt gelezen …":"is being read …","CAD-model geladen:":"CAD model loaded:","Inlezen mislukt:":"Reading failed:",
"Opstelling, programma en regels opgeslagen als .json (Downloads).":"Setup, program and rules saved as .json (Downloads).","Werkruimte geopend:":"Workspace opened:","Kon het bestand niet openen:":"Could not open the file:","Vorige werkruimte hersteld.":"Previous workspace restored.","Vorige werkruimte kon niet worden hersteld:":"Previous workspace could not be restored:",
"Werkruimte gestart. Klik links een apparaat of in het 3D-beeld — of druk op ▶ Start voor het voorbeeld.":"Workspace started. Click a device on the left or in the 3D view — or press ▶ Start for the example.","kon niet worden geladen:":"could not be loaded:","CAD-model “":"CAD model “",
"⬚ Selecteren":"⬚ Select","✥ Positioneren":"✥ Position","🦾 Vrije stand":"🦾 Free move","Selecteren":"Select","Positioneren":"Position","Apparatuur":"Equipment","Annuleren":"Cancel",
"Selecteren en verplaatsen (Esc)":"Select and move (Esc)","Positioneren met pijlen en ringen":"Position with arrows and rings","Vrije stand: gewrichten met de muis instellen":"Free move: set the joints with the mouse",
"Slepen op een object = verplaatsen · Middelste knop = draaien · Ctrl + middelste = pannen · Shift + middelste = zoomen · Wiel = zoomen":"Drag an object = move · Middle button = rotate · Ctrl + middle = pan · Shift + middle = zoom · Wheel = zoom",
"Positioneren: sleep een pijl (verschuiven) of ring (kantelen/draaien) · Alt = rasterloos":"Position: drag an arrow (move) or ring (tilt/rotate) · Alt = no grid",
"Vrije stand: sleep een schakel van de robot (gewricht) of de gripper (hele arm, Shift = omhoog/omlaag) · cilinder: sleep de stang":"Free move: drag a link of the robot (joint) or the gripper (whole arm, Shift = up/down) · cylinder: drag the rod",
"Dit kan niet ongedaan gemaakt worden.":"This cannot be undone.","Deze waarschuwing niet meer tonen":"Do not show this warning again","Waarschuwing tonen bij verwijderen (ook met de Del-toets)":"Show a warning when deleting (also with the Del key)",
"Pak de robotarm bij een schakel of bij de gripper.":"Grab the robot arm by a link or by the gripper.","Dit apparaat heeft geen gewrichten om vrij te bewegen.":"This device has no joints to move freely.","Fysiek: deze cilinder volgt het echte signaal.":"Physical: this cylinder follows the real signal.",
"Rx, Ry en Rz draaien om de vaste assen van de werkruimte (Rz = om de verticale as; een tafel kantel je met Rx of Ry). Sneller: kies bovenin het 3D-beeld":"Rx, Ry and Rz rotate about the fixed axes of the workspace (Rz = about the vertical axis; tilt a table with Rx or Ry). Faster: choose, at the top of the 3D view,",
"en sleep de pijlen en ringen. Houd":"and drag the arrows and rings. Hold","ingedrukt voor rasterloos.":"for no grid.",
" De werkrichting van dit component is de lokale X-as: draai het met Rz.":" The working direction of this component is the local X axis: turn it with Rz.",
"Vooruit = lokale +X-richting (de pijl op de band). Draai de band met Rz.":"Forward = local +X direction (the arrow on the belt). Turn the belt with Rz.",
"Kies bovenin het 3D-beeld Vrije stand en sleep een schakel (gewricht) of de gripper (Shift = omhoog/omlaag). Of gebruik de knoppen: de gripper beweegt in het vlak van de robotvoet, de stand van de gripper blijft gelijk.":"Choose Free move at the top of the 3D view and drag a link (joint) or the gripper (Shift = up/down). Or use the buttons: the gripper moves in the frame of the robot base, the gripper orientation stays the same.",
"Iso":"Iso","Voor":"Front","Achter":"Back","Links":"Left","Rechts":"Right","Boven":"Top","Onder":"Bottom","Passend":"Fit","Standaardaanzichten (toetsen 1–7, F = alles in beeld)":"Standard views (keys 1–7, F = fit all)",
"🔗 Koppelen":"🔗 Mate","Koppelen":"Mate","Koppelen: kies twee vlakken (zoals mates in SolidWorks)":"Mate: choose two faces (like mates in SolidWorks)","Bematingen":"Dimensions",
"Afstanden en hoeken van koppelingen in het 3D-beeld (dubbelklik op een maat om hem te wijzigen)":"Distances and angles of mates in the 3D view (double-click a dimension to change it)",
"Koppelen: klik eerst een vlak van het object dat blijft staan, dan een vlak van het object dat meebeweegt · Esc = stoppen":"Mate: first click a face of the object that stays, then a face of the object that moves along · Esc = stop",
"Samenvallend (vlakken tegen elkaar)":"Coincident (faces against each other)","Afstand (vlakken op afstand)":"Distance (faces apart)","Parallel":"Parallel","Haaks":"Perpendicular","Hoek":"Angle","Midden op midden":"Centre to centre","Vergrendelen (vaste stand)":"Lock (fixed pose)",
"Rechts (+X)":"Right (+X)","Links (−X)":"Left (−X)","Achter (+Y)":"Back (+Y)","Voor (−Y)":"Front (−Y)","Koppelingen (mates)":"Mates",
"Een koppeling legt een vlak van het ene object vast ten opzichte van een vlak van het andere, zoals in SolidWorks. Het tweede object beweegt mee; de vrije richtingen blijven te slepen.":"A mate fixes a face of one object relative to a face of another, as in SolidWorks. The second object moves along; the free directions can still be dragged.",
"Nog geen koppelingen.":"No mates yet.","Soort":"Type","Afstand":"Distance","Omkeren (zelfde richting in plaats van tegen elkaar)":"Flip (same direction instead of facing each other)","beweegt mee":"moves along","Wissel:":"Swap:","Koppeling verwijderen":"Delete mate","+ Koppeling maken":"+ Create mate",
"Het andere object gaat meebewegen":"The other object will move along",
"Koppelen: klik een vlak op het object dat blijft staan, daarna een vlak op het object dat meebeweegt.":"Mate: click a face on the object that stays, then a face on the object that moves along.",
"Vlak 1:":"Face 1:","Kies nu het vlak van het object dat meebeweegt.":"Now choose the face of the object that moves along.","Kies het tweede vlak op een ander object.":"Choose the second face on another object.",
"Koppeling gemaakt:":"Mate created:","Pas het type aan in Eigenschappen → Koppelingen.":"Change the type in Properties → Mates.","Hoek (°)":"Angle (°)","Afstand (mm)":"Distance (mm)",
"Twin volgt het fysieke apparaat":"Twin follows the physical device","Twin volgt de fysieke robot (live)":"Twin follows the physical robot (live)","Twin toont de fysieke in- en uitgangen (live)":"Twin shows the physical inputs and outputs (live)",
"Nog niet verbonden: verbind eerst de controller (tabblad Verbinden). Daarna beweegt de twin direct mee.":"Not connected yet: connect the controller first (Connect tab). The twin then moves along directly.",
"Aan: de twin-arm en de grijper bewegen direct mee met de echte robot. Zelf bewegen kan dan niet.":"On: the twin arm and gripper move directly with the real robot. You cannot move it yourself then.","Uit: de twin beweegt alleen zelf.":"Off: the twin only moves by itself.",
"Aan: cilinders, lampen, loopbanden en sensoren in de twin tonen de echte signalen van deze controller, ook in Simulatie.":"On: cylinders, lamps, conveyors and sensors in the twin show the real signals of this controller, also in Simulation.",
"Uit: in Simulatie blijven de signalen virtueel. In Fysiek zie je altijd de echte signalen.":"Off: in Simulation the signals stay virtual. In Physical you always see the real signals.",
"De twin volgt nu de echte robot. Zet “Twin volgt de fysieke robot” uit om zelf te bewegen.":"The twin is now following the real robot. Turn off “Twin follows the physical robot” to move it yourself.",
"Opening":"Opening",
"Vrije stand: sleep een schakel van de robot (gewricht), de gripper (hele arm, Shift = omhoog/omlaag) of een vinger (open/dicht) · cilinder: sleep de stang":"Free move: drag a link of the robot (joint), the gripper (whole arm, Shift = up/down) or a finger (open/close) · cylinder: drag the rod",
"Waypoints":"Waypoints","Waypoint opslaan":"Save waypoint","● Waypoint opslaan":"● Save waypoint","Freedrive":"Freedrive","Aan":"On","Uit":"Off","niet verbonden":"not connected","twin volgt":"twin follows","twin volgt niet":"twin does not follow",
"naam (leeg = automatisch)":"name (empty = automatic)","Slaat de huidige stand van de robot op":"Saves the current pose of the robot","Verbind eerst de UR-controller":"Connect the UR controller first",
"1 Freedrive aan en de arm met de hand in positie zetten (de twin beweegt mee) · 2 Waypoint opslaan · 3 Grijper bedienen waar nodig · 4 Volgende plek. Daarna alles als programma toevoegen.":"1 Freedrive on and move the arm into position by hand (the twin moves along) · 2 Save waypoint · 3 Operate the gripper where needed · 4 Next position. Then add everything as a program.",
"Waypoints in het 3D-beeld tonen":"Show waypoints in the 3D view","Nog geen waypoints.":"No waypoints yet.","grijper":"gripper","Twin naar dit waypoint":"Twin to this waypoint","Echte robot naar dit waypoint":"Real robot to this waypoint","Zet in het programma":"Put in the program",
"→ twin":"→ twin","→ echte robot":"→ real robot","+ programma":"+ program","Alle waypoints → programma":"All waypoints → program","Waypoints van de gekozen robot in het 3D-beeld":"Waypoints of the selected robot in the 3D view",
"Opgeslagen:":"Saved:","Kies eerst een robot.":"Choose a robot first.","Die naam bestaat al.":"That name already exists.","Er zijn nog geen waypoints.":"There are no waypoints yet.","De echte robot is niet verbonden.":"The real robot is not connected.",
"Toch verwijderen?":"Delete anyway?","programmastap(pen) gebruikt.":"program step(s). ","wordt in":"is used in","gaat bewegen naar":"will move to",
"waypoints als programmastappen toegevoegd (met grijperstappen waar de grijper wisselt). Bekijk ze in het tabblad Programma.":"waypoints added as program steps (with gripper steps where the gripper changes). See them in the Program tab.",
"Freedrive AAN — beweeg de robot met de hand; de twin beweegt mee.":"Freedrive ON — move the robot by hand; the twin moves along.","Freedrive uit.":"Freedrive off.",
"actieve robot":"active robot","terugtrekken":"retract","uitschuiven":"extend","uitlijnen":"align","verbinden":"connect","erboven":"above","openen":"open","sluiten":"close","UR5e-links":"UR5e-left","UR5e-rechts":"UR5e-right","Openen":"Open","uitgangen":"outputs","ingangen":"inputs","uitgang":"output","ingang":"input","simulatie":"simulation","IP-adres":"IP address","Bridge-adres":"Bridge address","relais-uitgangen":"relay outputs","eindIn":"end in","eindUit":"end out","apparaatnaam":"device name","IP-adres ":"IP address ","· aan ":"· attached to ","(van ":"(from ","CAD-kernel geladen — klaar om een STEP/IGES-bestand in te laden.":"CAD kernel loaded — ready to import a STEP/IGES file.","Stoppen":"Stop","Starten":"Start","Camera":"Camera"
};

/* ---------------- Lineaire as / slede (7e as): alleen toegevoegd als de sleutel nog niet bestaat ---------------- */
Object.entries({
"Stand lezen (remote control aan)":"Read position (remote control on)","Lezen en sturen via de bridge (remote control aan)":"Read and send via the bridge (remote control on)","Lezen en sturen via een pendantprogramma":"Read and send via a pendant program",
"Stap 1: alleen de stand lezen (pendantprogramma)":"Step 1: read the position only (pendant program)","Stap 2: lezen en sturen (pendantprogramma)":"Step 2: read and send (pendant program)","Stap 3: via de bridge (remote control aan)":"Step 3: via the bridge (remote control on)",
"Via de bridge (remote control aan)":"Via the bridge (remote control on)","Programma op de pendant (registers)":"Program on the pendant (registers)","Vereist remote control op de pendant en een geïnitialiseerde slide. De bridge stuurt één klein programma naar de controller dat de stand schrijft en opdrachten uitvoert via de daemon van de slidekit-URCap. Er hoeft niets op de pendant te draaien.":"Needs remote control on the pendant and an initialised slide. The bridge sends one small program to the controller that writes the position and runs commands through the slidekit URCap daemon. Nothing has to run on the pendant.",
"Programma op de pendant (via registers)":"Program on the pendant (via registers)","Los script naar de controller (remote control nodig)":"Loose script to the controller (needs remote control)","Programma voor de pendant":"Program for the pendant","Kopieer programma":"Copy program","Programma gekopieerd.":"Program copied.","Selecteer de tekst hierboven en kopieer hem.":"Select the text above and copy it.",
"Nulpunt as":"Axis zero","Nu = begin":"Now = start","Zet de huidige stand van de echte as als begin van de slag (0)":"Set the current real axis position as the start of the stroke (0)","Richting":"Direction","omkeren (de as telt de andere kant op)":"reverse (the axis counts the other way)","Nog geen echte stand ontvangen.":"No real position received yet.","(as)  →":"(axis)  →","(twin)":"(twin)",
"Daemon-poort":"Daemon port","echte stand volgen (get_position van de daemon)":"follow the real position (daemon get_position)",
"Versnellen":"Acceleration","Afremmen":"Deceleration","Stand lezen":"Read position","echte stand volgen (get_slidekit_position)":"follow the real position (get_slidekit_position)","Register":"Register","Echte stand":"Real position","volgen staat uit":"following is off","geen gegevens (bridge, register of URCap?)":"no data (bridge, register or URCap?)",
"+ Montagepunt koppelen":"+ Mate mounting points","+ Vlakken koppelen":"+ Mate faces","Montagepunt":"Mounting point","Punt op punt (montagepunten)":"Point to point (mounting points)","Midden van de montageplaat op het midden van de robotvoet leggen. Beweegt de plaat, dan beweegt de robot mee.":"Put the centre of the mounting plate on the centre of the robot base. When the plate moves, the robot moves along.","Montagepunten: klik eerst het object dat blijft staan (de slede), daarna het object dat meebeweegt (de robot).":"Mounting points: first click the object that stays (the slide), then the object that moves along (the robot).","Montagepunt 1:":"Mounting point 1:","Klik nu het object dat meebeweegt (bijvoorbeeld de robot).":"Now click the object that moves along (for example the robot).",
"Lineaire as / slede (7e as)":"Linear axis / slide (7th axis)","Slede (7e as)":"Slide (7th axis)","Slede aansturen":"Control the slide","Slede":"Slide",
"De lineaire as verplaatsen (alles op de plaat gaat mee)":"Move the linear axis (everything on the plate moves along)",
"naar positie (mm)":"to position (mm)","naar het begin":"to the start","naar het midden":"to the middle","naar het einde":"to the end","onder een object":"under an object",
"Welke slede?":"Which slide?","(slede ontbreekt)":"(slide missing)","Stand van de plaat, 0 = begin van de slag":"Position of the plate, 0 = start of the stroke",
"Extra afstand langs de rail (mm)":"Extra distance along the rail (mm)","Volgende stap pas starten als de slede er is":"Start the next step only when the slide has arrived",
"Positie":"Position","Doelstand":"Target position","beweegt":"moving","Begin":"Start","Midden":"Middle","Einde":"End","Snelheid":"Speed",
"Stuur naar de echte as":"Send to the real axis","Stuurt de URScript van de slede naar de echte robot":"Sends the slide's URScript to the real robot",
"De echte slede gaat naar":"The real slide will go to","Is de omgeving vrij (ook voor de robot op de plaat) en de noodstop binnen bereik?":"Is the area clear (also for the robot on the plate) and the emergency stop within reach?",
"De twin beweegt altijd mee. In de modus Fysiek stuurt een programmastap ook de echte as aan.":"The twin always moves along. In Physical mode a program step also drives the real axis.",
"Alleen simulatie. Kies bij Verbinden → Slede aansturen hoe de echte as wordt aangestuurd.":"Simulation only. Choose under Connect → Control the slide how the real axis is driven.",
"Slag":"Stroke","De slag ligt tussen 900 en 2000 mm en hangt af van de lead die je kiest. Zet hier dezelfde waarde als bij de echte as.":"The stroke is between 900 and 2000 mm and depends on the lead you choose. Enter the same value as on the real axis.",
"De snelheid is alleen voor de twin en voor de wachttijd bij de echte as. Pas hem aan op de instelling van de echte as.":"The speed is only for the twin and for the wait time on the real axis. Match it to the setting of the real axis.",
"Afmeting rail":"Rail size","Plaat lengte":"Plate length","Plaat dikte":"Plate thickness","Lengte":"Length","Breedte":"Width","Hoogte":"Height",
"Standaard: 2250 × 150 × 80 mm (lengte × breedte × hoogte). De plaat past zich aan de breedte van de rail aan.":"Default: 2250 × 150 × 80 mm (length × width × height). The plate follows the width of the rail.",
"Op de plaat":"On the plate","Met de knop zet je een object midden op de plaat en koppel je het vast: het beweegt dan mee. Je kunt ook zelf koppelen (Koppelen bovenin): kies het vlak Boven van de slede, dat is de plaat, en de onderkant van het object. Vink hieronder aan wat verder mee moet bewegen. Blokjes die op de plaat liggen bewegen vanzelf mee.":"The button puts an object in the middle of the plate and mates it: it then moves along. You can also mate it yourself (Mate at the top): choose the Top face of the slide, which is the plate, and the bottom of the object. Tick below what else must move along. Blocks lying on the plate move along automatically.",
"Blokjes op de plaat":"Blocks on the plate","gaan mee":"move along","Zet het midden van dit object op het midden van de plaat en koppel het vast":"Put the middle of this object on the middle of the plate and mate it",
"Nog niets om op de plaat te zetten. Voeg bijvoorbeeld een robot toe.":"Nothing to put on the plate yet. Add a robot, for example.",
"Alleen simulatie":"Simulation only","URScript via de UR-controller (URCap)":"URScript via the UR controller (URCap)",
"Schrijf de opdracht zoals de URCap van de slede hem verwacht. Gebruik {pos} voor de stand in mm, {pos_m} voor meter en {snelheid} voor mm/s. Voorbeeld van de vorm: functienaam({pos_m}, {snelheid_m})":"Write the command the way the slide's URCap expects it. Use {pos} for the position in mm, {pos_m} for metres and {snelheid} for mm/s. Example of the form: function_name({pos_m}, {snelheid_m})",
"bijv. naam_van_de_functie({pos_m})":"e.g. function_name({pos_m})","Extra wachttijd":"Extra wait time",
"De bridge stuurt dit als URScript naar de controller en wacht daarna: afstand gedeeld door de snelheid plus de extra wachttijd. Controleer de opdracht eerst op de pendant. De slede moet aan de UR-controller van de robot hangen die op de plaat staat.":"The bridge sends this as URScript to the controller and then waits: distance divided by speed plus the extra wait time. Test the command on the pendant first. The slide must be connected to the UR controller of the robot that stands on the plate.",
"De twin beweegt de slede, de echte as doet niets. Kies hierboven de URScript-route om de echte as mee te laten gaan in de modus Fysiek.":"The twin moves the slide, the real axis does nothing. Choose the URScript route above to let the real axis follow in Physical mode.",
"staat nu op de plaat van":"is now on the plate of","en beweegt mee.":"and moves along.",
"Slede “":"Slide “","ligt buiten de slag (0–":"is outside the stroke (0–"," mm). De stand wordt begrensd.":" mm). The position is limited.",
"de slede van deze stap bestaat niet (meer) — kies een slede in de stap":"the slide of this step no longer exists — choose a slide in the step",
"het doelobject van de slede-stap bestaat niet meer":"the target object of the slide step no longer exists","bereikt zijn doelstand niet (time-out)":"does not reach its target position (time-out)",
"hang de slede aan de UR-controller van de robot (tabblad Verbinden van de slede)":"connect the slide to the UR controller of the robot (Connect tab of the slide)",
"vul bij de slede eerst de URScript in (tabblad Verbinden → Slede aansturen)":"enter the URScript for the slide first (Connect tab → Control the slide)","Slede: ":"Slide: ",
"→ onder":"→ under","→ begin":"→ start","→ midden":"→ middle","→ einde":"→ end","Op de plaat":"On the plate",
}).forEach(([k, v]) => { if(!(k in VERT_EN)) VERT_EN[k] = v; });

/* ---------------- Motor ---------------- */
let TAAL = "nl";
try { TAAL = localStorage.getItem("ur5twin_taal") || "nl"; } catch(e){}
const _vEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const _vDeel = k => (/^[\p{L}\d]/u.test(k) ? "(?<![\\p{L}\\d])" : "") + _vEsc(k) + (/[\p{L}\d]$/u.test(k) ? "(?![\\p{L}\\d])" : "");
const _vCache = new Map();
let _vSub, _vRe, _vTrim;
/* opnieuw opbouwen als er later teksten bij VERT_EN komen (bijv. u_onderhoud_en.js) */
function vertHerbouw(){
  _vSub = Object.keys(VERT_EN).filter(k => k.trim().length >= 2).sort((a, b) => b.length - a.length);
  _vRe = new RegExp(_vSub.map(_vDeel).join("|"), "gu");
  _vTrim = {};
  Object.keys(VERT_EN).forEach(k => { _vTrim[k.trim()] = VERT_EN[k]; });
  _vCache.clear();
}
vertHerbouw();
function vert(t){
  if(TAAL !== "en" || !t) return t;
  const kaal = t.trim();
  if(!kaal) return t;
  if(Object.prototype.hasOwnProperty.call(_vTrim, kaal)) return t.replace(kaal, () => _vTrim[kaal]);
  let r = _vCache.get(t);
  if(r === undefined){
    r = t.replace(_vRe, m => VERT_EN[m] != null ? VERT_EN[m] : m);
    if(_vCache.size > 3000) _vCache.clear();
    _vCache.set(t, r);
  }
  return r;
}
const _vNode = new WeakMap();
const _vAttrs = ["title", "placeholder", "aria-label"];
function vertTekstknoop(n){
  const rec = _vNode.get(n);
  if(rec && n.data === rec.t) return;                       // al vertaald, niets veranderd
  const nieuw = vert(n.data);
  if(nieuw !== n.data){ _vNode.set(n, {o: n.data, t: nieuw}); n.data = nieuw; }
  else if(rec) _vNode.delete(n);
}
function vertElement(e){
  if(!e.getAttribute) return;
  const rec = e.__vattr || (e.__vattr = {});
  _vAttrs.forEach(a => {
    const cur = e.getAttribute(a);
    if(cur == null) return;
    if(rec[a] && rec[a].t === cur) return;
    const nieuw = vert(cur);
    if(nieuw !== cur){ rec[a] = {o: cur, t: nieuw}; e.setAttribute(a, nieuw); } else delete rec[a];
  });
}
function vertBoom(wortel){
  if(wortel.nodeType === 3){ vertTekstknoop(wortel); return; }
  if(wortel.nodeType !== 1) return;
  if(/^(SCRIPT|STYLE|TEXTAREA)$/.test(wortel.tagName)) return;
  vertElement(wortel);
  const w = document.createTreeWalker(wortel, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let n;
  while((n = w.nextNode())){
    if(n.nodeType === 3){ if(n.parentNode && !/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.tagName)) vertTekstknoop(n); }
    else vertElement(n);
  }
}
function herstelBoom(wortel){
  const w = document.createTreeWalker(wortel, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let n;
  while((n = w.nextNode())){
    if(n.nodeType === 3){ const r = _vNode.get(n); if(r && n.data === r.t){ n.data = r.o; } _vNode.delete(n); }
    else if(n.__vattr){ Object.keys(n.__vattr).forEach(a => { const r = n.__vattr[a]; if(r && n.getAttribute(a) === r.t) n.setAttribute(a, r.o); }); n.__vattr = {}; }
  }
}
const _vObs = new MutationObserver(lijst => {
  if(TAAL !== "en") return;
  for(const m of lijst){
    if(m.type === "characterData") vertTekstknoop(m.target);
    else if(m.type === "attributes") vertElement(m.target);
    else m.addedNodes.forEach(vertBoom);
  }
});
function taalToepassen(){
  document.documentElement.lang = TAAL;
  document.querySelectorAll("[data-taal-label]").forEach(e => e.classList.toggle("actief", e.dataset.taalLabel === TAAL));
  const tg = document.getElementById("taalToggle"); if(tg) tg.checked = TAAL === "en";
  if(TAAL === "en") vertBoom(document.body); else herstelBoom(document.body);
}
(function(){
  const _confirm = window.confirm.bind(window), _alert = window.alert.bind(window);
  window.confirm = m => _confirm(vert(m));
  window.alert = m => _alert(vert(m));
  _vObs.observe(document.body, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: _vAttrs});
  document.getElementById("taalToggle").addEventListener("change", e => {
    TAAL = e.target.checked ? "en" : "nl";
    try { localStorage.setItem("ur5twin_taal", TAAL); } catch(x){}
    taalToepassen();
  });
  taalToepassen();
})();
