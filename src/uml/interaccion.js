/* ======================= interacción ======================= */
const cerca = (t, sel) => t && t.closest ? t.closest(sel) : null;
/* El elemento en ese punto de la hoja: primero los que están adelante y, si no, el contenedor más chico */
function nodoEn(w) {
  if (UML.nodoEn) return UML.nodoEn(w);
  const dentro = (n) => { const R = rectOf(n); return w.x >= R.l - 4 && w.x <= R.r + 4 && w.y >= R.t - 4 && w.y <= R.b + 4; };
  const c = S.nodes.filter(dentro), adelante = c.filter(n => !tipoUML(n).atras);
  const n = adelante.length ? adelante[adelante.length - 1] : c.sort((a, b) => a.w * a.h - b.w * b.h)[0];
  return n ? n.id : null;
}
function crearRelacion(de, a, clave) {
  const m = itemRel(clave);
  let A = getNode(de), B = getNode(a);
  if (!A || !B) return null;
  const p = relacionPosible(m.tipo, A, B, m.mas && m.mas.agr);
  if (p.error) { toast(p.error); return null; }
  if (p.invertir) [A, B] = [B, A];
  if (["include", "extend", "generalizacion", "realizacion", "ancla"].includes(p.tipo) && S.edges.some(e => e.type === p.tipo && e.from.id === A.id && e.to.id === B.id)) { toast("Esa relación ya está"); return null; }
  const e = completarRelacion(Object.assign({ id: uid("e"), type: p.tipo, from: { id: A.id }, to: { id: B.id } }, p.tipo === m.tipo && !p.sinAgr ? m.mas : {}));
  S.edges.push(e); S.sel = []; S.selEdges = [e.id];
  if (p.aviso) toast(p.aviso);
  commit();
  return e;
}
/* Lo que se mueve junto: lo elegido, y lo que está adentro de un sistema, un paquete o un fragmento elegido */
HERRAMIENTA.juntos = (elegidos) => {
  const ids = new Set(elegidos);
  for (const i of elegidos) { const n = getNode(i); if (n) (UML.lleva ? UML.lleva(n) : esContenedor(n) ? contenidos(n) : []).forEach(m => ids.add(m.id)); }
  return [...ids];
};
HERRAMIENTA.bordesExactos = true;                  // comun/cajas.js: al alinear, lo exacto es el borde
if (UML.alCorrer) HERRAMIENTA.alCorrer = UML.alCorrer;
/* solo: sin lo de adentro (con Alt), para acomodar un recuadro sobre lo que ya está dibujado */
function empezarMover(w, id, solo) {
  const ids = new Set(solo ? S.sel : HERRAMIENTA.juntos(S.sel)), orden = [id].concat([...ids].filter(i => i !== id));
  drag = { kind: "move", w0: w, moved: false, orig: orden.map(getNode).filter(Boolean).map(n => ({ id: n.id, x: n.x, y: n.y })) };
  if (UML.tramos) drag.manuales = manualesEntre(ids);
  if (UML.alEmpezarMover && !solo) UML.alEmpezarMover(drag);
}
const limpiarCursorResize = () => svg.classList.remove(...["nw", "ne", "se", "sw", "n", "s", "e", "w"].map(d => "resizing-" + d));
function cancelarArrastrePropio(d) {
  if (!d) return;
  if (d.kind === "resize") Object.assign(getNode(d.id) || {}, d.orig);
  if (UML.tramos) cancelarTramo(d);
  if (UML.alCancelar) UML.alCancelar(d);
  limpiarCursorResize();
}
const esFondo = (t) => !cerca(t, "[data-id],[data-eid],[data-con],[data-propio],.m-handle-wrap,.m-grip-wrap,.seg-handle-wrap");
const empezarPan = (ev) => { drag = { kind: "pan", sx: ev.clientX, sy: ev.clientY, px: S.pan.x, py: S.pan.y }; svg.classList.add("panning"); };
/* Con «Elegir varios»: tocar suma o saca, y arrastrar uno de los elegidos los mueve a todos (por eso se
   saca recién al soltar, si no se movió). En el fondo se encierra, también con el dedo. */
