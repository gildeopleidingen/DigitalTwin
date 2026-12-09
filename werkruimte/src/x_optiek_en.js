/* Engelse teksten voor optiek (w_optiek.js) */
Object.assign(VERT_EN, {
"Laserstraler":"Laser emitter","Straalverdeler":"Beam splitter","Spiegel":"Mirror","HRTS (gedempte spiegel)":"HRTS (damped mirror)","Schietschijf":"Target",
"Optiek (interferometer)":"Optics (interferometer)","Optiek":"Optics","Nog geen optische onderdelen. Kies + Toevoegen → Laserstraler.":"No optical parts yet. Choose + Add → Laser emitter.",
"Laser":"Laser","Laser aan":"Laser on","Golflengte":"Wavelength","Hoogte straal":"Beam height",
"Hoogte van het midden van de straal boven de voet. Zet alle onderdelen op dezelfde hoogte, anders mist de straal.":"Height of the beam centre above the base. Put all parts at the same height, or the beam will miss.",
"De laser straalt langs zijn lokale X-as (de kop). Draai hem met Rz.":"The laser emits along its local X axis (the head). Turn it with Rz.",
"Stralen tonen":"Show beams","Terugstraal apart tekenen":"Draw return beam separately","Verschuiving":"Offset",
"Rood = heenstraal. Oranje = terugstraal (na een spiegel of HRTS), iets opzij getekend. Magenta = samengevoegde straal op de schietschijf. In het echt lopen heen- en terugstraal over elkaar. De getekende dikte is alleen voor het zicht.":"Red = outgoing beam. Orange = return beam (after a mirror or HRTS), drawn slightly to the side. Magenta = recombined beam on the target. In reality the outgoing and return beams overlap. The drawn thickness is only for visibility.","Dikte getekende straal":"Drawn beam thickness",
"Splitshoek":"Split angle","Weerkaatst":"Reflected","Diameter":"Diameter","Diameter spiegel":"Mirror diameter","Kaatshoek":"Reflection angle",
"Een straal langs de lokale X-as gaat voor een deel rechtdoor. De rest kaatst af onder de splitshoek: positief naar links (+Y), negatief naar rechts. Michelson: 90°. Einstein Telescoop (driehoek): 60°. Komt de straal van een andere kant, dan geldt de spiegelwet. Draai de verdeler met Rz.":"A beam along the local X axis partly goes straight on. The rest reflects at the split angle: positive to the left (+Y), negative to the right. Michelson: 90°. Einstein Telescope (triangle): 60°. If the beam comes from another side, the law of reflection applies. Turn the splitter with Rz.",
"HRTS-spiegel":"HRTS mirror","HRTS-opbouw":"HRTS build-up",
"180° = de straal gaat recht terug naar waar hij vandaan kwam. Het magenta pijltje wijst naar de spiegelende kant. Draai met Rz om te richten.":"180° = the beam goes straight back to where it came from. The magenta arrow points to the reflecting side. Turn with Rz to aim.",
"Groen = passieve demping (veren). Magenta = actieve demping (actuatoren). De spiegel staat bovenop.":"Green = passive damping (springs). Magenta = active damping (actuators). The mirror sits on top.",
"Schietschijf: waar raakt de straal?":"Target: where does the beam hit?","Geen straal op de schijf.":"No beam on the target.",
"Straal":"Beam","Horizontaal":"Horizontal","Verticaal":"Vertical","Vermogen":"Power","heenstraal":"outgoing beam","terugstraal":"return beam","samengevoegd":"recombined",
"Grootste afstand tussen de stippen: ":"Largest distance between the spots: ",". Liggen de stralen precies op elkaar, dan is dat 0,00 mm.":". If the beams overlap exactly, this is 0.00 mm.",
"Gemeten vanaf het midden van de schijf. Horizontaal: positief = naar rechts, gezien vanuit de aankomende straal. Verticaal: positief = omhoog.":"Measured from the centre of the target. Horizontal: positive = to the right, seen from the incoming beam. Vertical: positive = up.",
"Breedte":"Width","Diepte":"Depth",
"Interferogram (wat de schijf ziet)":"Interferogram (what the target sees)","Schietschijf (wit doek)":"Target (white screen)","Beeldveld":"Field of view",
"helderheid in het midden":"brightness in the centre","contrast van de strepen":"fringe contrast","helderheid langs de horizontale lijn":"brightness along the horizontal line",
"Mee":"Use","Straal via":"Beam via","Plek (mm)":"Spot (mm)","Weglengte t.o.v. 1e":"Path vs. 1st","rechtstreeks":"direct",
"Weglengte t.o.v. 1e: hoeveel verder deze straal reisde dan de eerste aangevinkte straal. Elke golflengte (λ) verschil is één streep of ring verder. Een spiegel die λ/4 opschuift, maakt de weg λ/2 langer: licht wordt donker.":"Path vs. 1st: how much further this beam travelled than the first ticked beam. Each wavelength (λ) of difference is one fringe or ring further. A mirror that moves λ/4 makes the path λ/2 longer: bright turns dark.",
"Lens voor de schijf (bundel wijder, ringen zichtbaar)":"Lens before the target (wider beam, rings visible)","Afstand lens tot schijf":"Lens to target distance","Bundeldiameter op de schijf":"Beam diameter on the target",
"Zonder lens zie je rechte strepen als de stralen een klein beetje scheef op elkaar staan. Met lens zie je ringen als de armen niet precies even lang zijn. Hoe groter het lengteverschil, hoe meer ringen.":"Without a lens you see straight fringes when the beams are slightly tilted to each other. With a lens you see rings when the arms are not exactly equally long. The bigger the length difference, the more rings.",
"Fijnverschuiving":"Fine shift",
"Schuift alleen het spiegelvlak, in nanometer, langs de straal. Positief = verder weg. Bij 1064 nm is 133 nm een achtste golflengte: de weg wordt een kwart golflengte langer. Zo test je wat een heel kleine trilling op de schijf doet.":"Moves only the mirror surface, in nanometres, along the beam. Positive = further away. At 1064 nm, 133 nm is one eighth of a wavelength: the path becomes a quarter wavelength longer. This is how you test what a very small vibration does on the target.",
"Coherentielengte":"Coherence length",
"Stralen waarvan de weglengte meer verschilt dan de coherentielengte, geven geen strepen meer. Ze tellen dan alleen als licht op elkaar op.":"Beams whose path lengths differ by more than the coherence length no longer give fringes. They then only add up as light."
});
vertHerbouw();
Object.assign(VERT_EN, {
"Frame (staat vast op de tafel)":"Frame (fixed to the table)","BOSEMs: actieve demping (sensor + spoel)":"BOSEMs: active damping (sensor + coil)","Bovenste massa (slinger 1, aan bladveren)":"Top mass (pendulum 1, on blade springs)",
"Middelste massa (slinger 2)":"Penultimate mass (pendulum 2)","Testmassa met spiegel (slinger 3)":"Test mass with mirror (pendulum 3)","Draden":"Wires",
"Weergave":"Display","Echt model (LIGO HRTS)":"Real model (LIGO HRTS)","Eenvoudig blok":"Simple block",
"Zet een trap uit om erin te kijken. Passieve demping: de drie massa's hangen als slingers onder elkaar (bovenste massa aan bladveren). Boven ongeveer 1 Hz wordt elke slinger stiller, samen ongeveer 1/f⁶. Actieve demping: de BOSEMs meten en duwen de bovenste massa en dempen zo het slingeren.":"Switch a stage off to look inside. Passive damping: the three masses hang as pendulums below each other (top mass on blade springs). Above about 1 Hz each pendulum gets quieter, together about 1/f⁶. Active damping: the BOSEMs measure and push the top mass and so damp the swinging.",
"Model: LIGO D1900449 (HAM Relay Triple Suspension), zonder boutjes en ringen.":"Model: LIGO D1900449 (HAM Relay Triple Suspension), without bolts and washers.",
"De straal raakt de testmassa op ":"The beam hits the test mass at "," mm boven de voet van de HRTS. Zet de andere onderdelen op dezelfde hoogte.":" mm above the base of the HRTS. Put the other parts at the same height.",
"HRTS-model kon niet uitgepakt worden: ":"HRTS model could not be unpacked: ",". De eenvoudige HRTS wordt getoond.":". The simple HRTS is shown."
});
vertHerbouw();
Object.assign(VERT_EN, {
"Hoogfrequent (20–500 Hz)":"High frequency (20–500 Hz)","Breed (1–500 Hz)":"Broadband (1–500 Hz)","Laagfrequent, aardbeving (0,5–10 Hz)":"Low frequency, earthquake (0.5–10 Hz)",
"Aardschok":"Earth tremor","Interferogram":"Interferogram","Sterkte (0–10)":"Strength (0–10)","Grondtrilling ongeveer ":"Ground vibration about ","Soort":"Type","Duur":"Duration","Waar":"Where","Tijd":"Time",
"Eén schok (± 6 s)":"One shock (± 6 s)","Aanhoudend":"Continuous","Hele werkruimte":"Whole workspace","Alleen een gebied":"Only one area","Straal gebied":"Area radius",
"Klik nu in het 3D-beeld… (klik hier om te stoppen)":"Click in the 3D view now… (click here to stop)","Klik in het 3D-beeld om daar een schok te geven":"Click in the 3D view to give a shock there",
"echt (1×)":"real (1×)","10× trager":"10× slower","100× trager":"100× slower","1000× trager":"1000× slower","Beweging vergroot tonen in 3D":"Show motion magnified in 3D",
"Start een aardschok. Je ziet hier per HRTS hoeveel trilling binnenkomt (in) en hoeveel er bij de spiegel overblijft (uit).":"Start an earth tremor. Here you see per HRTS how much vibration comes in (in) and how much is left at the mirror (out).",
"Grond (nu)":"Ground (now)","in":"in","uit":"out","stiller":"quieter","versterkt!":"amplified!","meer dan 1.000.000× stiller":"more than 1,000,000× quieter","minder dan 1 pm":"less than 1 pm",
"Beweging in 3D vergroot: ×":"Motion in 3D magnified: ×","helderheid midden, laatste 6 s":"centre brightness, last 6 s","Helderheid midden":"Centre brightness","Contrast":"Contrast",
"Armverschil t.o.v. rust":"Arm difference vs. rest","Stralen op de schijf":"Beams on the target","Geen schietschijf in de werkruimte.":"No target in the workspace.",
"◎ Interferogram":"◎ Interferogram","〰 Aardschok":"〰 Earth tremor","◎ Open als zwevend venster":"◎ Open as floating window","Interferogram als zwevend venster":"Interferogram as floating window","Aardschok geven":"Give an earth tremor",
"HRTS-demping":"HRTS damping","Passieve demping (drie slingers)":"Passive damping (three pendulums)","Eigenfrequentie 1":"Natural frequency 1","Eigenfrequentie 2":"Natural frequency 2","Eigenfrequentie 3":"Natural frequency 3",
"Kwaliteit Q (passief)":"Quality factor Q (passive)","Actieve demping (BOSEMs)":"Active damping (BOSEMs)","Versterking":"Gain",
"Grafiek: hoeveel van de grondtrilling bij de spiegel aankomt, per frequentie (log-schaal). Grijs = alleen passief. Magenta = met de huidige instellingen. Boven de lijn 1 wordt de trilling versterkt (resonantie), eronder gedempt. Het gekleurde vlak is de band van de gekozen aardschok.":"Chart: how much of the ground vibration reaches the mirror, per frequency (log scale). Grey = passive only. Magenta = with the current settings. Above line 1 the vibration is amplified (resonance), below it is damped. The coloured band is the band of the chosen tremor.",
"Bij 100 Hz: ":"At 100 Hz: ","meer dan 1.000.000× stiller (in het model; in het echt beperken andere trillingspaden dit).":"more than 1,000,000× quieter (in the model; in reality other vibration paths limit this).",
"× stiller.":"× quieter.","niet gedempt.":"not damped."," Actieve demping maakt de pieken bij de eigenfrequenties lager. Waarden zijn schattingen; vul ze aan met metingen aan de echte HRTS.":" Active damping lowers the peaks at the natural frequencies. Values are estimates; complete them with measurements on the real HRTS.",
"Aardschok gestart: sterkte ":"Earth tremor started: strength ",", rond de aangeklikte plek.":", around the clicked spot.",", hele werkruimte.":", whole workspace.","Aardschok voorbij.":"Earth tremor over."
});
vertHerbouw();
Object.assign(VERT_EN, {
"Lengte":"Length","aanhoudend":"continuous","Plaatselijk, per muisklik":"Local, per mouse click",
"Klikken staat aan: elke klik in 3D geeft een trilling (Esc = stop)":"Clicking is on: every click in 3D gives a vibration (Esc = stop)",
"Klikken aanzetten: elke klik in 3D geeft een trilling":"Turn on clicking: every click in 3D gives a vibration",
"Isolatie (luchtveren)":"Isolation (air springs)","Isolatie":"Isolation","Tafels geïsoleerd":"Tables isolated","Verdelers geïsoleerd":"Beam splitters isolated",
"Spiegels, laser en schijf geïsoleerd":"Mirrors, laser and screen isolated","geen":"none",
"Alles op een geïsoleerde tafel krijgt de gedempte trilling van de tafel. Eigenfrequentie en Q stel je per onderdeel in de zijbalk in.":"Everything on an isolated table gets the damped vibration of the table. Set natural frequency and Q per part in the sidebar.",
"Stop alles":"Stop all","Trillingen actief":"Active vibrations","grond":"ground",
"Geïsoleerd":"Isolated","Eigenfrequentie":"Natural frequency","Q (demping)":"Q (damping)",
"Bij 20 Hz komt nog ":"At 20 Hz still ","door, bij 100 Hz nog ":"passes, at 100 Hz still ",
"Uit: dit onderdeel beweegt mee met wat eronder staat.":"Off: this part moves with whatever is below it.",
"Een optische tafel op luchtveren. Alles wat op deze tafel staat (ook de HRTS) krijgt de gedempte trilling. Lagere eigenfrequentie = minder trilling bij hoge frequenties.":"An optical table on air springs. Everything on this table (including the HRTS) gets the damped vibration. Lower natural frequency = less vibration at high frequencies.",
"Eigen isolatie van dit onderdeel. Staat het op een geïsoleerde tafel, dan komt deze demping er nog bij.":"This part's own isolation. If it stands on an isolated table, this damping is added on top.",
"Plaatselijke trilling":"Local vibration","geen trilling":"no vibration","Trilling voorbij.":"Vibration over."
});
vertHerbouw();
Object.assign(VERT_EN, {
"Bekijken":"Inspect","🔍 Bekijken":"🔍 Inspect","Object":"Object","— kies een object —":"— choose an object —","Klik een object aan of kies het hierboven.":"Click an object or choose it above.",
"Deel":"Part","Heel object":"Whole object","Frame":"Frame","BOSEMs (sensor + actuator)":"BOSEMs (sensor + actuator)","Bovenste massa":"Top mass","Middelste massa":"Middle mass","Testmassa (spiegel)":"Test mass (mirror)","Draden":"Wires",
"Inzoomen":"Zoom in","De rest":"The rest","normaal":"normal","doorzichtig":"see-through","verbergen":"hide","Uit elkaar":"Exploded","Afstand":"Distance",
"Legt frame, BOSEMs, bovenste massa, middelste massa, testmassa en draden naast elkaar. De straal blijft op de echte plek.":"Lays frame, BOSEMs, top mass, middle mass, test mass and wires side by side. The beam stays at the real position.",
"Doorsnede":"Section","Doorsnede aan":"Section on","Richting":"Direction","lokale X (langs de straal)":"local X (along the beam)","lokale Y (dwars)":"local Y (across)","hoogte (Z)":"height (Z)","Plek":"Position",
"Andere helft tonen":"Show other half","Vasthouden (andere klik verandert niets)":"Hold (another click changes nothing)","Alles terug":"Reset all",
"Kleine onderdelen bekijken: inzoomen, uit elkaar, doorsnede":"Inspect small parts: zoom in, exploded, section"
});
vertHerbouw();
