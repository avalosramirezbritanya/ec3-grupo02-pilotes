/* =====================================================================
   capacidad.js — Capacidad del pilote aislado: punta (Qp) y fuste (Qs)
   Pilote: {nombre, tipoId, D, L, fc, FS, Cp, xi, metodoArcilla:"Alfa"|"Beta", ...}
   ===================================================================== */
"use strict";

/** K según tipo de pilote e instalación — Sesión 12; Mansur y Hunter (1970); MT-v3 §6.1 */
function coeficienteK(tipoId, phi) {
  const t = tipoPilote(tipoId);
  const Ko = 1 - Math.sin(rad(phi));
  if (t.Kfijo > 0) return { K: t.Kfijo, texto: `K = ${t.Kfijo} (${t.nombre})` };
  return { K: t.factor * Ko, texto: t.factor === 1 ? `K = Ko = 1 − sen φ′ = ${Ko.toFixed(3)}` : `K = ${t.factor}·Ko = ${(t.factor * Ko).toFixed(3)}` };
}

/** Qp = Ap·q′·Nq* ≤ Ap·ql; ql = 0.5·pa·Nq*·tan φ′ — Meyerhof (1976); Das, Tabla 11.5; MT-v3 §5.1 */
function puntaMeyerhofArena(Ap, q, phi) {
  const Nq = interpolar(TABLAS.NQ_MEYERHOF, phi, false);
  if (Nq == null) return { valido: false, razon: "φ′ fuera del rango de la Tabla 11.5 (20°–45°)" };
  const Qp_q = Ap * q * Nq;
  const ql = 0.5 * PA * Nq * Math.tan(rad(phi));
  const Qp_l = Ap * ql;
  return { valido: true, Nq, Qp_q, ql, Qp_l, Qp: Math.min(Qp_q, Qp_l), controla: Qp_l < Qp_q ? "Límite Ap·ql" : "Ap·q′·Nq*" };
}

/** Arcilla saturada: Meyerhof 9·cu·Ap; Vesic Ap·cu·Nc* — MT-v3 §5.2 */
function puntaArcilla(Ap, cu, Es) {
  const Irr = Es > 0 ? Es / (3 * cu) : Math.min(300, 347 * cu / PA - 33);
  const Nc = Irr > 1 ? 4 / 3 * (Math.log(Irr) + 1) + Math.PI / 2 + 1 : 0;
  return { meyerhof: 9 * cu * Ap, vesic: { Irr, Nc, Qp: Ap * cu * Nc } };
}

/** Vesic en arena (fórmula corregida, MT-v3 §5.3): Nσ* = [3/(3 − sen φ′)]·exp[(π/2 − φ′)tan φ′]·tan²(45 + φ′/2)·Irr^[…] */
function puntaVesicArena(Ap, q, phi, Es) {
  const f = rad(phi), s = Math.sin(f);
  const mu = 0.1 + 0.3 * (phi - 25) / 20;
  if (!(Es > 0)) return { valido: false, razon: "Requiere Es del estrato de la punta", mu };
  const Ir = Es / (2 * (1 + mu) * q * Math.tan(f));
  const Delta = 0.005 * (1 - (phi - 25) / 20) * q / PA;
  const Irr = Ir / (1 + Ir * Delta);
  const Nsigma = 3 / (3 - s) * Math.exp((Math.PI / 2 - f) * Math.tan(f)) * Math.pow(Math.tan(rad(45 + phi / 2)), 2) * Math.pow(Irr, 4 * s / (3 * (1 + s)));
  const sigmaO = (1 + 2 * (1 - s)) / 3 * q;
  return { valido: true, mu, Ir, Delta, Irr, Nsigma, sigmaO, Qp: Ap * sigmaO * Nsigma };
}

/** Correlaciones SPT — Meyerhof (1976) y Briaud et al. (1985); MT-v3 §5.5 */
function puntaSPT(Ap, N60, Lb, D) {
  const qMey = Math.min(0.4 * PA * N60 * Lb / D, 4 * PA * N60);
  return { meyerhof: qMey * Ap, controlaMey: 0.4 * PA * N60 * Lb / D > 4 * PA * N60 ? "4·pa·N60" : "0.4·pa·N60·Lb/D", briaud: 19.7 * PA * Math.pow(N60, 0.36) * Ap };
}

