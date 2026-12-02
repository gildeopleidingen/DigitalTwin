
/* ============================================================
   23. Vastzetten, ongedaan maken (Ctrl+Z / Ctrl+Y) en de meeschalende vloer
   ============================================================ */
const isVast = o => !!o && !!(o.vast || (isExt(o) && o.ouder && objById(o.ouder) && objById(o.ouder).vast));
function vastMelding(o){ toast("“" + o.naam + "” staat vast. Maak hem eerst los (slotje of toets L)."); }
function zetVast(o, vast){
  if(!o) return;
  o.vast = !!vast;
  if(isCtl(o)) extVan(o).forEach(e => { e.vast = !!vast; });
  bewaarAuto(); herhaalAlles(true);
  log("<b>" + o.naam + "</b> " + (vast ? "vastgezet" : "losgemaakt") + ".", "ok");
}

/* --- undo/redo met momentopnamen van positie, stand en koppelingen --- */
const UNDO_MAX = 100;
let undoStapel = [], redoStapel = [], undoHuidig = null, undoBezig = false;
function momentopname(){
  const ob = {};
  werk.objecten.forEach(o => {
    ob[o.id] = {x: o.x, y: o.y, z: o.z, rx: o.rx || 0, ry: o.ry || 0, rz: o.rz || 0, vast: !!o.vast,
      q: o.soort === "robot" ? robQ(o).map(v => rond(v, 3)) : null};
  });
  return JSON.stringify({ob, mates: werk.mates.map(m => { const k = Object.assign({}, m); delete k._dim; return k; })});
}
function undoReset(){ undoStapel = []; redoStapel = []; undoHuidig = momentopname(); undoKnoppen(); }
function undoControle(){
  if(undoBezig || run.bezig) return;
  const nu = momentopname();
  if(undoHuidig === null){ undoHuidig = nu; return; }
  if(nu === undoHuidig) return;
  const a = Object.keys(JSON.parse(undoHuidig).ob).sort().join(), b = Object.keys(JSON.parse(nu).ob).sort().join();
  if(a !== b){ undoStapel = []; redoStapel = []; undoHuidig = nu; undoKnoppen(); return; }   // toevoegen/verwijderen: opnieuw beginnen
  undoStapel.push(undoHuidig); if(undoStapel.length > UNDO_MAX) undoStapel.shift();
  redoStapel = []; undoHuidig = nu; undoKnoppen();
}
function undoToepassen(tekst){
  undoBezig = true;
  try{
    const d = JSON.parse(tekst);
    if(werk.objecten.some(o => !d.ob[o.id]) || Object.keys(d.ob).some(id => !objById(id))) return false;
    werk.mates.forEach(m => { if(m._dim) mateDimOpruimen(m); });
    werk.mates = d.mates.filter(m => objById(m.a) && objById(m.b));
    werk.objecten.forEach(o => {
      const s = d.ob[o.id];
      Object.assign(o, {x: s.x, y: s.y, z: s.z, rx: s.rx, ry: s.ry, rz: s.rz, vast: s.vast});
      if(o.soort === "robot" && s.q){ activeer(o); stopBeweging(); setJoints(s.q); }
    });
    werk.objecten.forEach(o => plaats(o));
    // plaats() kan door koppelingen iets verschuiven; de opname is leidend voor de volgende vergelijking
    herhaalAlles(true); bewaarAuto();
    return true;
  } finally { undoBezig = false; }
}
function undo(){
  if(run.bezig){ toast("Stop eerst het programma."); return; }
  if(!undoStapel.length){ toast("Niets om ongedaan te maken."); return; }
  const vorige = undoStapel.pop(); redoStapel.push(undoHuidig);
  undoToepassen(vorige); undoHuidig = momentopname(); undoKnoppen();
}
function redo(){
  if(run.bezig){ toast("Stop eerst het programma."); return; }
  if(!redoStapel.length){ toast("Niets om opnieuw te doen."); return; }
  const volgende = redoStapel.pop(); undoStapel.push(undoHuidig);
  undoToepassen(volgende); undoHuidig = momentopname(); undoKnoppen();
}
function undoKnoppen(){
  const u = document.getElementById("btnUndo"), r = document.getElementById("btnRedo");
  if(u) u.disabled = !undoStapel.length; if(r) r.disabled = !redoStapel.length;
}
document.getElementById("btnUndo").addEventListener("click", undo);
document.getElementById("btnRedo").addEventListener("click", redo);
document.addEventListener("keydown", e => {
  const t = e.target;
  if(t && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable)) return;
  if(document.getElementById("delModal")) return;
  const k = e.key.toLowerCase();
  if((e.ctrlKey || e.metaKey) && !e.altKey && k === "z"){ e.preventDefault(); e.shiftKey ? redo() : undo(); }
  else if((e.ctrlKey || e.metaKey) && !e.altKey && k === "y"){ e.preventDefault(); redo(); }
  else if(!e.ctrlKey && !e.metaKey && !e.altKey && k === "l"){
    const o = gekozenId ? objById(gekozenId) : null;
    if(o){ e.preventDefault(); zetVast(o, !o.vast); }
  }
});

/* --- vloer en raster schalen mee met alle objecten --- */
let vloerHalf = 2;
function vloerPas(){
  let m = 0;
  werk.objecten.forEach(o => {
    const p = o.groep.position, r = Math.max(o.b || 0, o.d || 0)/2000 + (o.soort === "robot" ? 0.9 : 0);
    m = Math.max(m, Math.abs(p.x) + r, Math.abs(p.z) + r);
  });
  const half = Math.max(2, Math.ceil(m + 0.5));
  if(half === vloerHalf) return;
  vloerHalf = half;
  grid.geometry.dispose(); floor.geometry.dispose();
  grid.geometry = new THREE.GridHelper(half*2, half*20, 0x3a4656, 0x232b36).geometry;
  floor.geometry = new THREE.PlaneGeometry(half*2, half*2);
  camera.far = Math.max(60, half*12); camera.updateProjectionMatrix();
  camMaxRadius = Math.max(15, half*3);
}
setInterval(() => { try{ vloerPas(); } catch(e){} }, 400);
