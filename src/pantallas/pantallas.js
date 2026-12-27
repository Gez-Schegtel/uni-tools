/* ======================= los elementos de un informe y de una pantalla =======================
   La lógica del Warnier-Orr está en warnier.js y las reglas en reglas.js. */
/* El tamaño que sale del contenido, en pasos de 20 para que los bordes caigan en la grilla. Al
   cambiar, queda quieto el borde de arriba y el del lado al que está alineado */
function aMedida(n, w, h, lado) {
  w = Math.ceil(w / 20) * 20; h = Math.ceil(h / 20) * 20;
  if (n._an) { if (lado !== "centro") n.x += (lado === "derecha" ? -1 : 1) * (w - n._an) / 2; n.y += (h - n._al) / 2; }
  n._an = n.w = w; n._al = n.h = h;
}
const ALTO_DATO = 20, ALTO_CAMPO = 28, ALTO_FILA = 24;
const cortar = (t, ancho, tam, estilo) => {
  if (anchoTexto(t, tam, estilo) <= ancho) return t;
  let k = t.length;
  while (k > 0 && anchoTexto(t.slice(0, k) + "…", tam, estilo) > ancho) k--;
  return k ? t.slice(0, k) + "…" : "";
};
/* Reparte un ancho entre columnas según lo que necesita cada una */
function anchosDe(minimos, w) {
  const s = minimos.reduce((a, b) => a + b, 0);
  return minimos.map(m => m * Math.max(1, w / s));
}
const filasDeTabla = (n) => n.label.split("\n").filter(t => t.trim()).slice(0, 60).map(celdas);
function medirPieza(n) {
  if (n.type === "warnier") return medirWarnier(n);
  if (n.type === "texto") {
    const tam = +n.tam, f = n._filas = n.label.split("\n");
    return aMedida(n, Math.max(...f.map(t => anchoTexto(t, tam, n.negrita ? "b" : ""))) + 4, f.length * (tam + 5) - 5, n.lado);
  }
  if (n.type === "boton") { const w = Math.ceil((anchoTexto(n.label, 13, "b") + 28) / 20) * 20; n.w = Math.max(60, w); n.h = 30; return; }
  if (n.type === "dato") { n.w = Math.max(n.partes === "fecha" ? 100 : 40, n.w); n.h = ALTO_DATO; return; }
  if (n.type === "raya") { n.h = 10; return; }
  if (n.type === "campo") { n.h = 20 + (n.clase === "largo" ? 68 : ALTO_CAMPO) + 12; return; }
  if (n.type === "opciones") {
    const o = n._ops = opcionesDeLista(n.items), w = o.map(x => anchoTexto(x.t, 13) + 40), t = n.label.trim() ? 20 : 0;
    return aMedida(n, Math.max(60, anchoTexto(tituloDe(n), 12, "b") + 4, n.fila ? w.reduce((a, b) => a + b, 0) : Math.max(0, ...w)), t + Math.max(1, n.fila ? 1 : o.length) * 20, "izquierda");
  }
  if (n.type === "detalle" || n.type === "tabla") {
    const f = n._filas = n.type === "detalle" ? [columnasDe(n), dimensionesDe(n)] : filasDeTabla(n);
    if (!f.length) f.push([""]);
    const k = Math.max(...f.map(x => x.length)), min = Array.from({ length: k }, (_, i) => Math.max(30, ...f.map((x, j) => anchoTexto(x[i] || "", 12, j ? "" : "b") + 16)));
    const total = Math.ceil(min.reduce((a, b) => a + b, 0) / 20) * 20;
    if (total > n.w) { n.x += (total - n.w) / 2; n.w = total; }
    n._cols = anchosDe(min, n.w).map(r1);
    n.h = n.type === "detalle" ? (n.titulos ? 80 : 60) : f.length * ALTO_FILA;
    return;
  }
  if (n.type === "decision") {
    n._filas = renglones(n.label, n.w - 34, 12.5);
    const h = Math.max(24, n._filas.length * 16 + 4);
    if (n._al && n._al !== h) n.y += (h - n._al) / 2;
    n._al = n.h = h;
  }
}
const tituloDe = (n) => n.label.trim() + (n.obligatorio ? " *" : "");

