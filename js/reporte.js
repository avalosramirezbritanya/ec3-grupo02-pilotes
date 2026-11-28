/* =====================================================================
   reporte.js — Reporte técnico imprimible (MT-v3 §15, paso 17)
   ===================================================================== */
"use strict";

function fmt(v, d) {
  if (v == null || (typeof v === "number" && !isFinite(v))) return "—";
  if (typeof v !== "number") return v;
  return v.toLocaleString("es-PE", { minimumFractionDigits: d == null ? 1 : d, maximumFractionDigits: d == null ? 1 : d });
}
function pct(v) { return v == null ? "—" : (v >= 0 ? "+" : "") + (v * 100).toFixed(1) + " %"; }
function estado(ok) { return ok ? '<span class="ok">CUMPLE</span>' : '<span class="no">NO CUMPLE</span>'; }
function tabla(cab, filas, cls) {
  return `<table class="tabla ${cls || ""}"><thead><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${filas.map(f => `<tr>${f.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

const LIMITACIONES = [
  "Prototipo académico: no reemplaza el estudio de mecánica de suelos ni la revisión de un ingeniero geotecnista.",
  "Carga axial de compresión en condición estática de servicio. No se evalúan carga lateral, sismo ni tracción.",
  "Pilotes verticales de concreto, sección circular constante; suelo en estratos horizontales con parámetros uniformes.",
  "Fricción en arena limitada a L′ = 15·D medida desde la superficie.",
  "Reparto de la carga de trabajo entre punta y fuste proporcional a Qp y Qs (asentamientos y Q(z) de servicio).",
  "Cabezal rígido apoyado en la superficie; reparto lineal de la carga; peso del cabezal sin descontar subpresión.",
  "Asentamiento del grupo con Bg = ancho del grupo; consolidación con zapata imaginaria a 2/3·L y distribución 2:1.",
  "Las correlaciones empíricas (SPT, Cp) tienen dispersión; los resultados deben confirmarse con pruebas de carga (E.050)."
];
const NO_EVALUADOS = [
  "Fricción negativa (relleno reciente, suelo orgánico o descenso del nivel freático) — MT-v3 §12.",
  "Carga lateral y sismo (requiere E.030, módulo de reacción horizontal, Broms o p–y).",
  "Pilotes en tracción (requiere resistencia al arranque, ASTM D3689).",
  "Respuesta no lineal carga–desplazamiento (curvas t–z y q–z).",
  "Diseño del cabezal y armado del pilote (Norma E.060)."
];
const REFERENCIAS = [
  "Universidad Científica del Sur. CIV 704 Cimentaciones, Sesión 12: cimentaciones profundas (diapositivas del docente), 2026.",
  "Das, B. M. Principios de Ingeniería de Cimentaciones. Cengage Learning, cap. 2 y 11 (Tablas 11.5, 11.7, 11.8, 11.10).",
  "Ministerio de Vivienda, Construcción y Saneamiento. Norma Técnica E.050 Suelos y Cimentaciones, RM 406-2018-VIVIENDA, Arts. 19, 31 y 32.",
  "Grupo 2. Cimentaciones profundas – Marco teórico y caso de proyecto, versión 3 (MT-v3), 2026.",
  "Meyerhof (1976); Vesic (1969, 1977); Davisson (1972); Chin (1970); Converse-Labarre; Mansur y Hunter (1970); Goodman (1980)."
];

/** Arma el reporte completo en el contenedor y dibuja sus figuras. */
function generarReporte(cont, est) {
  const d = est.datos, P = d.proyecto, r = est.res[est.sel], c = r.cap, g = r.grupo, a = r.asent, pil = r.pil;
  const alt = ["A", "B"][est.sel];
  const per = d.perfil.map((e, i) => [`E${i + 1}`, `${fmt(e.techo, 2)} – ${fmt(e.base, 2)}`, e.tipo, e.nombre || "", fmt(e.gamma, 1),
    e.tipo === "Arena" ? `φ′ = ${e.phi}°` : e.tipo === "Arcilla" ? `cu = ${e.cu}` : `qu = ${e.qu} MN/m²`, e.N60 ?? "—", e.Es ? fmt(e.Es, 0) : "—"]);
  const tr = c.tramos.map(t => [`${fmt(t.a, 2)}–${fmt(t.b, 2)}`, `E${t.estrato} ${t.tipo}`, t.metodo, t.detalle, fmt(t.f, 2), fmt(t.Qs, 1)]);
  const comp = est.res.map((x, k) => [["A", "B"][k], x.pil.nombre, `${x.pil.n1}×${x.pil.n2}`, fmt(x.cap.Qu), fmt(x.cap.Qperm), fmt(x.grupo.rep.Qmax), fmt(x.grupo.Qg_perm), fmt(x.asent.sgTotal, 2), estado(x.grupo.cumple && x.asent.cumple)]);
  const avisos = est.val.avisos.map(v => `<li>${v.msg}</li>`).join("") || "<li>Sin avisos.</li>";
  cont.innerHTML = `
  <div class="rep-portada">
    <h1>Reporte técnico — Diseño de Pilotes – EC3</h1>
    <p><b>${P.nombre}</b></p>
    <p>Curso de Cimentaciones · Evaluación Continua 3 · Grupo 2 · ${est.fecha}</p>
    <p class="rep-aviso">PROTOTIPO ACADÉMICO. Caso de demostración académico y sintético. No reemplaza un estudio de mecánica de suelos ni la revisión de un ingeniero geotecnista.</p>
  </div>
  <h2>1. Datos del proyecto y criterios</h2>
  ${tabla(["Dato", "Valor"], [["Carga muerta PD", fmt(P.PD, 0) + " kN"], ["Carga viva PL", fmt(P.PL, 0) + " kN"], ["Carga de servicio Ps", fmt(P.PD + P.PL, 0) + " kN"],
    ["Momentos Mx / My", `${fmt(P.Mx, 0)} / ${fmt(P.My, 0)} kN·m`], ["Condición de carga", "Axial estática de servicio"], ["FS del grupo", fmt(P.FSg, 1)],
    ["Asentamiento tolerable", fmt(P.sadm, 1) + " mm"], ["Nivel freático", fmt(d.NF, 2) + " m"], ["Criterio de diseño", P.criterio || "—"]])}
  <h2>2. Perfil del suelo</h2>
  ${tabla(["Estrato", "z (m)", "Tipo", "Descripción", "γ (kN/m³)", "Parámetro", "N60", "Es (kN/m²)"], per)}
  <div class="rep-fig" id="rep-perfil"></div>
  <h2>3. Pilote de la alternativa de diseño (${alt})</h2>
  ${tabla(["Dato", "Valor"], [["Tipo / instalación", tipoPilote(pil.tipoId).nombre], ["D", fmt(pil.D, 2) + " m"], ["L / punta", `${fmt(pil.L, 2)} m / −${fmt(pil.L, 2)} m (estrato E${c.punta.estrato}, ${c.punta.tipo})`],
    ["f′c", fmt(pil.fc, 0) + " MPa"], ["FS individual", fmt(pil.FS, 1)], ["Cp / ξ", `${pil.Cp} / ${pil.xi}`]])}
  <h2>4. Capacidad del pilote aislado</h2>
  <p>Punta: ${c.punta.metodo}. ${c.punta.meyerhof ? `Nq* = ${fmt(c.punta.meyerhof.Nq, 2)}; Ap·q′·Nq* = ${fmt(c.punta.meyerhof.Qp_q)} kN; ql = ${fmt(c.punta.meyerhof.ql)} kN/m²; Ap·ql = ${fmt(c.punta.meyerhof.Qp_l)} kN; controla: ${c.punta.meyerhof.controla}.` : ""}</p>
  ${tabla(["Tramo (m)", "Estrato", "Método", "Detalle", "f (kN/m²)", "Qs (kN)"], tr)}
  ${tabla(["Qp (kN)", "Qs (kN)", "Qu (kN)", "FS", "Qperm (kN)", "Qestr,adm (kN)"], [[fmt(c.Qp), fmt(c.Qs), fmt(c.Qu), fmt(c.FS, 1), fmt(c.Qperm), fmt(c.Qestr)]])}
  ${c.contraste ? tabla(["Contraste de la punta", "Qp (kN)", "Diferencia con Meyerhof"], [["Meyerhof (adoptado)", fmt(c.Qp), "—"], ["Vesic", c.contraste.vesic.valido ? fmt(c.contraste.vesic.Qp) : "—", pct(c.contraste.difVesic)],
    ["SPT Meyerhof 1976", c.contraste.spt ? fmt(c.contraste.spt.meyerhof) : "—", pct(c.contraste.difSPT)], ["SPT Briaud 1985", c.contraste.spt ? fmt(c.contraste.spt.briaud) : "—", pct(c.contraste.difBriaud)]]) : ""}
  <h2>5. Grupo de pilotes</h2>
  ${tabla(["Configuración", "d (m)", "Cabezal (m)", "W (kN)", "Q total (kN)", "η", "Qg,perm (kN)", "Qmáx / Qmín (kN)"], [[`${g.geo.n1}×${g.geo.n2} = ${g.geo.n}`, fmt(g.geo.d, 2), `${fmt(g.geo.Bc, 2)} × ${fmt(g.geo.Lc, 2)} × ${fmt(g.geo.hc, 2)}`, fmt(g.geo.W), fmt(g.Q), fmt(g.ef.eta, 3), fmt(g.Qg_perm), `${fmt(g.rep.Qmax)} / ${fmt(g.rep.Qmin)}`]])}
  ${tabla(["Verificación", "Resultado"], [["Qmáx ≤ Qperm", estado(g.v.pilote)], ["Qg,perm ≥ Q", estado(g.v.grupo)], ["Sin tracción", estado(g.v.traccion)], ["Qmáx ≤ Qestr", estado(g.v.estructura)], [`Separación ≥ ${fmt(g.sep.smin, 2)} m`, estado(g.v.separacion)], ["Falla en bloque", g.bloque.aplica ? estado(g.v.bloque) : g.bloque.razon]])}
  <div class="rep-fig2"><div id="rep-planta"></div><div id="rep-elev"></div></div>
  <h2>6. Asentamientos y transferencia de carga</h2>
  ${tabla(["Magnitud", "Valor (mm)"], [["se(1) acortamiento", fmt(a.pil.s1, 2)], ["se(2) punta (Cp)", fmt(a.pil.s2Cp, 2)], ["se(3) fuste (Cp)", fmt(a.pil.s3Cp, 2)], ["se pilote (Cp)", fmt(a.pil.seCp, 2)],
    ["sg grupo (Cp)", fmt(a.sg, 2)], ["sg elástico (referencia)", fmt(a.sgEl, 2)], ["sg Meyerhof SPT (referencia)", a.mey ? fmt(a.mey.sg, 2) : "No aplica"], ["Consolidación", a.cons.razon + (a.cons.sc ? ` (sc = ${fmt(a.cons.sc, 2)})` : "")], ["Total frente a sadm", `${fmt(a.sgTotal, 2)} ≤ ${fmt(a.sadm, 1)} → ${a.cumple ? "CUMPLE" : "NO CUMPLE"}`]])}
  <div class="rep-fig" id="rep-qz"></div>
  <h2>7. Prueba de carga</h2>
  ${est.prueba ? tabla(["Fuente", "Carga última (kN)", "Diferencia con Qu calculado"], [["Cálculo estático", fmt(est.prueba.Qu), "—"], ["Davisson", est.prueba.dav.encontrado ? fmt(est.prueba.dav.Q) : "Sin corte", est.prueba.dav.encontrado ? pct(est.prueba.dav.Q / est.prueba.Qu - 1) : "—"], ["Chin-Kondner", est.prueba.chin.valido ? fmt(est.prueba.chin.Qu) : "—", est.prueba.chin.valido ? pct(est.prueba.chin.Qu / est.prueba.Qu - 1) : "—"]]) + `<p>Origen de los datos: ${est.prueba.origen}. ${est.prueba.origen === "Sintética" ? "La curva sintética valida los criterios de interpretación, no el cálculo estático (MT-v3 §11.4)." : ""}</p>` : "<p>No evaluada.</p>"}
  <h2>8. Comparación de alternativas y solución</h2>
  ${tabla(["Alt.", "Nombre", "Grupo", "Qu", "Qperm", "Qmáx", "Qg,perm", "sg (mm)", "Estado"], comp)}
  <p><b>Recomendación:</b> ${est.recomendacion}</p>
  ${est.escenario ? `<p><b>Escenario evaluado:</b> ${est.escenario.texto}</p>` : ""}
  <h2>9. Avisos, fenómenos no evaluados y limitaciones</h2>
  <ul>${avisos}</ul><h3>Fenómenos no evaluados</h3><ul>${NO_EVALUADOS.map(x => `<li>${x}</li>`).join("")}</ul>
  <h3>Supuestos y limitaciones</h3><ul>${LIMITACIONES.map(x => `<li>${x}</li>`).join("")}</ul>
  <h3>Referencias</h3><ol>${REFERENCIAS.map(x => `<li>${x}</li>`).join("")}</ol>`;
  dibujarPerfil(document.getElementById("rep-perfil"), d.perfil, d.NF, est.res.map((x, k) => ({ D: x.pil.D, L: x.pil.L, etiqueta: ["A", "B"][k] })));
  dibujarPlanta(document.getElementById("rep-planta"), g.geo, g.rep, c.Qperm);
  dibujarElevacion(document.getElementById("rep-elev"), d.perfil, g.geo, pil.L, d.NF);
  dibujarDiagrama(document.getElementById("rep-qz"), [{ nombre: "Último", clase: 0, puntos: r.transf.map(p => ({ x: p.Qult, z: p.z })) }, { nombre: "Servicio", clase: 1, puntos: r.transf.map(p => ({ x: p.Qserv, z: p.z })) }], { titulo: "Transferencia de carga Q(z)", xLabel: "Q (kN)", zMax: pil.L });
}

function imprimirReporte() { window.print(); }
