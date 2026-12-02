/* ===== Inverse kinematica (overgenomen uit de digital twin) ===== */
function chainPose(rad, outP, outQ){
  setChainRad(rad);
  tcp.getWorldPosition(outP);
  tcp.getWorldQuaternion(outQ);
}
function quatErr(qa, qb, out){                       /* kleine-hoek benadering */
  _qe.copy(qa).multiply(_q1.copy(qb).invert());
  const s = _qe.w < 0 ? -2 : 2;
  out[0] = s*_qe.x; out[1] = s*_qe.y; out[2] = s*_qe.z;
}
function gaussSolve(A, b){                           /* 6×6 met partiële pivotering */
  const n = 6;
  for(let c = 0; c < n; c++){
    let piv = c;
    for(let r = c + 1; r < n; r++) if(Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    [A[c], A[piv]] = [A[piv], A[c]]; [b[c], b[piv]] = [b[piv], b[c]];
    const d = A[c][c] || 1e-9;
    for(let r = c + 1; r < n; r++){
      const f = A[r][c]/d;
      for(let k = c; k < n; k++) A[r][k] -= f*A[c][k];
      b[r] -= f*b[c];
    }
  }
  const x = new Array(6);
  for(let r = 5; r >= 0; r--){
    let s = b[r];
    for(let k = r + 1; k < 6; k++) s -= A[r][k]*x[k];
    x[r] = s/(A[r][r] || 1e-9);
  }
  return x;
}

function solveIK(targetPos, targetQuat, seedDeg, opts = {}){
  const oriW = opts.oriWeight ?? 1.0;
  const iters = opts.iters ?? 14;
  const lambda2 = 0.006;                             // demping²
  const h = 0.01;                                    // Jacobiaan-stap (rad)

  function poging(startDeg, refDeg){
    const rad = startDeg.map(d => d*D2R);
    const qref = refDeg.map(d => d*D2R);             // voorkeursconfiguratie
    const eo = [0,0,0], J = [[],[],[],[],[],[]];
    let posErr = 1e9, oriErr = 1e9;
    for(let it = 0; it < iters; it++){
      chainPose(rad, _p0, _q0);
      const ep = [targetPos.x - _p0.x, targetPos.y - _p0.y, targetPos.z - _p0.z];
      quatErr(targetQuat, _q0, eo);
      posErr = Math.hypot(ep[0], ep[1], ep[2]);
      oriErr = Math.hypot(eo[0], eo[1], eo[2]);
      if(posErr < 0.002 && (oriW < 0.5 || oriErr < 0.05)) break;
      const err = [ep[0], ep[1], ep[2], eo[0]*oriW, eo[1]*oriW, eo[2]*oriW];

      /* numerieke Jacobiaan: kolom per gewricht */
      for(let i = 0; i < 6; i++){
        rad[i] += h;
        chainPose(rad, _p1, _q1);
        rad[i] -= h;
        quatErr(_q1, _q0, eo);
        J[i] = [(_p1.x - _p0.x)/h, (_p1.y - _p0.y)/h, (_p1.z - _p0.z)/h,
                eo[0]*oriW/h, eo[1]*oriW/h, eo[2]*oriW/h];
      }
      /* DLS: dq = Jᵀ (J Jᵀ + λ²I)⁻¹ · err */
      const A = [];
      for(let r = 0; r < 6; r++){
        A[r] = [];
        for(let c = 0; c < 6; c++){
          let s = 0;
          for(let i = 0; i < 6; i++) s += J[i][r]*J[i][c];
          A[r][c] = s + (r === c ? lambda2 : 0);
        }
      }
      const A2 = A.map(row => row.slice());          // kopie voor de nulruimte-stap
      const y = gaussSolve(A, err.slice());
      for(let i = 0; i < 6; i++){
        let dq = 0;
        for(let r = 0; r < 6; r++) dq += J[i][r]*y[r];
        rad[i] += Math.max(-0.25, Math.min(0.25, dq));
        rad[i] = Math.max(-LIMIT*D2R, Math.min(LIMIT*D2R, rad[i]));
      }

      /* Nulruimte-bias: trek de houding richting de beginconfiguratie
         zonder de TCP te verstoren (dq_ns = z − J⁺Jz). Voorkomt dat de
         pols tijdens lange MoveP-banen naar de onderarm toe vouwt.   */
      const z = [];
      for(let i = 0; i < 6; i++)
        z[i] = Math.max(-0.06, Math.min(0.06, 0.15*(qref[i] - rad[i])));
      const v = [0,0,0,0,0,0];
      for(let r = 0; r < 6; r++)
        for(let i = 0; i < 6; i++) v[r] += J[i][r]*z[i];
      const y2 = gaussSolve(A2, v);
      for(let i = 0; i < 6; i++){
        let s = 0;
        for(let r = 0; r < 6; r++) s += J[i][r]*y2[r];
        rad[i] += z[i] - s;
        rad[i] = Math.max(-LIMIT*D2R, Math.min(LIMIT*D2R, rad[i]));
      }
    }
    return {qDeg:rad.map(r => r*R2D), posErr, oriErr,
            converged: posErr < 0.003 && (oriW < 0.5 || oriErr < 0.08)};
  }

  let best = poging(seedDeg, opts.ref || seedDeg);
  if(!best.converged){
    /* Singulariteits-ontsnapping: gestrekte elleboog (J3 ≈ 0) of
       polssingulariteit (J5 ≈ 0) geeft een gedegenereerde Jacobiaan.
       Probeer opnieuw met een licht geknikte beginstand — zoals een
       echte controller uit een singulariteit wegdraait.             */
    for(const [n3, n5] of [[4,4],[-4,4],[4,-4],[-4,-4]]){
      const seed2 = seedDeg.slice();
      if(Math.abs(seed2[2]) < 8) seed2[2] += n3;
      if(Math.abs(seed2[4]) < 8) seed2[4] += n5;
      const r2 = poging(seed2, seed2);           // eigen knik als referentie
      if(r2.posErr < best.posErr) best = r2;
      if(r2.converged){ best = r2; break; }
    }
  }
  setChainRad(q.map(d => d*D2R));                    // keten terug naar huidige pose
  return best;
}