/* ---------- el dibujo ---------- */
/* La cubeta: abierta arriba, marca el lugar de un dato que cambia */
const cubeta = (g, x, y, w) => el("path", { class: "u-raya", d: `M${r1(x)} ${y - 9}V${y}H${r1(x + w)}V${y - 9}` }, g);
function dibujarDato(g, n, R) {
  const y = R.b - 3, W = n.w - 4, x0 = R.l + 2, dentro = (t, x, w) => t && escribir(g, cortar(t, w - 3, 10.5), r1(x + w / 2), y - 7, { tam: 10.5 });
  el("rect", { class: "u-hit lleno", x: R.l, y: R.t, width: n.w, height: n.h }, g);
  const partes = n.partes === "fecha" ? [["dd", 1], ["mm", 1.25], ["aaaa", 1.7]] : n.partes === "pagina" ? [[n.medida || "nro.", 1], [n.medida || "total", 1]] : [[[n.ver && n.label.trim(), n.medida].filter(Boolean).join(" "), 1]];
  const sep = 12, total = partes.reduce((s, p) => s + p[1], 0), u = (W - sep * (partes.length - 1)) / total;
  let x = x0;
  partes.forEach(([t, k], i) => {
    if (i) { escribir(g, "/", r1(x + sep / 2), y - 5, { tam: 13 }); x += sep; }
    cubeta(g, x, y, u * k); dentro(n.partes === "una" || n.ver ? t : "", x, u * k); x += u * k;
  });
}
function dibujarDetalle(g, n, R) {
  el("rect", { class: "u-hit lleno", x: R.l, y: R.t, width: n.w, height: n.h }, g);
  const y0 = R.t + (n.titulos ? 20 : 0);
  let x = R.l;
  n._cols.forEach((w, i) => {
    const cx = r1(x + w / 2);
    if (n.titulos) escribir(g, n._filas[0][i] || "", cx, R.t + 9, { tam: 12, estilo: "b" });
    for (const y of [y0 + 18, y0 + 56]) { cubeta(g, x + 4, y, w - 8); if (n._filas[1][i]) escribir(g, cortar(n._filas[1][i], w - 11, 10.5), cx, y - 7, { tam: 10.5 }); }
    escribir(g, "⋮", cx, y0 + 33, { tam: 14 });    // la línea se repite
    x += w;
  });
}
function dibujarTabla(g, n, R) {
  el("rect", { class: "u-caja", x: R.l, y: R.t, width: n.w, height: n.h }, g);
  let d = "", x = R.l;
  for (let i = 1; i < n._filas.length; i++) d += `M${R.l} ${R.t + i * ALTO_FILA}H${R.r}`;
  n._cols.forEach((w, i) => {
    if (i) d += `M${r1(x)} ${R.t}V${R.b}`;
    n._filas.forEach((f, j) => {
      const t = f[i] || "", y = R.t + (j + .5) * ALTO_FILA, m = /^([([])\s*([xX*•]?)\s*[)\]]$/.exec(t);
      if (m && j) marca(g, r1(x + w / 2), y, m[1] === "[", !!m[2]);
      else escribir(g, t, r1(x + 8), y, { tam: 12, estilo: j ? "" : "b", ancla: "start" });
    });
    x += w;
  });
  if (d) el("path", { class: "u-raya", d }, g);
}
/* El redondel de «una sola» o el cuadradito de «varias» */
function marca(g, x, y, varias, si) {
  if (varias) { el("rect", { class: "u-caja", x: x - 6, y: y - 6, width: 12, height: 12, rx: 2 }, g); if (si) el("path", { class: "u-grueso", d: `M${x - 3} ${y}L${x - .5} ${y + 3}L${x + 3.5} ${y - 3}` }, g); }
  else { el("circle", { class: "u-caja", cx: x, cy: y, r: 6 }, g); if (si) el("circle", { class: "u-llena", cx: x, cy: y, r: 2.6 }, g); }
}
function dibujarCampo(g, n, R) {
  const h = n.clase === "largo" ? 68 : ALTO_CAMPO, y = R.t + 20, m = y + (n.clase === "largo" ? 14 : h / 2), icono = n.clase === "lista" || n.clase === "fecha";
  escribir(g, tituloDe(n), R.l, R.t + 10, { tam: 12, estilo: "b", ancla: "start" });
  el("rect", { class: "u-caja", x: R.l, y, width: n.w, height: h, rx: 3 }, g);
  if (n.valor.trim()) {
    const f = n.clase === "largo" ? renglones(n.valor, n.w - 16, 12.5).slice(0, 4) : [cortar(n.valor.trim(), n.w - 16 - (icono ? 20 : 0), 12.5)];
    f.forEach((t, i) => escribir(g, t, R.l + 8, m + i * 15, { tam: 12.5, ancla: "start" }));
  }
  const x = R.r - 16;
  if (n.clase === "lista") el("path", { class: "u-raya", d: `M${x - 5} ${m - 2.5}L${x} ${m + 3}L${x + 5} ${m - 2.5}` }, g);
  if (n.clase === "fecha") el("path", { class: "u-raya", d: `M${x - 7} ${m - 6}H${x + 7}V${m + 7}H${x - 7}ZM${x - 7} ${m - 2}H${x + 7}M${x - 3} ${m - 8}V${m - 4}M${x + 3} ${m - 8}V${m - 4}` }, g);
  if (n.ayuda.trim()) escribir(g, cortar(n.ayuda.trim(), n.w, 11), R.l, y + h + 7, { tam: 11, ancla: "start" });
}
function dibujarHoja(g, n, R) {
  const rx = n.clase === "celular" ? 18 : 0, informe = n.clase === "informe";
  el("rect", { class: "u-caja sin-agarre", x: R.l, y: R.t, width: n.w, height: n.h, rx }, g);
  el("rect", { class: "u-hit", x: R.l, y: R.t, width: n.w, height: n.h, rx }, g);
  if (informe) {
    const papel = n.papel ? tituloPapel(n.papel) : "", w = papel ? anchoTexto(papel, 11) + 16 : 0;
    escribir(g, papel ? cortar(n.label, n.w - w, 12.5, "b") : n.label, R.l, R.t - 10, { tam: 12.5, estilo: "b", ancla: "start" });
    if (papel) escribir(g, papel, R.r, R.t - 10, { tam: 11, ancla: "end" });
    return;
  }
  el("rect", { class: "u-hit lleno", x: R.l, y: R.t, width: n.w, height: ALTO_BARRA }, g);
  el("path", { class: "u-raya", d: `M${R.l} ${R.t + ALTO_BARRA}H${R.r}` }, g);
  escribir(g, cortar(n.label, n.w - 80, 12.5), n.x, R.t + ALTO_BARRA / 2, { tam: 12.5 });
  if (n.clase === "pantalla") for (const [i, c] of ["M-4 0H4", "M-4 -4H4V4H-4Z", "M-4 -4L4 4M4 -4L-4 4"].entries()) el("path", { class: "u-raya", d: c, transform: `translate(${R.r - 52 + i * 18} ${R.t + ALTO_BARRA / 2})` }, g);
}
/* El papel de un informe: ancho y alto en milímetros, parado */
const PAPELES = { a4: ["A4", 210, 297], carta: ["Carta", 216, 279], legal: ["Legal", 216, 356] };
const medidasPapel = (p) => { const [t, a, b] = PAPELES[p.replace("-h", "")]; return p.endsWith("-h") ? [t + " apaisada", b, a] : [t + " vertical", a, b]; };
const tituloPapel = (p) => { const [t, a, b] = medidasPapel(p); return `${t} (${a} × ${b} mm)`; };
const CLAVES_PAPEL = Object.keys(PAPELES).flatMap(p => [p, p + "-h"]);
/* La hoja toma la proporción del papel: queda el ancho y cambia el alto, sin dejar nada afuera */
function ponerPapelInforme(o, p) {
  o.papel = p;
  if (!p) return;
  const R = rectOf(o), [, a, b] = medidasPapel(p), abajo = Math.max(R.t, ...contenidos(o).map(n => rectOf(n).b + 20));
  o.h = Math.max(Math.round(o.w * b / a / 10) * 10, Math.ceil((abajo - R.t) / 10) * 10); o.y = R.t + o.h / 2;
}
const ALTO_BARRA = 26, TAM_HOJA = { informe: [560, 420], pantalla: [560, 400], celular: [300, 540] };
function dibujarPieza(g, n) {
  const R = rectOf(n);
  if (n.type === "warnier") return dibujarWarnier(g, n);
  if (n.type === "hoja") return dibujarHoja(g, n, R);
  if (n.type === "dato") return dibujarDato(g, n, R);
  if (n.type === "detalle") return dibujarDetalle(g, n, R);
  if (n.type === "tabla") return dibujarTabla(g, n, R);
  if (n.type === "campo") return dibujarCampo(g, n, R);
  if (n.type === "grupo") {
    el("rect", { class: "u-marco sin-agarre", x: R.l, y: R.t, width: n.w, height: n.h, rx: 4 }, g);
    el("rect", { class: "u-hit", x: R.l, y: R.t, width: n.w, height: n.h, rx: 4 }, g);
    if (n.label.trim()) { el("rect", { class: "u-hit lleno", x: R.l, y: R.t, width: n.w, height: 24 }, g); escribir(g, cortar(n.label, n.w - 20, 12.5, "b"), R.l + 10, R.t + 14, { tam: 12.5, estilo: "b", ancla: "start" }); }
    return;
  }
  if (n.type === "raya") {
    el("rect", { class: "u-hit lleno", x: R.l, y: R.t, width: n.w, height: n.h }, g);
    el("path", { class: n.trazo === "gruesa" ? "u-grueso" : n.trazo === "punteada" ? "u-corte" : "u-raya", d: `M${R.l} ${n.y}H${R.r}` }, g);
    return;
  }
  if (n.type === "texto") {
    const x = n.lado === "centro" ? n.x : n.lado === "derecha" ? R.r - 2 : R.l + 2, tam = +n.tam;
    el("rect", { class: "u-hit lleno", x: R.l, y: R.t, width: n.w, height: n.h }, g);
    n._filas.forEach((t, i) => escribir(g, t, x, R.t + (n.h - n._filas.length * (tam + 5)) / 2 + (i + .5) * (tam + 5), { tam, estilo: n.negrita ? "b" : "", subrayado: n.enlace, ancla: { izquierda: "start", centro: "middle", derecha: "end" }[n.lado] }));
    return;
  }
  if (n.type === "boton") {
    el("rect", { class: n.principal ? "u-llena" : "u-caja", x: R.l, y: R.t, width: n.w, height: n.h, rx: 5 }, g);
    escribir(g, n.label, n.x, n.y, { tam: 13, estilo: n.principal ? "b" : "", clase: n.principal ? "u-inverso" : "u-texto" });
    return;
  }
  if (n.type === "opciones") {
    const t = n.label.trim() ? 20 : 0;
    el("rect", { class: "u-hit lleno", x: R.l, y: R.t, width: n.w, height: n.h }, g);
    if (t) escribir(g, tituloDe(n), R.l, R.t + 10, { tam: 12, estilo: "b", ancla: "start" });
    let x = R.l;
    n._ops.forEach((o, i) => {
      const y = R.t + t + (n.fila ? 10 : i * 20 + 10);
      marca(g, r1(x + 7), y, n.varias, o.si); escribir(g, o.t, r1(x + 20), y, { tam: 13, ancla: "start" });
      if (n.fila) x += anchoTexto(o.t, 13) + 40;
    });
    return;
  }
  if (n.type === "imagen") {
    el("rect", { class: "u-caja", x: R.l, y: R.t, width: n.w, height: n.h }, g);
    el("path", { class: "u-corte", d: `M${R.l} ${R.t}L${R.r} ${R.b}M${R.r} ${R.t}L${R.l} ${R.b}` }, g);
    const f = renglones(n.label, n.w - 12, 11.5).slice(0, Math.max(1, Math.floor(n.h / 15)));
    f.forEach((t, i) => escribir(g, t, n.x, n.y + (i - (f.length - 1) / 2) * 14, { tam: 11.5, clase: "u-rotulo" }));
    return;
  }
  // una decisión: el número y el porqué
  el("rect", { class: "u-hit lleno", x: R.l, y: R.t, width: n.w, height: n.h }, g);
  numero(g, R.l + 12, R.t + 12, n);
  n._filas.forEach((t, i) => escribir(g, t, R.l + 32, R.t + 12 + i * 16, { tam: 12.5, ancla: "start" }));
}
const numeroDe = (n) => S.nodes.filter(m => m.type === "decision").indexOf(n) + 1;
function numero(g, x, y, n) {
  el("circle", { class: "u-llena", cx: r1(x), cy: r1(y), r: 10 }, g);
  escribir(g, String(numeroDe(n)), r1(x), r1(y), { tam: 12, estilo: "b", clase: "u-inverso" });
}
/* El número de cada decisión unida a un elemento, justo afuera de su borde. Se dibuja con el elemento
   y no con la línea para que quede encima de lo demás */
