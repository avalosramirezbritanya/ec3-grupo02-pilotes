/* =====================================================================
   graficos.js — Figuras en SVG (sin librerías): perfil, diagramas, planta,
   elevación y curvas de prueba de carga (MT-v3 §16)
   ===================================================================== */
"use strict";

const COLOR_SUELO = { Arena: "var(--suelo-arena)", Arcilla: "var(--suelo-arcilla)", Roca: "var(--suelo-roca)" };
const f1 = v => (Math.round(v * 10) / 10).toLocaleString("es-PE");
const f2 = v => v.toFixed(2);

function _svg(el, w, h, cuerpo, titulo) {
  el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" class="grafico" role="img" aria-label="${titulo || ""}" xmlns="http://www.w3.org/2000/svg">${cuerpo}</svg>`;
}
function _t(x, y, txt, cls, anchor) { return `<text x="${x}" y="${y}" class="${cls || "g-txt"}" text-anchor="${anchor || "start"}">${txt}</text>`; }
function _escala(d0, d1, r0, r1) { return v => r0 + (v - d0) * (r1 - r0) / ((d1 - d0) || 1); }
function _ticks(max, n) { const paso = Math.pow(10, Math.floor(Math.log10(max / n))); const m = [1, 2, 2.5, 5, 10].find(k => max / (k * paso) <= n) * paso; const t = []; for (let v = 0; v <= max + 1e-9; v += m) t.push(+v.toFixed(6)); return t; }

/** Perfil estratigráfico con NF, pilotes y L′ — MT-v3 §16.1 */
function dibujarPerfil(el, perfil, NF, pilotes) {
  const W = 620, H = 460, x0 = 50, x1 = 300, y0 = 30, y1 = H - 20;
  const zMax = Math.max(profundidadExplorada(perfil), ...pilotes.map(p => p.L)) || 10;
  const Y = _escala(0, zMax, y0, y1);
  let s = "";
  perfil.forEach((e, i) => {
    s += `<rect x="${x0}" y="${Y(e.techo)}" width="${x1 - x0}" height="${Y(e.base) - Y(e.techo)}" fill="${COLOR_SUELO[e.tipo] || "#ddd"}" class="g-estrato"/>`;
    const par = e.tipo === "Arena" ? `φ′ = ${e.phi}°` : e.tipo === "Arcilla" ? `cu = ${e.cu} kN/m²` : `qu = ${e.qu} MN/m²`;
    const ym = (Y(e.techo) + Y(e.base)) / 2;
    const nom = (e.nombre || e.tipo);
    s += _t(x1 + 10, ym - 8, `E${i + 1}: ${nom.length > 38 ? nom.slice(0, 36) + "…" : nom}`, "g-txt g-neg");
    s += _t(x1 + 10, ym + 8, `${par}; γ = ${e.gamma} kN/m³${e.N60 ? "; N60 = " + e.N60 : ""}`, "g-txt g-peq");
  });
  _ticks(zMax, 8).forEach(z => { s += `<line x1="${x0 - 5}" x2="${x0}" y1="${Y(z)}" y2="${Y(z)}" class="g-eje"/>` + _t(x0 - 8, Y(z) + 4, z, "g-txt g-peq", "end"); });
  s += `<line x1="${x0}" x2="${x0}" y1="${y0}" y2="${y1}" class="g-eje"/>` + _t(14, y0 - 10, "z (m)", "g-txt g-peq");
  if (NF <= zMax) s += `<line x1="${x0}" x2="${x1}" y1="${Y(NF)}" y2="${Y(NF)}" class="g-nf"/><path d="M${x1 - 30} ${Y(NF) - 12} l8 10 l8 -10 z" class="g-nf-tri"/>` + _t(x1 - 36, Y(NF) - 4, `NF = ${NF} m`, "g-txt g-azul", "end");
  pilotes.forEach((p, k) => {
    const cx = x0 + 70 + k * 110, wpx = Math.max(10, p.D * 32);
    s += `<rect x="${cx - wpx / 2}" y="${y0}" width="${wpx}" height="${Y(p.L) - y0}" class="g-pilote"/>`;
    s += _t(cx, y0 - 8, p.etiqueta, "g-txt g-neg", "middle");
    s += _t(cx + wpx / 2 + 4, Y(p.L) + 4, `punta −${f2(p.L)} m`, "g-txt g-peq");
    const Lc = 15 * p.D;
    if (Lc < p.L) s += `<line x1="${cx - wpx / 2 - 6}" x2="${cx + wpx / 2 + 6}" y1="${Y(Lc)}" y2="${Y(Lc)}" class="g-lc"/>` + _t(cx + wpx / 2 + 6, Y(Lc) + 4, `L′ = ${f2(Lc)}`, "g-txt g-peq");
  });
  _svg(el, W, H, s, "Perfil del suelo");
}