/** Punta en roca — Goodman (1980); MT-v3 §5.6. quLab en MN/m². */
function puntaRoca(Ap, quLab, phiRoca, FS) {
  const Nphi = Math.pow(Math.tan(rad(45 + phiRoca / 2)), 2);
  const quDis = quLab * 1000 / 5;
  const qp = quDis * (Nphi + 1);
  return { Nphi, quDis, qp, Qp: Ap * qp, QpPerm: Ap * qp / FS };
}

/** f = K·σ′v·tan(0.8φ′), con σ′v ≤ σ′v(L′) — MT-v3 §6.1 */
function friccionArena(sv, svMax, phi, K) {
  const svUsado = Math.min(sv, svMax), delta = 0.8 * phi;
  return { svUsado, delta, f: K * svUsado * Math.tan(rad(delta)) };
}

/** f = α·cu — Tabla 11.10; MT-v3 §6.2 */
function friccionAlfa(cu) {
  const alfa = interpolar(TABLAS.ALFA_TPM, cu / PA, true);
  return { alfa, f: alfa * cu };
}

/** f = β·σ′v, β = (1 − sen φ′R)·√OCR·tan φ′R — MT-v3 §6.4 */
function friccionBeta(sv, phiR, OCR) {
  const K = (1 - Math.sin(rad(phiR))) * Math.sqrt(OCR || 1);
  const beta = K * Math.tan(rad(phiR));
  return { K, beta, f: beta * sv };
}

/** Fricción unitaria en la profundidad z (para los extremos de cada tramo). */
function friccionEn(perfil, pilote, NF, z, idx, svMax, Lc) {
  const e = perfil[idx];
  const sv = sigmaV(perfil, z, NF).svEf;
  if (e.tipo === "Arena") {
    const { K } = coeficienteK(pilote.tipoId, e.phi);
    return friccionArena(z <= Lc + 1e-9 ? sv : svMax, svMax, e.phi, K).f;
  }
  if (e.tipo === "Arcilla") {
    if (pilote.metodoArcilla === "Beta" && e.phiR > 0) return friccionBeta(sv, e.phiR, e.OCR).f;
    return friccionAlfa(e.cu).f;
  }
  return 0; // roca: no se considera fricción (MT-v3 §6.5)
}

/** Método λ — Vijayvergiya y Focht (1972); MT-v3 §6.3. Solo si todo el fuste está en arcilla. */
function friccionLambda(perfil, L, NF, p) {
  let todoArcilla = true, sumCu = 0;
  for (const e of perfil) {
    const len = Math.max(0, Math.min(e.base, L) - e.techo);
    if (len > 0 && e.tipo !== "Arcilla") todoArcilla = false;
    if (len > 0 && e.tipo === "Arcilla") sumCu += e.cu * len;
  }
  if (!todoArcilla) return { aplica: false, razon: "No aplica: el fuste atraviesa estratos que no son arcilla" };
  const zs = puntosQuiebre(perfil, NF, L);
  let area = 0;
  for (let i = 0; i < zs.length - 1; i++) area += (sigmaV(perfil, zs[i], NF).svEf + sigmaV(perfil, zs[i + 1], NF).svEf) / 2 * (zs[i + 1] - zs[i]);
  const lambda = interpolar(TABLAS.LAMBDA_VF, L, true), cuProm = sumCu / L, svProm = area / L;
  const fProm = lambda * (svProm + 2 * cuProm);
  return { aplica: true, lambda, cuProm, svProm, fProm, Qs: p * L * fProm };
}

/**
 * Capacidad del pilote aislado — MT-v3 §4, §5, §6, §7.
 * El fuste se integra por tramos entre contactos, NF, L′ y L: en cada tramo f varía linealmente,
 * de modo que Qs = Σ p·Δz·f(z medio) es exacto.
 */
