/* =====================================================================
   validacion.js — Validación de datos (MT-v3 §14)
   Devuelve {errores[], avisos[]}; cada mensaje: {pestana, campo, msg}.
   Los errores bloquean el cálculo; los avisos se muestran y quedan en el reporte.
   ===================================================================== */
"use strict";

/** Rangos admisibles por variable — MT-v3 §14 */
const RANGOS = {
  PD: { min: 0, excl: true, unidad: "kN", msg: "La carga debe ser mayor que cero" },
  PL: { min: 0, unidad: "kN", msg: "La carga viva no puede ser negativa" },
  Mx: { min: 0, unidad: "kN·m", msg: "Ingrese 0 si no hay momento" },
  My: { min: 0, unidad: "kN·m", msg: "Ingrese 0 si no hay momento" },
  FSg: { min: 1, unidad: "—", msg: "FS no válido" },
  sadm: { min: 0, excl: true, unidad: "mm", msg: "Declare el criterio de servicio (sadm > 0)" },
  NF: { min: 0, unidad: "m", msg: "Profundidad negativa no válida" },
  gamma: { min: 12, max: 23, unidad: "kN/m³", msg: "Valor fuera del rango físico (12–23 kN/m³)" },
  phi: { min: 20, max: 45, unidad: "°", msg: "φ′ fuera del rango de la Tabla 11.5 (20°–45°)" },
  cu: { min: 5, max: 400, unidad: "kN/m²", msg: "cu fuera del rango admisible (5–400 kN/m²)" },
  N60: { min: 0, max: 100, unidad: "golpes", msg: "N60 fuera de rango (0–100)" },
  Es: { min: 2000, max: 200000, unidad: "kN/m²", msg: "Verifique unidades (kN/m², no MPa): rango 2 000–200 000" },
  mu: { min: 0.1, max: 0.5, unidad: "—", msg: "Valor no físico (0.1–0.5)" },
  OCR: { min: 1, max: 10, unidad: "—", msg: "OCR fuera de rango (1–10)" },
  phiR: { min: 15, max: 35, unidad: "°", msg: "φ′R fuera del rango usual de arcillas (15°–35°)" },
  qu: { min: 1, max: 250, unidad: "MN/m²", msg: "Verifique unidades (MN/m²): rango 1–250" },
  phiRoca: { min: 10, max: 50, unidad: "°", msg: "φ′ de roca fuera de rango (10°–50°)" },
  D: { min: 0.20, max: 0.90, unidad: "m", msg: "Para D > 0.90 m el elemento es un pilar (E.050); D mínimo 0.20 m" },
  fc: { min: 17, max: 50, unidad: "MPa", msg: "f′c fuera del rango usual (17–50 MPa)" },
  FS: { min: 1, unidad: "—", msg: "FS no válido" },
  Cp: { min: 0.02, max: 0.18, unidad: "—", msg: "Cp fuera del rango de la tabla (0.02–0.18)" },
  n: { min: 1, max: 6, entero: true, unidad: "—", msg: "Ingrese un número entero de pilotes (1–6)" },
  d: { min: 0.3, unidad: "m", msg: "Separación no válida" },
  voladizo: { min: 0.15, max: 0.50, unidad: "m", msg: "Voladizo fuera de rango (0.15–0.50 m)" },
  hc: { min: 0.6, max: 2.0, unidad: "m", msg: "Peralte fuera de rango (0.6–2.0 m)" }
};

function _num(v) { return typeof v === "number" && isFinite(v); }