function apretarEligiendo(w, t) {
  const g = cerca(t, "[data-id],[data-eid]"), id = g && g.getAttribute("data-id"), eid = g && !id && g.getAttribute("data-eid");
  if (eid) S.selEdges = S.selEdges.includes(eid) ? S.selEdges.filter(x => x !== eid) : S.selEdges.concat(eid);
  else if (id) {
    const estaba = S.sel.includes(id);
    if (!estaba) S.sel = S.sel.concat(id);
    empezarMover(w, id);
    if (estaba) drag.sacar = id;
  } else drag = { kind: "band", band: { x1: w.x, y1: w.y, x2: w.x, y2: w.y }, add: true };
  render();
}
svg.addEventListener("pointercancel", ev => { soltarDedo(ev); cancelarDrag(); render(); });
svg.addEventListener("pointerdown", ev => {
  capturarPuntero(ev);
  const w = toWorld(ev), t = ev.target;
  if (ev.pointerType === "touch") {
    dedos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (dedos.size === 2) return arrancarPellizco();
    if (dedos.size > 2) return;
  }
  if (ev.button === 1 || spaceDown || (ev.button === 0 && (ev.ctrlKey || ev.metaKey))) return empezarPan(ev);
  if (ev.button !== 0) return;
  if (eligiendoVarios()) return apretarEligiendo(w, t);
  if (herr && herr.nuevo) {
    const p = { x: snapV(w.x), y: snapV(w.y) }, T = UML.tipos[herr.nuevo];
    drag = T.recuadro ? { kind: "nuevo", start: p, cur: p, moved: false } : { kind: "colocar" };
    return;
  }
  const hw = cerca(t, ".m-handle-wrap"), hn = hw && getNode(hw.getAttribute("data-nid"));
  if (hn) {
    const dir = hw.getAttribute("data-handle");
    drag = { kind: "resize", id: hn.id, dir, orig: clonar(hn), moved: false };
    svg.classList.add("resizing-" + dir); return;
  }
  const gp = cerca(t, ".m-grip-wrap");
  if (gp && getNode(gp.getAttribute("data-nid"))) return empezarMover(w, gp.getAttribute("data-nid"), ev.altKey);
  if (UML.alApretar && UML.alApretar(w, t, ev)) { render(); return; }
  const con = cerca(t, "[data-con]"), de = con ? con.getAttribute("data-con") : herr && herr.rel && UML.menu.length ? nodoEn(w) : null;
  if (de) {
    if (origen) { const o = origen; origen = null; crearRelacion(o, de, herr.rel); pintarPista(); render(); return; }
    drag = { kind: "conectar", de, clave: herr && herr.rel || UML.relPorDefecto(getNode(de)), a: null, cur: w, p0: { x: ev.clientX, y: ev.clientY }, moved: false };
    return;
  }
  if (ev.pointerType === "touch" && esFondo(t)) { S.sel = []; S.selEdges = []; empezarPan(ev); render(); return; }
  const sh = cerca(t, ".seg-handle-wrap");
  if (sh && empezarTramo(sh.getAttribute("data-seg-id"), +sh.getAttribute("data-seg"), w)) return;
  const eg = cerca(t, "[data-eid]");
  if (eg) {
    const id = eg.getAttribute("data-eid");
    if (ev.shiftKey) S.selEdges = S.selEdges.includes(id) ? S.selEdges.filter(x => x !== id) : S.selEdges.concat(id);
    else { S.selEdges = [id]; S.sel = []; if (UML.tramos && HERRAMIENTA.direcciones(getEdge(id))) empezarTramo(id, tramoCercano(getEdge(id), w), w); }
    render(); return;
  }
  const ng = cerca(t, "[data-id]"), nid = ng && ng.getAttribute("data-id");
  if (nid) {
    if (ev.shiftKey) S.sel = S.sel.includes(nid) ? S.sel.filter(x => x !== nid) : S.sel.concat(nid);
    else if (!S.sel.includes(nid)) { S.sel = [nid]; S.selEdges = []; }
    if (S.sel.includes(nid)) empezarMover(w, nid, ev.altKey);
    render(); return;
  }
  if (!ev.shiftKey) { S.sel = []; S.selEdges = []; }
  drag = { kind: "band", band: { x1: w.x, y1: w.y, x2: w.x, y2: w.y }, add: ev.shiftKey };
  render();
});
svg.addEventListener("pointermove", ev => {
  if (ev.pointerType === "touch") {
    if (dedos.has(ev.pointerId)) dedos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (pellizco) return moverPellizco();
    if (gestoZoom) return;
  }
  if (!drag) return;
  const w = toWorld(ev);
  if (drag.kind === "pan") { S.pan.x = drag.px + ev.clientX - drag.sx; S.pan.y = drag.py + ev.clientY - drag.sy; return moverVista(); }
  if (drag.kind === "band") { drag.band.x2 = w.x; drag.band.y2 = w.y; return render("superpuesto"); }
  if (drag.kind === "nuevo") { if (moverRecuadroNuevo(drag, w)) render("superpuesto"); return; }
  if (drag.kind === "tramo") return moverTramo(drag, w);
  if (drag.kind === "conectar") {
    if (Math.hypot(ev.clientX - drag.p0.x, ev.clientY - drag.p0.y) > 5) drag.moved = true;
    drag.cur = w; drag.a = nodoEn(w);
    return render("superpuesto");
  }
  if (drag.kind === "move") {
    const o0 = drag.orig[0], fijo = UML.alMoverNodo, dx0 = w.x - drag.w0.x, dy0 = w.y - drag.w0.y;
    if (!drag.moved && Math.hypot(dx0, dy0) * S.zoom < 3) return;            // un clic no mueve nada
    const dx = snapV(o0.x + dx0) - o0.x, dy = Math.max(drag.dyMin === undefined ? -1e9 : drag.dyMin, snapV(o0.y + dy0) - o0.y);
    if (drag.dx === dx && drag.dy === dy) return;
    drag.moved = true; drag.dx = dx; drag.dy = dy;
    for (const o of drag.orig) { const n = getNode(o.id); if (n) { n.x = o.x + dx; n.y = o.y + dy; if (fijo) fijo(n, o); } }
    if (drag.manuales) correrManuales(drag.manuales, dx, dy);
    if (drag.alCorrer) drag.alCorrer(dy);
    return render("lienzo");
  }
  if (drag.kind === "resize") {
    const n = getNode(drag.id); if (!n) return;
    const antes = [n.x, n.y, n.w, n.h].join();
    estirarMarco(n, drag.orig, drag.dir, w);
    if (n.type === "nota") { n.w = Math.max(60, n.w); n.alto = n.h; medirNota(n); n.y = drag.dir.includes("n") ? drag.orig.y + drag.orig.h / 2 - n.h / 2 : drag.orig.y - drag.orig.h / 2 + n.h / 2; }
    if (UML.alEstirar) UML.alEstirar(n, drag);
    if ([n.x, n.y, n.w, n.h].join() !== antes) { drag.moved = true; render("lienzo"); }
    return;
  }
  if (UML.alMover) UML.alMover(drag, w, ev);
});
function ponerNuevo(tipo, x, y, mas) {
  const n = nuevoNodo(tipo, x, y, mas);
  S.nodes.push(n); S.sel = [n.id]; S.selEdges = [];
  setHerr(null); if (UML.alPoner) UML.alPoner(n);
  commit();
}
svg.addEventListener("pointerup", ev => {
  if (soltarDedo(ev)) { render(); return; }
  if (!drag) return;
  const w = toWorld(ev), d = drag;
  drag = null;
  svg.classList.remove("panning"); limpiarCursorResize();
  if (UML.tramos) soltarCursorTramo();
  if (["resize", "tramo", "move"].includes(d.kind)) { if (d.moved) { if (UML.alSoltarNodo) UML.alSoltarNodo(d); commit(); } else if (d.sacar) S.sel = S.sel.filter(x => x !== d.sacar); }
  else if (d.kind === "colocar") ponerNuevo(herr.nuevo, snapV(w.x), snapV(w.y));
  else if (d.kind === "nuevo") { const c = recuadroArrastrado(d); ponerNuevo(herr.nuevo, c ? c.x : snapV(w.x), c ? c.y : snapV(w.y), c ? { w: Math.max(80, c.w), h: Math.max(60, c.h) } : {}); }
  else if (d.kind === "conectar") {
    if (d.a && (d.a !== d.de || d.moved)) crearRelacion(d.de, d.a, d.clave);
    else if (!d.moved && herr && herr.rel) { origen = d.de; pintarPista("Ahora hacé clic en el otro extremo · Esc cancela"); }
    else if (d.moved) toast("Soltá la línea sobre otro elemento");
  } else if (d.kind === "band") {
    const b = d.band, R = { l: Math.min(b.x1, b.x2), r: Math.max(b.x1, b.x2), t: Math.min(b.y1, b.y2), b: Math.max(b.y1, b.y2) };
    if (R.r - R.l > 2 || R.b - R.t > 2) {
      const dentro = S.nodes.filter(n => { const q = rectOf(n); return q.l >= R.l && q.r <= R.r && q.t >= R.t && q.b <= R.b; }).map(n => n.id);
      const lineas = S.edges.filter(e => e.pts && segsOf(e.pts).some(s => tocaCaja(s, R))).map(e => e.id);
      S.sel = d.add ? [...new Set(S.sel.concat(dentro))] : dentro; S.selEdges = d.add ? [...new Set(S.selEdges.concat(lineas))] : lineas;
    }
  } else if (UML.alSoltar) UML.alSoltar(d, w, ev);
  render();
});
/* ¿Ese tramo, que puede ir en diagonal, pasa por la caja? (recorte de Liang y Barsky) */
function tocaCaja([a, b], R) {
  let t0 = 0, t1 = 1;
  const dx = b.x - a.x, dy = b.y - a.y;
  for (const [p, q] of [[-dx, a.x - R.l], [dx, R.r - a.x], [-dy, a.y - R.t], [dy, R.b - a.y]]) {
    if (!p) { if (q < 0) return false; continue; }
    if (p < 0) t0 = Math.max(t0, q / p); else t1 = Math.min(t1, q / p);
    if (t0 > t1) return false;
  }
  return true;
}
/* ---- doble clic: el nombre (o el renglón que se tocó), sobre la hoja ---- */
/* La relación que está ahí, también si lo que se tocó es el tirador de uno de sus tramos */
function relacionEn(t) {
  const g = cerca(t, "[data-eid],[data-seg-id]");
  return g && getEdge(g.getAttribute("data-eid") || g.getAttribute("data-seg-id"));
}
svg.addEventListener("dblclick", ev => {
  const e = relacionEn(ev.target), ng = cerca(ev.target, "[data-id]"), w = toWorld(ev);
  if (UML.alDobleClic && UML.alDobleClic(ev.target, w)) return;
  if (e) {
    if (!UML.relaciones[e.type].conNombre) return;
    const p = mitadDe(e.pts); S.selEdges = [e.id]; S.sel = []; render();
    return editarEnLaHoja(p.x, p.y, e.label, 170, v => e.label = v);
  }
  const n = ng && getNode(ng.getAttribute("data-id"));
  if (!n) return;
  S.sel = [n.id]; S.selEdges = []; render();
  if (n.type === "nota") { const a = enfocarEnPanel("#f-label"); if (a) a.select(); return; }     // varios renglones: en el panel
  const p = UML.dondeNombre(n);
  editarEnLaHoja(p.x, p.y, n.label, Math.max(130, n.w * S.zoom), v => n.label = v);
});
detectarDobleClic(enLaHoja, dobleClicSintetico);
