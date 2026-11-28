/* =====================================================================
   app.js — Interfaz: pestañas, formularios, cálculo y presentación.
   No contiene ecuaciones de diseño: todo sale del motor (suelo, capacidad,
   grupo, asentamiento, transferencia, prueba_carga) y de validacion.js.
   ===================================================================== */
"use strict";

const $ = id => document.getElementById(id);
const ALT = ["A", "B"];
const EST = { datos: null, val: null, res: null, sel: 1, prueba: null, escenario: null, recomendacion: "", fecha: "" };

/* --------------------------------------------------------------- utilidades de formulario */
function ayuda(txt) { return `<span class="ayuda" title="${txt.replace(/"/g, "&quot;")}">i</span>`; }
function campo(id, etiqueta, simbolo, unidad, txtAyuda, valor, op) {
  op = op || {};
  const v = valor == null ? "" : valor;
  let ctrl;
  if (op.select) ctrl = `<select id="${id}">${op.select.map(o => `<option value="${o[0]}" ${String(o[0]) === String(v) ? "selected" : ""}>${o[1]}</option>`).join("")}</select>`;
  else ctrl = `<input id="${id}" type="${op.texto ? "text" : "number"}" ${op.paso ? `step="${op.paso}"` : 'step="any"'} value="${v}" ${op.ro ? "readonly" : ""}>`;
  return `<label class="campo" ${op.ancho ? 'style="grid-template-columns:1fr 2fr"' : ""}><span class="lbl">${etiqueta} ${simbolo ? `<span class="sim">${simbolo}</span>` : ""}${ayuda(txtAyuda)}</span>${ctrl}${op.ancho ? "" : `<span class="uni">${unidad}</span>`}<small class="err" id="err-${id}"></small></label>`;
}
function num(id) { const el = $(id); if (!el) return null; const t = el.value.trim(); if (t === "") return null; const v = Number(t.replace(",", ".")); return isFinite(v) ? v : NaN; }
function txt(id) { const el = $(id); return el ? el.value.trim() : ""; }
const fN = (v, d) => fmt(v, d);
const ind = (n, v, u) => `<div class="indicador"><div class="ind-n">${n}</div><div class="ind-v">${v}</div><div class="ind-u">${u}</div></div>`;
const etq = (ok, si, no) => `<span class="etq ${ok ? "etq-ok" : "etq-no"}">${ok ? (si || "CUMPLE") : (no || "NO CUMPLE")}</span>`;

/* --------------------------------------------------------------- pestañas */
function irA(n) {
  document.querySelectorAll(".pestana").forEach(b => b.classList.toggle("activa", b.dataset.tab === String(n)));
  document.querySelectorAll(".panel").forEach(p => p.classList.toggle("activo", p.id === "tab-" + n));
  if (String(n) === "9" && EST.res) generarReporte($("reporte-cont"), EST);
}

/* --------------------------------------------------------------- pestaña 1: proyecto */
function renderProyecto(P) {
  $("tab-1").innerHTML = `
  <div class="tarjeta"><h2>Datos generales, cargas y criterio de diseño</h2>
    <div class="campos">
      ${campo("nombre", "Proyecto", "", "", "Nombre o descripción del caso. El caso de ejemplo es académico y sintético.", P.nombre, { texto: true, ancho: true })}
    </div>
    <h3>Cargas de servicio (condición declarada: axial estática de servicio, sin sismo)</h3>
    <div class="campos">
      ${campo("PD", "Carga muerta", "PD", "kN", "Carga permanente sobre la columna. Compresión positiva. Rango: > 0 kN.", P.PD)}
      ${campo("PL", "Carga viva", "PL", "kN", "Sobrecarga de uso. Rango: ≥ 0 kN.", P.PL)}
      ${campo("Ps", "Carga de servicio", "Ps = PD + PL", "kN", "Se calcula automáticamente.", P.PD + P.PL, { ro: true })}
      ${campo("Mx", "Momento en la dirección larga", "Mx", "kN·m", "Momento que reparte carga a lo largo del eje y (dirección larga del cabezal). Se evalúa en ambos sentidos (±). Rango: ≥ 0.", P.Mx)}
      ${campo("My", "Momento en la dirección corta", "My", "kN·m", "Momento que reparte carga a lo largo del eje x. Se evalúa en ambos sentidos (±). Rango: ≥ 0.", P.My)}
    </div>
    <h3>Criterios de diseño</h3>
    <div class="campos">
      ${campo("FSg", "Factor de seguridad del grupo", "FS", "—", "E.050, 32.3.4 c: mínimo 3.0 para grupos con cargas estáticas. El FS del pilote individual se define en la pestaña 3.", P.FSg)}
      ${campo("sadm", "Asentamiento tolerable del grupo", "sadm", "mm", "Criterio de servicio declarado por el grupo (E.050, Art. 19.1). Rango: > 0 mm.", P.sadm)}
      ${campo("criterio", "Criterio de diseño", "", "", "Texto libre que aparece en el reporte.", P.criterio, { texto: true, ancho: true })}
    </div>
  </div>
  <div class="tarjeta"><h3>Convención de signos y unidades (MT-v3 §1.5)</h3>
    <ul>
      <li>Sistema SI: m, kN, kN/m², kN/m³, grados; asentamientos en mm. Es en kN/m² (1 MPa = 1 000 kN/m²); f′c en MPa; qu de roca en MN/m².</li>
      <li>Profundidad z positiva hacia abajo desde la superficie; la cabeza del pilote está en z = 0. El nivel freático se mide desde la superficie (0 = en la superficie).</li>
      <li>Compresión positiva. Un pilote con carga negativa (tracción) queda fuera de alcance y se informa como error.</li>
      <li>Grupo: n1 pilotes en la dirección corta (x, ancho Bg) y n2 en la dirección larga (y, largo Lg), con n1 ≤ n2.</li>
    </ul>
    <p>Pasos: 1) ingrese los datos en las pestañas 1 a 3 (o pulse <b>Cargar caso de ejemplo</b>); 2) pulse <b>Calcular</b>; 3) revise los resultados en las pestañas 4 a 8; 4) imprima el reporte en la pestaña 9.</p>
  </div>`;
  ["PD", "PL"].forEach(id => $(id).addEventListener("input", () => { const a = num("PD") || 0, b = num("PL") || 0; $("Ps").value = a + b; }));
}

/* --------------------------------------------------------------- pestaña 2: suelo */
const COLS = [
  ["base", "Base (m)", "Profundidad de la base del estrato, m", null],
  ["tipo", "Tipo", "Arena, arcilla o roca", null],
  ["nombre", "Descripción (SUCS)", "Texto libre", null],
  ["gamma", "γ (kN/m³)", "Peso unitario natural; rango 12–23 kN/m³", null],
  ["gammaSat", "γsat (kN/m³)", "Peso unitario saturado (si está vacío se usa γ); γsat ≥ γ", null],
  ["phi", "φ′ (°)", "Ángulo de fricción efectivo de la arena; 20–45° (Tabla 11.5)", ["Arena"]],
  ["cu", "cu (kN/m²)", "Resistencia no drenada de la arcilla; 5–400 kN/m²", ["Arcilla"]],
  ["N60", "N60", "Golpes SPT corregidos al 60 %; 0–100", ["Arena", "Arcilla"]],
  ["Es", "Es (kN/m²)", "Módulo del suelo en kN/m² (no MPa); 2 000–200 000. Se usa el del estrato de la punta", ["Arena", "Arcilla"]],
  ["mu", "μs", "Poisson del suelo; 0.1–0.5", ["Arena", "Arcilla"]],
  ["OCR", "OCR", "Relación de sobreconsolidación (método β); 1–10", ["Arcilla"]],
  ["phiR", "φ′R (°)", "Ángulo drenado remoldeado (método β); 15–35°", ["Arcilla"]],
  ["qu", "qu (MN/m²)", "Resistencia a compresión de la roca, en MN/m²; 1–250", ["Roca"]],
  ["phiRoca", "φ′ roca (°)", "Ángulo de fricción de la roca; 10–50°", ["Roca"]],
  ["Cc", "Cc", "Índice de compresión (solo consolidación)", ["Arcilla"]],
  ["e0", "eo", "Relación de vacíos inicial (solo consolidación)", ["Arcilla"]]
];

function filaEstrato(e, i) {
  const celdas = COLS.map(([k, , , rel]) => {
    const id = `est-${i}-${k}`, v = e[k] == null ? "" : e[k];
    if (k === "tipo") return `<td><select id="${id}">${["Arena", "Arcilla", "Roca"].map(t => `<option ${t === v ? "selected" : ""}>${t}</option>`).join("")}</select></td>`;
    if (k === "nombre") return `<td><input id="${id}" type="text" value="${v}" style="min-width:150px"></td>`;
    const dis = rel && !rel.includes(e.tipo) ? "disabled" : "";
    return `<td><input id="${id}" type="number" step="any" value="${dis ? "" : v}" ${dis}></td>`;
  }).join("");
  return `<tr><td>E${i + 1}</td><td><input id="est-${i}-techo" type="number" value="${e.techo}" readonly title="Igual a la base del estrato anterior"></td>${celdas}<td><button class="btn btn-sec btn-peq" data-borrar="${i}" type="button" title="Eliminar estrato">✕</button></td></tr>`;
}