function marcasDe(n) {
  return S.edges.filter(e => e.pts && n.type !== "decision" && (e.from.id === n.id || e.to.id === n.id)).map(e => {
    const [p, q] = e.to.id === n.id ? [e.pts[1], e.pts[0]] : e.pts, d = Math.hypot(q.x - p.x, q.y - p.y) || 1, k = Math.min(10, d) / d;
    return { d: decisionDe(e), x: r1(p.x + (q.x - p.x) * k), y: r1(p.y + (q.y - p.y) * k) };
  });
}
const decisionDe = (e) => [e.from.id, e.to.id].map(getNode).find(n => n.type === "decision");

const EDITA_EN_PANEL = ["warnier", "tabla", "opciones", "decision"];
const UML = {
  marco: "", conMarco: false, suelto: false, tituloMenu: "UNIR",
  tipos: {
    hoja: { grupo: "HOJA", nombre: "Hoja o pantalla", corto: "Hoja", tecla: "H", atras: true, contiene: true, redim: true, recuadro: true, sinLinea: true, calcula: [], nuevo: () => ({ label: "Informe", clase: "informe", papel: "", w: 560, h: 420 }), campos: { clase: ["informe", "pantalla", "celular"], papel: [""].concat(CLAVES_PAPEL) },
      icono: '<rect class="h" x="6" y="1" width="22" height="20"/><path d="M10 6h14M10 10h14M10 14h9"/>', ayuda: "El papel de un informe o una pantalla: lo de adentro se mueve con ella" },
    texto: { grupo: "INFORME Y PANTALLA", nombre: "Texto", tecla: "T", sinLinea: true, nuevo: () => ({ label: "Texto", tam: "13", negrita: false, enlace: false, lado: "izquierda" }), campos: { tam: ["13", "11", "16", "20"], lado: ["izquierda", "centro", "derecha"] },
      icono: '<path d="M9 5V3.5h16V5M17 3.5V18M13.5 18h7"/>', ayuda: "Lo que no cambia: títulos y rótulos" },
    raya: { grupo: "INFORME Y PANTALLA", nombre: "Línea", tecla: "L", redim: true, sinLinea: true, calcula: ["h"], nuevo: () => ({ label: "", w: 520, h: 10, trazo: "simple" }), campos: { trazo: ["simple", "gruesa", "punteada"] },
      icono: '<path d="M2 11H32"/>', ayuda: "Separa las partes" },
    dato: { grupo: "INFORME", nombre: "Dato (cubeta)", corto: "Dato", tecla: "D", redim: true, sinLinea: true, calcula: ["h"], nuevo: () => ({ label: "Dato", w: 100, h: 20, partes: "una", ver: true, medida: "" }), campos: { partes: ["una", "fecha", "pagina"] },
      icono: '<path d="M5 8v8h24V8"/>', ayuda: "El lugar de un dato que cambia en cada emisión" },
    detalle: { grupo: "INFORME", nombre: "Línea de detalle", corto: "Detalle", tecla: "K", redim: true, sinLinea: true, calcula: ["h"], nuevo: () => ({ label: "Código | Descripción | Importe", w: 520, h: 80, titulos: true }),
      icono: '<path d="M3 3.5v4h12v-4M19 3.5v4h12v-4M3 14.5v4h12v-4M19 14.5v4h12v-4M9 10v2M25 10v2"/>', ayuda: "Las columnas, con una cubeta para cada dato y los puntos de que se repite" },
    warnier: { grupo: "INFORME", nombre: "Warnier-Orr", corto: "Warnier", tecla: "W", sinLinea: true, nuevo: () => ({ label: WARNIER_NUEVO }),
      icono: '<path d="M14 2q-4 0-4 4v2q0 3-4 3q4 0 4 3v2q0 4 4 4M18 4h12M18 11h12M18 18h12"/>', ayuda: "Se escribe como una lista con sangría y las llaves se dibujan solas" },
    campo: { grupo: "PANTALLA", nombre: "Campo", tecla: "C", redim: true, sinLinea: true, calcula: ["h"], nuevo: () => ({ label: "Campo", w: 200, h: 60, clase: "texto", valor: "", ayuda: "", obligatorio: false }), campos: { clase: ["texto", "lista", "fecha", "largo"] },
      icono: '<path d="M3 3.5h12"/><rect class="h" x="3" y="8" width="28" height="11" rx="1.5"/>', ayuda: "Texto, lista desplegable, fecha o texto largo, con su etiqueta arriba" },
    opciones: { grupo: "PANTALLA", nombre: "Opciones", tecla: "O", sinLinea: true, nuevo: () => ({ label: "Elegí una", items: "* Primera\nSegunda", varias: false, fila: false, obligatorio: false }),
      icono: '<circle class="h" cx="7" cy="6" r="3.5"/><circle class="l" cx="7" cy="6" r="1"/><circle class="h" cx="7" cy="16" r="3.5"/><path d="M14 6h16M14 16h16"/>', ayuda: "Botones de opción (una sola) o casillas (varias)" },
    boton: { grupo: "PANTALLA", nombre: "Botón", tecla: "B", sinLinea: true, nuevo: () => ({ label: "Guardar los cambios", principal: false }),
      icono: '<rect class="h" x="3" y="5" width="28" height="12" rx="3"/><path d="M10 11h14"/>', ayuda: "Lo que se puede hacer; uno solo es el principal" },
    tabla: { grupo: "PANTALLA", nombre: "Tabla", tecla: "J", redim: true, sinLinea: true, calcula: ["h"], nuevo: () => ({ label: "Fecha | Detalle | Estado\n12/03 | Primero | Listo\n15/03 | Segundo | Pendiente", w: 320, h: 72 }),
      icono: '<rect class="h" x="3" y="3" width="28" height="16"/><path d="M3 8.5h28M12 3v16M22 3v16"/>', ayuda: "Filas de ejemplo; con ( ) o [ ] en una celda, se elige" },
    imagen: { grupo: "PANTALLA", nombre: "Imagen o logo", corto: "Imagen", tecla: "G", redim: true, sinLinea: true, calcula: [], nuevo: () => ({ label: "Logo", w: 100, h: 60 }),
      icono: '<rect class="h" x="6" y="3" width="22" height="16"/><path d="M6 3l22 16M28 3L6 19"/>', ayuda: "El lugar de una imagen, con lo que muestra" },
    grupo: { grupo: "PANTALLA", nombre: "Sección", tecla: "R", atras: true, orden: 1, contiene: true, redim: true, recuadro: true, sinLinea: true, calcula: [], nuevo: () => ({ label: "Sección", w: 260, h: 160 }),
      icono: '<rect class="h" x="3" y="3" width="28" height="16" rx="2"/><path d="M7 7.5h9"/>', ayuda: "Junta lo que va junto, con un título" },
    decision: { grupo: "PORQUÉ", nombre: "Decisión", tecla: "Q", redim: true, calcula: ["h"], nuevo: () => ({ label: "Qué decidiste y por qué", w: 260, h: 24 }),
      icono: '<circle class="l" cx="8" cy="11" r="6"/><path d="M18 7h13M18 11h13M18 15h8"/>', ayuda: "Una justificación numerada, para poner al lado" },
  },
  extremo: {}, relaciones: { ancla: {} },
  menu: [{ clave: "ancla", tipo: "ancla", nombre: "Unir decisión", tecla: "1", icono: '<path class="d" d="M2 17L26 7"/><circle class="l" cx="28" cy="6" r="3.5"/>', pista: "De una decisión a lo que justifica" }],
  relPorDefecto: () => "ancla",
  sirve: (e, a, b) => !relacionPosible(e.type, a, b).error,
  medir: medirPieza,
  trazar: () => { for (const e of S.edges) e.pts = rectaEntre(getNode(e.from.id), getNode(e.to.id)); },
  dibujarNodo: (g, n) => { dibujarPieza(g, n); for (const m of marcasDe(n)) numero(g, m.x, m.y, m.d); },
  extra: (o) => o.type === "decision" ? numeroDe(o) : o.from ? "" : marcasDe(o).map(m => [numeroDe(m.d), m.x, m.y]).join(),
  rayada: () => true, puntas: () => [null, null], rotulos: () => [],
  // el nombre de un informe va arriba de la hoja, y el número de una decisión, sobre el borde de lo que señala
  extender: (suma) => {
    for (const n of S.nodes) if (n.type === "hoja" && n.clase === "informe") { const R = rectOf(n); suma({ l: R.l, r: R.l + anchoTexto(n.label, 12.5, "b"), t: R.t - 18, b: R.t }); }
    for (const e of S.edges) if (e.pts) for (const p of e.pts) suma({ l: p.x - 12, r: p.x + 12, t: p.y - 12, b: p.y + 12 });
  },
  alEstirar: (n, d) => {                           // lo que tiene alto propio se estira sólo a lo ancho
    if (n.type === "nota" || !tipoUML(n).calcula.includes("h")) return;
    const o = d.orig, izq = d.dir.includes("w");
    medirPieza(n); n.y = o.y - o.h / 2 + n.h / 2;
    n.x = izq ? o.x + o.w / 2 - n.w / 2 : o.x - o.w / 2 + n.w / 2;
  },
  alDobleClic: (t) => {
    const g = cerca(t, "[data-id]"), n = g && getNode(g.getAttribute("data-id"));
    if (!n || !EDITA_EN_PANEL.includes(n.type) && !n.label.includes("\n") && n.type !== "raya") return false;
    S.sel = [n.id]; S.selEdges = []; render();
    enfocarEnPanel(n.type === "opciones" ? "#f-items" : "#f-label");
    return true;
  },
  dondeNombre: (n) => {
    const R = rectOf(n);
    return n.type === "hoja" ? { x: n.clase === "informe" ? R.l + 90 : n.x, y: n.clase === "informe" ? R.t - 10 : R.t + 13 } : n.type === "grupo" ? { x: R.l + Math.min(n.w / 2, 90), y: R.t + 14 }
      : n.type === "campo" || n.type === "detalle" ? { x: n.x, y: R.t + 10 } : { x: n.x, y: n.y };
  },
  revisar: (nodes, edges) => revisarPantallas(nodes, edges, contenedorDe),
  panel: panelPantallas,
  panelVacio: () => [{ titulo: "Por dónde empezar", campos: [], pista: "Dibujá una <b>hoja</b> y elegí en el panel si es un informe o una pantalla.<br><br><b>Informe:</b> los textos fijos, una cubeta por cada dato que cambia y la línea de detalle. Al lado, su Warnier-Orr: se comparan solos.<br><br><b>Pantalla:</b> los controles y, al lado, las decisiones con su porqué." }],
  ayuda: [["Warnier-Orr", "Cada nivel lleva más sangría que el de arriba. <code>Línea (n veces)</code> se repite; un renglón con <code>o</code> entre dos datos es una alternativa y con <code>+</code>, los dos en cualquier orden"],
    ["Columnas", "En la línea de detalle y en la tabla se separan con <code>|</code>"], ["Opciones", "La que empieza con <code>*</code> es la elegida"]],
};
const PISTA_MEDIDA = "En la dimensión, X(30) es un texto de 30 caracteres y 9(4), un número de 4 cifras.";
function panelPantallas(o) {
  if (o.from) return [{ titulo: "Decisión unida", campos: [], pista: "El número marca en el dibujo qué justifica." }];
  const area = (et, filas, clase) => ({ de: o, k: "label", et, tipo: "area", filas, clase }), campo = (k, et, tipo, mas) => Object.assign({ de: o, k, et, tipo }, mas), nombre = (et) => campo("label", et, "texto");
  switch (o.type) {
    case "hoja": return [{ titulo: "Hoja o pantalla", campos: [nombre("Nombre"), campo("clase", "Es", "opcion", { tabla: { informe: "Un informe", pantalla: "Una pantalla", celular: "Una pantalla de celular" },
      poner: (v) => { const [w, h] = TAM_HOJA[o.clase]; if (o.w === w && o.h === h) { const R = rectOf(o); [o.w, o.h] = TAM_HOJA[v]; o.x = R.l + o.w / 2; o.y = R.t + o.h / 2; } o.clase = v; } })].concat(o.clase !== "informe" ? [] : [campo("papel", "Papel", "opcion", { tabla: Object.assign({ "": "Sin indicar" }, Object.fromEntries(CLAVES_PAPEL.map(p => [p, tituloPapel(p)]))), poner: (v) => ponerPapelInforme(o, v) })]),
      pista: o.clase === "informe" ? "Un informe lleva título, número de página, fecha de emisión y, si hay cortes, un subtotal en cada uno." : "Un título que diga para qué es, un solo botón principal y una forma de volver." }];
    case "texto": return [{ titulo: "Texto", campos: [area("Lo que dice", Math.max(2, o.label.split("\n").length)), campo("tam", "Tamaño", "opcion", { tabla: { 11: "Chico", 13: "Normal", 16: "Grande", 20: "Título" } }),
      campo("lado", "Crece desde", "opcion", { tabla: { izquierda: "La izquierda", centro: "El centro", derecha: "La derecha" } }), campo("negrita", "Negrita", "casilla"), campo("enlace", "Es un enlace", "casilla")] }];
    case "raya": return [{ titulo: "Línea", campos: [campo("trazo", "Trazo", "opcion", { tabla: { simple: "Simple", gruesa: "Gruesa", punteada: "Cortada" } })] }];
    case "dato": return [{ titulo: "Dato", campos: [nombre("Qué dato es"), campo("partes", "Forma", "opcion", { tabla: { una: "Una cubeta", fecha: "Fecha: día/mes/año", pagina: "Página/total" } }), campo("ver", o.partes === "una" ? "Mostrar el nombre" : "Mostrar qué va en cada una", "casilla")].concat(o.partes === "fecha" ? [] : [campo("medida", "Dimensión", "texto", { pista: "X(30) o 9(4)" })]),
      pista: (o.partes === "pagina" ? "Son dos datos: separá los nombres con «/», como «Número de página / Total de páginas»." : "El nombre es el que tiene que figurar en el Warnier-Orr.") + (o.partes === "fecha" ? "" : " " + PISTA_MEDIDA) }];
    case "detalle": return [{ titulo: "Línea de detalle", campos: [area("Columnas, separadas con |. Abajo, sus dimensiones", 3, "fija"), campo("titulos", "Mostrar los títulos", "casilla")], pista: "Cada columna es un dato que se repite por renglón. El segundo renglón es optativo: <code>9(6) | X(30)</code>. " + PISTA_MEDIDA }];
    case "warnier": return [{ titulo: "Warnier-Orr", campos: [area("Un renglón por elemento, con sangría", Math.min(30, Math.max(12, o.label.split("\n").length + 1)), "fija")],
      pista: "Más sangría es «adentro de». Al final va cuántas veces: <b>(p veces)</b>; sin nada es una. Un renglón con <b>o</b> separa dos alternativas. Lleva sólo lo que cambia, no los textos fijos." }];
    case "campo": return [{ titulo: "Campo", campos: [nombre("Etiqueta"), campo("clase", "Es", "opcion", { tabla: { texto: "Un texto", lista: "Una lista desplegable", fecha: "Una fecha", largo: "Un texto largo" } }), campo("valor", "Valor", "texto", { pista: "ejemplo" }), campo("ayuda", "Ayuda o error", "texto"), campo("obligatorio", "Obligatorio (*)", "casilla")],
      pista: "Una entre muchas: lista. Pocas opciones: mejor «Opciones», que se ven todas." }];
    case "opciones": return [{ titulo: "Opciones", campos: [nombre("Etiqueta"), { de: o, k: "items", et: "Una por renglón, con * la elegida", tipo: "area", filas: Math.max(4, o.items.split("\n").length + 1) }, campo("varias", "Se pueden elegir varias", "casilla"), campo("fila", "Una al lado de la otra", "casilla"), campo("obligatorio", "Obligatorio (*)", "casilla")] }];
    case "boton": return [{ titulo: "Botón", campos: [nombre("Qué hace"), campo("principal", "Es el principal", "casilla")], pista: "Un verbo y lo que hace: «Confirmar el turno», no «Aceptar»." }];
    case "tabla": return [{ titulo: "Tabla", campos: [area("Un renglón por fila; las columnas, con |", Math.max(5, o.label.split("\n").length + 1), "fija")], pista: "La primera fila son los títulos. Una celda con ( ) o (x) es una opción; con [ ] o [x], una casilla." }];
    case "imagen": return [{ titulo: "Imagen o logo", campos: [nombre("Qué muestra")] }];
    case "grupo": return [{ titulo: "Sección", campos: [nombre("Título")], pista: "Lo que tiene adentro se mueve con ella." }];
    default: return [{ titulo: `Decisión ${numeroDe(o)}`, campos: [area("Qué decidiste y por qué", 5)], pista: "Con «Unir decisión» se marca en el dibujo lo que justifica." }];
  }
}
