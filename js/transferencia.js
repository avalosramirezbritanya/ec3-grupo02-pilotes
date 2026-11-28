/* =====================================================================
   transferencia.js — Carga axial a lo largo del pilote, Q(z) (MT-v3 §10)
   Q(z) = Qcabeza − Qs(z); servicio: Q(z) = Qw − (Qws/Qs)·Qs(z)
   ===================================================================== */
"use strict";

/** Fricción acumulada desde la cabeza hasta z (exacta: f es lineal dentro de cada tramo). */
function qsHasta(cap, z) {
  let s = 0;
  for (const t of cap.tramos) {
    if (z >= t.b - 1e-9) { s += t.Qs; continue; }
    if (z > t.a) { const fz = t.fa + (t.fb - t.fa) * (z - t.a) / t.len; s += (t.fa + fz) / 2 * cap.p * (z - t.a); }
    break;
  }
  return s;
}

/** Tabla de Q(z) en estado último y de servicio, cada `paso` m y en cada quiebre. */
function cargaAxial(cap, Qw, perfil, paso) {
  const zs = new Set();
  for (let z = 0; z < cap.L - 1e-9; z += (paso || 1)) zs.add(+z.toFixed(4));
  cap.tramos.forEach(t => { zs.add(+t.a.toFixed(4)); zs.add(+t.b.toFixed(4)); });
  zs.add(cap.L);
  const { Qws } = repartoCarga(Qw, cap.Qp, cap.Qs);
  return [...zs].sort((a, b) => a - b).map(z => {
    const qs = qsHasta(cap, z);
    return { z, estrato: estratoEn(perfil, Math.min(z + 1e-6, cap.L - 1e-6)) + 1, Qult: cap.Qu - qs, Qserv: Qw - (cap.Qs > 0 ? Qws / cap.Qs * qs : 0) };
  });
}