function renderSuelo(d) {
  $("tab-2").innerHTML = `
  <div class="tarjeta"><h2>Perfil del suelo y nivel freático</h2>
    <div class="campos">
      ${campo("NF", "Nivel freático (profundidad)", "NF", "m", "Profundidad del nivel freático desde la superficie, positiva hacia abajo; 0 = agua en la superficie.", d.NF)}
      <label class="campo" style="grid-template-columns:auto 1fr"><input id="relleno" type="checkbox" ${d.relleno ? "checked" : ""} style="width:auto"><span>Hay relleno reciente o descenso previsto del NF (posible fricción negativa) ${ayuda("La fricción negativa está fuera del alcance del prototipo; si se marca, la app muestra un aviso (MT-v3 §12).")}</span></label>
    </div>
    <h3>Estratos (hasta 6; el techo de cada estrato es la base del anterior)</h3>
    <div class="tabla-cont"><table class="tabla tabla-estratos"><thead><tr><th>N.º</th><th title="m">Techo (m)</th>${COLS.map(c => `<th title="${c[2]}">${c[1]}</th>`).join("")}<th></th></tr></thead>
    <tbody id="cuerpo-estratos">${d.perfil.map(filaEstrato).join("")}</tbody></table></div>
    <div class="linea-botones"><button id="btn-agregar" class="btn btn-sec" type="button">+ Agregar estrato</button>
    <span class="nota-info" style="margin:0">Las celdas grises no aplican al tipo de suelo. Pase el cursor sobre cada encabezado para ver la definición y el rango.</span></div>
  </div>
  <div class="rejilla-2">
    <div class="tarjeta"><h3>Perfil estratigráfico</h3><div id="g-perfil"></div></div>
    <div class="tarjeta"><h3>Esfuerzos con la profundidad</h3><div id="g-sigma"></div></div>
  </div>
  <div class="tarjeta"><h3>Correlaciones SPT de los estratos de arena (MT-v3 §3.3)</h3><div id="spt-tabla"></div>
  <p class="nota-info">Sirven para justificar φ′: se evalúan a la mitad de cada estrato de arena. El valor que usa el cálculo es el φ′ ingresado en la tabla.</p></div>`;
  $("btn-agregar").addEventListener("click", () => { const p = leerPerfil(); if (p.length >= 6) return; const b = p.length ? p[p.length - 1].base : 0; p.push({ techo: b, base: b + 5, tipo: "Arena", nombre: "", gamma: 18, gammaSat: 19, phi: 30, N60: 10 }); renderTablaEstratos(p); });
  enlazarEstratos();
  $("NF").addEventListener("input", dibujarSuelo);
  dibujarSuelo();
}
function renderTablaEstratos(p) { $("cuerpo-estratos").innerHTML = p.map(filaEstrato).join(""); enlazarEstratos(); dibujarSuelo(); }
function enlazarEstratos() {
  const cuerpo = $("cuerpo-estratos");
  cuerpo.querySelectorAll("input,select").forEach(el => el.addEventListener("change", ev => {
    const p = leerPerfil();
    if (ev.target.id.endsWith("-tipo") || ev.target.id.endsWith("-base")) renderTablaEstratos(p); else dibujarSuelo();
  }));
  cuerpo.querySelectorAll("[data-borrar]").forEach(b => b.addEventListener("click", () => { const p = leerPerfil(); p.splice(+b.dataset.borrar, 1); renderTablaEstratos(p); }));
}
function leerPerfil() {
  const filas = $("cuerpo-estratos") ? $("cuerpo-estratos").querySelectorAll("tr").length : 0;
  const p = [];
  for (let i = 0; i < filas; i++) {
    const e = { techo: i === 0 ? 0 : p[i - 1].base };
    COLS.forEach(([k]) => { e[k] = (k === "tipo" || k === "nombre") ? txt(`est-${i}-${k}`) : num(`est-${i}-${k}`); });
    p.push(e);
  }
  return p;
}
function dibujarSuelo() {
  const p = leerPerfil(), NF = num("NF");
  if (!p.length || p.some(e => !(e.base > e.techo) || !(e.gamma > 0)) || !(NF >= 0)) { $("g-perfil").innerHTML = '<p class="pendiente">Complete el perfil para ver el dibujo.</p>'; $("g-sigma").innerHTML = ""; return; }
  const pil = EST.datos ? EST.datos.alternativas.map((a, k) => ({ D: a.D, L: a.L, etiqueta: ALT[k] })).filter(x => x.D > 0 && x.L > 0) : [];
  try { dibujarPerfil($("g-perfil"), p, NF, pil); } catch (e) { $("g-perfil").innerHTML = ""; }
  const zMax = profundidadExplorada(p), pts = perfilSigmaV(p, NF, zMax);
  dibujarDiagrama($("g-sigma"), [{ nombre: "σ′v efectivo", clase: 0, puntos: pts.map(q => ({ x: q.sv, z: q.z })) }, { nombre: "u poros", clase: 3, puntos: pts.map(q => ({ x: q.u, z: q.z })) }],
    { titulo: "σ′v y u (kN/m²)", xLabel: "kN/m²", zMax, marcas: NF < zMax ? [{ z: NF, texto: "NF" }] : [] });
  const filas = p.map((e, i) => ({ e, i })).filter(o => o.e.tipo === "Arena" && o.e.N60 > 0).map(({ e, i }) => {
    const zm = (e.techo + e.base) / 2, sv = sigmaV(p, zm, NF).svEf, r = phiDesdeSPT(e.N60, sv);
    return [`E${i + 1}`, fN(zm, 2), fN(sv, 1), e.N60, fN(Math.sqrt(PA / sv), 2), fN(r.N160, 1), fN(r.hatanaka, 1) + "°", fN(r.kulhawyMayne, 1) + "°", (e.phi ?? "—") + "°"];
  });
  $("spt-tabla").innerHTML = filas.length ? tabla(["Estrato", "z medio (m)", "σ′v (kN/m²)", "N60", "CN", "N1,60", "φ′ Hatanaka-Uchida", "φ′ Kulhawy-Mayne", "φ′ adoptado"], filas) : '<p class="pendiente">No hay estratos de arena con N60.</p>';
}