/** Diagrama genérico contra la profundidad (σ′v, f, Q(z)) — MT-v3 §16.1 */
function dibujarDiagrama(el, series, op) {
  const W = 420, H = 400, x0 = 55, x1 = W - 20, y0 = 40, y1 = H - 25;
  const zMax = op.zMax || Math.max(...series.flatMap(s => s.puntos.map(p => p.z)));
  const xMax = (op.xMax || Math.max(...series.flatMap(s => s.puntos.map(p => p.x)))) * 1.08 || 1;
  const X = _escala(0, xMax, x0, x1), Y = _escala(0, zMax, y0, y1);
  let s = _t(x0, 16, op.titulo, "g-txt g-neg");
  _ticks(xMax, 5).forEach(v => { s += `<line x1="${X(v)}" x2="${X(v)}" y1="${y0}" y2="${y1}" class="g-rejilla"/>` + _t(X(v), y0 - 6, f1(v), "g-txt g-peq", "middle"); });
  _ticks(zMax, 8).forEach(z => { s += `<line x1="${x0}" x2="${x1}" y1="${Y(z)}" y2="${Y(z)}" class="g-rejilla"/>` + _t(x0 - 6, Y(z) + 4, z, "g-txt g-peq", "end"); });
  s += `<line x1="${x0}" x2="${x0}" y1="${y0}" y2="${y1}" class="g-eje"/><line x1="${x0}" x2="${x1}" y1="${y0}" y2="${y0}" class="g-eje"/>`;
  s += _t(x1, 16, op.xLabel, "g-txt g-peq", "end") + _t(8, H - 9, "z (m)", "g-txt g-peq");
  (op.marcas || []).forEach(m => { s += `<line x1="${x0}" x2="${x1}" y1="${Y(m.z)}" y2="${Y(m.z)}" class="g-lc"/>` + _t(x1 - 4, Y(m.z) - 4, m.texto, "g-txt g-peq", "end"); });
  series.forEach((se, k) => {
    s += `<polyline points="${se.puntos.map(p => `${X(p.x)},${Y(p.z)}`).join(" ")}" class="g-serie g-serie-${se.clase || k}"/>`;
    const lx = x1 - (series.length - k) * 105;
    s += `<rect x="${lx}" y="${H - 14}" width="12" height="4" class="g-ley-${se.clase || k}"/>` + _t(lx + 16, H - 9, se.nombre, "g-txt g-peq");
  });
  _svg(el, W, H, s, op.titulo);
}

