/* =====================================================================
   suelo.js — Perfil del suelo, nivel freático y esfuerzos efectivos
   Estrato: {techo, base, tipo:"Arena"|"Arcilla"|"Roca", nombre, gamma, gammaSat,
             phi, cu, N60, Es, mu, OCR, phiR, qu, phiRoca, Cc, e0}
   ===================================================================== */
"use strict";

/** Estrato que contiene la profundidad z; en un contacto se toma el inferior (MT-v3 §14). */
function estratoEn(perfil, z) {
  let idx = 0;
  for (let i = 0; i < perfil.length; i++) if (perfil[i].techo <= z + 1e-9) idx = i;
  return idx;
}

/**
 * Esfuerzo vertical total, presión de poros y esfuerzo efectivo a la profundidad z.
 * σ′v = Σγ·h (sobre NF) + Σ(γsat − γw)·h (bajo NF) — MT-v3 §3.1
 */
function sigmaV(perfil, z, NF) {
  let svEf = 0, sv = 0;
  for (const e of perfil) {
    const top = e.techo, bot = Math.min(e.base, z);
    if (bot <= top) break;
    const gs = (e.gammaSat == null || e.gammaSat === "") ? e.gamma : e.gammaSat;
    const seco = Math.max(0, Math.min(bot, NF) - top);
    const sat = (bot - top) - seco;
    svEf += e.gamma * seco + (gs - GW) * sat;
    sv += e.gamma * seco + gs * sat;
  }
  const u = z > NF ? GW * (z - NF) : 0;
  return { sv, u, svEf };
}

/** Profundidades donde cambia la pendiente de σ′v o de f: contactos, NF, L′ y L. */
function puntosQuiebre(perfil, NF, L, extras) {
  const s = new Set([0, L]);
  for (const e of perfil) { if (e.techo > 0 && e.techo < L) s.add(+e.techo.toFixed(6)); if (e.base < L) s.add(+e.base.toFixed(6)); }
  if (NF > 0 && NF < L) s.add(NF);
  (extras || []).forEach(z => { if (z > 0 && z < L) s.add(z); });
  return [...s].sort((a, b) => a - b);
}

/** Puntos (z, σ′v) para el gráfico, con quiebres en contactos y NF (MT-v3 §3.1). */
function perfilSigmaV(perfil, NF, zMax) {
  return puntosQuiebre(perfil, NF, zMax).map(z => ({ z, sv: sigmaV(perfil, z, NF).svEf, u: sigmaV(perfil, z, NF).u }));
}

/** Profundidad crítica L′ = 15·D — Sesión 12; MT-v3 §3.2 */
function profundidadCritica(D) { return 15 * D; }

/** CN = √(pa/σ′v), N1,60 = CN·N60 — Liao y Whitman (1986); MT-v3 §3.3 */
function correccionSPT(N60, svEf) {
  const CN = Math.sqrt(PA / svEf);
  return { CN, N160: CN * N60 };
}

/** φ′ desde el SPT — Hatanaka y Uchida (1996); Kulhawy y Mayne (1990); MT-v3 §3.3 */
function phiDesdeSPT(N60, svEf) {
  const { N160 } = correccionSPT(N60, svEf);
  return {
    hatanaka: Math.sqrt(20 * N160) + 20,
    kulhawyMayne: deg(Math.atan(Math.pow(N60 / (12.2 + 20.3 * svEf / PA), 0.34))),
    N160
  };
}

/** cu = 0.29·pa·N60^0.72 — Hara et al. (1974); MT-v3 §3.3 */
function cuDesdeSPT(N60) { return 0.29 * PA * Math.pow(N60, 0.72); }

/** Profundidad explorada = base del último estrato. */
function profundidadExplorada(perfil) { return perfil.length ? perfil[perfil.length - 1].base : 0; }