/* --------------------------------------------------------------- pestaña 3: pilote */
function columnaAlt(a, k) {
  const L = ALT[k], c = x => `alt-${L}-${x}`;
  return `<div class="tarjeta"><h2>Alternativa ${L}</h2>
    <div class="campos" style="grid-template-columns:1fr">
      ${campo(c("nombre"), "Nombre", "", "", "Identificación de la alternativa.", a.nombre, { texto: true, ancho: true })}
      ${campo(c("tipoId"), "Tipo / instalación", "", "", "Define K de la fricción en arena y el rango de Cp (MT-v3 §2.2 y §6.1).", a.tipoId, { select: TABLAS.K_INSTALACION.map(t => [t.id, t.nombre]), ancho: true })}
      ${campo(c("D"), "Diámetro", "D", "m", "Sección circular. Rango 0.20–0.90 m; mayor que 0.90 m es pilar (E.050).", a.D)}
      ${campo(c("L"), "Longitud empotrada (nivel de punta)", "L", "m", "Debe ser > 5·D y no superar la profundidad explorada. La punta queda a −L.", a.L)}
      ${campo(c("fc"), "Resistencia del concreto", "f′c", "MPa", "Rango usual 17–50 MPa. Se usa en Ep = 4 700√f′c y en la verificación estructural.", a.fc)}
      ${campo(c("FS"), "Factor de seguridad del pilote", "FS", "—", "Sesión 12: 2.5–4; E.050: mínimo 2.0 (3.0 si la punta está en roca).", a.FS)}
      ${campo(c("Cp"), "Coeficiente empírico", "Cp", "—", "Vesic (1977): depende del suelo bajo la punta y de la instalación (ver sugerencia). Rango 0.02–0.18.", a.Cp)}
      <p class="nota-info" id="${c("cpsug")}" style="margin:0"></p>
      ${campo(c("xi"), "Distribución de fricción", "ξ", "—", "0.5 uniforme o parabólica; 0.67 triangular (MT-v3 §9.1).", a.xi, { select: [[0.67, "0.67 (triangular)"], [0.5, "0.5 (uniforme)"]] })}
      ${campo(c("metodoArcilla"), "Método de fuste en arcilla", "", "", "α (esfuerzos totales, Tabla 11.10) o β (esfuerzos efectivos, requiere φ′R y OCR).", a.metodoArcilla, { select: [["Alfa", "α (Tabla 11.10)"], ["Beta", "β (φ′R, OCR)"]] })}
    </div>
    <h3>Grupo y cabezal</h3>
    <label class="campo" style="grid-template-columns:auto 1fr"><input id="${c("auto")}" type="checkbox" ${a.auto !== false ? "checked" : ""} style="width:auto"><span>Diseño automático del número de pilotes ${ayuda("Prueba 2×2, 2×3, 3×3… hasta cumplir capacidad, estructura y asentamiento (MT-v3 §15, paso 9). Si se desmarca, se usan n1 y n2.")}</span></label>
    <div class="campos" style="grid-template-columns:1fr">
      ${campo(c("n1"), "Pilotes en dirección corta", "n1", "—", "Entero 1–6; dirección x (ancho Bg). Solo en modo manual.", a.n1, { paso: 1 })}
      ${campo(c("n2"), "Pilotes en dirección larga", "n2", "—", "Entero 1–6; dirección y (largo Lg). Solo en modo manual.", a.n2, { paso: 1 })}
      ${campo(c("d"), "Separación entre ejes", "d", "m", "Debe cumplir la E.050, Tabla 9 (3b, 4b o 5b según L) y ≥ 1.20 m en pilotes de fricción. Si es menor, el diseño automático usa la mínima.", a.d)}
      ${campo(c("voladizo"), "Voladizo del cabezal", "", "m", "Distancia de la cara del pilote exterior al borde del cabezal; 0.15–0.50 m.", a.voladizo)}
      ${campo(c("hc"), "Peralte del cabezal", "hc", "m", "0.6–2.0 m. El peso del cabezal (γc = 24 kN/m³) se suma a la carga.", a.hc)}
    </div>
    <div id="${c("just")}"></div>
  </div>`;
}
function renderPilote(alts, sel) {
  $("tab-3").innerHTML = `
  <div class="tarjeta"><h2>Tipo de pilote, dimensiones y nivel de punta</h2>
    <div class="campos">${campo("sel-alt", "Alternativa que se muestra en las pestañas 4 a 7", "", "", "Las dos alternativas se calculan siempre; esta elección solo cambia qué detalle se muestra.", sel, { select: [[0, "Alternativa A"], [1, "Alternativa B"]], ancho: true })}</div>
  </div>
  <div class="rejilla-2">${alts.map(columnaAlt).join("")}</div>
  <div class="tarjeta"><h3>Criterios de selección del tipo de pilote (MT-v3 §2)</h3>
    ${tabla(["Tipo", "Ventajas", "Limitaciones", "K en arena"], [
      ["Concreto prefabricado hincado", "Calidad controlada; densifica arenas; menor asentamiento (Cp bajo)", "Vibración y ruido al hincar; difícil de cortar o empalmar", "Ko a 1.8·Ko; Mansur y Hunter: 1.5"],
      ["Concreto vaciado in situ (perforado)", "Diámetros grandes; sin vibración; longitud ajustable", "Calidad depende de la ejecución; descomprime el suelo (Cp alto)", "≈ Ko = 1 − sen φ′"],
      ["Acero (perfil H o tubo)", "Muy resistentes; fáciles de empalmar", "Costo y corrosión (verificación estructural fuera de alcance)", "1.65 (H) / 1.26 (tubo)"]])}
    <p>Fuera de alcance del prototipo: pilares (D > 0.90 m), cajones, micropilotes, pilotes inclinados y verificación estructural de pilotes de acero o madera.</p>
  </div>`;
  $("sel-alt").addEventListener("change", () => { EST.sel = +$("sel-alt").value; if (EST.res) mostrarResultados(); });
  ALT.forEach(L => ["tipoId", "L", "D"].forEach(k => $(`alt-${L}-${k}`).addEventListener("change", sugerirCp)));
  sugerirCp();
}
function sugerirCp() {
  const p = leerPerfil(), NF = num("NF");
  ALT.forEach(L => {
    const el = $(`alt-${L}-cpsug`); if (!el) return;
    const Lp = num(`alt-${L}-L`), tipo = tipoPilote(txt(`alt-${L}-tipoId`));
    if (!p.length || !(Lp > 0) || Lp > profundidadExplorada(p)) { el.textContent = "Sugerencia de Cp: defina el perfil y L."; return; }
    const et = p[estratoEn(p, Lp)];
    const suelo = et.tipo === "Roca" ? null : et.tipo;
    el.textContent = suelo ? `Suelo bajo la punta: ${et.tipo} (E${estratoEn(p, Lp) + 1}); pilote ${tipo.instalacion}: Cp = ${TABLAS.CP_VESIC[suelo][tipo.instalacion].join(" – ")} (Vesic, 1977).` : "Punta en roca: el método de Cp no aplica; use un valor bajo (0.02) como referencia.";
  });
}
function leerAlternativas() {
  return ALT.map(L => {
    const c = x => `alt-${L}-${x}`;
    return { nombre: txt(c("nombre")), tipoId: txt(c("tipoId")), D: num(c("D")), L: num(c("L")), fc: num(c("fc")), FS: num(c("FS")), Cp: num(c("Cp")), xi: num(c("xi")),
      metodoArcilla: txt(c("metodoArcilla")), auto: $(c("auto")).checked, n1: num(c("n1")), n2: num(c("n2")), d: num(c("d")), voladizo: num(c("voladizo")), hc: num(c("hc")) };
  });
}

/* --------------------------------------------------------------- lectura y cálculo */
function leerFormulario() {
  return {
    proyecto: { nombre: txt("nombre"), PD: num("PD"), PL: num("PL"), Mx: num("Mx"), My: num("My"), FSg: num("FSg"), sadm: num("sadm"), criterio: txt("criterio") },
    NF: num("NF"), relleno: $("relleno").checked, perfil: leerPerfil(), alternativas: leerAlternativas()
  };
}

function calcularAlternativa(datos, pil) {
  const cargas = { Ps: datos.proyecto.PD + datos.proyecto.PL, Mx: datos.proyecto.Mx, My: datos.proyecto.My, FSg: datos.proyecto.FSg, sadm: datos.proyecto.sadm };
  let cap, grupo, asent, intentos = null, p = pil;
  if (pil.auto) {
    const dsn = disenoAutomatico(datos.perfil, pil, cargas, datos.NF);
    cap = dsn.cap; intentos = dsn.intentos;
    if (dsn.elegido) { p = dsn.elegido.pilote; grupo = dsn.elegido.grupo; asent = dsn.elegido.asent; }
    else {
      const it = intentos.find(x => x.capOK) || intentos[intentos.length - 1];
      p = Object.assign({}, pil, { n1: it.n1, n2: it.n2, d: it.d });
      grupo = verificarGrupo(cap, p, cargas); asent = asentamientoCompleto(datos.perfil, p, cap, grupo, datos.NF, cargas);
    }
  } else {
    cap = capacidadPilote(datos.perfil, pil, datos.NF);
    grupo = verificarGrupo(cap, pil, cargas);
    asent = asentamientoCompleto(datos.perfil, pil, cap, grupo, datos.NF, cargas);
  }
  const transf = cargaAxial(cap, asent.pil.Qw, datos.perfil, 1);
  return { pil: p, cap, grupo, asent, transf, intentos, cumple: grupo.cumple && asent.cumple, volumen: p.n1 * p.n2 * cap.Ap * cap.L };
}

function calcular() {
  const datos = leerFormulario();
  const val = validarEntrada(datos);
  EST.datos = datos; EST.val = val;
  marcarErrores(val);
  if (val.errores.length) { EST.res = null; mostrarPendientes(); return; }
  try {
    EST.res = datos.alternativas.map(a => calcularAlternativa(datos, a));
  } catch (e) {
    EST.res = null; mostrarPendientes();
    $("panel-mensajes").hidden = false;
    $("panel-mensajes").innerHTML = `<div class="msj msj-error"><b>No se pudo calcular:</b> ${e.message}. Revise los datos.</div>`;
    return;
  }
  // tracción u otros errores detectados por el cálculo
  EST.res.forEach((r, k) => { if (!r.grupo.v.traccion) val.errores.push({ pestana: 5, campo: `alt-${ALT[k]}-n1`, msg: `Alternativa ${ALT[k]}: un pilote queda en tracción (Qmín < 0): fuera del alcance del prototipo` }); });
  if (val.errores.length) { marcarErrores(val); EST.res = null; mostrarPendientes(); return; }
  EST.sel = +$("sel-alt").value;
  EST.fecha = new Date().toLocaleDateString("es-PE", { year: "numeric", month: "long", day: "numeric" });
  EST.recomendacion = recomendar(EST.res);
  EST.escenario = null;
  dibujarSuelo();
  mostrarResultados();
}

