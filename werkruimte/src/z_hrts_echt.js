/* ============================================================
   HRTS — het echte model (LIGO HAM Relay Triple Suspension)
   De geometrie staat ingepakt in y_hrts_model.js (gemaakt met tools/hrts_model_maken.js).
   Trappen: frame (vast op de tafel), BOSEMs (sensor + spoel, actief), bovenste massa,
   middelste massa, testmassa (met de spiegel) en de draden. Elke trap is een eigen groep,
   zodat hij later bij een aardschok los kan bewegen.
   ============================================================ */
const HRTS_TRAPPEN = {
  frame: {kleur: "#b9c0ca", naam: "Frame (staat vast op de tafel)", metaal: 0.55},
  bosem: {kleur: "#E6007E", naam: "BOSEMs: actieve demping (sensor + spoel)", metaal: 0.3},
  top:   {kleur: "#3ecf8e", naam: "Bovenste massa (slinger 1, aan bladveren)", metaal: 0.4},
  pen:   {kleur: "#f2a93b", naam: "Middelste massa (slinger 2)", metaal: 0.4},
  tm:    {kleur: "#cfe3ff", naam: "Testmassa met spiegel (slinger 3)", metaal: 0.25},
  draad: {kleur: "#1A2B5F", naam: "Draden", metaal: 0.2},
};
const hrtsEcht = o => !!o && o.soort === "hrts" && o.hrtsModel !== "simpel" && typeof HRTS_MODEL_KOP !== "undefined";
const hrtsStraalHoogte = o => hrtsEcht(o) ? HRTS_MODEL_KOP.testmassa.midden[1] : o.h;
let _hrtsGeo = null, _hrtsLaden = null;
function hrtsGeometrie(){
  if(_hrtsGeo) return Promise.resolve(_hrtsGeo);
  if(_hrtsLaden) return _hrtsLaden;
  _hrtsLaden = (async () => {
    const tekst = atob(HRTS_MODEL_GZ), bin = new Uint8Array(tekst.length);
    for(let i = 0; i < tekst.length; i++) bin[i] = tekst.charCodeAt(i);
    const buf = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    const geo = {}, s = HRTS_MODEL_KOP.stap/1000;
    for(const [t, k] of Object.entries(HRTS_MODEL_KOP.traps)){
      const p16 = new Int16Array(buf, k.posOff, k.posN*3), f = new Float32Array(k.posN*3);
      for(let i = 0; i < f.length; i++) f[i] = p16[i]*s;
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(f, 3));
      g.setIndex(new THREE.BufferAttribute(k.idx32 ? new Uint32Array(buf, k.idxOff, k.idxN) : new Uint16Array(buf, k.idxOff, k.idxN), 1));
      g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
      geo[t] = g;
    }
    _hrtsGeo = geo;
    return geo;
  })();
  _hrtsLaden.catch(e => { log("HRTS-model kon niet uitgepakt worden: " + e.message + ". De eenvoudige HRTS wordt getoond.", "warn"); });
  return _hrtsLaden;
}
const _hrtsMat = {};
function hrtsMat(t){
  const d = HRTS_TRAPPEN[t];
  return _hrtsMat[t] || (_hrtsMat[t] = new THREE.MeshStandardMaterial({color: new THREE.Color(d.kleur), metalness: d.metaal, roughness: t === "tm" ? 0.25 : 0.5}));
}
/* bouwt het echte model in o.groep; geeft false als de geometrie nog uitgepakt moet worden */
function bouwHrtsEcht(o){
  if(!_hrtsGeo){
    hrtsGeometrie().then(() => { if(werk.objecten.includes(o) && hrtsEcht(o)){ bouwMesh(o); plaats(o); optiekVernieuw(); } }).catch(() => {});
    return false;
  }
  const model = new THREE.Group();
  model.rotation.y = -Math.PI/2;              // model +Z (voorkant testmassa) wijst naar lokaal −X: daar komt de straal vandaan
  o.vis.trap = {};
  for(const t of Object.keys(HRTS_TRAPPEN)){
    if(!_hrtsGeo[t]) continue;
    const g = new THREE.Group(), m = new THREE.Mesh(_hrtsGeo[t], hrtsMat(t));
    m.userData.gedeeld = true; g.add(m); g.userData.trap = t; g.visible = !(o.hrtsVerberg || []).includes(t);
    model.add(g); o.vis.trap[t] = g;
  }
  /* de testmassa draait mee met de kaatshoek (half zoveel: spiegelwet) */
  const tm = o.vis.trap.tm;
  if(tm){
    const hy = HRTS_MODEL_KOP.testmassa.midden[1]/1000;
    tm.position.set(0, hy, 0); tm.children[0].position.y = -hy;
    tm.rotation.y = -((+o.optHoek || 180) - 180)/2*D2R;
  }
  o.groep.add(model);
  o.vis.model = model;
  return true;
}
