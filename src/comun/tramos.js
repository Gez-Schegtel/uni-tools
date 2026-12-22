/* ======================= correr a mano los tramos de una conexión =======================
   Una conexión en ángulo recto seleccionada muestra un tirador en el medio de cada tramo, y
   tirando de él (o de la línea misma) se corre a un costado. Lo usan bloques, el simulador y
   los diagramas UML; cómo se guarda y se vuelve a armar la ruta está en comun/ortogonal.js.
   HERRAMIENTA.direcciones(c) dice hacia dónde salen los dos extremos: { dA, dB }. */
const buscarConexion = (id) => conexionesDe().find(c => c.id === id);
// un tirador en el medio de cada tramo de las conexiones seleccionadas
function renderTiradoresTramo() {
  for (const id of seleccionDeConexiones()) {
    const c = buscarConexion(id);
    if (!c || !c.pts || !HERRAMIENTA.direcciones(c)) continue;
    const { dA } = HERRAMIENTA.direcciones(c);
    for (let i = 0; i < c.pts.length - 1; i++) {
      const a = c.pts[i], b = c.pts[i + 1];
      if (Math.hypot(b.x - a.x, b.y - a.y) < 18) continue;   // muy cortito: sigue pudiéndose arrastrar la línea
      const h = tramoHoriz(dA, i), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const g = el("g", { class: "seg-handle-wrap " + (h ? "h" : "v"),
        "data-seg-id": c.id, "data-seg": i }, gOv);
      el("rect", { x: mx - 11, y: my - 11, width: 22, height: 22, fill: "transparent" }, g);
      el("rect", { class: "seg-handle", x: mx - (h ? 8 : 3.5), y: my - (h ? 3.5 : 8),
        width: h ? 16 : 7, height: h ? 7 : 16, rx: 3 }, g);
    }
  }
}
/* El tramo de la conexión que está bajo el puntero, o -1 */
function tramoCercano(c, w) {
  if (!c || !c.pts || !HERRAMIENTA.direcciones(c)) return -1;
  let mejor = -1, md = 7 / S.zoom;
  for (let i = 0; i < c.pts.length - 1; i++) {
    const a = c.pts[i], b = c.pts[i + 1];
    const dx = Math.max(Math.min(a.x, b.x) - w.x, 0, w.x - Math.max(a.x, b.x));
    const dy = Math.max(Math.min(a.y, b.y) - w.y, 0, w.y - Math.max(a.y, b.y));
    const dist = Math.hypot(dx, dy);
    if (dist < md) { md = dist; mejor = i; }
  }
  return mejor;
}
/* Cualquier tramo se corre a lo ancho. Uno del medio sólo cambia su línea; uno pegado a un
   puerto no se puede despegar, así que al correrlo la conexión sale una punta recta del puerto,
   dobla y recién ahí sigue por la línea nueva. */
function empezarTramo(id, i, w) {
  const e = buscarConexion(id);
  if (!e || !e.pts || !(i >= 0) || i > e.pts.length - 2) return false;
  const { dA, dB } = HERRAMIENTA.direcciones(e);
  const pts = e.pts, n = pts.length - 1;              // n tramos
  const h = tramoHoriz(dA, i);
  const coord = (j) => tramoHoriz(dA, j) ? pts[j].y : pts[j].x;   // la línea del tramo j, tal como se ve
  const medio = [];
  for (let j = 1; j <= n - 2; j++) medio.push(coord(j));
  // la punta que sale de un puerto: una línea perpendicular un poco más allá del puerto
  const punta = (P, d) => d.x ? P.x + d.x * TRAMO_PUNTA : P.y + d.y * TRAMO_PUNTA;
  const A = pts[0], B = pts[pts.length - 1];
  let c = medio, idx = i - 1;
  if (i === 0) {                                       // pegado al puerto de salida
    c = [punta(A, dA), coord(0)].concat(medio);
    if (n === 1) c.push(punta(B, dB));                 // una recta: también hay que despegarse del destino
    idx = 1;
  } else if (i === n - 1) {                            // pegado al puerto de llegada
    c = medio.concat([coord(n - 1), punta(B, dB)]);
    idx = medio.length;
  }
  drag = { kind: "tramo", id, h, c, idx, orig: e.manual ? clonar(e.manual) : null,
    c0: c[idx], p0: h ? w.y : w.x, moved: false };
  svg.classList.add(h ? "moviendo-tramo-h" : "moviendo-tramo-v");
  return true;
}
function moverTramo(d, w) {
  const e = buscarConexion(d.id);
  if (!e || !e.pts) return;
  const p = d.h ? w.y : w.x;
  if (!d.moved && Math.abs(p - d.p0) * S.zoom < 3) return;   // un clic no mueve nada
  const { dA, dB } = HERRAMIENTA.direcciones(e);
  const A = e.pts[0], B = e.pts[e.pts.length - 1];
  const v = acotarLinea(snapV(d.c0 + (p - d.p0)), d.idx, d.c.length, A, B, dA, dB);
  if (!d.moved && v === d.c0) return;                 // todavía no se movió de verdad
  if (d.moved && e.manual && e.manual.c[d.idx] === v) return;
  d.moved = true;
  e.manual = { c: d.c.slice() };
  e.manual.c[d.idx] = v;
  render("lienzo");
}
/* Un segundo dedo, Esc o un puntero cancelado: la conexión vuelve a como estaba */
function cancelarTramo(d) {
  soltarCursorTramo();
  const e = d && d.kind === "tramo" && buscarConexion(d.id);
  if (!e) return;
  if (d.orig) e.manual = d.orig; else delete e.manual;
}
const soltarCursorTramo = () => svg.classList.remove("moviendo-tramo-h", "moviendo-tramo-v");
/* Al mover un grupo entero, las rutas a mano que quedan adentro se mueven con él (si no, la línea
   se queda donde estaba y la conexión sale deformada). manualesEntre(ids) saca la foto al empezar. */
const manualesEntre = (ids) => conexionesDe()
  .filter(c => c.manual && HERRAMIENTA.extremos(c).every(id => ids.has(id)))
  .map(c => ({ id: c.id, c: c.manual.c.slice() }));
function correrManuales(fotos, dx, dy) {
  for (const o of fotos || []) {
    const c = buscarConexion(o.id);
    if (c && HERRAMIENTA.direcciones(c)) c.manual = { c: correrLineas(o.c, dx, dy, HERRAMIENTA.direcciones(c).dA) };
  }
}
