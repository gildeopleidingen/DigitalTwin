/* Maakt src/y_hrts_model.js uit een STEP-bestand van de HRTS.
   Gebruik:  node tools/hrts_model_maken.js pad/naar/HRTS.STEP
   Gebruikt dezelfde occt-import-js als de werkruimte (dist/occt-import-js.js), dus geen nieuwe afhankelijkheid.
   Wat het doet: inlezen, boutjes/ringen weglaten, per trap samenvoegen (frame, bovenmassa, middelste massa,
   testmassa, BOSEMs, draden), coördinaten afronden op 0,02 mm, gzip, base64. */
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const occtPad = [path.join(__dirname, '..', 'dist', 'occt-import-js.js'), 'occt-import-js'].find(p => { try { require.resolve(p); return true; } catch(e){ return false; } });
const occtimportjs = require(occtPad);
const WEG = /SST_|NAS 620|Washer|HexNut|setscrew|Square Washer/i;
function trapVan(naam, pad){
  if(/Dummy Test Mass/i.test(naam)) return 'tm';
  if(/Penultimate Mass Assembly/i.test(pad)) return 'pen';
  if(/Top Mass Concept Assembly/i.test(pad)) return 'top';
  if(/SKEL_Wires/i.test(pad)) return 'draad';
  if(/BOSEM Front Plate/i.test(pad) || /COILFORMER|COIL_ANY|TX_|RX_|MACOR|LENS_|GENERIC_LENS|PTFE_RETAINER|FLEX_ANY|CONNECTOR_ANY|PEEK_PIN|MIDCO|POST2|ADJUSTER_|PRT000|D190034[89]|D190035[01]/i.test(naam)) return 'bosem';
  return 'frame';
}
(async () => {
  const k = await occtimportjs();
  const r = k.ReadStepFile(new Uint8Array(fs.readFileSync(process.argv[2])), {linearUnit: 'millimeter', linearDeflectionType: 'bounding_box_ratio', linearDeflection: +(process.argv[3] || 0.004), angularDeflection: +(process.argv[4] || 0.9)});
  if(!r.success) throw new Error('STEP niet gelezen');
  const pad = {};
  (function loop(n, p){ const q = p.concat(n.name || ''); (n.meshes || []).forEach(i => pad[i] = q.join(' / ')); (n.children || []).forEach(c => loop(c, q)); })(r.root, []);
  const traps = {};
  let weg = 0;
  r.meshes.forEach((m, i) => {
    const naam = m.name || '';
    if(WEG.test(naam)){ weg++; return; }
    const t = trapVan(naam, pad[i] || '');
    const g = traps[t] = traps[t] || {p: [], i: [], delen: []};
    const basis = g.p.length/3, a = m.attributes.position.array, ix = m.index.array;
    for(let j = 0; j < a.length; j++) g.p.push(a[j]);
    for(let j = 0; j < ix.length; j++) g.i.push(ix[j] + basis);
    g.delen.push(naam.replace(/\.STEP$/i, ''));
  });
  /* oorsprong: midden van de testmassa (x, z), onderkant van de voet (y) */
  const tm = traps.tm.p; let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for(let j = 0; j < tm.length; j += 3) for(let d = 0; d < 3; d++){ mn[d] = Math.min(mn[d], tm[j + d]); mx[d] = Math.max(mx[d], tm[j + d]); }
  let yMin = 1e9; Object.values(traps).forEach(g => { for(let j = 1; j < g.p.length; j += 3) yMin = Math.min(yMin, g.p[j]); });
  const oorsprong = [(mn[0] + mx[0])/2, yMin, (mn[2] + mx[2])/2];
  const Q = 0.02;                                   // mm per stap
  const delen = [], kop = {stap: Q, testmassa: {midden: [0, (mn[1] + mx[1])/2 - yMin, 0], dikte: mx[2] - mn[2], breed: mx[0] - mn[0], hoog: mx[1] - mn[1]}, traps: {}};
  let off = 0, tri = 0;
  for(const [t, g] of Object.entries(traps)){
    const n = g.p.length/3, pos = new Int16Array(n*3);
    for(let j = 0; j < n; j++) for(let d = 0; d < 3; d++){ const v = Math.round((g.p[j*3 + d] - oorsprong[d])/Q); if(Math.abs(v) > 32767) throw new Error('buiten bereik'); pos[j*3 + d] = v; }
    const idx = n < 65536 ? new Uint16Array(g.i) : new Uint32Array(g.i);
    const pb = Buffer.from(pos.buffer), ib = Buffer.from(idx.buffer);
    const tus = (4 - pb.length % 4) % 4;              // indices beginnen op een veelvoud van 4 bytes
    kop.traps[t] = {posOff: off, posN: n, idxOff: off + pb.length + tus, idxN: idx.length, idx32: !(n < 65536), delen: [...new Set(g.delen)].length};
    delen.push(pb, Buffer.alloc(tus), ib); off += pb.length + tus + ib.length;
    const eind = (4 - off % 4) % 4; if(eind){ delen.push(Buffer.alloc(eind)); off += eind; }
    tri += idx.length/3;
  }
  const bin = zlib.gzipSync(Buffer.concat(delen), {level: 9});
  const js = '/* GEGENEREERD door tools/hrts_model_maken.js uit ' + path.basename(process.argv[2]) + ' — niet met de hand bewerken.\n   ' +
    tri + ' driehoeken, ' + weg + ' boutjes/ringen weggelaten. Bron: LIGO D1900449 HRTS (HAM Relay Triple Suspension). */\n' +
    'const HRTS_MODEL_KOP = ' + JSON.stringify(kop) + ';\nconst HRTS_MODEL_GZ = "' + bin.toString('base64') + '";\n';
  fs.writeFileSync(path.join(__dirname, '..', 'src', 'y_hrts_model.js'), js);
  console.log('driehoeken', tri, 'weggelaten', weg, 'gzip', bin.length, 'js', js.length, JSON.stringify(kop.testmassa), Object.entries(kop.traps).map(([t, v]) => t + ':' + v.idxN/3).join(' '));
})();
