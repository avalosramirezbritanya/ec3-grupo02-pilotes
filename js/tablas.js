/* =====================================================================
   tablas.js — Tablas del curso y de la norma (solo constantes)
   Fuente general: Marco teórico v3 (MT-v3), Sesión 12, Das cap. 11, E.050
   ===================================================================== */
"use strict";

const GW = 9.81;   // peso unitario del agua, kN/m³ (MT-v3 §3.1)
const PA = 100;    // presión atmosférica, kN/m² (MT-v3 §1.4)
const GC = 24;     // peso unitario del concreto del cabezal, kN/m³ (MT-v3 §8.2)

const TABLAS = {
  // Nq* de Meyerhof — Das, Tabla 11.5; MT-v3 §5.1
  NQ_MEYERHOF: [[20, 12.4], [21, 13.8], [22, 15.5], [23, 17.9], [24, 21.4], [25, 26.0], [26, 29.5], [27, 34.0],
    [28, 39.7], [29, 46.5], [30, 56.7], [31, 68.2], [32, 81.0], [33, 96.0], [34, 115.0], [35, 143.0], [36, 168.0],
    [37, 194.0], [38, 231.0], [39, 276.0], [40, 346.0], [41, 420.0], [42, 525.0], [43, 650.0], [44, 780.0], [45, 930.0]],

  // Nc* de Vesic en arcilla (para comprobar la fórmula) — Das, Tabla 11.8; MT-v3 §5.2
  NC_VESIC_ARCILLA: [[10, 6.97], [20, 7.90], [40, 8.82], [60, 9.36], [80, 9.75], [100, 10.04], [200, 10.97], [300, 11.51], [400, 11.89], [500, 12.19]],

  // α frente a cu/pa — Terzaghi, Peck y Mesri (1996); Das, Tabla 11.10; MT-v3 §6.2
  ALFA_TPM: [[0.1, 1.00], [0.2, 0.92], [0.3, 0.82], [0.4, 0.74], [0.6, 0.62], [0.8, 0.54], [1.0, 0.48], [1.2, 0.42],
    [1.4, 0.40], [1.6, 0.38], [1.8, 0.36], [2.0, 0.35], [2.4, 0.34], [2.8, 0.34]],

  // λ frente a L — Vijayvergiya y Focht (1972); MT-v3 §6.3
  LAMBDA_VF: [[0, 0.5], [5, 0.336], [10, 0.245], [15, 0.200], [20, 0.173], [25, 0.150], [30, 0.136], [35, 0.132],
    [40, 0.127], [50, 0.118], [60, 0.113], [70, 0.110], [80, 0.110], [90, 0.110]],

  // Tipos de pilote e instalación — Sesión 12; Mansur y Hunter (1970); MT-v3 §2.2 y §6.1
  // K = factor·Ko si Kfijo = 0; si no, K = Kfijo. Para Ko a 1.4·Ko y Ko a 1.8·Ko se usa el límite superior.
  K_INSTALACION: [
    { id: "perforado", nombre: "Perforado o con chorro de agua", factor: 1.0, Kfijo: 0, instalacion: "perforado" },
    { id: "hinc_bajo", nombre: "Hincado de bajo desplazamiento (perfil H, tubo abierto)", factor: 1.4, Kfijo: 0, instalacion: "hincado" },
    { id: "hinc_alto", nombre: "Hincado de alto desplazamiento (macizo, tubo cerrado)", factor: 1.8, Kfijo: 0, instalacion: "hincado" },
    { id: "prefab_mh", nombre: "Concreto prefabricado hincado (Mansur y Hunter)", factor: 0, Kfijo: 1.5, instalacion: "hincado" },
    { id: "perfilH_mh", nombre: "Perfil H (Mansur y Hunter)", factor: 0, Kfijo: 1.65, instalacion: "hincado" },
    { id: "tubo_mh", nombre: "Tubo de acero (Mansur y Hunter)", factor: 0, Kfijo: 1.26, instalacion: "hincado" }
  ],

  // Rangos de Cp — Vesic (1977); Das, cap. 11; MT-v3 §9.1
  CP_VESIC: {
    Arena: { hincado: [0.02, 0.04], perforado: [0.09, 0.18] },
    Arcilla: { hincado: [0.02, 0.03], perforado: [0.03, 0.06] },
    Limo: { hincado: [0.03, 0.05], perforado: [0.09, 0.12] }
  },

  // Rocas típicas — Das, cap. 11; MT-v3 §5.6
  ROCAS: [["Arenisca", "70 – 140", "27 – 45"], ["Caliza", "105 – 210", "30 – 40"], ["Esquisto", "35 – 70", "10 – 20"],
    ["Granito", "140 – 210", "40 – 50"], ["Mármol", "60 – 70", "25 – 30"]],

  // Separación mínima entre ejes — E.050, Tabla 9; MT-v3 §8.1
  SEPARACION_E050: [{ hasta: 10, factor: 3, texto: "L < 10 m: 3·b" }, { hasta: 25, factor: 4, texto: "10 ≤ L < 25 m: 4·b" },
    { hasta: Infinity, factor: 5, texto: "L ≥ 25 m: 5·b" }],
  SEPARACION_FRICCION_MIN: 1.20,

  // FS mínimos — E.050, 32.3.4 c; Sesión 12; MT-v3 §4
  FS_MINIMOS: { individual: 2.0, grupo: 3.0, dinamico: 2.5, roca: 3.0 },

  // Distorsión angular — E.050, Tabla 8; MT-v3 §9.4
  DISTORSION_E050: [["1/150", "Daño estructural en edificios convencionales"], ["1/250", "Pérdida de verticalidad visible en edificios altos y rígidos"],
    ["1/300", "Dificultades en puentes grúa y primeras grietas en muros"], ["1/500", "Límite seguro para edificios sin grietas"],
    ["1/650", "Edificios rígidos de concreto sobre solado de 1.20 m"], ["1/750", "Maquinaria sensible a asentamientos"]]
};

/**
 * Interpolación lineal en una tabla de pares [x, y] ordenada por x.
 * Si acotar = true, fuera de rango devuelve el extremo; si no, devuelve null.
 * MT-v3 §5.1 («Para la app»).
 */
function interpolar(tabla, x, acotar) {
  const n = tabla.length;
  if (x < tabla[0][0] || x > tabla[n - 1][0]) {
    if (!acotar) return null;
    return x < tabla[0][0] ? tabla[0][1] : tabla[n - 1][1];
  }
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = tabla[i], [x1, y1] = tabla[i + 1];
    if (x >= x0 && x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
  }
  return tabla[n - 1][1];
}

function tipoPilote(id) {
  return TABLAS.K_INSTALACION.find(t => t.id === id) || TABLAS.K_INSTALACION[0];
}

const rad = g => g * Math.PI / 180;
const deg = r => r * 180 / Math.PI;