function capacidadPilote(perfil, pilote, NF) {
  const D = pilote.D, L = pilote.L;
  const Ap = Math.PI * D * D / 4, p = Math.PI * D;
  const Lc = profundidadCritica(D);
  const svMax = sigmaV(perfil, Lc, NF).svEf;
  const q = sigmaV(perfil, L, NF).svEf;

  // ---- Fuste por tramos
  const zs = puntosQuiebre(perfil, NF, L, [Lc]);
  const tramos = [];
  let Qs = 0, fBloque = 0;
  for (let i = 0; i < zs.length - 1; i++) {
    const a = zs[i], b = zs[i + 1], zm = (a + b) / 2, idx = estratoEn(perfil, zm), e = perfil[idx];
    const fa = friccionEn(perfil, pilote, NF, a, idx, svMax, Lc), fb = friccionEn(perfil, pilote, NF, b, idx, svMax, Lc);
    const svA = sigmaV(perfil, a, NF).svEf, svB = sigmaV(perfil, b, NF).svEf;
    let metodo = "", detalle = "", K = null, delta = null, alfa = null;
    if (e.tipo === "Arena") {
      K = coeficienteK(pilote.tipoId, e.phi).K; delta = 0.8 * e.phi;
      metodo = "K·σ′v·tan δ′"; detalle = `K = ${K.toFixed(3)}, δ′ = ${delta.toFixed(1)}°` + (zm > Lc ? `, σ′v ≤ ${svMax.toFixed(2)}` : "");
    } else if (e.tipo === "Arcilla") {
      if (pilote.metodoArcilla === "Beta" && e.phiR > 0) { const fb_ = friccionBeta(1, e.phiR, e.OCR); metodo = "β·σ′v"; detalle = `β = ${fb_.beta.toFixed(3)}`; }
      else { alfa = friccionAlfa(e.cu).alfa; metodo = "α·cu"; detalle = `cu/pa = ${(e.cu / PA).toFixed(2)} → α = ${alfa.toFixed(3)}`; }
    } else { metodo = "—"; detalle = "Roca: fricción no considerada"; }
    const fm = (fa + fb) / 2, dQ = fm * p * (b - a);
    Qs += dQ;
    fBloque += (e.tipo === "Arcilla" ? e.cu : fm) * (b - a);
    tramos.push({ a, b, len: b - a, idx, estrato: idx + 1, tipo: e.tipo, nombre: e.nombre, metodo, detalle, K, delta, alfa, svA, svB, fa, fb, f: fm, Qs: dQ, QsAcum: Qs });
  }

  // ---- Punta
  const it = estratoEn(perfil, L), et = perfil[it];
  const Lb = L - et.techo;
  const punta = { estrato: it + 1, tipo: et.tipo, nombre: et.nombre, Lb, q };
  if (et.tipo === "Arena") {
    punta.meyerhof = puntaMeyerhofArena(Ap, q, et.phi);
    punta.Qp = punta.meyerhof.valido ? punta.meyerhof.Qp : 0;
    punta.metodo = "Meyerhof (arena)";
  } else if (et.tipo === "Arcilla") {
    punta.arcilla = puntaArcilla(Ap, et.cu, et.Es);
    punta.Qp = punta.arcilla.meyerhof; punta.metodo = "9·cu·Ap (arcilla)";
  } else {
    punta.roca = puntaRoca(Ap, et.qu, et.phiRoca, pilote.FS);
    punta.Qp = punta.roca.Qp; punta.metodo = "Goodman (roca)";
  }

  // ---- Contraste de la punta (si está en arena)
  let contraste = null;
  if (et.tipo === "Arena") {
    const v = puntaVesicArena(Ap, q, et.phi, et.Es);
    const s = et.N60 > 0 ? puntaSPT(Ap, et.N60, Lb, D) : null;
    const base = punta.Qp;
    contraste = {
      vesic: v, spt: s,
      difVesic: v.valido && base > 0 ? v.Qp / base - 1 : null,
      difSPT: s && base > 0 ? s.meyerhof / base - 1 : null,
      difBriaud: s && base > 0 ? s.briaud / base - 1 : null
    };
  }

  const Qp = punta.Qp, Qu = Qp + Qs, Qperm = Qu / pilote.FS;
  return {
    D, L, Ap, p, Lc, svMax, q, tramos, Qs, fBloque, punta, Qp, Qu, Qperm, FS: pilote.FS,
    trabajo: Qs >= Qp ? "Fricción" : "Punta",
    contraste,
    lambda: friccionLambda(perfil, L, NF, p),
    Qestr: 0.25 * pilote.fc * 1000 * Ap,     // 0.25·f′c·Ag — MT-v3 §7
    QsPorEstrato: perfil.map((e, i) => tramos.filter(t => t.idx === i).reduce((s, t) => s + t.Qs, 0))
  };
}
