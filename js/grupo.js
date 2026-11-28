/* =====================================================================
   grupo.js — Grupo de pilotes: geometría, cabezal, eficiencia, reparto,
   falla en bloque y verificaciones (MT-v3 §7 y §8)
   ===================================================================== */
"use strict";

/** Separación mínima — E.050, Tabla 9; ≥ 1.20 m en pilotes de fricción (32.3.4 d-2); MT-v3 §8.1 */
function separacionMinima(D, L, esFriccion) {
  const r = TABLAS.SEPARACION_E050.find(x => L < x.hasta);
  let smin = r.factor * D, regla = `${r.texto} → ${r.factor}·${D.toFixed(2)} = ${smin.toFixed(2)} m`;
  if (esFriccion && smin < TABLAS.SEPARACION_FRICCION_MIN) { smin = TABLAS.SEPARACION_FRICCION_MIN; regla += "; pilote de fricción: mínimo 1.20 m"; }
  return { smin, factor: r.factor, regla };
}

/** Bg, Lg, cabezal y coordenadas de los pilotes (origen en el centro) — MT-v3 §8.1 y §8.2 */
function geometriaGrupo(n1, n2, d, D, voladizo, hc) {
  const Bg = (n1 - 1) * d + D, Lg = (n2 - 1) * d + D;
  const Bc = Bg + 2 * voladizo, Lc = Lg + 2 * voladizo;
  const W = GC * Bc * Lc * hc;
  const coords = [];
  let k = 1;
  for (let j = 0; j < n2; j++) for (let i = 0; i < n1; i++)
    coords.push({ id: k++, x: (i - (n1 - 1) / 2) * d, y: (j - (n2 - 1) / 2) * d });
  return { n1, n2, n: n1 * n2, d, D, Bg, Lg, Bc, Lc, hc, voladizo, W, coords };
}

/** η de Converse-Labarre — MT-v3 §8.3 */
function eficienciaConverseLabarre(n1, n2, D, d) {
  const theta = deg(Math.atan(D / d));
  return { theta, eta: 1 - ((n1 - 1) * n2 + (n2 - 1) * n1) / (90 * n1 * n2) * theta };
}

/** Qi = Q/n ± Mx·yi/Σyi² ± My·xi/Σxi² — MT-v3 §8.5. Los momentos se evalúan en ambos sentidos. */
function cargasPilotes(coords, Q, Mx, My) {
  const n = coords.length;
  const Sy2 = coords.reduce((s, c) => s + c.y * c.y, 0), Sx2 = coords.reduce((s, c) => s + c.x * c.x, 0);
  const Qi = coords.map(c => ({ id: c.id, x: c.x, y: c.y, Q: Q / n + (Sy2 > 0 ? Mx * c.y / Sy2 : 0) + (Sx2 > 0 ? My * c.x / Sx2 : 0) }));
  const ymax = Math.max(...coords.map(c => Math.abs(c.y))), xmax = Math.max(...coords.map(c => Math.abs(c.x)));
  const dM = (Sy2 > 0 ? Math.abs(Mx) * ymax / Sy2 : 0) + (Sx2 > 0 ? Math.abs(My) * xmax / Sx2 : 0);
  return { Qi, Sy2, Sx2, ymax, xmax, Qmax: Q / n + dM, Qmin: Q / n - dM };
}

/** Falla en bloque, solo si la punta está en arcilla — MT-v3 §8.4 (Skempton con L/Bg ≤ 2.5) */
function fallaBloque(cap, geo, FSg) {
  if (cap.punta.tipo !== "Arcilla") return { aplica: false, razon: "No aplica: la punta no está en arcilla" };
  const cu = cap.punta.arcilla ? cap.Qp / (9 * cap.Ap) : 0;
  const individual = geo.n * cap.Qu;
  const Nc = Math.min(9, 5 * (1 + 0.2 * geo.Bg / geo.Lg) * (1 + 0.2 * Math.min(cap.L / geo.Bg, 2.5)));
  const bloque = geo.Lg * geo.Bg * cu * Nc + 2 * (geo.Lg + geo.Bg) * cap.fBloque;
  return { aplica: true, individual, Nc, bloque, controla: bloque < individual ? "Bloque" : "Individual", Qgu: Math.min(individual, bloque), QgPerm: Math.min(individual, bloque) / FSg };
}

/** Análisis completo del grupo con verificaciones — MT-v3 §7, §8 y §15 */
function verificarGrupo(cap, pilote, cargas) {
  const geo = geometriaGrupo(pilote.n1, pilote.n2, pilote.d, pilote.D, pilote.voladizo, pilote.hc);
  const Q = cargas.Ps + geo.W;
  const ef = eficienciaConverseLabarre(pilote.n1, pilote.n2, pilote.D, pilote.d);
  const Qg_perm = ef.eta * geo.n * cap.Qu / cargas.FSg;
  const rep = cargasPilotes(geo.coords, Q, cargas.Mx, cargas.My);
  const sep = separacionMinima(pilote.D, pilote.L, cap.trabajo === "Fricción");
  const bloque = fallaBloque(cap, geo, cargas.FSg);
  const v = {
    pilote: rep.Qmax <= cap.Qperm,
    grupo: Qg_perm >= Q,
    traccion: rep.Qmin >= 0,
    estructura: rep.Qmax <= cap.Qestr,
    separacion: pilote.d >= sep.smin - 1e-4,
    bloque: !bloque.aplica || bloque.QgPerm >= Q
  };
  return { geo, Q, ef, Qg_perm, rep, sep, bloque, v, cumple: Object.values(v).every(Boolean) };
}

/** Configuraciones que prueba el diseño automático (MT-v3 §15, paso 9) */
const CONFIGURACIONES = [[2, 2], [2, 3], [3, 3], [3, 4], [4, 4], [4, 5], [5, 5], [5, 6], [6, 6]];

/**
 * Diseño automático: prueba 2×2, 2×3, 3×3… con la separación del usuario (o la mínima, si es mayor)
 * hasta cumplir capacidad, estructura y asentamiento. Requiere asentamiento.js.
 */
function disenoAutomatico(perfil, pilote, cargas, NF) {
  const cap = capacidadPilote(perfil, pilote, NF);
  const sep = separacionMinima(pilote.D, pilote.L, cap.trabajo === "Fricción");
  const d = Math.max(pilote.d, sep.smin);
  const intentos = [];
  let elegido = null;
  for (const [n1, n2] of CONFIGURACIONES) {
    const pl = Object.assign({}, pilote, { n1, n2, d });
    const g = verificarGrupo(cap, pl, cargas);
    const a = asentamientoCompleto(perfil, pl, cap, g, NF, cargas);
    const cumple = g.cumple && a.cumple;
    intentos.push({ n1, n2, n: n1 * n2, d, Q: g.Q, Qmax: g.rep.Qmax, Qperm: cap.Qperm, Qg: g.Qg_perm, sg: a.sgTotal, capOK: g.cumple, asOK: a.cumple, cumple });
    if (cumple) { elegido = { pilote: pl, grupo: g, asent: a }; break; }
  }
  return { cap, intentos, elegido };
}