function recomendar(res) {
  const ok = res.map((r, k) => ({ r, k })).filter(o => o.r.cumple);
  if (!ok.length) return "Ninguna alternativa cumple todas las verificaciones: aumente la longitud del pilote, cambie el tipo o revise el criterio de asentamiento.";
  ok.sort((a, b) => a.r.volumen - b.r.volumen || a.r.asent.sgTotal - b.r.asent.sgTotal);
  const m = ok[0], otra = res[1 - m.k];
  const motivo = otra.cumple ? `ambas cumplen; se elige la de menor volumen de concreto (${fN(m.r.volumen, 1)} m³ frente a ${fN(otra.volumen, 1)} m³)`
    : `la alternativa ${ALT[1 - m.k]} no cumple (${!otra.grupo.cumple ? "capacidad o estructura" : "asentamiento: " + fN(otra.asent.sgTotal, 1) + " mm > " + fN(otra.asent.sadm, 0) + " mm"})`;
  return `Alternativa ${ALT[m.k]} (${m.r.pil.nombre}): ${m.r.pil.n1}×${m.r.pil.n2} pilotes de D = ${fN(m.r.pil.D, 2)} m y L = ${fN(m.r.pil.L, 1)} m con separación de ${fN(m.r.pil.d, 2)} m; ${motivo}.`;
}

/* --------------------------------------------------------------- mensajes */
function marcarErrores(val) {
  document.querySelectorAll(".invalido").forEach(el => el.classList.remove("invalido"));
  document.querySelectorAll(".err").forEach(el => el.textContent = "");
  document.querySelectorAll(".pestana").forEach(b => b.classList.remove("con-error"));
  val.errores.forEach(e => {
    const el = $(e.campo); if (el) el.classList.add("invalido");
    const er = $("err-" + e.campo); if (er) er.textContent = e.msg;
    const t = document.querySelector(`.pestana[data-tab="${e.pestana}"]`); if (t) t.classList.add("con-error");
  });
  const pm = $("panel-mensajes");
  let h = "";
  if (val.errores.length) h += `<div class="msj msj-error"><b>${val.errores.length} error(es): corrija los datos antes de calcular.</b><ul>${val.errores.map(e => `<li>${e.msg} — <a data-ir="${e.pestana}">ir a la pestaña ${e.pestana}</a></li>`).join("")}</ul></div>`;
  if (val.avisos.length) h += `<div class="msj msj-aviso"><b>Avisos (permiten calcular):</b><ul>${val.avisos.map(e => `<li>${e.msg}</li>`).join("")}</ul></div>`;
  if (!val.errores.length) h += `<div class="msj msj-ok">Datos válidos. Cálculo realizado: revise las pestañas 4 a 9.</div>`;
  pm.innerHTML = h; pm.hidden = false;
  pm.querySelectorAll("[data-ir]").forEach(a => a.addEventListener("click", () => irA(a.dataset.ir)));
}
function mostrarPendientes() {
  [4, 5, 6, 7, 8].forEach(n => $("tab-" + n).innerHTML = '<div class="tarjeta"><p class="pendiente">Sin resultados: ingrese datos válidos y pulse «Calcular».</p></div>');
  $("tab-9").innerHTML = '<div class="tarjeta"><p class="pendiente">El reporte se genera después de un cálculo válido.</p></div>';
  ALT.forEach(L => { const j = $(`alt-${L}-just`); if (j) j.innerHTML = ""; });
}

/* --------------------------------------------------------------- resultados */
function mostrarResultados() {
  const r = EST.res[EST.sel];
  EST.res.forEach((x, k) => {
    const c = x.cap;
    $(`alt-${ALT[k]}-just`).innerHTML = `<div class="nota-info"><b>Justificación:</b> punta en E${c.punta.estrato} (${c.punta.tipo}${c.punta.nombre ? ", " + c.punta.nombre : ""}) a −${fN(c.L, 2)} m, empotramiento Lb = ${fN(c.punta.Lb, 2)} m; L/D = ${fN(c.L / c.D, 1)}; trabaja por ${c.trabajo.toLowerCase()} (Qs = ${fN(c.Qs)} kN, Qp = ${fN(c.Qp)} kN). Grupo ${x.pil.n1}×${x.pil.n2}: ${x.cumple ? '<span class="ok">cumple todas las verificaciones</span>' : '<span class="no">no cumple</span>'}.</div>`;
  });
  renderCapacidad(r); renderGrupo(r); renderAsentamientos(r); renderPrueba(); renderComparacion();
  $("tab-9").innerHTML = `<div class="tarjeta no-imprimir"><h2>Reporte técnico</h2><p>El reporte reúne datos, cálculos intermedios, esquemas, verificaciones y limitaciones de la alternativa seleccionada (${ALT[EST.sel]}) y la comparación de alternativas. Use «Imprimir / Guardar PDF» y elija «Guardar como PDF» en el diálogo del navegador.</p>
    <div class="linea-botones"><button class="btn btn-acento" type="button" onclick="imprimirReporte()">Imprimir / Guardar PDF</button></div></div><div id="reporte-cont"></div>`;
  if ($("tab-9").classList.contains("activo")) generarReporte($("reporte-cont"), EST);
}

function renderCapacidad(r) {
  const c = r.cap, P = c.punta, A = ALT[EST.sel];
  let punta = "";
  if (P.meyerhof) {
    const m = P.meyerhof;
    punta = `<div class="ecuacion">Qp = Ap·q′·Nq* ≤ Ap·ql &nbsp;&nbsp; ql = 0.5·pa·Nq*·tan φ′ &nbsp;&nbsp;(Meyerhof 1976; Das, Tabla 11.5)</div>
      <div class="ecuacion">φ′ = ${P.tipo === "Arena" ? EST.datos.perfil[P.estrato - 1].phi : "—"}° → Nq* = ${fN(m.Nq, 2)} (interpolado) &nbsp;·&nbsp; q′ = σ′v(${fN(c.L, 2)} m) = ${fN(c.q, 2)} kN/m²</div>
      <div class="ecuacion">Ap·q′·Nq* = ${fN(c.Ap, 4)} × ${fN(c.q, 2)} × ${fN(m.Nq, 1)} = ${fN(m.Qp_q)} kN</div>
      <div class="ecuacion">ql = 0.5 × ${PA} × ${fN(m.Nq, 1)} × tan ${EST.datos.perfil[P.estrato - 1].phi}° = ${fN(m.ql)} kN/m² → Ap·ql = ${fN(m.Qp_l)} kN</div>
      <div class="ecuacion"><b>Qp = ${fN(c.Qp)} kN</b> (controla: ${m.controla})</div>`;
  } else if (P.arcilla) {
    punta = `<div class="ecuacion">Qp = 9·cu·Ap = 9 × ${EST.datos.perfil[P.estrato - 1].cu} × ${fN(c.Ap, 4)} = <b>${fN(c.Qp)} kN</b> (Meyerhof; MT-v3 §5.2)</div>
      <div class="ecuacion">Vesic (referencia): Irr = ${fN(P.arcilla.vesic.Irr, 1)}, Nc* = ${fN(P.arcilla.vesic.Nc, 2)} → Qp = ${fN(P.arcilla.vesic.Qp)} kN</div>`;
  } else {
    punta = `<div class="ecuacion">Goodman (1980): Nφ = tan²(45° + φ′/2) = ${fN(P.roca.Nphi, 3)}; qu,dis = qu/5 = ${fN(P.roca.quDis, 0)} kN/m²</div>
      <div class="ecuacion">Qp = Ap·qu,dis·(Nφ + 1) = <b>${fN(c.Qp)} kN</b>; con FS ≥ 3 (Sesión 12)</div>`;
  }
  const tr = c.tramos.map(t => [`${fN(t.a, 2)} – ${fN(t.b, 2)}`, `E${t.estrato} ${t.tipo}`, t.metodo, t.detalle, fN(t.svA, 2) + " – " + fN(t.svB, 2), fN(t.f, 2), fN(t.Qs, 1), fN(t.QsAcum, 1)]);
  const ct = c.contraste;
  const contr = ct ? tabla(["Método (punta)", "Datos", "Qp (kN)", "Diferencia con Meyerhof"], [
    ["Meyerhof (adoptado)", "φ′, q′, ql", fN(c.Qp), "—"],
    ["Vesic (1977)", ct.vesic.valido ? `Ir = ${fN(ct.vesic.Ir, 1)}, Irr = ${fN(ct.vesic.Irr, 1)}, Nσ* = ${fN(ct.vesic.Nsigma, 2)}, σ̄′o = ${fN(ct.vesic.sigmaO, 1)}` : ct.vesic.razon, ct.vesic.valido ? fN(ct.vesic.Qp) : "—", pct(ct.difVesic)],
    ["SPT, Meyerhof (1976)", ct.spt ? `N60 = ${EST.datos.perfil[P.estrato - 1].N60}, Lb = ${fN(P.Lb, 1)} m; controla ${ct.spt.controlaMey}` : "Requiere N60", ct.spt ? fN(ct.spt.meyerhof) : "—", pct(ct.difSPT)],
    ["SPT, Briaud et al. (1985)", "19.7·pa·N60^0.36", ct.spt ? fN(ct.spt.briaud) : "—", pct(ct.difBriaud)]]) + `<p class="nota-info">El método adoptado es el más bajo cuando las diferencias son positivas: la dispersión entre métodos muestra la incertidumbre de Qp y justifica el factor de seguridad.</p>` : '<p class="pendiente">El contraste con Vesic y SPT se hace cuando la punta está en arena.</p>';
  $("tab-4").innerHTML = `
  <div class="tarjeta"><h2>Capacidad del pilote aislado — Alternativa ${A}</h2>
    <div class="indicadores">${ind("Resistencia por punta Qp", fN(c.Qp), "kN · " + P.metodo)}${ind("Resistencia por fuste Qs", fN(c.Qs), "kN")}${ind("Capacidad última Qu", fN(c.Qu), "kN = Qp + Qs")}
    ${ind("Factor de seguridad", fN(c.FS, 1), "—")}${ind("Carga permisible Qperm", fN(c.Qperm), "kN = Qu/FS")}${ind("Capacidad estructural", fN(c.Qestr), "kN = 0.25·f′c·Ag")}</div>
    <div class="ecuacion">Ap = π·D²/4 = ${fN(c.Ap, 4)} m² · p = π·D = ${fN(c.p, 4)} m · L′ = 15·D = ${fN(c.Lc, 2)} m → σ′v,máx = ${fN(c.svMax, 2)} kN/m² (MT-v3 §3.2)</div>
  </div>
  <div class="rejilla-2">
    <div class="tarjeta"><h3>Resistencia por punta (estrato E${P.estrato}: ${P.tipo})</h3>${punta}</div>
    <div class="tarjeta"><h3>Fricción unitaria con la profundidad</h3><div id="g-f"></div></div>
  </div>
  <div class="tarjeta"><h3>Resistencia por fuste por tramos: Qs = Σ p·Δz·f (MT-v3 §6)</h3>
    <div class="tabla-cont">${tabla(["Tramo (m)", "Estrato", "Método", "Parámetros", "σ′v (kN/m²)", "f medio (kN/m²)", "Qs (kN)", "Qs acumulado"], tr)}</div>
    <p class="nota-info">Cada tramo termina en un contacto, en el nivel freático o en L′. Dentro de un tramo f varía linealmente, por lo que Qs = f(medio)·p·Δz es exacto. Arena: f = K·σ′v·tan(0.8φ′) con σ′v ≤ σ′v(L′). Arcilla: f = α·cu (o β·σ′v). Roca: sin fricción.</p></div>
  <div class="tarjeta"><h3>Contraste de la punta con métodos independientes (MT-v3 §5.3–5.5)</h3>${contr}
    <h3>Método λ (MT-v3 §6.3)</h3><p>${c.lambda.aplica ? `λ = ${fN(c.lambda.lambda, 3)}, c̄u = ${fN(c.lambda.cuProm, 1)}, σ̄′o = ${fN(c.lambda.svProm, 1)} → Qs(λ) = ${fN(c.lambda.Qs)} kN` : c.lambda.razon}.</p></div>`;
  const pts = []; c.tramos.forEach(t => { pts.push({ x: t.fa, z: t.a }); pts.push({ x: t.fb, z: t.b }); });
  dibujarDiagrama($("g-f"), [{ nombre: "f (kN/m²)", clase: 1, puntos: pts }], { titulo: "Fricción unitaria f (kN/m²)", xLabel: "kN/m²", zMax: c.L, marcas: c.Lc < c.L ? [{ z: c.Lc, texto: "L′" }] : [] });
}

