
/* ============================================================
   Meetlogboek — de CSV-logboeken van de meet-bridge terugkijken
   ------------------------------------------------------------
   De meet-bridge schrijft elke minuut per kanaal gem/min/max naar
   meetlog/meet-JJJJ-MM-DD.csv, plus notities ("rem aangebracht").
   Hier kan de student die terugvinden en filteren:
     periode · kanaal · bron (echt / nagebootst) · notities · zoeken
   Met één kanaal gekozen tekent het venster ook een grafiek.
   Blok in het Overzicht: "Onderhoud: meetlogboek".
   ============================================================ */
const MLOG_KLEUR = {echt: "#E6007E", sim: "#2E9BC4"};      // gecontroleerd op kleurenblindheid tegen --panel
const mlogHttp = () => meet.url.replace(/^ws(s?):\/\//i, "http$1://").replace(/\/+$/, "");
const mlogDag = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const mlogGetal = s => { const n = parseFloat(String(s).replace(",", ".")); return isFinite(n) ? n : null; };
const mlogIsNotitie = r => r.bron === "notitie" || r.kanaal === "scenario";

const mlog = {
  filter: {van: mlogDag(new Date(Date.now() - 6*864e5)), tot: mlogDag(new Date()), kanaal: "", bron: "", notities: "", zoek: ""},
  rijen: [], afgekapt: false, status: "", kanalen: [],
};
try{ Object.assign(mlog.filter, JSON.parse(localStorage.getItem("robolab_meetlog_filter") || "{}")); } catch(e){}
const mlogBewaarFilter = () => { try{ localStorage.setItem("robolab_meetlog_filter", JSON.stringify(mlog.filter)); } catch(e){} };

/* notitie toevoegen: via de open verbinding, anders via HTTP */
function mlogNotitie(tekst){
  tekst = String(tekst || "").trim();
  if(!tekst) return;
  if(meet.ws && meet.ws.readyState === 1){ meetStuur({type: "notitie", tekst}); toast("Notitie opgeslagen in het logboek"); return; }
  fetch(mlogHttp() + "/notitie", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({tekst})})
    .then(r => { if(!r.ok) throw new Error("HTTP " + r.status); toast("Notitie opgeslagen in het logboek"); })
    .catch(() => toast("Meet-bridge niet bereikbaar. Notitie niet opgeslagen."));
}

