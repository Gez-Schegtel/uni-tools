/* ======================= mensajes con el mouse =======================
   Tirar un mensaje de una línea a otra, subirlo y bajarlo, cambiarle un extremo y correr el
   separador de un fragmento. Lo demás (elegir, mover, estirar) es de uml/interaccion.js. */
/* La línea de vida más cercana a ese punto (la cabeza entera, o hasta 28 a los costados) */
function lineaEn(w) {
  let r = null, md = 28;
  for (const n of S.nodes) if (esLinea(n)) {
    const R = rectOf(n);
    if (w.x >= R.l && w.x <= R.r && w.y >= R.t && w.y <= R.b) return n;
    const d = Math.abs(w.x - n.x);
    if (d < md) { md = d; r = n; }
  }
  return r;
}
/* Para unir una nota: lo que está en ese punto, primero lo más chico */
function nodoParaNota(w) {
  const c = S.nodes.filter(n => { const R = rectOf(n); return w.x >= R.l - 4 && w.x <= R.r + 4 && w.y >= R.t - 4 && w.y <= R.b + 4; }).sort((a, b) => a.w * a.h - b.w * b.h);
  if (c.length && c[0].type !== "frag") return c[0].id;
  const l = S.nodes.find(n => esLinea(n) && Math.abs(w.x - n.x) < 12 && w.y > n.y && w.y < hastaDe(n) + 6);
  return l ? l.id : c.length ? c[0].id : null;
}
function pegarInvariante(n) {
  const l = S.nodes.filter(esLinea).sort((a, b) => Math.abs(a.x - n.x) - Math.abs(b.x - n.x))[0];
  if (l) { n.linea = l.id; n.x = l.x; }
}
/* Suelto adentro del marco, un mensaje es encontrado o perdido; en el borde o más allá, entra o sale por
   una puerta. Una respuesta suelta es siempre de una puerta: contesta a quien llamó desde afuera. */
function extremoEn(l, w, tipo) {
  if (l) return { id: l.id };
  const M = S.marco.ver && S.nodes.length && cajaMarco(bboxContenido());
  return tipo === "resp" || (M && (w.x < M.l + 6 || w.x > M.r - 6)) ? { x: snapV(w.x), puerta: true } : { x: snapV(w.x) };
}
const alturaMensaje = (y) => Math.max(PRIMERO, snapV(y));

