/* ===== Robotmodel (overgenomen uit de digital twin) ===== */
/* Materialen */
const mBody = new THREE.MeshStandardMaterial({color:0xaab3bc, roughness:0.45, metalness:0.55});
const mCap  = new THREE.MeshStandardMaterial({color:0x454e59, roughness:0.5,  metalness:0.45});
const mRing = new THREE.MeshStandardMaterial({color:0x5ab8d4, roughness:0.35, metalness:0.35});
const mDark = new THREE.MeshStandardMaterial({color:0x2b323c, roughness:0.7,  metalness:0.3});
const mGrip = new THREE.MeshStandardMaterial({color:0x6b7480, roughness:0.55, metalness:0.4});
const mTcp  = new THREE.MeshStandardMaterial({color:0xe6007e, emissive:0xe6007e, emissiveIntensity:0.45});
const mBox  = new THREE.MeshStandardMaterial({color:0xd98e32, roughness:0.85, metalness:0.02});

function cyl(r, h, mat, axis="y"){
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 36), mat);
  if(axis === "z") m.rotation.x = Math.PI/2;
  if(axis === "x") m.rotation.z = Math.PI/2;
  return m;
}
function box(w, h, d, mat){ return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); }

/* Kinematische keten — officiële UR5e DH-parameters (meters)
   d1=162,5 / a2=−425 / a3=−392,2 / d4=133,3 / d5=99,7 / d6=99,6
   Elke Ji draait om zijn eigen Z-as; de tussenstukken Fi leggen de
   vaste verschuivingen en askantelingen vast (Tz·Tx·Rx). Hierdoor
   betekenen gewrichtshoeken hier exact hetzelfde als op de echte
   robot: home (0,−90,0,−90,0,0) staat rechtop, nulstand ligt
   horizontaal gestrekt.                                          */
const D1=0.1625, A2=0.425, A3=0.3922, D4=0.1333, D5=0.0997, D6=0.0996;
let GRIP_L = 0.085;
const SOKKEL_R = 0.085;
const FINGER_L = 0.051, GRIP_OPEN = 0.033, GRIP_DICHT = 0.010;                                 // grijperlengte flens → vingertoppen
const H90 = Math.PI/2;

function dhLink(d, a, alfa){
  const g = new THREE.Group();
  g.position.set(a, 0, d);                          // Tz(d) en Tx(a) samen
  g.rotation.x = alfa;                              // daarna Rx(alfa)
  return g;
}

/* Eén robotmodel bouwen. Elke UR5e in de werkruimte krijgt zijn eigen keten; de
   "actieve robot" (zie activeer) bepaalt naar welke de losse variabelen hieronder wijzen. */