/** Planta del cabezal con pilotes numerados y su carga — MT-v3 §16.2 */
function dibujarPlanta(el, geo, rep, Qperm) {
  const W = 460, H = 420, m = 60;
  const esc = Math.min((W - 2 * m) / geo.Bc, (H - 2 * m) / geo.Lc);
  const cx = W / 2, cy = H / 2;
  const X = x => cx + x * esc, Y = y => cy - y * esc;
  let s = `<rect x="${X(-geo.Bc / 2)}" y="${Y(geo.Lc / 2)}" width="${geo.Bc * esc}" height="${geo.Lc * esc}" class="g-cabezal"/>`;
  rep.Qi.forEach(p => {
    const sobre = p.Q > Qperm + 1e-6;
    s += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${Math.max(6, geo.D / 2 * esc)}" class="${sobre ? "g-pil-no" : "g-pil"}"/>`;
    s += _t(X(p.x), Y(p.y) + 4, p.id, "g-txt g-blanco", "middle");
    s += _t(X(p.x), Y(p.y) + Math.max(6, geo.D / 2 * esc) + 13, `${f1(p.Q)} kN`, "g-txt g-peq", "middle");
  });
  s += _t(cx, Y(geo.Lc / 2) - 26, `Bc = ${f2(geo.Bc)} m (x)`, "g-txt", "middle");
  s += `<line x1="${X(-geo.Bc / 2)}" x2="${X(geo.Bc / 2)}" y1="${Y(geo.Lc / 2) - 14}" y2="${Y(geo.Lc / 2) - 14}" class="g-cota"/>`;
  s += `<line x1="${X(geo.Bc / 2) + 14}" x2="${X(geo.Bc / 2) + 14}" y1="${Y(geo.Lc / 2)}" y2="${Y(-geo.Lc / 2)}" class="g-cota"/>`;
  s += _t(X(geo.Bc / 2) + 20, cy, `Lc = ${f2(geo.Lc)} m (y)`, "g-txt");
  if (geo.n2 > 1) s += _t(X(-geo.Bc / 2) - 8, (Y(geo.coords[0].y) + Y(geo.coords[geo.n1].y)) / 2 + 4, `d = ${f2(geo.d)}`, "g-txt g-peq", "end");
  s += _t(12, H - 12, `Mx actúa en la dirección y · ${geo.n1}×${geo.n2} = ${geo.n} pilotes · rojo: supera Qperm`, "g-txt g-peq");
  _svg(el, W, H, s, "Planta del grupo");
}

/** Elevación de la solución: cabezal, pilotes, estratos, NF y punta — MT-v3 §16.2 */
function dibujarElevacion(el, perfil, geo, L, NF) {
  const W = 460, H = 440, x0 = 50, x1 = W - 120, y0 = 40, y1 = H - 30;
  const zMax = Math.min(profundidadExplorada(perfil), L * 1.35);
  const Y = _escala(-geo.hc, zMax, y0, y1);
  const esc = (x1 - x0 - 40) / geo.Lc, cx = (x0 + x1) / 2;
  let s = "";
  perfil.forEach((e, i) => { if (e.techo < zMax) s += `<rect x="${x0}" y="${Y(e.techo)}" width="${x1 - x0}" height="${Y(Math.min(e.base, zMax)) - Y(e.techo)}" fill="${COLOR_SUELO[e.tipo]}" class="g-estrato"/>` + _t(x1 + 6, (Y(e.techo) + Y(Math.min(e.base, zMax))) / 2 + 4, `E${i + 1} ${e.tipo}`, "g-txt g-peq"); });
  if (NF < zMax) s += `<line x1="${x0}" x2="${x1}" y1="${Y(NF)}" y2="${Y(NF)}" class="g-nf"/>` + _t(x0 + 4, Y(NF) - 4, `NF ${NF} m`, "g-txt g-peq g-azul");
  s += `<rect x="${cx - geo.Lc / 2 * esc}" y="${Y(-geo.hc)}" width="${geo.Lc * esc}" height="${Y(0) - Y(-geo.hc)}" class="g-cabezal"/>`;
  const ys = [...new Set(geo.coords.map(c => c.y))];
  ys.forEach(y => { const w = Math.max(5, geo.D * esc); s += `<rect x="${cx + y * esc - w / 2}" y="${Y(0)}" width="${w}" height="${Y(L) - Y(0)}" class="g-pilote"/>`; });
  s += `<line x1="${cx - geo.Lc / 2 * esc}" x2="${x1 + 4}" y1="${Y(L)}" y2="${Y(L)}" class="g-lc"/>` + _t(x1 + 6, Y(L) - 4, `punta −${f2(L)} m`, "g-txt g-neg");
  s += _t(cx, Y(-geo.hc) - 8, `Cabezal ${f2(geo.Bc)} × ${f2(geo.Lc)} × ${f2(geo.hc)} m`, "g-txt", "middle");
  _svg(el, W, H, s, "Elevación de la solución");
}

