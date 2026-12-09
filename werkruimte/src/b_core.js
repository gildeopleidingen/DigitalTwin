"use strict";

/* ============================================================
   1. Hulpfuncties
   ============================================================ */
const $ = (s, r = document) => r.querySelector(s);
const D2R = Math.PI/180, R2D = 180/Math.PI;

/* Compacte DOM-bouwer: el("div", {class:"x", onclick:fn}, kind1, kind2 …) */
function el(tag, props, ...kids){
  const e = document.createElement(tag);
  let waarde;
  for(const [k, v] of Object.entries(props || {})){
    if(v === false || v === null || v === undefined) continue;
    if(k === "class") e.className = v;
    else if(k === "style") e.style.cssText = v;
    else if(k === "html") e.innerHTML = v;
    else if(k === "value") waarde = v;
    else if(k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if(v === true) e.setAttribute(k, "");
    else e.setAttribute(k, v);
  }
  kids.flat(Infinity).forEach(kid => {
    if(kid === null || kid === undefined || kid === false) return;
    e.append(kid.nodeType ? kid : document.createTextNode(kid));
  });
  if(waarde !== undefined) e.value = waarde;
  return e;
}
const slaap = ms => new Promise(r => setTimeout(r, ms));
const kloppen = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rond = (v, n = 1) => Math.round(v * 10**n) / 10**n;

const logEl = $("#logbar");
function log(msg, cls = ""){
  const t = new Date().toLocaleTimeString("nl-NL");
  const line = el("div", {class: "line " + cls, html: "<b>" + t + "</b>" + msg});
  logEl.prepend(line);
  while(logEl.children.length > 150) logEl.lastChild.remove();
}
let toastTimer = null;
$("#toast").addEventListener("click", () => { $("#toast").style.display = "none"; clearTimeout(toastTimer); });
function toast(msg){
  const t = $("#toast");
  msg = foutUitleg(msg);
  t.textContent = msg; t.style.display = "block";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.style.display = "none", msg.includes(" → ") ? 12000 : 4500);
  log(msg, "err");
}

/* ============================================================
   2. Basisgegevens robot
   ============================================================ */
const JOINTS = [
  {id:0, name:"J1", as:"Basis"}, {id:1, name:"J2", as:"Schouder"}, {id:2, name:"J3", as:"Elleboog"},
  {id:3, name:"J4", as:"Pols 1"}, {id:4, name:"J5", as:"Pols 2"}, {id:5, name:"J6", as:"Pols 3"},
];
const LIMIT = 360;
const PRESETS = {
  home : [0, -90, 0, -90, 0, 0],
  nul  : [0, 0, 0, 0, 0, 0],
  pick : [30, -55, 95, -130, -90, 30],
  place: [-60, -55, 95, -130, -90, -60],
};
let q = PRESETS.home.slice();

/* ============================================================
   3. 3D-scène
   ============================================================ */
const viewport = $("#viewport");
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 60);
const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
viewport.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xbfd6e4, 0x1a2028, 0.9));
const keyLight = new THREE.DirectionalLight(0xffffff, 0.9); keyLight.position.set(2, 3, 2); scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0x5ab8d4, 0.25); fillLight.position.set(-2, 1.5, -1.5); scene.add(fillLight);

const grid = new THREE.GridHelper(4, 40, 0x3a4656, 0x232b36); scene.add(grid);
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(4, 4),
  new THREE.MeshStandardMaterial({color: 0x161c24, roughness: 0.95, metalness: 0})
);
floor.rotation.x = -Math.PI/2; floor.position.y = -0.002; scene.add(floor);

/* Camera zoals SolidWorks: vrije trackball (geen poolklem), doelpunt + afstand */
const CAM0 = {target: new THREE.Vector3(-0.1, 0.45, 0), theta: -0.75, phi: 1.12, radius: 3.1};
const camTarget = CAM0.target.clone();
let camRadius = CAM0.radius;
const camQ = new THREE.Quaternion();
function camQuatVanRichting(d, up){
  const m = new THREE.Matrix4().lookAt(d.clone().normalize(), new THREE.Vector3(0, 0, 0), up || new THREE.Vector3(0, 1, 0));
  return new THREE.Quaternion().setFromRotationMatrix(m);
}
function camQuatVanHoeken(theta, phi){
  return camQuatVanRichting(new THREE.Vector3(Math.sin(phi)*Math.sin(theta), Math.cos(phi), Math.sin(phi)*Math.cos(theta)));
}
camQ.copy(camQuatVanHoeken(CAM0.theta, CAM0.phi));
let camMaxRadius = 15;
function applyCamera(){
  camRadius = kloppen(camRadius, 0.03, camMaxRadius);
  const near = kloppen(camRadius*0.03, 0.002, 0.05); if(Math.abs(camera.near - near) > 1e-4){ camera.near = near; camera.updateProjectionMatrix(); }
  camQ.normalize();
  camera.quaternion.copy(camQ);
  camera.position.copy(camTarget).addScaledVector(new THREE.Vector3(0, 0, 1).applyQuaternion(camQ), camRadius);
  camera.updateMatrix(); camera.updateMatrixWorld(true);
}
/* draaien om een willekeurig punt (SolidWorks: om het punt onder de cursor) */
function camDraaiOm(pivot, yaw, pitch){
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camQ), rechts = new THREE.Vector3(1, 0, 0).applyQuaternion(camQ);
  const R = new THREE.Quaternion().setFromAxisAngle(rechts, pitch).multiply(new THREE.Quaternion().setFromAxisAngle(up, yaw));
  camQ.premultiply(R);
  camTarget.sub(pivot).applyQuaternion(R).add(pivot);
  applyCamera();
}
function resetCamera(){
  camTarget.copy(CAM0.target); camRadius = CAM0.radius; camQ.copy(camQuatVanHoeken(CAM0.theta, CAM0.phi)); applyCamera();
}
function resize(){
  const w = viewport.clientWidth, h = viewport.clientHeight;
  if(!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w/h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(viewport);

/* Tekstlabel boven een object (canvas-sprite): naam, en optioneel een tweede regel (bijv. IP-adres) */
function maakLabel(tekst, sub){
  const c = document.createElement("canvas"); c.width = 256; c.height = sub ? 92 : 64;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(18,22,29,.82)"; g.strokeStyle = "#2A3340"; g.lineWidth = 2;
  g.beginPath(); g.roundRect(3, 6, 250, c.height - 12, 10); g.fill(); g.stroke();
  g.fillStyle = "#E8ECF2"; g.font = "600 26px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(tekst.length > 17 ? tekst.slice(0, 16) + "…" : tekst, 128, sub ? 33 : c.height/2 + 1);
  if(sub){
    g.fillStyle = "#5AB8D4"; g.font = "500 22px monospace";
    g.fillText(sub.length > 21 ? sub.slice(0, 20) + "…" : sub, 128, 68);
  }
  const tex = new THREE.CanvasTexture(c);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: tex, depthTest: false, transparent: true}));
  sp.scale.set(0.26, 0.26*c.height/256, 1); sp.renderOrder = 10;
  sp.userData.isLabel = true;
  return sp;
}
