/* ======================= dibujo ======================= */
const gAtras = $("#gAtras"), gEdges = $("#gEdges"), gNodes = $("#gNodes"), gOv = $("#gOverlay");
/* La caja de un renglón escrito, para que lo exportado no lo corte */
function cajaRotulo(r) {
  const w = anchoTexto(r.t, r.tam || 12, r.estilo), x = r.ancla === "start" ? r.x : r.ancla === "end" ? r.x - w : r.x - w / 2;
  return { l: x - 2, r: x + w + 2, t: r.y - 9, b: r.y + 9 };
}
/* Todo lo dibujado, sin el marco */
function bboxContenido() {
  const b = { l: 1e9, t: 1e9, r: -1e9, b: -1e9 };
  const suma = (R) => { b.l = Math.min(b.l, R.l); b.t = Math.min(b.t, R.t); b.r = Math.max(b.r, R.r); b.b = Math.max(b.b, R.b); };
  for (const n of S.nodes) suma(rectOf(n));
  for (const e of S.edges) if (e.pts) {
    // un punto con lado (una puerta de secuencia) está justo sobre el marco: ni él ni su rótulo lo corren
    const p = e.pts.find(q => q.lado), x = p && p.x - p.lado * MARGEN_MARCO;
    for (const q of e.pts) suma(q === p ? { l: x, r: x, t: q.y - 9, b: q.y + 9 } : { l: q.x - 9, r: q.x + 9, t: q.y - 9, b: q.y + 9 });
    for (const r of UML.rotulos(e)) { const c = cajaRotulo(r); suma(p ? { l: x, r: x, t: c.t, b: c.b } : c); }
  }
  if (UML.extender) UML.extender(suma);
  return b;
}
/* @pisa bboxAll */
function bboxAll() {
  if (!S.nodes.length) return { l: 0, t: 0, r: 400, b: 300 };
  const b = bboxContenido();
  return S.marco.ver ? cajaMarco(b) : b;
}
/* La firma dice todo lo que cambia cómo se ve un elemento: si es la misma, se reusa su dibujo */
const elegido = (o) => (o.from ? S.selEdges : S.sel).includes(o.id);
function pintarElemento(capa, o, atributo, dibujar, extra) {
  dibujarReusando(capa, o.id, (elegido(o) ? "s" : "") + JSON.stringify(o) + (extra || ""), (c) => {
    const g = el("g", { class: "uml" + (elegido(o) ? " sel" : ""), [atributo]: o.id, "data-tipo": o.type }, c);
    if (o.color) g.setAttribute("style", estiloColor(o.color));
    dibujar(g, o);
  });
}
/* que: "superpuesto" (sólo la selección y lo que se está tirando), "lienzo" (sin rehacer el panel) o todo */
function render(que) {
  if (que === "superpuesto") return dibujarSuperpuesto();
  medirTodo();
  UML.trazar(que === "lienzo");
  aplicarTema(); moverVista();
  gAtras.textContent = ""; gEdges.textContent = ""; gNodes.textContent = "";
  $("#gridbg").style.display = S.showGrid ? "" : "none";
  if (S.marco.ver && S.nodes.length) dibujarMarcoUML(gAtras, bboxContenido());
  if (UML.antes) UML.antes(gAtras);
  const atras = S.nodes.filter(n => tipoUML(n).atras), extra = UML.extra || (() => "");
  atras.sort((a, b) => (tipoUML(a).orden || 0) - (tipoUML(b).orden || 0) || b.w * b.h - a.w * a.h);     // los de adentro, encima
  for (const n of atras) pintarElemento(gAtras, n, "data-id", UML.dibujarNodo, extra(n));
  for (const e of S.edges) if (e.pts) pintarElemento(gEdges, e, "data-eid", dibujarRelacion, extra(e));
  for (const n of S.nodes) if (!tipoUML(n).atras) pintarElemento(gNodes, n, "data-id", dibujarNodo, extra(n));
  [gAtras, gEdges, gNodes].forEach(cerrarReusando);
  dibujarSuperpuesto();
  $("#st-n").textContent = S.nodes.length; $("#st-e").textContent = S.edges.length;
  $("#st-s").textContent = S.sel.length + S.selEdges.length || "—";
  $("#zoomlab").textContent = Math.round(S.zoom * 100) + "%";
  $("#b-hoja").value = S.hoja ? S.hoja.preset : "";
  if (document.activeElement !== $("#b-nombre")) $("#b-nombre").value = S.nombre || "";
  $("#b-undo").disabled = !undoStack.length; $("#b-redo").disabled = !redoStack.length;
  if (que === "lienzo") return;
  pintarRevision(); renderInspector();
}
function dibujarNodo(g, n) {
  if (n.type === "nota") dibujarNota(g, n.x, n.y, n.w, n.h, n._renglones);
  else UML.dibujarNodo(g, n);
}
/* La línea de una relación, con una más ancha e invisible para agarrarla, y sus rótulos */
function dibujarRelacion(g, e) {
  const d = UML.camino ? UML.camino(e) : pathD(e.pts, 0);
  el("path", { class: "u-hit", d }, g);
  el("path", { class: "u-rel" + (UML.rayada(e) ? " u-rayada" : ""), d }, g);
  const p = e.pts, k = p.length - 1, [ini, fin] = UML.puntas(e);
  if (ini) dibujarPunta(g, ini, p[0], p[1]);
  if (fin) dibujarPunta(g, fin, p[k], p[k - 1]);
  if (UML.adornos) UML.adornos(g, e);
  for (const r of UML.rotulos(e)) escribir(g, r.t, r.x, r.y, { tam: r.tam || 12, ancla: r.ancla, estilo: r.estilo, clase: "u-rotulo" });
}
/* ---------- lo que va por encima y no se exporta ---------- */
function dibujarSuperpuesto() {
  gOv.textContent = "";
  renderHoja();
  for (const id of S.sel) {
    const n = getNode(id); if (!n) continue;
    const R = rectOf(n), T = tipoUML(n);
    el("rect", { class: "sel-box", x: R.l - 5, y: R.t - 5, width: R.w + 10, height: R.h + 10, rx: 5 }, gOv);
    if (S.sel.length > 1 || eligiendoVarios() || drag && drag.kind !== "resize") continue;
    if (T.redim) dibujarTiradores(n, R, !!T.atras, 5);
    if (UML.tirador !== false && !T.sinLinea) {        // de este punto se tira una relación sin elegir herramienta
      const g = el("g", { class: "tira-rel", "data-con": n.id }, gOv), x = R.r + 20, y = T.atras ? R.t + 40 : R.cy;
      el("circle", { cx: x, cy: y, r: 13, fill: "transparent" }, g);
      el("circle", { class: "tira-punto", cx: x, cy: y, r: 7 }, g);
      el("path", { class: "tira-mas", d: `M${x - 3} ${y}H${x + 3}M${x + .5} ${y - 2.8}L${x + 3.3} ${y}L${x + .5} ${y + 2.8}` }, g);
    }
  }
  if (UML.tramos && !drag && !eligiendoVarios()) renderTiradoresTramo();
  if (UML.superpuesto) UML.superpuesto();
  if (!drag) return;
  if (drag.kind === "band") {
    const b = drag.band;
    el("rect", { class: "band", x: Math.min(b.x1, b.x2), y: Math.min(b.y1, b.y2), width: Math.abs(b.x2 - b.x1), height: Math.abs(b.y2 - b.y1) }, gOv);
  }
  if (drag.kind === "nuevo") dibujarRecuadroNuevo(drag);
  if (drag.kind === "conectar") {
    const a = getNode(drag.de), b = drag.a && getNode(drag.a);
    if (a && (!b || b !== a)) { const p = rectaEntre(a, b || { type: "punto", x: drag.cur.x, y: drag.cur.y, w: 0, h: 0 }); el("path", { class: "ghostline", d: pathD(p, 0) }, gOv); }
    if (b) { const R = rectOf(b); el("rect", { class: "destino", x: R.l - 5, y: R.t - 5, width: R.w + 10, height: R.h + 10, rx: 5 }, gOv); }
  }
}
