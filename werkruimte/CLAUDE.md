# RoboLab Werkruimte — projectcontext voor Claude Code

Digital twin voor UR5e-robots (three.js) voor MBO-4 Mechatronica, Gilde Opleidingen Venlo (RoboLab).
Doelgroep: studenten van 16–20 jaar, nieuw met robotica, werken vaak zonder docent erbij.
Eigenaar: Ken (docent). Taal van de interface: Nederlands (met NL/EN-schakelaar).

## Mappen
- `src/`     de bron, in onderdelen. HIER werk je in. Nooit rechtstreeks in `dist/` bewerken.
- `build.py` plakt `src/` aan elkaar tot `dist/robolab-werkruimte.html` (één bestand, werkt offline).
- `dist/`    het resultaat + `three.min.js`, `occt-import-js.*` (lokale kopieën voor offline gebruik).
- `bridge/`  Node-bruggen naar de echte robot en PLC. NIET wijzigen zonder uitdrukkelijke opdracht.
- `voorbeeld/robolab-voorbeeldkamer.json`  testscène (2 robots, 2 controllers, PLC, loopband, cilinder, sensoren).
- `voorbeeld/loopband-onderhoud.json`  opstelling voor onderhoud: S7-1200, Festo-loopband, DOGA-motor (met datasheet), bandsensor.
- `tests/meetlog-test.js`  test van het meetlogboek (vraagt meet-bridge op 9100).
- `tests/rooktest.js`  rooktest + screenshots op 1440 / 1024 / 760 px.

## Bouwen en testen
```
python3 build.py && node --check dist/check.js
cd dist && python3 -m http.server 8744        # apart venster laten draaien
npm i playwright && npx playwright install chromium   # eenmalig
node tests/rooktest.js voor                   # screenshots in screenshots/
```
Headless GL-vlaggen staan al in de rooktest (`--use-gl=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`).
Fouten over lettertypes/CDN in de console zijn onschuldig. Echte `pageerror`s niet.
Na elke wijziging: build, `node --check`, rooktest, en kijk naar de screenshots.
Tip bij "ik zie niets nieuws": cache. Open in een nieuw tabblad of Ctrl+F5.

## Codekaart (volgorde in build.py is de laadvolgorde)
| Bestand | Inhoud |
|---|---|
| `a_head.html` | alle CSS (tokens in `:root`), de HTML-structuur: `<header>`, `<main>` met `#apparaten` (lijst links), `#midden` (3D + programmabalk + log), `#zijbalk` (rechts: `#zbKop`, `#tabs`, `#zbInhoud`), `#toast` |
| `b_core.js` | hulpfuncties: `$`, `el()` (DOM-bouwer), `log()`, `toast()` |
| `c_robotmodel.js`, `m_ik.js` | UR5e-model, kinematica (`solveIK`, `fkPosQuat`) |
| `m_cad.js` | STEP/IGES/STL-import |
| `d_robot.js` | robotacties (`robotBeweegJ/L`, `robotGrijper`, `echteStap`), grijperroutes (`grijperStap`, `echteGrijperLos`) |
| `e_ctl.js` | controllers/verbindingen (`urBericht`, signalen `sigLees/sigZet`, `isEcht`, `ctlVerbonden`) |
| `f_objects.js` | objecten (`SOORTEN`, `ROLLEN`, `maakObject`, `bouwMesh`), 3D-interactie, animatielus (`animeer`, `tickBanden`, `tickMotoren`) |
| `g_ui.js` | zijbalk: `blok()` (inklapbaar, hamburger/kruisje), `herhaalAlles()`, `tabVerbinden/Bediening/Eigenschappen`, apparatenlijst |
| `h_prog.js` | programma-editor en uitvoering (`STAPPEN`, `voerStap`, `startProgramma`, `maakStap`) |
| `l_mates.js`, `k_gizmo.js`, `p_snap.js` | koppelen (mates), gizmo/vrije stand, uitlijnen en snappen |
| `n_waypoints.js` | waypoints van de echte robot |
| `o_undo.js` | Ctrl+Z / Ctrl+Y |
| `q_fouten.js` | `foutUitleg()` + `FOUT_HINTS`, importcontrole `valideerWerkruimte()` |
| `r_slede.js` | lineaire as / slede (7e as): `bouwSlede`, `tickSlede`, `asVerschuif` (neemt wat op de plaat staat mee), `asBeweegNaar` (simulatie + echte as via URScript), programmastap `as.pos`, zijbalkblokken (`slBediening`, `slEigenschappen`, `asAansturingBlok`) |
| `t_onderhoud.js` | onderhoud: datasheet-kaart (`DS_VELDEN`, `datasheetBlok`), live metingen (`meet`, `meetOordeel`, `liveBlok`), `onderhoudOverzicht` |
| `v_meetlog.js` | meetlogboek: venster met filters, grafiek en CSV-download (`mlogOpen`, `meetlogBlok`), leest `GET /log` van de meet-bridge |
| `i_main.js` | opslaan/laden (`serialiseer`, `laadWerkruimte`), start-up, kleine-schermknoppen |
| `j_taal.js` | vertaalwoordenboek `VERT_EN` + NL/EN-motor (`vert()`). Teksten die later bij `VERT_EN` komen: daarna `vertHerbouw()` aanroepen |
| `u_onderhoud_en.js` | Engelse teksten voor onderhoud en meetlogboek, eindigt met `vertHerbouw()` |

## Vaste regels
1. **Alles in één HTML-bestand uit `build.py`.** Geen build-tools, geen nieuwe externe afhankelijkheden. Moet offline werken.
2. **Echte robot = veiligheid.** Geen `confirm()` voor beweging van de echte robot verwijderen. Geen wijzigingen in `bridge/` of in het URScript dat verstuurd wordt.
3. **Elke nieuwe Nederlandse tekst krijgt een Engelse in `VERT_EN`** (`j_taal.js`). Test met de NL/EN-schakelaar.
4. **Bestaande functies blijven werken:** import/export, vrije stand, mates, waypoints, motor, loopband, cilinder, grijperroutes (eyebox / urcap / script / signaal), programma's, undo, automatisch opslaan.
5. **Tekststijl (NL):** korte, directe zinnen. Vermijd de woorden "hands-on", "tools", "processes", "kant-en-klare", "ambitieus".
6. **Huisstijl Gilde:** magenta `#E6007E`, donkerblauw `#1A2B5F`, lichtgrijs `#F7F7F7`, grijs `#9AA3B2`, Arial, voettekst "het echte werk".
7. **Behoud het inklapgedrag** van de blokken in de zijbalk (hamburger links van de titel, wordt een kruisje, soepele animatie, onthouden per blok).
8. Werk in kleine stappen. Na elke stap: bouwen, testen, screenshots, korte samenvatting. Commit/backup per stap (`backup/stap-N.html`).