function validarEntrada(datos) {
  const errores = [], avisos = [];
  const E = (pestana, campo, msg) => errores.push({ pestana, campo, msg });
  const A = (pestana, campo, msg) => avisos.push({ pestana, campo, msg });
  const chk = (pestana, campo, v, r, nombre) => {
    if (!_num(v)) { E(pestana, campo, `Complete el campo ${nombre} (${RANGOS[r].unidad})`); return false; }
    const R = RANGOS[r];
    if ((R.min != null && (R.excl ? v <= R.min : v < R.min)) || (R.max != null && v > R.max) || (R.entero && !Number.isInteger(v))) { E(pestana, campo, `${nombre}: ${R.msg}`); return false; }
    return true;
  };
  const P = datos.proyecto;
  chk(1, "PD", P.PD, "PD", "Carga muerta PD"); chk(1, "PL", P.PL, "PL", "Carga viva PL");
  chk(1, "Mx", P.Mx, "Mx", "Momento Mx"); chk(1, "My", P.My, "My", "Momento My");
  chk(1, "sadm", P.sadm, "sadm", "Asentamiento tolerable");
  if (chk(1, "FSg", P.FSg, "FSg", "FS del grupo") && P.FSg < TABLAS.FS_MINIMOS.grupo) A(1, "FSg", "FS del grupo menor que el mínimo de la E.050 (3.0)");
  chk(2, "NF", datos.NF, "NF", "Nivel freático");

  // ---- Perfil
  const per = datos.perfil;
  if (!per.length) E(2, "perfil", "Ingrese al menos un estrato");
  per.forEach((e, i) => {
    const c = k => `est-${i}-${k}`, n = `Estrato ${i + 1}`;
    if (!_num(e.techo) || !_num(e.base)) E(2, c("base"), `${n}: complete techo y base (m)`);
    else if (e.base <= e.techo) E(2, c("base"), `${n}: la base debe ser mayor que el techo`);
    if (i === 0 && e.techo !== 0) E(2, c("techo"), "El primer estrato debe empezar en z = 0");
    if (i > 0 && _num(e.techo) && Math.abs(e.techo - per[i - 1].base) > 1e-6) E(2, c("techo"), `${n}: hay un hueco o superposición con el estrato anterior (techo ≠ base anterior)`);
    if (!e.tipo) E(2, c("tipo"), `${n}: falta el tipo de suelo`);
    chk(2, c("gamma"), e.gamma, "gamma", `${n}: γ`);
    if (_num(e.gammaSat) && e.gammaSat < e.gamma) E(2, c("gammaSat"), `${n}: γsat no puede ser menor que γ`);
    if (e.tipo === "Arena") {
      if (!_num(e.phi)) E(2, c("phi"), `${n}: la arena requiere φ′`); else chk(2, c("phi"), e.phi, "phi", `${n}: φ′`);
    }
    if (e.tipo === "Arcilla") {
      if (!_num(e.cu)) E(2, c("cu"), `${n}: la arcilla requiere cu`); else chk(2, c("cu"), e.cu, "cu", `${n}: cu`);
      if (_num(e.OCR)) chk(2, c("OCR"), e.OCR, "OCR", `${n}: OCR`);
      if (_num(e.phiR)) chk(2, c("phiR"), e.phiR, "phiR", `${n}: φ′R`);
    }
    if (e.tipo === "Roca") {
      if (!_num(e.qu)) E(2, c("qu"), `${n}: la roca requiere qu`); else chk(2, c("qu"), e.qu, "qu", `${n}: qu`);
      if (!_num(e.phiRoca)) E(2, c("phiRoca"), `${n}: la roca requiere φ′`); else chk(2, c("phiRoca"), e.phiRoca, "phiRoca", `${n}: φ′ de roca`);
    }
    if (_num(e.N60)) chk(2, c("N60"), e.N60, "N60", `${n}: N60`);
    if (_num(e.Es)) {
      if (e.Es > 0 && e.Es < 1000) E(2, c("Es"), `${n}: Es parece estar en MPa; ingrese kN/m² (1 MPa = 1 000 kN/m²)`);
      else chk(2, c("Es"), e.Es, "Es", `${n}: Es`);
    }
    if (_num(e.mu)) chk(2, c("mu"), e.mu, "mu", `${n}: μs`);
  });
  if (datos.relleno) A(2, "relleno", "Posible fricción negativa (relleno reciente o descenso del NF): fuera del alcance del prototipo (MT-v3 §12)");

  // ---- Alternativas
  const zExp = profundidadExplorada(per);
  datos.alternativas.forEach((p, k) => {
    const L_ = k === 0 ? "A" : "B", c = x => `alt-${L_}-${x}`, n = `Alternativa ${L_}`;
    const okD = chk(3, c("D"), p.D, "D", `${n}: D`);
    if (!_num(p.L)) E(3, c("L"), `Complete el campo ${n}: L (m)`);
    else {
      if (okD && p.L <= 5 * p.D) E(3, c("L"), `${n}: L debe ser mayor que 5·D`);
      if (p.L > zExp + 1e-9) E(3, c("L"), `${n}: la punta queda bajo la exploración (${zExp.toFixed(1)} m)`);
      if (per.some(e => Math.abs(e.techo - p.L) < 1e-9)) A(3, c("L"), `${n}: punta en el contacto entre estratos; se toma el estrato inferior`);
    }
    chk(3, c("fc"), p.fc, "fc", `${n}: f′c`);
    if (chk(3, c("FS"), p.FS, "FS", `${n}: FS`) && p.FS < TABLAS.FS_MINIMOS.individual) A(3, c("FS"), `${n}: FS menor que el mínimo de la E.050 (2.0)`);
    chk(3, c("Cp"), p.Cp, "Cp", `${n}: Cp`);
    if (p.xi !== 0.5 && p.xi !== 0.67) E(3, c("xi"), `${n}: use ξ = 0.5 (uniforme) o 0.67 (triangular)`);
    chk(3, c("n1"), p.n1, "n", `${n}: n1`); chk(3, c("n2"), p.n2, "n", `${n}: n2`);
    if (_num(p.n1) && _num(p.n2) && p.n1 > p.n2) A(3, c("n1"), `${n}: n1 debe ser la dirección corta (n1 ≤ n2)`);
    chk(3, c("d"), p.d, "d", `${n}: separación d`);
    chk(3, c("voladizo"), p.voladizo, "voladizo", `${n}: voladizo`); chk(3, c("hc"), p.hc, "hc", `${n}: hc`);
    if (_num(p.L) && p.L <= zExp) {
      const et = per[estratoEn(per, p.L)];
      if (et && et.tipo === "Roca" && p.FS < TABLAS.FS_MINIMOS.roca) A(3, c("FS"), `${n}: punta en roca, use FS ≥ 3 (Sesión 12)`);
      if (et && et.tipo === "Arena" && !(et.Es > 0)) A(3, c("L"), `${n}: el estrato de la punta no tiene Es; no se calculan Vesic ni el asentamiento elástico`);
    }
  });
  return { errores, avisos };
}