function renderGrupo(r) {
  const g = r.grupo, c = r.cap, geo = g.geo, A = ALT[EST.sel];
  const ints = r.intentos ? tabla(["Configuración", "d (m)", "Q total (kN)", "Qmáx (kN)", "Qperm (kN)", "Qg,perm (kN)", "sg (mm)", "Capacidad", "Asentamiento"],
    r.intentos.map(i => [`${i.n1}×${i.n2} = ${i.n}`, fN(i.d, 2), fN(i.Q), fN(i.Qmax), fN(i.Qperm), fN(i.Qg), fN(i.sg, 2), etq(i.capOK), etq(i.asOK)])) : "";
  const v = g.v;
  $("tab-5").innerHTML = `
  <div class="tarjeta"><h2>Grupo de pilotes — Alternativa ${A}: ${geo.n1}×${geo.n2} = ${geo.n} pilotes ${etq(g.cumple, "CUMPLE CAPACIDAD", "NO CUMPLE")}</h2>
    ${r.intentos ? `<h3>Diseño automático (MT-v3 §15, paso 9)</h3><div class="tabla-cont">${ints}</div>${r.cumple ? "" : '<p class="nota">Ninguna configuración cumple todas las verificaciones; se muestra la primera que cumple por capacidad.</p>'}` : ""}
  </div>
  <div class="rejilla-2">
    <div class="tarjeta"><h3>Geometría, cabezal y capacidad del grupo</h3>
      ${tabla(["Magnitud", "Valor", "Ecuación / fuente"], [
        ["Bg × Lg", `${fN(geo.Bg, 2)} × ${fN(geo.Lg, 2)} m`, "(n − 1)·d + D (§8.1)"], ["Cabezal Bc × Lc × hc", `${fN(geo.Bc, 2)} × ${fN(geo.Lc, 2)} × ${fN(geo.hc, 2)} m`, "Bg + 2·voladizo (§8.2)"],
        ["Peso del cabezal W", fN(geo.W) + " kN", "24·Bc·Lc·hc"], ["Carga total Q", fN(g.Q) + " kN", "Ps + W"],
        ["θ = arctan(D/d)", fN(g.ef.theta, 3) + "°", "§8.3"], ["Eficiencia η", fN(g.ef.eta, 4), "Converse-Labarre"],
        ["Qg,perm", fN(g.Qg_perm) + " kN", `η·n·Qu/FS = ${fN(g.ef.eta, 3)}·${geo.n}·${fN(c.Qu)}/${EST.datos.proyecto.FSg}`],
        ["Qmáx / Qmín por pilote", `${fN(g.rep.Qmax)} / ${fN(g.rep.Qmin)} kN`, "Q/n ± M·y/Σy² (§8.5)"],
        ["Separación mínima", fN(g.sep.smin, 2) + " m", g.sep.regla]])}
    </div>
    <div class="tarjeta"><h3>Planta del grupo y carga por pilote</h3><div id="g-planta"></div></div>
  </div>
  <div class="tarjeta"><h3>Verificaciones</h3>
    ${tabla(["Verificación", "Valores", "Resultado"], [
      ["Pilote más cargado: Qmáx ≤ Qperm", `${fN(g.rep.Qmax)} ≤ ${fN(c.Qperm)} kN`, etq(v.pilote)],
      ["Grupo: Qg,perm ≥ Q", `${fN(g.Qg_perm)} ≥ ${fN(g.Q)} kN`, etq(v.grupo)],
      ["Sin tracción: Qmín ≥ 0", `${fN(g.rep.Qmin)} kN`, etq(v.traccion)],
      ["Estructural (simplificada): Qmáx ≤ 0.25·f′c·Ag", `${fN(g.rep.Qmax)} ≤ ${fN(c.Qestr)} kN`, etq(v.estructura)],
      ["Separación: d ≥ smín (E.050, Tabla 9)", `${fN(geo.d, 2)} ≥ ${fN(g.sep.smin, 2)} m`, etq(v.separacion)],
      ["Falla en bloque (punta en arcilla)", g.bloque.aplica ? `ΣQu = ${fN(g.bloque.individual)}; bloque = ${fN(g.bloque.bloque)} kN (Nc = ${fN(g.bloque.Nc, 2)}); controla ${g.bloque.controla}` : g.bloque.razon, g.bloque.aplica ? etq(v.bloque) : "—"]])}
    <p class="nota-info">Las dos condiciones de capacidad son obligatorias: el pilote más cargado (Qmáx ≤ Qperm) y el grupo con su eficiencia (Qg,perm ≥ Q). Ninguna reemplaza a la otra (MT-v3 §8.3).</p>
    <div class="tabla-cont">${tabla(["Pilote", "x (m)", "y (m)", "Carga (kN)"], g.rep.Qi.map(p => [p.id, fN(p.x, 2), fN(p.y, 2), fN(p.Q)]))}</div>
  </div>`;
  dibujarPlanta($("g-planta"), geo, g.rep, c.Qperm);
}

