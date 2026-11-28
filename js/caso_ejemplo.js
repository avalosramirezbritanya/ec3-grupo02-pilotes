/* =====================================================================
   caso_ejemplo.js — Caso académico sintético del MT-v3 §13
   (edificio de oficinas de 8 pisos, columna interior C-5). No es un proyecto real.
   ===================================================================== */
"use strict";

const CASO_EJEMPLO = {
  etiqueta: "Caso académico sintético (MT-v3 §13)",
  proyecto: {
    nombre: "Edificio de oficinas de 8 pisos – columna interior C-5 (caso sintético)",
    PD: 1600, PL: 600, Mx: 80, My: 0, FSg: 3, sadm: 25,
    criterio: "Carga axial estática de servicio; FS = 3; asentamiento tolerable del grupo 25 mm"
  },
  NF: 2.0,
  relleno: false,
  perfil: [
    { techo: 0, base: 2, tipo: "Arena", nombre: "Arena limosa suelta (SM)", gamma: 17.0, gammaSat: 17.0, phi: 28, cu: null, N60: 6, Es: null, mu: null, OCR: null, phiR: null, qu: null, phiRoca: null, Cc: null, e0: null },
    { techo: 2, base: 8, tipo: "Arcilla", nombre: "Arcilla blanda (CL), cu = qu/2", gamma: 17.5, gammaSat: 17.5, phi: null, cu: 30, N60: 2, Es: null, mu: null, OCR: 1, phiR: null, qu: null, phiRoca: null, Cc: null, e0: null },
    { techo: 8, base: 30, tipo: "Arena", nombre: "Arena mal graduada medio densa (SP)", gamma: 19.5, gammaSat: 19.5, phi: 34, cu: null, N60: 12, Es: 30000, mu: 0.235, OCR: null, phiR: null, qu: null, phiRoca: null, Cc: null, e0: null }
  ],
  alternativas: [
    { nombre: "A: perforado D = 0.60 m", tipoId: "perforado", D: 0.60, L: 18, fc: 28, FS: 3, Cp: 0.12, xi: 0.67, metodoArcilla: "Alfa", n1: 2, n2: 3, d: 2.40, voladizo: 0.25, hc: 1.0 },
    { nombre: "B: hincado D = 0.45 m", tipoId: "prefab_mh", D: 0.45, L: 18, fc: 35, FS: 3, Cp: 0.03, xi: 0.67, metodoArcilla: "Alfa", n1: 2, n2: 3, d: 1.80, voladizo: 0.25, hc: 1.0 }
  ],
  prueba: { alt: 1, origen: "Sintética", factor: 1.10, k0: 250, sMin: 10, s: [0, 1, 2, 3, 4, 6, 8, 10, 12, 15, 20, 25, 30, 40], Qpropia: [] }
};
