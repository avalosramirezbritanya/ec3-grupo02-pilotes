/* =====================================================================
   prueba_carga.js — Interpretación de pruebas de carga (MT-v3 §11)
   puntos: [{s (mm), Q (kN)}] ordenados por s
   ===================================================================== */
"use strict";

/** Davisson (1972): s = Q·L/(Ap·Ep) + 4 + D/120; corte por interpolación lineal — MT-v3 §11.2 */
function davisson(puntos, L, Ap, Ep, D) {
  const pendiente = L / (Ap * Ep) * 1000;      // mm/kN
  const ordenada = 4 + D * 1000 / 120;          // mm
  const linea = Q => pendiente * Q + ordenada;
  for (let i = 0; i < puntos.length - 1; i++) {
    const p0 = puntos[i], p1 = puntos[i + 1];
    const g0 = p0.s - linea(p0.Q), g1 = p1.s - linea(p1.Q);
    if (g0 < 0 && g1 >= 0) {
      const t = -g0 / (g1 - g0);
      return { encontrado: true, pendiente, ordenada, s: p0.s + t * (p1.s - p0.s), Q: p0.Q + t * (p1.Q - p0.Q), tramo: [i + 1, i + 2] };
    }
  }
  return { encontrado: false, pendiente, ordenada, razon: "La curva no corta la recta de Davisson: la prueba no llegó a la carga última por este criterio" };
}

/** Chin-Kondner: s/Q = C1·s + C2; Qu = 1/C1; mínimos cuadrados con s ≥ sMin — MT-v3 §11.3 */
function chinKondner(puntos, sMin) {
  const P = puntos.filter(p => p.s >= sMin && p.Q > 0).map(p => ({ x: p.s, y: p.s / p.Q }));
  const n = P.length;
  if (n < 3) return { valido: false, razon: "Se necesitan al menos 3 puntos con s ≥ " + sMin + " mm" };
  const mx = P.reduce((s, p) => s + p.x, 0) / n, my = P.reduce((s, p) => s + p.y, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  P.forEach(p => { sxy += (p.x - mx) * (p.y - my); sxx += (p.x - mx) ** 2; syy += (p.y - my) ** 2; });
  const C1 = sxy / sxx, C2 = my - C1 * mx, R2 = sxy * sxy / (sxx * syy);
  return { valido: C1 > 0, C1, C2, R2, Qu: 1 / C1, puntosUsados: n, razon: C1 > 0 ? "" : "Pendiente no positiva: los datos no se ajustan al modelo hiperbólico" };
}

/** Curva sintética hiperbólica s/Q = a + b·s, con a = 1/k0 y b = 1/Qult (MT-v3 §13.17) */
function curvaSintetica(Qult, k0, sLista) {
  return sLista.map(s => ({ s, Q: s === 0 ? 0 : Math.round(s / (1 / k0 + s / Qult)) }));
}

/** Asentamiento de la curva para una carga Q (interpolación lineal) */
function sParaCarga(puntos, Q) {
  for (let i = 0; i < puntos.length - 1; i++)
    if (puntos[i].Q <= Q && puntos[i + 1].Q > Q) return puntos[i].s + (Q - puntos[i].Q) * (puntos[i + 1].s - puntos[i].s) / (puntos[i + 1].Q - puntos[i].Q);
  return null;
}