function renderAsentamientos(r) {
  const a = r.asent, p = a.pil, c = r.cap, A = ALT[EST.sel];
  const cons = a.cons.capas.length ? tabla(["Estrato", "H bajo zf (m)", "z medio (m)", "Δσ′ (kN/m²)", "σ′o (kN/m²)", "sc (mm)"], a.cons.capas.map(k => [`E${k.estrato}`, fN(k.H, 2), k.falta ? "—" : fN(k.zmid, 2), k.falta ? "—" : fN(k.dsig, 1), k.falta ? "—" : fN(k.so, 1), k.falta ? "Falta Cc, eo" : fN(k.sc, 2)])) : "";
  $("tab-6").innerHTML = `
  <div class="tarjeta"><h2>Asentamientos — Alternativa ${A} ${etq(a.cumple)}</h2>
    <div class="indicadores">${ind("Pilote aislado se (Cp)", fN(p.seCp, 2), "mm")}${ind("Grupo sg (Cp)", fN(a.sg, 2), "mm · diseño")}${ind("Consolidación sc", fN(a.cons.sc, 2), "mm")}
    ${ind("Total sg + sc", fN(a.sgTotal, 2), "mm")}${ind("Tolerable sadm", fN(a.sadm, 1), "mm")}</div>
  </div>
  <div class="rejilla-2">
    <div class="tarjeta"><h3>Pilote aislado — Vesic (1977), MT-v3 §9.1</h3>
      <div class="ecuacion">Qw = Q/n = ${fN(p.Qw)} kN → Qwp = Qw·Qp/Qu = ${fN(p.Qwp)} kN; Qws = ${fN(p.Qws)} kN (reparto proporcional, supuesto)</div>
      ${tabla(["Componente", "Forma empírica (Cp) — diseño", "Forma elástica — referencia"], [
        ["se(1) acortamiento = (Qwp + ξ·Qws)·L/(Ap·Ep)", fN(p.s1, 2) + " mm", fN(p.s1, 2) + " mm"],
        ["se(2) punta", `Qwp·Cp/(D·qp) = ${fN(p.s2Cp, 2)} mm`, p.s2El != null ? `(qwp·D/Es)(1 − μs²)·0.85 = ${fN(p.s2El, 2)} mm` : "Falta Es"],
        ["se(3) fuste", `Qws·Cs/(L·qp) = ${fN(p.s3Cp, 2)} mm (Cs = ${fN(p.Cs, 4)})`, p.s3El != null ? `Iws = ${fN(p.Iws, 3)} → ${fN(p.s3El, 2)} mm` : "Falta Es"],
        ["se total", `<b>${fN(p.seCp, 2)} mm</b>`, p.seEl != null ? fN(p.seEl, 2) + " mm" : "—"]])}
      <p>Ep = 4 700·√f′c = ${fN(p.Ep / 1000, 0)} MPa; qp = Qp/Ap = ${fN(p.qp)} kN/m²; Es = ${p.Es ? fN(p.Es, 0) : "—"} kN/m², μs = ${fN(p.mu, 3)}.</p>
    </div>
    <div class="tarjeta"><h3>Grupo — MT-v3 §9.2 y §9.3</h3>
      ${tabla(["Método", "Valor", "Uso"], [
        ["Vesic (1969): sg = se·√(Bg/D), con Cp", `${fN(p.seCp, 2)} × √(${fN(r.grupo.geo.Bg, 2)}/${fN(c.D, 2)}) = <b>${fN(a.sg, 2)} mm</b>`, "Diseño"],
        ["Vesic (1969), forma elástica", a.sgEl != null ? fN(a.sgEl, 2) + " mm" : "Falta Es", "Referencia"],
        ["Meyerhof (1976), SPT: 0.96·q·√Bg·I/N60", a.mey ? `q = ${fN(a.mey.q, 1)}, I = ${fN(a.mey.I, 2)} → ${fN(a.mey.sg, 2)} mm` : "No aplica (punta no en arena o sin N60)", "Referencia"]])}
      <p class="nota-info">El diseño usa Cp porque distingue pilotes hincados y perforados; las formas elástica y de Meyerhof no distinguen la instalación y se muestran como referencia. Bg es el ancho (dimensión menor) del grupo.</p>
      <h3>Consolidación (zapata imaginaria a 2/3·L = ${fN(a.cons.zf, 2)} m)</h3>
      <p class="${a.cons.aplica ? (a.cons.faltaCc ? "av" : "") : "ok"}">${a.cons.razon}.</p>${cons}
    </div>
  </div>
  <div class="rejilla-2">
    <div class="tarjeta"><h3>Transferencia de carga Q(z) (MT-v3 §10)</h3>
      <div class="ecuacion">Q(z) = Qu − Qs(z) (último) · Q(z) = Qw − (Qws/Qs)·Qs(z) (servicio)</div>
      <div class="tabla-cont">${tabla(["z (m)", "Estrato", "Q último (kN)", "Q servicio (kN)"], r.transf.map(t => [fN(t.z, 2), "E" + t.estrato, fN(t.Qult), fN(t.Qserv)]))}</div></div>
    <div class="tarjeta"><h3>Gráfico de Q(z)</h3><div id="g-qz"></div></div>
  </div>
  <div class="tarjeta"><h3>Fenómenos no evaluados (se declaran, no se calculan)</h3><ul>${NO_EVALUADOS.map(x => `<li>${x}</li>`).join("")}</ul>
    ${EST.datos.relleno ? '<p class="nota">Se indicó relleno reciente o descenso del NF: puede existir fricción negativa, que aumentaría la carga en los pilotes. No está incluida en este cálculo.</p>' : ""}</div>`;
  dibujarDiagrama($("g-qz"), [{ nombre: "Último", clase: 0, puntos: r.transf.map(t => ({ x: t.Qult, z: t.z })) }, { nombre: "Servicio", clase: 1, puntos: r.transf.map(t => ({ x: t.Qserv, z: t.z })) }],
    { titulo: "Carga axial Q(z) (kN)", xLabel: "kN", zMax: c.L });
}

/* --------------------------------------------------------------- pestaña 7: prueba de carga */
let PC = { alt: 1, origen: "Sintética", factor: 1.10, k0: 250, sMin: 10, s: CASO_EJEMPLO.prueba.s.slice(), Qp: [] };
function leerPC() {
  if (!$("pc-alt")) return;
  PC.alt = +$("pc-alt").value; PC.origen = $("pc-origen").value; PC.factor = num("pc-factor"); PC.k0 = num("pc-k0"); PC.sMin = num("pc-smin");
  const n = $("pc-cuerpo").querySelectorAll("tr").length; PC.s = []; PC.Qp = [];
  for (let i = 0; i < n; i++) { PC.s.push(num(`pc-s-${i}`)); PC.Qp.push(num(`pc-q-${i}`)); }
}
function calcularPrueba() {
  const r = EST.res[PC.alt], c = r.cap;
  let puntos;
  if (PC.origen === "Sintética") puntos = curvaSintetica(PC.factor * c.Qu, PC.k0, PC.s.filter(s => s != null && s >= 0));
  else puntos = PC.s.map((s, i) => ({ s, Q: PC.Qp[i] })).filter(p => p.s != null && p.Q != null);
  puntos.sort((a, b) => a.s - b.s);
  const dav = davisson(puntos, c.L, c.Ap, r.asent.pil.Ep, c.D), chin = chinKondner(puntos, PC.sMin);
  EST.prueba = { alt: PC.alt, origen: PC.origen, puntos, dav, chin, Qu: c.Qu, Qmax: r.grupo.rep.Qmax, Qw: r.asent.pil.Qw, se: r.asent.pil.seCp, sQw: sParaCarga(puntos, r.asent.pil.Qw) };
  return EST.prueba;
}
function renderPrueba() {
  leerPC();
  const pr = calcularPrueba(), filas = PC.s.map((s, i) => `<tr><td>${i + 1}</td><td><input id="pc-s-${i}" type="number" step="any" value="${s ?? ""}"></td><td>${PC.origen === "Sintética" ? (pr.puntos.find(p => p.s === s) || {}).Q ?? "" : ""}</td><td><input id="pc-q-${i}" type="number" step="any" value="${PC.Qp[i] ?? ""}" ${PC.origen === "Sintética" ? "disabled" : ""}></td></tr>`).join("");
  const dav = pr.dav, ch = pr.chin, FSd = dav.encontrado ? dav.Q / pr.Qmax : null;
  $("tab-7").innerHTML = `
  <div class="tarjeta"><h2>Interpretación de la prueba de carga (MT-v3 §11)</h2>
    <div class="campos">
      ${campo("pc-alt", "Alternativa ensayada", "", "", "Pilote cuyos datos (L, D, Ep, Qu) se usan.", PC.alt, { select: [[0, "A"], [1, "B"]] })}
      ${campo("pc-origen", "Origen de los datos Q–s", "", "", "Sintética: curva hiperbólica generada (valida el algoritmo, no el cálculo). Propia: datos de un libro, de clase o de una prueba real.", PC.origen, { select: [["Sintética", "Sintética (declarada)"], ["Propia", "Datos propios / referencia"]] })}
      ${campo("pc-factor", "Curva sintética: Qult/Qu", "", "—", "Factor que fija la carga última de la curva sintética (MT-v3 §13.17: 1.10).", PC.factor)}
      ${campo("pc-k0", "Curva sintética: rigidez inicial", "k0", "kN/mm", "Pendiente inicial de la curva hiperbólica (MT-v3: 250 kN/mm).", PC.k0)}
      ${campo("pc-smin", "Chin: usar puntos con s ≥", "", "mm", "Regla adoptada: rama final de la curva (MT-v3 §11.3).", PC.sMin)}
    </div>
    <div class="linea-botones"><button id="pc-recalc" class="btn btn-acento" type="button">Actualizar interpretación</button><button id="pc-fila" class="btn btn-sec" type="button">+ Fila</button></div>
    ${PC.origen === "Sintética" ? '<p class="nota">Datos sintéticos: como la curva se genera a partir de Qu, el criterio de Chin devuelve aproximadamente la carga supuesta. Esto valida la programación de los criterios, no el cálculo estático (MT-v3 §11.4).</p>' : ""}
  </div>
  <div class="rejilla-2">
    <div class="tarjeta"><h3>Datos carga–asentamiento</h3><div class="tabla-cont"><table class="tabla"><thead><tr><th>N.º</th><th>s (mm)</th><th>Q sintética (kN)</th><th>Q propia (kN)</th></tr></thead><tbody id="pc-cuerpo">${filas}</tbody></table></div></div>
    <div class="tarjeta"><h3>Resultados</h3>
      ${tabla(["Criterio", "Resultado", "Diferencia con Qu calculado"], [
        ["Cálculo estático (Meyerhof + fuste)", fN(pr.Qu) + " kN", "—"],
        ["Davisson: s = Q·L/(Ap·Ep) + 4 + D/120", dav.encontrado ? `${fN(dav.Q)} kN (s = ${fN(dav.s, 2)} mm)` : dav.razon, dav.encontrado ? pct(dav.Q / pr.Qu - 1) : "—"],
        ["Chin-Kondner: Qu = 1/C1", ch.valido ? `${fN(ch.Qu)} kN (C1 = ${ch.C1.toExponential(3)}, R² = ${fN(ch.R2, 4)}, ${ch.puntosUsados} puntos)` : ch.razon, ch.valido ? pct(ch.Qu / pr.Qu - 1) : "—"]])}
      <div class="ecuacion">Recta de Davisson: s = ${dav.pendiente.toFixed(5)}·Q + ${fN(dav.ordenada, 2)} (mm)</div>
      ${tabla(["Comprobación", "Valor", "Resultado"], [
        ["FS con Davisson = QDavisson/Qmáx", FSd != null ? `${fN(dav.Q)}/${fN(pr.Qmax)} = ${fN(FSd, 2)}` : "—", FSd != null ? etq(FSd >= 2, "≥ 2.0 (E.050)", "< 2.0") : "—"],
        ["Asentamiento de la curva para Qw", pr.sQw != null ? `${fN(pr.sQw, 2)} mm (Qw = ${fN(pr.Qw)} kN)` : "—", pr.sQw != null ? `calculado se = ${fN(pr.se, 2)} mm` : "—"]])}
    </div>
  </div>
  <div class="rejilla-2"><div class="tarjeta"><div id="g-curva"></div></div><div class="tarjeta"><div id="g-chin"></div></div></div>`;
  if (pr.puntos.length >= 2) { dibujarCurvaCarga($("g-curva"), pr.puntos, dav, pr.Qu); dibujarChin($("g-chin"), pr.puntos, ch, PC.sMin); }
  $("pc-recalc").addEventListener("click", renderPrueba);
  ["pc-alt", "pc-origen"].forEach(id => $(id).addEventListener("change", renderPrueba));
  $("pc-fila").addEventListener("click", () => { leerPC(); PC.s.push(null); PC.Qp.push(null); renderPrueba(); });
}

