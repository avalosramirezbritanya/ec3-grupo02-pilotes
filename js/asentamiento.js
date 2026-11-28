/* =====================================================================
   asentamiento.js — Asentamientos del pilote y del grupo, consolidación
   (MT-v3 §9). Unidades de salida: mm.
   ===================================================================== */
"use strict";

/** Reparto de la carga de trabajo proporcional a Qp y Qs (supuesto, MT-v3 §9.1) */
function repartoCarga(Qw, Qp, Qs) {
  const Qu = Qp + Qs;
  return { Qwp: Qw * Qp / Qu, Qws: Qw * Qs / Qu };
}

/** Pilote aislado — Vesic (1977), formas empírica (Cp) y elástica; MT-v3 §9.1 */
function asentamientoPilote(cap, pilote, Qw, Es, mu) {
  const { Qwp, Qws } = repartoCarga(Qw, cap.Qp, cap.Qs);
  const Ep = 4700 * Math.sqrt(pilote.fc) * 1000;           // E.060, kN/m²
  const { Ap, D, L, p } = cap;
  const qp = cap.Qp / Ap;
  const s1 = (Qwp + pilote.xi * Qws) * L / (Ap * Ep) * 1000;
  const s2Cp = Qwp * pilote.Cp / (D * qp) * 1000;
  const Cs = (0.93 + 0.16 * Math.sqrt(L / D)) * pilote.Cp;
  const s3Cp = Qws * Cs / (L * qp) * 1000;
  const r = { Qw, Qwp, Qws, Ep, qp, s1, s2Cp, Cs, s3Cp, seCp: s1 + s2Cp + s3Cp, Es, mu };
  if (Es > 0) {
    r.s2El = (Qwp / Ap) * D / Es * (1 - mu * mu) * 0.85 * 1000;
    r.Iws = 2 + 0.35 * Math.sqrt(L / D);
    r.s3El = Qws / (p * L) * D / Es * (1 - mu * mu) * r.Iws * 1000;
    r.seEl = s1 + r.s2El + r.s3El;
  }
  return r;
}

/** sg = se·√(Bg/D), Bg = ancho (dimensión menor) del grupo — Vesic (1969); MT-v3 §9.2 */
function asentamientoGrupoVesic(se, Bg, D) { return se * Math.sqrt(Bg / D); }

/** sg (mm) = 0.96·q·√Bg·I/N60, I = 1 − L/(8Bg) ≥ 0.5 — Meyerhof (1976); MT-v3 §9.2 (referencia) */
function asentamientoGrupoMeyerhof(Q, Lg, Bg, L, N60) {
  const q = Q / (Lg * Bg), I = Math.max(0.5, 1 - L / (8 * Bg));
  return { q, I, sg: 0.96 * q * Math.sqrt(Bg) * I / N60 };
}

/** Consolidación con zapata imaginaria a 2/3·L y distribución 2:1 — MT-v3 §9.3 */
function consolidacionGrupo(perfil, geo, Q, L, NF) {
  const zf = 2 / 3 * L;
  const capas = [];
  let faltaCc = false;
  perfil.forEach((e, i) => {
    if (e.tipo !== "Arcilla") return;
    const zt = Math.max(e.techo, zf), H = Math.max(0, e.base - zt);
    if (H <= 0) return;
    if (!(e.Cc > 0) || !(e.e0 > 0)) { faltaCc = true; capas.push({ estrato: i + 1, H, falta: true }); return; }
    const zmid = zt + H / 2, z = zmid - zf;
    const dsig = Q / ((geo.Bg + z) * (geo.Lg + z));
    const so = sigmaV(perfil, zmid, NF).svEf;
    const sc = e.Cc * H / (1 + e.e0) * Math.log10((so + dsig) / so) * 1000;
    capas.push({ estrato: i + 1, H, zmid, z, dsig, so, sc });
  });
  const sc = capas.reduce((s, c) => s + (c.sc || 0), 0);
  let aplica = capas.length > 0, razon;
  if (!aplica) razon = `No aplica: no hay arcilla compresible bajo la zapata imaginaria (zf = ${zf.toFixed(1)} m)`;
  else if (faltaCc) razon = "AVISO: falta Cc y eo de la arcilla bajo la zapata imaginaria; no se puede calcular sc";
  else razon = `Aplica: arcilla bajo la zapata imaginaria (zf = ${zf.toFixed(1)} m)`;
  return { zf, aplica, faltaCc, razon, capas, sc };
}

/** Asentamiento completo de una alternativa con su grupo — MT-v3 §9 */
function asentamientoCompleto(perfil, pilote, cap, g, NF, cargas) {
  const et = perfil[cap.punta.estrato - 1];
  const Es = et.Es > 0 ? et.Es : 0, mu = et.mu > 0 ? et.mu : 0.3;
  const Qw = g.Q / g.geo.n;
  const pil = asentamientoPilote(cap, pilote, Qw, Es, mu);
  const sg = asentamientoGrupoVesic(pil.seCp, g.geo.Bg, cap.D);
  const sgEl = pil.seEl != null ? asentamientoGrupoVesic(pil.seEl, g.geo.Bg, cap.D) : null;
  const mey = (et.tipo === "Arena" && et.N60 > 0) ? asentamientoGrupoMeyerhof(g.Q, g.geo.Lg, g.geo.Bg, cap.L, et.N60) : null;
  const cons = consolidacionGrupo(perfil, g.geo, g.Q, cap.L, NF);
  const sgTotal = sg + cons.sc;
  return { pil, sg, sgEl, mey, cons, sgTotal, sadm: cargas.sadm, cumple: sgTotal <= cargas.sadm && !cons.faltaCc };
}