async function mlogHaal(){
  const f = mlog.filter, q = new URLSearchParams();
  if(f.van) q.set("van", f.van); if(f.tot) q.set("tot", f.tot);
  if(f.kanaal) q.set("kanaal", f.kanaal); if(f.bron) q.set("bron", f.bron); if(f.notities) q.set("notities", f.notities);
  mlog.status = "laden…"; mlogTeken();
  try{
    const r = await fetch(mlogHttp() + "/log?" + q.toString());
    if(!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json();
    mlog.rijen = j.rijen || []; mlog.afgekapt = !!j.afgekapt; mlog.status = "";
    /* kanaallijst: alles wat we ooit zagen + de live kanalen */
    const k = new Set([...mlog.kanalen, ...Object.keys(meet.kanalen), ...mlog.rijen.filter(x => !mlogIsNotitie(x)).map(x => x.kanaal)]);
    mlog.kanalen = [...k].sort();
  } catch(err){
    mlog.rijen = []; mlog.status = "Geen logboek bereikbaar op " + mlogHttp() + ". Start de meet-bridge en controleer het adres.";
  }
  mlogTeken();
}

/* client-side: zoeken in kanaal/notitie/scenario */
function mlogGefilterd(){
  const z = mlog.filter.zoek.trim().toLowerCase();
  return z ? mlog.rijen.filter(r => (r.kanaal + " " + r.notitie + " " + r.scenario).toLowerCase().includes(z)) : mlog.rijen;
}

function mlogDownload(){
  const rijen = mlogGefilterd();
  const kop = "tijd;kanaal;gem;min;max;aantal;eenheid;bron;scenario;notitie";
  const csv = "﻿" + kop + "\r\n" + rijen.map(r => [r.tijd, r.kanaal, r.gem, r.min, r.max, r.aantal, r.eenheid, r.bron, r.scenario, r.notitie].join(";")).join("\r\n") + "\r\n";
  const a = el("a", {href: URL.createObjectURL(new Blob([csv], {type: "text/csv;charset=utf-8"})), download: "meetlog-" + (mlog.filter.van || "begin") + "-" + (mlog.filter.tot || "nu") + (mlog.filter.kanaal ? "-" + mlog.filter.kanaal : "") + ".csv"});
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* ---------- grafiek (alleen bij één gekozen kanaal) ---------- */
function mlogGrafiek(rijen){
  const kn = mlog.filter.kanaal;
  if(!kn) return el("div", {class: "notitie mlog-leeg"}, "Kies één kanaal om een grafiek te zien.");
  const data = rijen.filter(r => r.kanaal === kn && !mlogIsNotitie(r)).map(r => ({t: Date.parse(r.tijd.replace(" ", "T")), gem: mlogGetal(r.gem), min: mlogGetal(r.min), max: mlogGetal(r.max), bron: r.bron, r}))
    .filter(p => isFinite(p.t) && p.gem !== null).sort((a, b) => a.t - b.t);
  if(!data.length) return el("div", {class: "notitie mlog-leeg"}, "Geen meetwaarden voor dit kanaal in deze periode.");
  const notes = rijen.filter(mlogIsNotitie).map(r => ({t: Date.parse(r.tijd.replace(" ", "T")), tekst: r.notitie || r.scenario})).filter(n => isFinite(n.t));
  const W = 900, H = 240, L = 52, R = 14, T = 14, B = 28;
  /* Tijd zonder lege uren: een pauze van meer dan 30 min wordt een smalle strook.
     Zo zie je meetsessies van verschillende dagen naast elkaar. */
  const PAUZE = 30*60000, STROOK = 6*60000;
  const tijden = [...new Set(data.map(p => p.t))].sort((a, b) => a - b);
  const sessies = [];     // {van, tot, u0}
  let u = 0;
  tijden.forEach((t, i) => {
    if(!i || t - tijden[i-1] > PAUZE){ if(i) u += STROOK; sessies.push({van: t, tot: t, u0: u}); }
    else { u += t - tijden[i-1]; sessies[sessies.length - 1].tot = t; }
  });
  const uVan = t => {
    let s = sessies[0];
    for(const q of sessies){ if(t >= q.van - PAUZE/2) s = q; }
    return s.u0 + Math.max(0, Math.min(t, s.tot + 60000) - s.van);
  };
  const u1 = Math.max(uVan(tijden[tijden.length - 1]), 60000);
  let lo = Math.min(...data.map(p => p.min ?? p.gem)), hi = Math.max(...data.map(p => p.max ?? p.gem));
  if(hi - lo < 1e-9){ hi += 1; lo -= 1; }
  const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
  const x = t => L + uVan(t) / u1 * (W - L - R), y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const NS = "http://www.w3.org/2000/svg";
  const s = (tag, at, tekst) => { const e = document.createElementNS(NS, tag); for(const k in at) e.setAttribute(k, at[k]); if(tekst !== undefined) e.textContent = tekst; return e; };
  const svg = s("svg", {viewBox: `0 0 ${W} ${H}`, class: "mlog-svg", role: "img", "aria-label": "Verloop van " + kn});
  /* raster: 4 horizontale lijnen met waarde */
  for(let i = 0; i <= 4; i++){
    const v = lo + (hi - lo) * i / 4, yy = y(v);
    svg.append(s("line", {x1: L, x2: W - R, y1: yy, y2: yy, class: "mlog-raster"}), s("text", {x: L - 6, y: yy + 3.5, class: "mlog-as", "text-anchor": "end"}, rond(v, 2)));
  }
  /* tijdas: begin van elke sessie (datum + tijd), en het einde. Pauzes als grijze strook. */
  const uur = t => { const d = new Date(t); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
  const dagKort = t => { const d = new Date(t); return d.getDate() + "-" + (d.getMonth() + 1); };
  let laatsteX = -1e9;
  sessies.forEach((q, i) => {
    const xs = L + q.u0 / u1 * (W - L - R);
    if(i) svg.append(s("rect", {x: xs - STROOK / u1 * (W - L - R), y: T, width: STROOK / u1 * (W - L - R), height: H - T - B, class: "mlog-pauze"}));
    if(xs - laatsteX > 80){ svg.append(s("text", {x: xs, y: H - 8, class: "mlog-as", "text-anchor": i ? "middle" : "start"}, dagKort(q.van) + " " + uur(q.van))); laatsteX = xs; }
  });
  if(W - R - laatsteX > 80) svg.append(s("text", {x: W - R, y: H - 8, class: "mlog-as", "text-anchor": "end"}, uur(tijden[tijden.length - 1])));
  const t0 = tijden[0], t1 = tijden[tijden.length - 1] + 60000;
  /* notities als stippellijn */
  notes.filter(n => n.t >= t0 && n.t <= t1).forEach(n => {
    const g = s("g", {class: "mlog-noot"});
    g.append(s("line", {x1: x(n.t), x2: x(n.t), y1: T, y2: H - B}), s("title", {}, n.tekst));
    svg.append(g);
  });
  /* per bron: min-max-band + lijn van het gemiddelde. Een gat van > 5 min breekt de lijn. */
  const bronnen = [...new Set(data.map(p => p.bron))];
  bronnen.forEach(b => {
    const p = data.filter(q => q.bron === b), stukken = [];
    p.forEach((q, i) => { if(!i || q.t - p[i-1].t > 5*60000) stukken.push([]); stukken[stukken.length - 1].push(q); });
    stukken.forEach(st => {
      if(st.length > 1) svg.append(s("path", {class: "mlog-band", fill: MLOG_KLEUR[b] || "#888",
        d: "M" + st.map(q => x(q.t) + "," + y(q.max ?? q.gem)).join("L") + "L" + st.slice().reverse().map(q => x(q.t) + "," + y(q.min ?? q.gem)).join("L") + "Z"}));
      svg.append(s("path", {class: "mlog-lijn" + (b === "sim" ? " sim" : ""), stroke: MLOG_KLEUR[b] || "#888", d: "M" + st.map(q => x(q.t) + "," + y(q.gem)).join("L")}));
      if(st.length === 1) svg.append(s("circle", {cx: x(st[0].t), cy: y(st[0].gem), r: 4, fill: MLOG_KLEUR[b] || "#888"}));
    });
  });
  /* hover: dichtstbijzijnde minuut tonen */
  const kruis = s("line", {class: "mlog-kruis", y1: T, y2: H - B, x1: -10, x2: -10});
  const vang = s("rect", {x: L, y: T, width: W - L - R, height: H - T - B, fill: "transparent"});
  svg.append(kruis, vang);
  const tip = el("div", {class: "mlog-tip"});
  const wrap = el("div", {class: "mlog-grafiek"}, svg, tip);
  vang.addEventListener("mousemove", ev => {
    const box = svg.getBoundingClientRect(), sx = (ev.clientX - box.left) / box.width * W;
    let best = null; for(const p of data) if(!best || Math.abs(x(p.t) - sx) < Math.abs(x(best.t) - sx)) best = p;
    const zelfde = data.filter(p => p.t === best.t);
    kruis.setAttribute("x1", x(best.t)); kruis.setAttribute("x2", x(best.t));
    tip.replaceChildren(el("div", {class: "mlog-tip-kop"}, best.r.tijd),
      ...zelfde.map(p => el("div", {}, el("span", {class: "mlog-stip", style: "background:" + (MLOG_KLEUR[p.bron] || "#888")}), (p.bron === "echt" ? "echt" : "nagebootst") + ": " + p.r.gem + " " + p.r.eenheid + "  (" + p.r.min + " – " + p.r.max + ")")));
    tip.style.display = "block";
    const px = (x(best.t) / W) * box.width;
    tip.style.left = (px > box.width - 260 ? px - 250 : px + 12) + "px";
  });
  vang.addEventListener("mouseleave", () => { tip.style.display = "none"; kruis.setAttribute("x1", -10); kruis.setAttribute("x2", -10); });
  const legenda = el("div", {class: "mlog-legenda"},
    ...bronnen.map(b => el("span", {}, el("span", {class: "mlog-streep" + (b === "sim" ? " sim" : ""), style: "border-color:" + (MLOG_KLEUR[b] || "#888")}), b === "echt" ? "echt gemeten" : "nagebootst")),
    el("span", {}, el("span", {class: "mlog-streep noot"}), "notitie"),
    el("span", {class: "notitie"}, "Lijn = gemiddelde per minuut, vlak = minimum tot maximum. Grijze strook = pauze zonder metingen."));
  return el("div", {}, legenda, wrap);
}

/* ---------- het venster ---------- */
let mlogVenster = null;
function mlogOpen(){
  if(mlogVenster) mlogVenster.remove();
  const sluit = () => { mlogVenster.remove(); mlogVenster = null; document.removeEventListener("keydown", toets, true); };
  const toets = ev => { if(ev.key === "Escape"){ ev.preventDefault(); sluit(); } };
  mlogVenster = el("div", {id: "mlogModal", class: "modal", onclick: ev => { if(ev.target === mlogVenster) sluit(); }},
    el("div", {class: "modal-doos mlog-doos", role: "dialog", "aria-label": "Meetlogboek"},
      el("div", {class: "mlog-kop"}, el("h3", {}, "Meetlogboek"), el("button", {class: "btn", onclick: sluit}, "Sluiten")),
      el("div", {id: "mlogInhoud"})));
  document.body.append(mlogVenster);
  document.addEventListener("keydown", toets, true);
  mlogHaal();
}

function mlogTeken(){
  const c = document.getElementById("mlogInhoud");
  if(!c) return;
  const f = mlog.filter;
  const zet = (k, opnieuwHalen) => e => { f[k] = e.target.value; mlogBewaarFilter(); if(opnieuwHalen) mlogHaal(); else mlogTeken(); };
  const veld = (label, invoer) => el("label", {class: "mlog-veld"}, el("span", {}, label), invoer);
  const kanalen = [...new Set([...mlog.kanalen, f.kanaal].filter(Boolean))].sort();
  const zoek = el("input", {type: "search", value: f.zoek, placeholder: "bijv. rem, slip, stroom", oninput: e => { f.zoek = e.target.value; mlogBewaarFilter(); clearTimeout(mlogTeken.t); mlogTeken.t = setTimeout(mlogTeken, 250); }});
  const snel = (n, label) => el("button", {class: "mini", onclick: () => { f.van = mlogDag(new Date(Date.now() - (n - 1)*864e5)); f.tot = mlogDag(new Date()); mlogBewaarFilter(); mlogHaal(); }}, label);
  const filters = el("div", {class: "mlog-filters"},
    veld("Van", el("input", {type: "date", value: f.van, onchange: zet("van", true)})),
    veld("Tot en met", el("input", {type: "date", value: f.tot, onchange: zet("tot", true)})),
    veld("Kanaal", el("select", {onchange: zet("kanaal", true)}, el("option", {value: ""}, "alle kanalen"), ...kanalen.map(k => el("option", {value: k, selected: k === f.kanaal}, k)))),
    veld("Bron", el("select", {onchange: zet("bron", true)}, ...[["", "echt en nagebootst"], ["echt", "alleen echt"], ["sim", "alleen nagebootst"]].map(([v, t]) => el("option", {value: v, selected: v === f.bron}, t)))),
    veld("Notities", el("select", {onchange: zet("notities", true)}, ...[["", "tonen"], ["nee", "verbergen"], ["alleen", "alleen notities"]].map(([v, t]) => el("option", {value: v, selected: v === f.notities}, t)))),
    veld("Zoeken", zoek));
  const knoppen = el("div", {class: "rij", style: "flex-wrap:wrap;gap:6px;margin:6px 0 10px"},
    snel(1, "Vandaag"), snel(7, "7 dagen"), snel(30, "30 dagen"),
    el("span", {style: "flex:1"}),
    el("button", {class: "btn", onclick: () => mlogHaal()}, "Vernieuwen"),
    el("button", {class: "btn", onclick: mlogDownload, disabled: !mlog.rijen.length}, "Download CSV"));
  const rijen = mlogGefilterd();
  const nieuwEerst = rijen.slice().reverse(), MAX = 500;
  const tabel = el("table", {class: "tabel mlog-tabel"},
    el("thead", {}, el("tr", {}, ...["Tijd", "Kanaal", "Gem", "Min", "Max", "n", "Eenheid", "Bron", "Scenario / notitie"].map(t => el("th", {}, t)))),
    el("tbody", {}, ...nieuwEerst.slice(0, MAX).map(r => mlogIsNotitie(r)
      ? el("tr", {class: "mlog-notitierij"}, el("td", {}, r.tijd), el("td", {}, r.kanaal === "scenario" ? "scenario" : "notitie"), el("td", {colspan: 6}), el("td", {}, r.notitie || r.scenario))
      : el("tr", {onclick: () => { f.kanaal = r.kanaal; mlogBewaarFilter(); mlogHaal(); }, title: "Klik om alleen dit kanaal te tonen"},
          el("td", {}, r.tijd), el("td", {}, r.kanaal), el("td", {}, r.gem), el("td", {}, r.min), el("td", {}, r.max), el("td", {}, r.aantal), el("td", {}, r.eenheid),
          el("td", {}, el("span", {class: "mlog-stip", style: "background:" + (MLOG_KLEUR[r.bron] || "#888")}), r.bron === "echt" ? "echt" : "nagebootst"), el("td", {}, r.scenario)))));
  const telling = el("div", {class: "notitie", style: "margin:6px 0"},
    mlog.status ? mlog.status : rijen.length + " regels" + (rijen.length > MAX ? ", de nieuwste " + MAX + " staan in de tabel (de download bevat alles)" : "") + (mlog.afgekapt ? ". Te veel regels: maak de periode korter." : "") + ".");
  c.replaceChildren(filters, knoppen, mlogGrafiek(rijen), telling, el("div", {class: "mlog-tabelwrap"}, tabel));
}

/* blok in het Overzicht, onder de meetbron */
function meetlogBlok(c){
  const tekst = el("input", {type: "text", style: "flex:1;min-width:0", placeholder: "bijv. rem aangebracht", onkeydown: e => { if(e.key === "Enter"){ mlogNotitie(e.target.value); e.target.value = ""; } }});
  c.append(blok("Onderhoud: meetlogboek",
    el("div", {class: "notitie", style: "margin-bottom:8px"}, "De meet-bridge bewaart elke minuut gemiddelde, minimum en maximum per kanaal, in een CSV-bestand per dag (map meetlog). Leg vast wat je doet met een notitie, dan zie je het later terug in de grafiek."),
    rij("Notitie", tekst, el("button", {onclick: () => { mlogNotitie(tekst.value); tekst.value = ""; }}, "Opslaan")),
    el("div", {class: "rij"}, el("button", {class: "btn", onclick: mlogOpen}, "Logboek openen"))));
}

/* stijl */
(() => {
  const s = document.createElement("style");
  s.textContent =
    ".mlog-doos{width:min(1100px,96vw);max-height:90vh;display:flex;flex-direction:column;overflow:hidden}" +
    ".mlog-kop{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}" +
    "#mlogInhoud{overflow:auto;min-height:0}" +
    ".mlog-filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}" +
    ".mlog-veld{display:flex;flex-direction:column;gap:3px;font-size:11px;color:var(--muted)}" +
    ".mlog-veld input,.mlog-veld select{width:100%;min-width:0;color-scheme:dark}.mlog-veld input[type=date],.mlog-veld input[type=search]{background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:4px 6px;font-family:var(--font-ui);font-size:12px}" +
    ".mlog-pauze{fill:var(--line);opacity:.5}" +
    ".mlog-grafiek{position:relative}.mlog-svg{width:100%;height:auto;display:block;background:var(--panel-2);border-radius:8px}" +
    ".mlog-raster{stroke:var(--line);stroke-width:1}.mlog-as{fill:var(--muted);font:10px var(--font-data)}" +
    ".mlog-lijn{fill:none;stroke-width:2;stroke-linejoin:round}.mlog-lijn.sim{stroke-dasharray:6 4}" +
    ".mlog-band{opacity:.18;stroke:none}.mlog-noot line{stroke:var(--warn);stroke-width:1.5;stroke-dasharray:3 3}" +
    ".mlog-kruis{stroke:var(--muted);stroke-width:1}" +
    ".mlog-tip{display:none;position:absolute;top:10px;background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:6px 8px;font:11px var(--font-data);pointer-events:none;min-width:200px}" +
    ".mlog-tip-kop{color:var(--muted);margin-bottom:3px}" +
    ".mlog-legenda{display:flex;flex-wrap:wrap;gap:14px;align-items:center;font-size:11.5px;margin:4px 0 6px}" +
    ".mlog-streep{display:inline-block;width:18px;border-top:2px solid;vertical-align:middle;margin-right:5px}.mlog-streep.sim{border-top-style:dashed}.mlog-streep.noot{border-color:var(--warn);border-top-style:dotted}" +
    ".mlog-stip{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px;vertical-align:middle}" +
    ".mlog-tabelwrap{max-height:38vh;overflow:auto}.mlog-tabel td{font-family:var(--font-data);font-size:11px;white-space:nowrap}" +
    ".mlog-notitierij td{color:var(--warn)}.mlog-leeg{padding:14px;background:var(--panel-2);border-radius:8px;text-align:center}";
  document.head.append(s);
})();