/* --------------------------------------------------------------- pestaña 8: comparación, solución y escenarios */
function renderComparacion() {
  const R = EST.res, fila = (n, f) => [n, ...R.map(f)];
  const filas = [
    fila("Tipo de pilote", r => tipoPilote(r.pil.tipoId).nombre), fila("D × L", r => `${fN(r.pil.D, 2)} × ${fN(r.pil.L, 1)} m`),
    fila("Punta", r => `−${fN(r.cap.L, 1)} m, E${r.cap.punta.estrato} (${r.cap.punta.tipo})`),
    fila("Qp / Qs / Qu (kN)", r => `${fN(r.cap.Qp)} / ${fN(r.cap.Qs)} / ${fN(r.cap.Qu)}`), fila("Qperm (kN)", r => fN(r.cap.Qperm)),
    fila("Grupo", r => `${r.pil.n1}×${r.pil.n2} = ${r.pil.n1 * r.pil.n2}, d = ${fN(r.pil.d, 2)} m`), fila("Cabezal (m)", r => `${fN(r.grupo.geo.Bc, 2)} × ${fN(r.grupo.geo.Lc, 2)} × ${fN(r.grupo.geo.hc, 2)}`),
    fila("Qmáx ≤ Qperm", r => `${fN(r.grupo.rep.Qmax)} ≤ ${fN(r.cap.Qperm)} ${etq(r.grupo.v.pilote)}`), fila("Qg,perm ≥ Q", r => `${fN(r.grupo.Qg_perm)} ≥ ${fN(r.grupo.Q)} ${etq(r.grupo.v.grupo)}`),
    fila("Asentamiento sg + sc ≤ sadm", r => `${fN(r.asent.sgTotal, 2)} mm ${etq(r.asent.cumple)}`), fila("Volumen de concreto en pilotes", r => fN(r.volumen, 1) + " m³"),
    fila("Riesgo constructivo", r => tipoPilote(r.pil.tipoId).instalacion === "hincado" ? "Vibración y ruido del hincado" : "Calidad del vaciado bajo el nivel freático"),
    fila("Estado general", r => etq(r.cumple))];
  const s = R[EST.sel], g = s.grupo;
  $("tab-8").innerHTML = `
  <div class="tarjeta"><h2>Comparación de alternativas</h2><div class="tabla-cont">${tabla(["Criterio", "Alternativa A", "Alternativa B"], filas)}</div>
    <p class="nota-info"><b>Recomendación:</b> ${EST.recomendacion} Criterio: cumplir capacidad, estructura y asentamiento; entre las que cumplen, menor volumen de concreto.</p></div>
  <div class="tarjeta"><h2>Solución final — Alternativa ${ALT[EST.sel]} ${etq(s.cumple)}</h2>
    <div class="rejilla-2"><div id="g-elev"></div><div id="g-planta2"></div></div>
    ${tabla(["Elemento", "Valor"], [["Tipo de pilote", tipoPilote(s.pil.tipoId).nombre + `, f′c = ${s.pil.fc} MPa, sección circular`], ["Diámetro", fN(s.pil.D, 2) + " m"],
      ["Longitud y nivel de punta", `${fN(s.pil.L, 2)} m; punta a −${fN(s.pil.L, 2)} m en E${s.cap.punta.estrato} (${s.cap.punta.tipo}), Lb = ${fN(s.cap.punta.Lb, 2)} m`],
      ["Número y disposición", `${s.pil.n1}×${s.pil.n2} = ${s.pil.n1 * s.pil.n2} pilotes, separación ${fN(s.pil.d, 2)} m (mínima ${fN(g.sep.smin, 2)} m)`],
      ["Cabezal", `${fN(g.geo.Bc, 2)} × ${fN(g.geo.Lc, 2)} × ${fN(g.geo.hc, 2)} m`], ["Capacidad por pilote", `Qu = ${fN(s.cap.Qu)} kN; Qperm = ${fN(s.cap.Qperm)} kN (FS = ${s.pil.FS})`],
      ["Carga máxima / mínima por pilote", `${fN(g.rep.Qmax)} / ${fN(g.rep.Qmin)} kN`], ["Capacidad del grupo", `Qg,perm = ${fN(g.Qg_perm)} kN ≥ Q = ${fN(g.Q)} kN (η = ${fN(g.ef.eta, 3)})`],
      ["Asentamiento del grupo", `${fN(s.asent.sgTotal, 2)} mm ≤ ${fN(s.asent.sadm, 0)} mm (Vesic con Cp${s.asent.cons.sc ? " + consolidación" : ""})`], ["Capacidad estructural", `${fN(s.cap.Qestr)} kN ≥ ${fN(g.rep.Qmax)} kN`],
      ["Consolidación", s.asent.cons.razon], ["Parámetros usados", `NF = ${EST.datos.nf ?? EST.datos.NF} m; Cp = ${s.pil.Cp}; ξ = ${s.pil.xi}; método de arcilla: ${s.pil.metodoArcilla}`],
      ["Verificaciones no incluidas", "Carga lateral y sismo, fricción negativa, tracción, diseño del cabezal y armado (E.060)"]])}
  </div>
  <div class="tarjeta"><h2>Escenario de variación</h2>
    <p>Cambie una variable relevante y observe cómo cambia la decisión de diseño de la alternativa ${ALT[EST.sel]} (las indicaciones piden un caso base y una variación razonada).</p>
    <div class="campos">
      ${campo("esc-var", "Variable", "", "", "Carga de servicio (% de cambio), nivel freático, longitud del pilote o φ′ del estrato de la punta.", "carga", { select: [["carga", "Carga de servicio (% de cambio)"], ["NF", "Nivel freático (m)"], ["L", "Longitud del pilote (m)"], ["phi", "φ′ del estrato de la punta (°)"]] })}
      ${campo("esc-val", "Nuevo valor", "", "", "Por ejemplo: 30 (= +30 % de carga), 0 (NF en la superficie), 21 (m), 32 (°).", 30)}
    </div>
    <div class="linea-botones"><button id="esc-btn" class="btn btn-acento" type="button">Evaluar escenario</button></div>
    <div id="esc-res"></div>
  </div>`;
  dibujarElevacion($("g-elev"), EST.datos.perfil, g.geo, s.pil.L, EST.datos.NF);
  dibujarPlanta($("g-planta2"), g.geo, g.rep, s.cap.Qperm);
  $("esc-btn").addEventListener("click", evaluarEscenario);
}