function apretarEnSecuencia(w, t, ev) {
  if (herr && herr.rel && herr.rel !== "ancla") {
    const l = lineaEn(w), y = alturaMensaje(w.y);
    if (origen) { const o = origen; origen = null; crearMensaje(o.tipo, o.de, extremoEn(l, w, o.tipo), o.y); pintarPista(); return true; }
    drag = { kind: "mensaje-nuevo", tipo: herr.rel, de: extremoEn(l, w, herr.rel), y, cur: w, p0: { x: ev.clientX, y: ev.clientY }, moved: false };
    return true;
  }
  if (herr) return false;
  const q = cerca(t, "[data-propio]"), que = q && q.getAttribute("data-propio");
  if (que === "punta") {
    const e = getEdge(q.getAttribute("data-de")), cual = q.getAttribute("data-cual");
    if (e) { drag = { kind: "punta", id: e.id, cual, orig: Object.assign({}, e[cual]), moved: false }; return true; }
  }
  if (que === "corte") {
    const n = getNode(q.getAttribute("data-de")), i = +q.getAttribute("data-i");
    if (n) { S.sel = [n.id]; S.selEdges = []; drag = { kind: "corte", id: n.id, i, orig: n.cortes.slice(), y0: w.y, moved: false }; return true; }
  }
  const g = cerca(t, "[data-eid]"), e = g && getEdge(g.getAttribute("data-eid"));
  if (!e || e.type === "ancla") return false;
  if (ev.shiftKey) { S.selEdges = S.selEdges.includes(e.id) ? S.selEdges.filter(x => x !== e.id) : S.selEdges.concat(e.id); return true; }
  if (!S.selEdges.includes(e.id)) S.selEdges = [e.id];
  S.sel = [];
  drag = { kind: "mensaje", y0: w.y, de: e.y, dy: 0, orig: S.selEdges.map(getEdge).filter(m => m && m.type !== "ancla").map(m => ({ id: m.id, y: m.y })), moved: false };
  return true;
}
function moverEnSecuencia(d, w, ev) {
  if (d.kind === "mensaje-nuevo") {
    if (Math.hypot(ev.clientX - d.p0.x, ev.clientY - d.p0.y) > 5) d.moved = true;
    d.cur = w;
    return render("superpuesto");
  }
  if (d.kind === "mensaje") {
    if (!d.moved && Math.abs(w.y - d.y0) * S.zoom < 3) return;
    const arriba = Math.min(...d.orig.map(o => o.y)), dy = Math.max(PRIMERO - arriba, snapV(d.de + w.y - d.y0) - d.de);
    if (dy === d.dy) return;
    d.dy = dy; d.moved = true;
    for (const o of d.orig) { const m = getEdge(o.id); if (m) m.y = o.y + dy; }
    return render("lienzo");
  }
  if (d.kind === "punta") {
    const e = getEdge(d.id), l = lineaEn(w), x = extremoEn(l, w, e.type), otra = d.cual === "from" ? "to" : "from", prueba = { [d.cual]: x, [otra]: e[otra] };
    if (mensajePosible(e.type, getNode(prueba.from.id), getNode(prueba.to.id))) return;
    if (JSON.stringify(x) === JSON.stringify(e[d.cual])) return;
    e[d.cual] = x; d.moved = true;
    return render("lienzo");
  }
  if (d.kind === "corte") {
    const n = getNode(d.id), arriba = n.y - n.h / 2, c = snapV(arriba + d.orig[d.i] + w.y - d.y0) - arriba;
    const min = d.i ? d.orig[d.i - 1] + 20 : 40, max = d.i < d.orig.length - 1 ? d.orig[d.i + 1] - 20 : n.h - 20, v = Math.max(min, Math.min(max, c));
    if (v === n.cortes[d.i]) return;
    n.cortes[d.i] = v; d.moved = true;
    render("lienzo");
  }
}
function crearMensaje(tipo, de, a, y) {
  const A = getNode(de.id), B = getNode(a.id), no = mensajePosible(tipo, A, B);
  if (no) { toast(no); return null; }
  if (tipo === "crear" && mensajes().some(m => m.type === "crear" && m.to.id === a.id)) { toast("Esa línea de vida ya se crea en otro mensaje"); return null; }
  const e = completarRelacion({ id: uid("e"), type: tipo, from: de, to: a, y, label: tipo === "sinc" || tipo === "asinc" ? "mensaje()" : "" });
  S.edges.push(e); S.sel = []; S.selEdges = [e.id];
  if (tienePuerta(e)) S.marco.ver = true;          // la puerta está en el marco: sin marco no se entiende
  commit();
  return e;
}
function soltarEnSecuencia(d, w) {
  if (d.kind === "mensaje-nuevo") {
    if (d.moved) return crearMensaje(d.tipo, d.de, extremoEn(lineaEn(w), w, d.tipo), d.y);
    if (!d.de.id) return toast("Empezá sobre una línea de vida");
    origen = d; pintarPista("Ahora hacé clic en la línea que lo recibe · Esc cancela");
  } else if (d.moved) commit();
}
function cancelarEnSecuencia(d) {
  if (d.kind === "mensaje") for (const o of d.orig) { const m = getEdge(o.id); if (m) m.y = o.y; }
  if (d.kind === "punta") { const e = getEdge(d.id); if (e) e[d.cual] = d.orig; }
  if (d.kind === "corte") { const n = getNode(d.id); if (n) n.cortes = d.orig; }
  if (d.msjs) d.alCorrer(0);
}
/* La vista previa del mensaje y, si hay uno solo elegido, los puntos para cambiarle los extremos */
function superpuestoSecuencia() {
  if (drag && drag.kind === "mensaje-nuevo") {
    const a = getNode(drag.de.id), b = lineaEn(drag.cur), y = drag.y, x1 = a ? a.x : drag.de.x, x2 = b ? b.x : drag.cur.x;
    el("path", { class: "ghostline", d: a && a === b ? `M${x1} ${y}h${BUCLE}v${BAJA}h${-BUCLE}` : `M${x1} ${y}H${x2}` }, gOv);
    for (const n of new Set([a, b])) if (n) { const R = rectOf(n); el("rect", { class: "destino", x: R.l - 5, y: R.t - 5, width: R.w + 10, height: R.h + 10, rx: 5 }, gOv); }
    return;
  }
  const e = !S.sel.length && S.selEdges.length === 1 && getEdge(S.selEdges[0]);
  if (!e || eligiendoVarios() || e.type === "ancla" || !e.pts || (drag && drag.kind !== "punta")) return;
  for (const [cual, p] of [["from", e.pts[0]], ["to", e.pts[e.pts.length - 1]]]) {
    const g = el("g", { class: "tira-rel", "data-propio": "punta", "data-de": e.id, "data-cual": cual }, gOv);
    el("circle", { cx: p.x, cy: p.y, r: 12, fill: "transparent" }, g);
    el("circle", { class: "tira-punto", cx: p.x, cy: p.y, r: 5 }, g);
  }
}
/* Doble clic en una guarda la edita ahí mismo; en el encabezado del fragmento, se elige en el panel */
function dobleClicSecuencia(t, w) {
  const g = cerca(t, "[data-id]"), n = g && getNode(g.getAttribute("data-id"));
  if (!n || (n.type !== "frag" && n.type !== "inv")) return false;
  S.sel = [n.id]; S.selEdges = []; render();
  if (n.type === "inv") return editarEnLaHoja(n.x, n.y, n.label, 150, v => n.label = v), true;
  const dy = w.y - (n.y - n.h / 2), i = n.cortes.filter(c => dy >= c - 6).length;
  editarEnLaHoja(n.x - n.w / 2 + 92, alturaGuarda(n, i), n.guardas[i], 170, v => n.guardas[i] = v.replace(/^\s*\[(.*)\]\s*$/, "$1"));
  return true;
}
/* Lo que se pega con líneas de vida va a la derecha de todo: encima no se distinguiría */
function corrimientoSecuencia(cop, desp) {
  const ls = cop.nodes.filter(esLinea);
  if (!desp || !ls.length) return { dx: desp, dy: desp };
  const der = Math.max(...S.nodes.filter(esLinea).map(n => n.x + n.w / 2), -1e9), izq = Math.min(...ls.map(n => n.x - n.w / 2));
  return { dx: der > -1e9 ? Math.max(desp, Math.ceil((der + 40 - izq) / 10) * 10) : desp, dy: 0 };
}
/* Flechas arriba y abajo: mueven los mensajes elegidos */
function teclaSecuencia(k, ev) {
  if ((k !== "arrowup" && k !== "arrowdown") || S.sel.length || !S.selEdges.length) return false;
  ev.preventDefault();
  const d = (ev.shiftKey ? 1 : S.grid) * (k === "arrowup" ? -1 : 1);
  S.selEdges.map(getEdge).forEach(m => { if (m && m.type !== "ancla") m.y = Math.max(PRIMERO, m.y + d); });
  render(); commitPronto();
  return true;
}
function panelSecuencia(o) {
  if (!o.from) {
    if (esLinea(o)) return [{ titulo: UML.tipos[o.type].nombre, campos: [{ de: o, k: "label", et: "Rótulo", tipo: "texto", pista: "nombre : Tipo" }].concat(o.type === "linea" ? [{ de: o, k: "fin", et: "Termina en × (se destruye al final)", tipo: "casilla" }] : []),
      pista: "<code>nombre : Tipo</code>, <code>: Tipo</code> si no tiene nombre, o <code>self</code> (17.3.4). Se mueve sólo a los costados: la altura la da el tiempo." }];
    if (o.type === "nota") return [{ titulo: "Nota", campos: [{ de: o, k: "label", et: "Texto", tipo: "area", filas: 5 }], pista: "Con «Unir nota» se la une a lo que comenta (7.2.4)." }];
    if (o.type === "ref") return [{ titulo: "Uso de interacción", campos: [{ de: o, k: "label", et: "Interacción", tipo: "texto", pista: "Validar(clave)" }], pista: "Cubre las líneas de vida que participan: estiralo de los bordes." }];
    if (o.type === "inv") return [{ titulo: "Invariante de estado", campos: [{ de: o, k: "label", et: "Condición", tipo: "texto", pista: "saldo >= 0" }], pista: "Va entre llaves sobre la línea de vida más cercana (17.2.4)." }];
    const uno = UN_OPERANDO.includes(o.op), param = o.op === "loop" ? { et: "Veces", pista: "mín,máx" } : o.op === "ignore" || o.op === "consider" ? { et: "Mensajes", pista: "m1, m2" } : null;
    const campos = [{ de: o, k: "op", et: "Operador", tipo: "opcion", tabla: Object.fromEntries(Object.entries(OPERADORES).map(([k, t]) => [k, `${k} (${t})`])),
      poner: v => { o.op = v; if (UN_OPERANDO.includes(v)) { o.cortes = []; o.guardas = o.guardas.slice(0, 1); } if (!["loop", "ignore", "consider"].includes(v)) o.param = ""; if (v === "alt" && !o.cortes.length) agregarOperando(o); } }];
    if (param) campos.push(Object.assign({ de: o, k: "param", tipo: "texto" }, param));
    const guardas = o.guardas.map((g, i) => ({ id: "f-guarda-" + i, de: o.guardas, k: i, et: o.guardas.length > 1 ? "Guarda " + (i + 1) : "Guarda", tipo: "texto", pista: i && o.op === "alt" ? "else" : "condición" }));
    const s = [{ titulo: "Fragmento combinado", campos }, { titulo: uno ? "Operando" : "Operandos", campos: guardas, pista: uno ? `«${o.op}» tiene un solo operando (17.12.3).` : "La línea rayada que los separa se corre con el mouse." }];
    if (!uno) { s[1].campos.push({ tipo: "boton", id: "f-operando", et: "Agregar operando", al: () => agregarOperando(o) });
      if (o.cortes.length) s[1].campos.push({ tipo: "boton", id: "f-sin-operando", et: "Quitar el último", al: () => { o.cortes.pop(); o.guardas.pop(); } }); }
    return s;
  }
  const a = getNode(o.from.id), b = getNode(o.to.id), nom = (n, suelto) => n ? `<b>${esc(n.label.trim() || UML.tipos[n.type].nombre)}</b>` : suelto;
  if (o.type === "ancla") return [{ titulo: "Unión de nota", campos: [], pista: `Une ${nom(a)} con ${nom(b)}.` }];
  const tipos = Object.fromEntries(Object.entries(NOMBRE_MENSAJE).filter(([k]) => k !== "ancla" && (k === o.type || !mensajePosible(k, a, b))));
  const suelto = !o.from.id ? o.from : !o.to.id ? o.to : null;
  const s = [{ titulo: "Mensaje", campos: [{ de: o, k: "label", et: "Rótulo", tipo: "texto", pista: o.type === "resp" ? "valor = m(): 3" : "nombre(argumentos)" },
    { de: o, k: "type", et: "Tipo", tipo: "opcion", tabla: tipos, poner: v => { o.type = v; if (v === "asinc") o.activa = !!o.activa; else delete o.activa; if (v === "resp" && suelto) { suelto.puerta = true; S.marco.ver = true; } } }],
    pista: `De ${nom(a, o.from.puerta ? "afuera, por el borde del marco," : "afuera (encontrado)")} a ${nom(b, o.to.puerta ? "afuera, por el borde del marco" : "afuera (perdido)")}.` + (o.type === "resp" ? " El rótulo se puede dejar vacío si es obvio (17.4.4)." : "") }];
  if (o.type === "asinc") s[0].campos.push({ de: o, k: "activa", et: "Inicia una ejecución en quien lo recibe", tipo: "casilla" });
  if (suelto && o.type !== "resp") s[0].campos.push({ id: "f-puerta", de: suelto, k: "puerta", et: (o.from.id ? "Sale" : "Entra") + " por el borde del marco (puerta)", tipo: "casilla",
    poner: v => { if (v) { suelto.puerta = true; S.marco.ver = true; } else delete suelto.puerta; } });
  if (faltaRespuesta(o)) s[0].campos.push({ tipo: "boton", id: "f-responder", et: "Agregar la respuesta", al: () => agregarRespuesta(o) });
  s.push({ titulo: "Espacio", campos: [{ tipo: "boton", id: "f-lugar", et: "Hacer lugar arriba", al: () => correrDesde(o.y, 40) }], pista: "Baja este mensaje y todo lo que sigue." });
  return s;
}
/* Un operando más, abajo del último: el fragmento crece y lo que sigue baja */
function agregarOperando(n) {
  const b = n.y + n.h / 2;
  correrDesde(b, 60);
  n.cortes.push(n.h); n.guardas.push(n.op === "alt" ? "else" : ""); n.h += 60; n.y += 30;
}