let robotWrap, robotRoot, j1, j2, j3, j4, j5, j6, tcp, fingerL, fingerR, sokkel, sokkelVoet, tcpSpacer;
let SOKKEL_H = 0.35;
let gripOpenState = true;                           // logische stand (na animatie)
function bouwRobotModel(){
const SOKKEL_H = 0.35;
const robotWrap = new THREE.Group();
const sokkel = cyl(SOKKEL_R, SOKKEL_H, mDark); sokkel.position.y = SOKKEL_H/2; robotWrap.add(sokkel);
const sokkelVoet = cyl(0.13, 0.02, mDark); sokkelVoet.position.y = 0.01; robotWrap.add(sokkelVoet);
/* robotbasis: DH rekent met Z omhoog, de scène met Y omhoog */
const robotRoot = new THREE.Group();
robotRoot.position.y = SOKKEL_H;
robotRoot.rotation.x = -H90;
robotWrap.add(robotRoot);

const j1 = new THREE.Group();                       // basis
const j2 = new THREE.Group();                       // schouder
const j3 = new THREE.Group();                       // elleboog
const j4 = new THREE.Group();                       // pols 1
const j5 = new THREE.Group();                       // pols 2
const j6 = new THREE.Group();                       // pols 3
const tcp = new THREE.Group();

const F1 = dhLink(D1, 0,   H90);
const F2 = dhLink(0,  -A2, 0);
const F3 = dhLink(0,  -A3, 0);
const F4 = dhLink(D4, 0,   H90);
const F5 = dhLink(D5, 0,  -H90);
const F6 = dhLink(D6, 0,   0);
robotRoot.add(j1); j1.add(F1); F1.add(j2); j2.add(F2); F2.add(j3);
j3.add(F3); F3.add(j4); j4.add(F4); F4.add(j5); j5.add(F5); F5.add(j6); j6.add(F6);

function eRing(r){ return cyl(r + 0.0025, 0.013, mRing, "z"); }

/* J1: basisvoet + kolom (langs +Z omhoog) */
const base = cyl(0.078, 0.038, mDark, "z"); base.position.z = 0.019; j1.add(base);
const col = cyl(0.062, D1-0.05, mBody, "z"); col.position.z = 0.038 + (D1-0.05)/2; j1.add(col);

/* J2: schouderkap + bovenarm (naar de elleboog toe, langs −X) */
const capS = cyl(0.060, 0.135, mCap, "z"); j2.add(capS); j2.add(eRing(0.060));
const arm1 = cyl(0.046, A2-0.09, mBody, "x"); arm1.position.x = -A2/2; j2.add(arm1);

/* J3: elleboogkap + onderarm (langs −X) */
const capE = cyl(0.050, 0.115, mCap, "z"); j3.add(capE); j3.add(eRing(0.050));
const arm2 = cyl(0.038, A3-0.08, mBody, "x"); arm2.position.x = -A3/2; j3.add(arm2);

/* J4: pols 1 — zijwaartse offset d4 (langs +Z) */
const capW1 = cyl(0.042, 0.095, mCap, "z"); j4.add(capW1); j4.add(eRing(0.042));
const link4 = cyl(0.031, D4-0.06, mBody, "z"); link4.position.z = D4/2; j4.add(link4);

/* J5: pols 2 — offset d5 (langs +Z) */
const capW2 = cyl(0.042, 0.095, mCap, "z"); j5.add(capW2); j5.add(eRing(0.042));
const link5 = cyl(0.031, D5-0.055, mBody, "z"); link5.position.z = D5/2; j5.add(link5);

/* J6: pols 3 + flens (langs +Z) */
const capW3 = cyl(0.038, 0.06, mCap, "z"); j6.add(capW3); j6.add(eRing(0.038));
const flens = cyl(0.031, D6-0.04, mBody, "z"); flens.position.z = 0.03 + (D6-0.04)/2; j6.add(flens);
const flensRing = cyl(0.036, 0.012, mDark, "z"); flensRing.position.z = D6-0.012; j6.add(flensRing);

/* Parallelgrijper op de flens (vingers langs +Z, opening langs X) */
const GRIP_L_BASIS = 0.085;                          // standaard flens→vingertoppen; referentie voor het tussenblokje
const mSpacer = new THREE.MeshStandardMaterial({color:0x2a2f37, roughness:0.4, metalness:0.55});
const tcpSpacer = cyl(0.024, 0.001, mSpacer, "z");   // camera/verlengstuk — groeit mee met de TCP-lengte
tcpSpacer.position.z = 0.0005;
tcpSpacer.visible = false;
F6.add(tcpSpacer);
const grip = new THREE.Group();
F6.add(grip);
const palm = box(0.072, 0.05, 0.034, mGrip); palm.position.z = 0.017; grip.add(palm);
const fingerL = box(0.012, 0.026, FINGER_L, mGrip);
const fingerR = box(0.012, 0.026, FINGER_L, mGrip);
fingerL.position.set(-GRIP_OPEN, 0, 0.034 + FINGER_L/2);
fingerR.position.set( GRIP_OPEN, 0, 0.034 + FINGER_L/2);
grip.add(fingerL, fingerR);

/* TCP = midden tussen de vingertoppen */
tcp.position.z = GRIP_L;
F6.add(tcp);
const tcpBol = new THREE.Mesh(new THREE.SphereGeometry(0.010, 20, 16), mTcp);
tcp.add(tcpBol);
const axes = new THREE.AxesHelper(0.08); tcp.add(axes);

/* Onzichtbare greep voor de vrije stand (muis-raycast) */
const grabHandle = new THREE.Mesh(
  new THREE.SphereGeometry(0.04, 12, 10),
  new THREE.MeshBasicMaterial({transparent:true, opacity:0, depthWrite:false})
);
grabHandle.position.z = -(GRIP_L - 0.02);
grabHandle.userData.grijp = true;
tcp.add(grabHandle);
  return {wrap: robotWrap, root: robotRoot, j: [j1, j2, j3, j4, j5, j6], tcp, fingerL, fingerR, sokkel, sokkelVoet, tcpSpacer, sokkelH: 0.35};
}
function setChainRad(r){
  j1.rotation.z = r[0];
  j2.rotation.z = r[1];
  j3.rotation.z = r[2];
  j4.rotation.z = r[3];
  j5.rotation.z = r[4];
  j6.rotation.z = r[5];
  robotRoot.updateMatrixWorld(true);
}