function evaluarEscenario() {
  const v = $("esc-var").value, val = num("esc-val"), out = $("esc-res");
  if (val == null || isNaN(val)) { out.innerHTML = '<p class="msj msj-error">Ingrese un valor numérico.</p>'; return; }
  const d = JSON.parse(JSON.stringify(EST.datos)), k = EST.sel, base = EST.res[k];
  let desc;
  if (v === "carga") { d.proyecto.PD *= 1 + val / 100; d.proyecto.PL *= 1 + val / 100; desc = `carga de servicio ${val >= 0 ? "+" : ""}${val} % (Ps = ${fN(d.proyecto.PD + d.proyecto.PL, 0)} kN)`; }
  else if (v === "NF") { if (val < 0) { out.innerHTML = '<p class="msj msj-error">El NF no puede ser negativo.</p>'; return; } d.NF = val; desc = `nivel freático a ${fN(val, 2)} m`; }
  else if (v === "L") { d.alternativas[k].L = val; desc = `longitud del pilote L = ${fN(val, 2)} m`; }
  else { const it = estratoEn(d.perfil, d.alternativas[k].L); if (d.perfil[it].tipo !== "Arena") { out.innerHTML = '<p class="msj msj-error">La punta no está en arena: elija otra variable.</p>'; return; } d.perfil[it].phi = val; desc = `φ′ del estrato E${it + 1} = ${val}°`; }
  const vv = validarEntrada(d);
  if (vv.errores.length) { out.innerHTML = `<div class="msj msj-error">El escenario no es válido: ${vv.errores.map(e => e.msg).join("; ")}</div>`; return; }
  const mismo = calcularAlternativa(d, Object.assign({}, d.alternativas[k], base.pil, { auto: false, L: d.alternativas[k].L }));
  const auto = calcularAlternativa(d, Object.assign({}, d.alternativas[k], { auto: true, d: base.pil.d }));
  const col = r => [`${r.pil.n1}×${r.pil.n2}`, fN(r.cap.Qu), fN(r.cap.Qperm), fN(r.grupo.rep.Qmax), fN(r.grupo.Qg_perm), fN(r.grupo.Q), fN(r.asent.sgTotal, 2), etq(r.cumple)];
  const decision = mismo.cumple ? `Con la configuración base (${base.pil.n1}×${base.pil.n2}) la alternativa sigue cumpliendo; el margen cambia.`
    : (auto.cumple ? `La configuración base (${base.pil.n1}×${base.pil.n2}) deja de cumplir (${!mismo.grupo.cumple ? "capacidad" : "asentamiento"}). El diseño automático propone ${auto.pil.n1}×${auto.pil.n2} pilotes.`
      : "Ninguna configuración cumple con este cambio: hay que alargar el pilote o cambiar de tipo.");
  EST.escenario = { texto: `${desc}. ${decision}` };
  out.innerHTML = tabla(["Caso", "Grupo", "Qu (kN)", "Qperm (kN)", "Qmáx (kN)", "Qg,perm (kN)", "Q total (kN)", "sg (mm)", "Estado"],
    [["Base", ...col(base)], ["Escenario, misma configuración", ...col(mismo)], ["Escenario, diseño automático", ...col(auto)]]) + `<p class="nota-info"><b>Interpretación:</b> ${desc}. ${decision}</p>`;
}

/* --------------------------------------------------------------- inicio */
function cargarDatos(c) {
  EST.datos = JSON.parse(JSON.stringify(c));
  EST.datos.alternativas.forEach(a => { if (a.auto == null) a.auto = true; });
  renderProyecto(EST.datos.proyecto);
  renderSuelo(EST.datos);
  renderPilote(EST.datos.alternativas, EST.sel);
  PC = { alt: c.prueba ? c.prueba.alt : 1, origen: c.prueba ? c.prueba.origen : "Sintética", factor: c.prueba ? c.prueba.factor : 1.1, k0: c.prueba ? c.prueba.k0 : 250, sMin: c.prueba ? c.prueba.sMin : 10, s: (c.prueba ? c.prueba.s : CASO_EJEMPLO.prueba.s).slice(), Qp: [] };
  EST.res = null; mostrarPendientes();
  $("panel-mensajes").hidden = true;
}

function aplicarTema(t) {
  document.documentElement.setAttribute("data-theme", t);
  $("btn-tema").textContent = t === "dark" ? "◑ Modo claro" : "◐ Modo oscuro";
  try { localStorage.setItem("pilotes-tema", t); } catch (e) { /* sin almacenamiento */ }
}

/* --------------------------------------------------------------- app instalable (PWA) */
let eventoInstalar = null;

/** Pasos de instalación según el equipo, cuando el navegador no ofrece el botón directo. */
function pasosInstalacion() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1))
    return "<b>En iPhone o iPad (Safari):</b><ol><li>Pulse el botón <b>Compartir</b> (cuadro con flecha ↑) en la barra de Safari.</li><li>Elija <b>Agregar a pantalla de inicio</b>.</li><li>Pulse <b>Agregar</b>. La app aparece con su ícono en la pantalla de inicio.</li></ol>";
  if (/Android/i.test(ua))
    return "<b>En Android (Chrome):</b><ol><li>Pulse el menú <b>⋮</b> (arriba a la derecha).</li><li>Elija <b>Instalar app</b> o <b>Agregar a la pantalla principal</b>.</li><li>Confirme. La app aparece con su ícono entre sus aplicaciones.</li></ol>";
  if (/Firefox/i.test(ua))
    return "<b>Firefox no instala apps web.</b> Abra este enlace en <b>Chrome</b> o <b>Edge</b> para instalarla, o use <b>Descargar .zip</b> y abra <code>index.html</code>.";
  return "<b>En computadora (Chrome o Edge):</b><ol><li>Pulse el ícono de <b>instalar</b> (monitor con flecha) a la derecha de la barra de direcciones, o el menú <b>⋮</b> → <b>Transmitir, guardar y compartir</b> → <b>Instalar página como app</b> (en Edge: <b>···</b> → <b>Aplicaciones</b> → <b>Instalar este sitio como aplicación</b>).</li><li>Confirme <b>Instalar</b>. La app queda en el escritorio y en el menú Inicio.</li></ol>";
}

function prepararInstalacion() {
  const btn = $("btn-instalar"), banner = $("banner-descarga"), bdInst = $("bd-instalar"), pasos = $("bd-pasos");
  const instalada = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  const enLinea = location.protocol.startsWith("http");
  // El service worker solo funciona desde un servidor (enlace https o localhost), no con doble clic (file://).
  if ("serviceWorker" in navigator && enLinea) navigator.serviceWorker.register("sw.js").catch(() => { /* sin soporte sin conexión */ });

  let cerrado = false; try { cerrado = sessionStorage.getItem("pilotes-banner") === "cerrado"; } catch (e) { /* sin almacenamiento */ }
  // El aviso aparece al abrir el enlace (no dentro de la app instalada ni al abrir el archivo local).
  if (!instalada && enLinea && !cerrado) banner.hidden = false;

  const instalar = async () => {
    if (eventoInstalar) {
      eventoInstalar.prompt();
      const r = await eventoInstalar.userChoice;
      eventoInstalar = null;
      if (r.outcome === "accepted") { btn.hidden = true; banner.hidden = true; }
    } else {
      pasos.innerHTML = pasosInstalacion(); pasos.hidden = false;   // sin botón directo: se muestran los pasos
    }
  };
  window.addEventListener("beforeinstallprompt", ev => { ev.preventDefault(); eventoInstalar = ev; if (!instalada) btn.hidden = false; });
  btn.addEventListener("click", instalar);
  bdInst.addEventListener("click", instalar);
  $("bd-cerrar").addEventListener("click", () => { banner.hidden = true; try { sessionStorage.setItem("pilotes-banner", "cerrado"); } catch (e) { /* sin almacenamiento */ } });
  window.addEventListener("appinstalled", () => { btn.hidden = true; banner.hidden = true; });
}

function iniciar() {
  prepararInstalacion();
  document.querySelectorAll(".pestana").forEach(b => b.addEventListener("click", () => irA(b.dataset.tab)));
  $("btn-ejemplo").addEventListener("click", () => { cargarDatos(CASO_EJEMPLO); calcular(); });
  $("btn-calcular").addEventListener("click", calcular);
  $("btn-tema").addEventListener("click", () => aplicarTema(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark"));
  let t = "light"; try { t = localStorage.getItem("pilotes-tema") || "light"; } catch (e) { /* sin almacenamiento */ }
  aplicarTema(t);
  cargarDatos(CASO_EJEMPLO);
  calcular();
}
document.addEventListener("DOMContentLoaded", iniciar);