/** Curva Q–s con la recta de Davisson y Qu calculado — MT-v3 §16.3 */
function dibujarCurvaCarga(el, puntos, dav, Qu) {
  const W = 460, H = 360, x0 = 60, x1 = W - 20, y0 = 30, y1 = H - 40;
  const Qm = Math.max(Qu, ...puntos.map(p => p.Q)) * 1.1, sm = Math.max(...puntos.map(p => p.s)) * 1.05 || 1;
  const X = _escala(0, Qm, x0, x1), Y = _escala(0, sm, y0, y1);
  let s = "";
  _ticks(Qm, 6).forEach(v => { s += `<line x1="${X(v)}" x2="${X(v)}" y1="${y0}" y2="${y1}" class="g-rejilla"/>` + _t(X(v), y1 + 16, f1(v), "g-txt g-peq", "middle"); });
  _ticks(sm, 6).forEach(v => { s += `<line x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}" class="g-rejilla"/>` + _t(x0 - 6, Y(v) + 4, v, "g-txt g-peq", "end"); });
  s += _t(x1, H - 6, "Q (kN)", "g-txt g-peq", "end") + _t(8, y0 - 10, "s (mm)", "g-txt g-peq");
  s += `<polyline points="${puntos.map(p => `${X(p.Q)},${Y(p.s)}`).join(" ")}" class="g-serie g-serie-0"/>`;
  puntos.forEach(p => { s += `<circle cx="${X(p.Q)}" cy="${Y(p.s)}" r="3" class="g-punto"/>`; });
  const qL = Math.min(Qm, (sm - dav.ordenada) / dav.pendiente);
  s += `<line x1="${X(0)}" y1="${Y(dav.ordenada)}" x2="${X(qL)}" y2="${Y(dav.ordenada + dav.pendiente * qL)}" class="g-serie g-serie-2"/>`;
  if (dav.encontrado) s += `<circle cx="${X(dav.Q)}" cy="${Y(dav.s)}" r="5" class="g-pil-no"/>` + _t(X(dav.Q) + 8, Y(dav.s) - 6, `Davisson ${f1(dav.Q)} kN`, "g-txt g-neg");
  s += `<line x1="${X(Qu)}" x2="${X(Qu)}" y1="${y0}" y2="${y1}" class="g-lc"/>` + _t(X(Qu) - 4, y0 + 12, `Qu calc. ${f1(Qu)}`, "g-txt g-peq", "end");
  _svg(el, W, H, s, "Curva carga–asentamiento");
}

/** Gráfico de Chin: s/Q contra s con la recta ajustada — MT-v3 §16.3 */
function dibujarChin(el, puntos, chin, sMin) {
  const W = 460, H = 300, x0 = 80, x1 = W - 20, y0 = 30, y1 = H - 40;
  const P = puntos.filter(p => p.s > 0 && p.Q > 0).map(p => ({ x: p.s, y: p.s / p.Q * 1000, usado: p.s >= sMin }));
  if (!P.length) { el.innerHTML = ""; return; }
  const xm = Math.max(...P.map(p => p.x)) * 1.05, ym = Math.max(...P.map(p => p.y)) * 1.1;
  const X = _escala(0, xm, x0, x1), Y = _escala(0, ym, y1, y0);
  let s = _t(x0, 16, "Chin-Kondner: s/Q frente a s", "g-txt g-neg");
  _ticks(xm, 6).forEach(v => { s += `<line x1="${X(v)}" x2="${X(v)}" y1="${y0}" y2="${y1}" class="g-rejilla"/>` + _t(X(v), y1 + 16, v, "g-txt g-peq", "middle"); });
  _ticks(ym, 5).forEach(v => { s += `<line x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}" class="g-rejilla"/>` + _t(x0 - 6, Y(v) + 4, v.toFixed(2), "g-txt g-peq", "end"); });
  s += _t(x1, H - 6, "s (mm)", "g-txt g-peq", "end") + _t(8, y0 - 6, "s/Q (mm/kN ×10⁻³)", "g-txt g-peq");
  P.forEach(p => { s += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${p.usado ? 4 : 3}" class="${p.usado ? "g-punto" : "g-punto-off"}"/>`; });
  if (chin.valido) s += `<line x1="${X(sMin)}" y1="${Y((chin.C1 * sMin + chin.C2) * 1000)}" x2="${X(xm)}" y2="${Y((chin.C1 * xm + chin.C2) * 1000)}" class="g-serie g-serie-2"/>`;
  _svg(el, W, H, s, "Gráfico de Chin");
}
