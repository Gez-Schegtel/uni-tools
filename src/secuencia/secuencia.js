/* ======================= los elementos y los mensajes =======================
   Notación de UML 2.5.1: 17.2.4, 17.3.4, 17.4.4, 17.6.4, 17.7.4 y 17.8. El tiempo va para
   abajo: cada mensaje tiene su altura y, y de ahí salen las ejecuciones (reglas.js), hasta dónde
   llega cada línea de vida y a qué altura está la cabeza de una que se crea. */
const BASE = 80;                                   // donde terminan las cabezas de las líneas que están desde el principio
const PRIMERO = BASE + 20;                         // lo más arriba que puede ir un mensaje
const FIGURA = 62, FILA = 16, BUCLE = 34;
const NOMBRE_MENSAJE = { sinc: "Mensaje sincrónico", asinc: "Mensaje asincrónico", resp: "Respuesta", crear: "Creación", destruir: "Destrucción", ancla: "Unión de nota" };
const mensajes = () => S.edges.filter(e => e.type !== "ancla");
let _ejs = [], _fin = BASE + 160, _vidas = new Map(), _excluyen = () => false;

/* Entre dos líneas va un mensaje; las demás uniones son de una nota */
function relacionPosible(tipo, a, b) {
  if (a.type === "nota" || b.type === "nota") return a.type === b.type ? { error: "Una nota se une a un elemento, no a otra nota" } : { tipo: "ancla" };
  return { error: "Esa línea une una nota con un elemento" };
}
/* ¿Se puede dibujar ese mensaje entre esos extremos? (null es un extremo suelto) */
function mensajePosible(tipo, a, b) {
  if ((a && !esLinea(a)) || (b && !esLinea(b)) || (!a && !b)) return "Un mensaje va entre líneas de vida";
  if (tipo === "crear" && a === b) return "Una línea de vida no se crea a sí misma";
  if ((!a || !b) && !["sinc", "asinc", "resp"].includes(tipo)) return "Una creación o una destrucción van de una línea de vida a otra";
  return "";
}

function medirElemento(n) {
  if (esLinea(n)) {
    n._filas = renglones(n.label, 180, 13);
    const ancho = Math.max(...n._filas.map(t => anchoTexto(t, 13))), alto = n._filas.length * FILA;
    n.w = Math.max(n.type === "actor" ? 50 : 90, Math.ceil(ancho / 2 + 12) * 2);
    n.h = n.type === "actor" ? FIGURA + 4 + alto : Math.max(34, alto + 18);
  } else if (n.type === "inv") { n.w = Math.ceil(anchoTexto("{" + n.label.trim() + "}", 12) / 2 + 6) * 2; n.h = 22; }
  else if (n.type === "ref") {                      // crece para abajo hasta que entra el nombre
    n._filas = renglones(n.label, n.w - 24, 13);
    const falta = n._filas.length * FILA + 34 - n.h;
    if (falta > 0) { n.h += falta; n.y += falta / 2; }
  } else if (n.type === "frag") {
    // los separadores, en orden y adentro del fragmento
    n.cortes = n.cortes.sort((a, b) => a - b).map((c, i, l) => Math.max(40 + i * 20, Math.min(n.h - 20 * (l.length - i), c)));
    while (n.guardas.length <= n.cortes.length) n.guardas.push("");
    n.guardas.length = n.cortes.length + 1;
  }
}
/* Lo que se deduce de los mensajes: se rehace antes de dibujar y antes de guardar */
function acomodar() {
  medirTodo();
  const ms = mensajes();
  _excluyen = exclusiones(S.nodes); _ejs = ejecuciones(ms, _excluyen); _vidas = new Map();
  for (const m of ms) m.y = Math.max(PRIMERO, m.y);
  _fin = BASE + 160;
  for (const m of ms) _fin = Math.max(_fin, llegada(m) + 40);
  for (const x of _ejs) _fin = Math.max(_fin, x.y2 + 24);
  for (const n of S.nodes) if (!esLinea(n)) _fin = Math.max(_fin, n.y + n.h / 2 + 24);
  for (const n of S.nodes) {
    if (esLinea(n)) {
      const v = vidaDe(n.id, ms, _excluyen);
      _vidas.set(n.id, v); n.y = v.nace !== null ? v.nace : BASE - n.h / 2;
    } else if (n.type === "inv") { const l = getNode(n.linea); if (l) n.x = l.x; }
  }
  for (const n of S.nodes) if (n.fin && esLinea(n) && _vidas.get(n.id).muere === null) {
    const v = _vidas.get(n.id), y = pieDe(n, ms, _ejs, S.nodes);
    v.muere = y; v.cruces.push(y); _fin = Math.max(_fin, y + 10);
  }
}
/* Desde y hasta dónde va la línea rayada de una línea de vida */
const desdeDe = (n) => n.y + n.h / 2;
const hastaDe = (n) => { const v = _vidas.get(n.id); return v && v.muere !== null ? Math.max(v.muere, desdeDe(n)) : Math.max(_fin, desdeDe(n) + 20); };

/* De qué x sale (o a cuál llega) un mensaje en esa línea: del borde de su ejecución, si tiene */
function bordeEn(n, y, lado) {
  const x = ejecucionEn(_ejs, n.id, y);
  return n.x + (x ? x.nivel * 5 + lado * 5 : 0);
}
const tienePuerta = (e) => !!(e.from.puerta || e.to.puerta);
function trazarMensajes() {
  acomodar();
  const puertas = S.edges.filter(tienePuerta);
  for (const e of puertas) e.pts = null;
  for (const e of S.edges) if (!tienePuerta(e)) trazarMensaje(e);
  if (!puertas.length) return;
  // una puerta es el lugar del marco donde toca el mensaje (17.2.4.6, 17.4.4.3): primero se mide todo lo
  // demás, se hace lugar para los rótulos, y recién ahí se sabe dónde queda el borde
  const b = bboxContenido(), dentro = (e) => getNode(e.from.id || e.to.id), lado = (e) => (e.from.puerta ? e.from.x : e.to.x) < dentro(e).x ? -1 : 1;
  for (const e of puertas) {
    const x = dentro(e).x + lado(e) * (Math.max(40, anchoTexto(e.label.trim(), 12)) + 24 - MARGEN_MARCO);
    b.l = Math.min(b.l, x); b.r = Math.max(b.r, x);
  }
  const M = S.marco.ver ? cajaMarco(b) : { l: b.l - MARGEN_MARCO, r: b.r + MARGEN_MARCO };
  for (const e of puertas) {
    const s = lado(e), p = { x: s < 0 ? M.l : M.r, y: e.y, lado: s }, n = dentro(e), q = { x: bordeEn(n, e.y, s), y: e.y };
    e.pts = e.from.puerta ? [p, q] : [q, p];
  }
}
function trazarMensaje(e) {
  const a = getNode(e.from.id), b = getNode(e.to.id), y = e.y;
  if (e.type === "ancla") { e.pts = trazarAncla(a, b); return; }
  if (a && a === b) {                               // a sí misma: sale, baja y vuelve
    const x1 = bordeEn(a, y, 1), x2 = e.type === "destruir" ? a.x : bordeEn(a, y + BAJA, 1), x = Math.max(x1, x2) + BUCLE;
    e.pts = [{ x: x1, y }, { x, y }, { x, y: y + BAJA }, { x: x2, y: y + BAJA }];
    return;
  }
  const xa = a ? a.x : e.from.x, xb = b ? b.x : e.to.x, s = xb >= xa ? 1 : -1;
  // una creación llega a la cabeza; si se crea en dos operandos, la segunda llega a la línea
  e.pts = [{ x: a ? bordeEn(a, y, s) : xa, y }, { x: !b ? xb : e.type === "crear" && Math.abs(b.y - y) < 1 ? b.x - s * b.w / 2 : e.type === "destruir" ? b.x : bordeEn(b, y, -s), y }];
}
function trazarAncla(a, b) {
  const nota = a.type === "nota" ? a : b, otro = nota === a ? b : a;
  // a una línea de vida se llega a la altura de la nota; a lo demás, al borde
  const p = esLinea(otro) && nota.y > desdeDe(otro) ? { type: "punto", x: otro.x, y: Math.min(nota.y, hastaDe(otro)), w: 0, h: 0 } : otro;
  const r = rectaEntre(nota, p);
  return nota === a ? r : r.reverse();
}

function dibujarElemento(g, n) {
  const R = rectOf(n);
  if (esLinea(n)) {
    const y1 = desdeDe(n), y2 = hastaDe(n), v = _vidas.get(n.id);
    el("path", { class: "u-hit", d: `M${n.x} ${y1}V${y2}` }, g);
    el("path", { class: "u-vida", d: `M${n.x} ${y1}V${y2}` }, g);
    for (const x of _ejs) if (x.linea === n.id) el("rect", { class: "u-caja", x: n.x - 5 + x.nivel * 5, y: r1(x.y1), width: 10, height: r1(x.y2 - x.y1), "data-ejecucion": x.nivel }, g);
    for (const y of v ? v.cruces : []) el("path", { class: "u-grueso", d: `M${n.x - 9} ${y - 9}l18 18M${n.x + 9} ${y - 9}l-18 18`, "data-destruccion": "" }, g);
    if (n.type === "linea") {
      el("rect", { class: "u-caja", x: R.l, y: R.t, width: n.w, height: n.h }, g);
      n._filas.forEach((t, i) => escribir(g, t, n.x, n.y + (i - (n._filas.length - 1) / 2) * FILA));
    } else {
      const x = n.x, t = R.t;
      el("rect", { class: "u-hit lleno", x: R.l, y: t, width: n.w, height: n.h }, g);
      el("circle", { class: "u-caja", cx: x, cy: t + 10, r: 9 }, g);
      el("path", { class: "u-grueso", d: `M${x} ${t + 19}V${t + 41}M${x - 17} ${t + 27}H${x + 17}M${x} ${t + 41}L${x - 14} ${t + 60}M${x} ${t + 41}L${x + 14} ${t + 60}` }, g);
      n._filas.forEach((s, i) => escribir(g, s, x, t + FIGURA + 10 + i * FILA));
    }
  } else if (n.type === "inv") {
    el("rect", { class: "u-hit lleno", x: R.l, y: R.t, width: n.w, height: n.h }, g);
    escribir(g, "{" + n.label.trim() + "}", n.x, n.y, { tam: 12, clase: "u-rotulo" });
  } else if (n.type === "ref") {
    el("rect", { class: "u-ceja", x: R.l, y: R.t, width: n.w, height: n.h }, g);
    dibujarCeja(g, R.l, R.t, "ref");
    n._filas.forEach((t, i) => escribir(g, t, n.x, n.y + 6 + (i - (n._filas.length - 1) / 2) * FILA));
  } else {
    el("rect", { class: "u-hit", x: R.l, y: R.t, width: n.w, height: n.h }, g);
    el("rect", { class: "u-marco", x: R.l, y: R.t, width: n.w, height: n.h }, g);
    n.cortes.forEach((c, i) => {
      const q = el("g", { "data-propio": "corte", "data-de": n.id, "data-i": i }, g), d = `M${R.l} ${r1(R.t + c)}H${R.r}`;
      el("path", { class: "u-hit", d }, q); el("path", { class: "u-corte", d }, q);
    });
    dibujarCeja(g, R.l, R.t, encabezadoDe(n));
    n.guardas.forEach((t, i) => { if (t.trim()) escribir(g, "[" + t.trim() + "]", R.l + 12, alturaGuarda(n, i), { tam: 12, ancla: "start", clase: "u-rotulo" }); });
  }
}
const alturaGuarda = (n, i) => n.y - n.h / 2 + (i ? n.cortes[i - 1] + 12 : 33);
function encabezadoDe(n) {
  const p = String(n.param || "").trim();
  if (n.op === "loop") return p ? `loop(${p})` : "loop";
  if (n.op === "ignore" || n.op === "consider") return `${n.op} {${p}}`;
  return n.op;
}

function rotulosMensaje(e) {
  if (e.type === "ancla" || !e.label.trim()) return [];
  const p = e.pts, t = e.label.trim();
  if (p.length > 2) return [{ t, x: p[1].x + 7, y: p[1].y + BAJA / 2, ancla: "start" }];
  return [{ t, x: (p[0].x + p[1].x) / 2, y: p[0].y - 10 }];
}
function adornosMensaje(g, e) {
  const p = e.pts, k = p.length - 1;
  if (e.type === "ancla") return;
  if (!e.from.id && !e.from.puerta) el("circle", { class: "u-llena", cx: p[0].x, cy: p[0].y, r: 5, "data-punta": "encontrado" }, g);
  if (!e.to.id && !e.to.puerta) el("circle", { class: "u-llena", cx: p[k].x + (p[k].x >= p[0].x ? 5 : -5), cy: p[k].y, r: 5, "data-punta": "perdido" }, g);
}

/* ---------- separar y juntar ---------- */
/* Todo lo que está de esa altura para abajo se corre; un fragmento que la contiene se agranda */
function correrDesde(y0, dy) {
  for (const m of mensajes()) if (m.y >= y0) m.y += dy;
  for (const n of S.nodes) {
    if (esLinea(n)) continue;
    const t = n.y - n.h / 2, b = n.y + n.h / 2;
    if (t >= y0) n.y += dy;
    else if (b > y0 && n.type === "frag") { n.cortes = n.cortes.map(c => t + c >= y0 ? c + dy : c); n.h += dy; n.y += dy / 2; }
    else if (b > y0 && n.y >= y0) n.y += dy;
  }
}
/* Los huecos de más de 40 pasan a 40: el orden no cambia */
function compactar() {
  acomodar();
  const ys = [BASE], rigidos = [];
  for (const m of mensajes()) ys.push(m.y, m.y + (m.from.id === m.to.id ? BAJA : 0));
  for (const n of S.nodes) if (!esLinea(n)) {
    const t = n.y - n.h / 2, b = n.y + n.h / 2;
    ys.push(t, b);
    if (n.type === "frag") n.cortes.forEach(c => ys.push(t + c)); else rigidos.push([t, b]);
  }
  for (const n of S.nodes) if (esLinea(n) && _vidas.get(n.id).nace !== null) rigidos.push([n.y - n.h / 2, n.y + n.h / 2]);
  ys.sort((a, b) => a - b);
  const mapa = [[ys[0], ys[0]]];
  for (let i = 1; i < ys.length; i++) {
    const a = ys[i - 1], b = ys[i], fijo = rigidos.some(([t, u]) => t < b && u > a);
    if (b > a) mapa.push([b, mapa[mapa.length - 1][1] + (fijo ? b - a : Math.min(40, b - a))]);
  }
  const f = (y) => { let k = 0; while (k < mapa.length - 1 && mapa[k + 1][0] <= y) k++; return Math.round(mapa[k][1] + y - mapa[k][0]); };
  for (const m of mensajes()) m.y = f(m.y);
  for (const n of S.nodes) if (!esLinea(n)) {
    const t = n.y - n.h / 2, b = n.y + n.h / 2;
    if (n.type === "frag") { const T = f(t); n.cortes = n.cortes.map(c => f(t + c) - T); n.h = f(b) - T; n.y = T + n.h / 2; }
    else n.y += f(t) - t;
  }
}
/* La respuesta de una llamada: del que la recibió al que la hizo, cuando termina la ejecución */
function agregarRespuesta(m) {
  acomodar();
  const x = _ejs.find(j => j.linea === m.to.id && Math.abs(j.y1 - m.y) < .5);
  const y = snapV(Math.max(m.y + 40, x ? x.y2 + 6 : 0));
  // que no quede encima de otro mensaje
  if (mensajes().some(o => Math.abs(o.y - y) < 24)) correrDesde(y - 12, 40);
  const r = completarRelacion({ id: uid("e"), type: "resp", from: { id: m.to.id }, to: Object.assign({}, m.from), y });
  S.edges.push(r); S.selEdges = [r.id];
}
const faltaRespuesta = (m) => m.type === "sinc" && (m.from.id || m.from.puerta) && m.to.id && m.from.id !== m.to.id &&
  ![...parejas(mensajes(), _excluyen, x => x.type === "sinc" || x.type === "asinc").values()].includes(m);

/* ---------- mover un fragmento con lo que tiene adentro ---------- */
/* Los mensajes que pasan adentro de esos fragmentos */
function mensajesDeFragmentos(ids) {
  const Rs = ids.map(getNode).filter(n => n && n.type === "frag").map(rectOf), x = (e) => e.id ? getNode(e.id).x : e.x;
  return mensajes().filter(m => Rs.some(R => m.y > R.t && m.y < R.b && [m.from, m.to].some(e => x(e) > R.l && x(e) < R.r)));
}

const listaDe = (sirve, tope) => (v) => (Array.isArray(v) ? v : []).filter(sirve).slice(0, tope);
const ICONO_MSJ = (punta, d) => `<path d="M5 3v17M29 3v17" class="d"/><path${d ? ' class="d"' : ""} d="M5 11H28"/>${punta}`;
const AB = '<path d="M22.5 7l6 4-6 4"/>';
const UML = {
  marco: "sd", conMarco: true, suelto: true, tirador: false, tituloMenu: "MENSAJES",
  acciones: [{ id: "b-comparar", texto: "Comparar con clases", titulo: "Que cada mensaje sea una operación de la clase que lo recibe", al: () => compararClases() }],
  ayuda: [["Arrastrar un fragmento", "Se lleva sus mensajes; con <kbd>Alt</kbd> se mueve sólo el recuadro"], ["Tirar un mensaje desde afuera del marco", "Entra por el borde: es una puerta, para modelar una sola operación"]],
  tipos: {
    linea: { nombre: "Línea de vida", corto: "Línea", tecla: "L", atras: true, nuevo: () => ({ label: ": Clase", fin: false }), icono: '<rect class="h" x="6" y="1.5" width="22" height="8"/><path class="d" d="M17 9.5v11"/>', ayuda: "Un participante: nombre : Tipo" },
    actor: { nombre: "Actor", tecla: "A", atras: true, nuevo: () => ({ label: "Actor" }), icono: '<circle class="h" cx="17" cy="4" r="2.7"/><path d="M17 6.7v6M12 9.2h10M17 12.7l-4 4.4M17 12.7l4 4.4"/><path class="d" d="M17 17v4"/>', ayuda: "Una línea de vida con el monigote" },
    frag: { nombre: "Fragmento", tecla: "F", atras: true, orden: 1, redim: true, recuadro: true, calcula: [], nuevo: () => ({ w: 320, h: 140, op: "opt", param: "", guardas: [""], cortes: [] }),
      campos: { label: "", op: Object.keys(OPERADORES), guardas: listaDe(x => typeof x === "string", 30), cortes: listaDe(x => typeof x === "number" && isFinite(x), 29) },
      icono: '<rect x="3" y="2" width="28" height="18"/><path class="h" d="M3 2h11v3.5L11.5 8H3z"/><path class="d" d="M3 14h28"/>', ayuda: "alt, opt, loop, par y los demás operadores" },
    ref: { nombre: "Uso (ref)", tecla: "R", redim: true, recuadro: true, calcula: [], nuevo: () => ({ label: "Interacción", w: 260, h: 60 }),
      icono: '<rect class="h" x="3" y="3" width="28" height="16"/><text x="17" y="14">ref</text>', ayuda: "Otra interacción, dibujada aparte" },
    inv: { nombre: "Invariante", tecla: "I", nuevo: () => ({ label: "estado" }), campos: { linea: "" }, icono: '<path class="d" d="M17 1v4M17 17v4"/><text x="17" y="13.5">{ estado }</text>', ayuda: "Lo que se cumple en ese momento, sobre una línea" },
    nota: { nombre: "Nota", tecla: "N", redim: true, calcula: ["h"], nuevo: () => ({ label: "Nota", w: 150, h: 50, alto: 0 }),
      icono: '<path class="h" d="M4 3h21l5 5v11H4z"/><path d="M25 3v5h5"/>', ayuda: "Un comentario, suelto o unido a un elemento" },
  },
  extremo: {},
  relaciones: Object.fromEntries(Object.keys(NOMBRE_MENSAJE).map(k => [k, k === "ancla" ? {} : { conNombre: true, campos: Object.assign({ y: PRIMERO }, k === "asinc" ? { activa: false } : {}) }])),
  menu: [
    { clave: "sinc", tipo: "sinc", nombre: "Sincrónico", tecla: "1", icono: ICONO_MSJ('<path class="l" d="M22 7.5l7 3.5-7 3.5z"/>'), pista: "Arrastrá de una línea a otra: la llamada espera la respuesta" },
    { clave: "asinc", tipo: "asinc", nombre: "Asincrónico", tecla: "2", icono: ICONO_MSJ(AB), pista: "Arrastrá de una línea a otra: no espera respuesta" },
    { clave: "resp", tipo: "resp", nombre: "Respuesta", tecla: "3", icono: ICONO_MSJ(AB, 1), pista: "Arrastrá de quien contesta a quien llamó" },
    { clave: "crear", tipo: "crear", nombre: "Creación", tecla: "4", icono: '<path class="d" d="M3 11H18"/><path d="M13 7.5l6 3.5-6 3.5"/><rect class="h" x="20" y="6.5" width="12" height="9"/>', pista: "Arrastrá a la línea que se crea: su cabeza baja hasta ahí" },
    { clave: "destruir", tipo: "destruir", nombre: "Destrucción", tecla: "5", icono: '<path d="M3 11H24"/><path d="M18.5 7.5l6 3.5-6 3.5"/><path d="M21 6.5l9 9M30 6.5l-9 9"/>', pista: "Arrastrá a la línea que se destruye: termina en una ×" },
    { clave: "ancla", tipo: "ancla", nombre: "Unir nota", tecla: "6", icono: '<path class="d" d="M3 11H31"/>', pista: "De una nota a lo que comenta" },
  ],
  relPorDefecto: () => "ancla",
  sirve: (e, a, b) => e.type === "ancla" ? !!a && !!b && !relacionPosible("ancla", a, b).error : !mensajePosible(e.type, a, b),
  medir: medirElemento,
  trazar: trazarMensajes,
  dibujarNodo: dibujarElemento,
  rayada: (e) => ["resp", "crear", "ancla"].includes(e.type),
  puntas: (e) => [null, e.type === "ancla" ? null : e.type === "sinc" ? "llena" : "abierta"],
  rotulos: rotulosMensaje,
  adornos: adornosMensaje,
  extender: (suma) => { for (const n of S.nodes) if (esLinea(n)) suma({ l: n.x - 10, r: n.x + 10, t: n.y, b: hastaDe(n) + 6 }); },
  extra: (o) => esLinea(o) ? JSON.stringify([hastaDe(o), _vidas.get(o.id), _ejs.filter(x => x.linea === o.id)]) : "",
  dondeNombre: (n) => n.type === "actor" ? { x: n.x, y: n.y - n.h / 2 + FIGURA + 10 } : { x: n.x, y: n.y + (n.type === "ref" ? 6 : 0) },
  revisar: revisarSecuencia,
  panel: panelSecuencia,
  panelVacio: () => S.edges.some(e => e.type !== "ancla") ? [{ titulo: "Espacio", campos: [{ tipo: "boton", id: "f-compactar", et: "Compactar", al: compactar }], pista: "Junta los mensajes que quedaron muy separados, sin cambiar el orden." }] : [],
  lleva: (n) => n.type === "frag" ? contenidos(n).filter(m => !esLinea(m)) : [],
  alEmpezarMover: (d) => {
    const ms = mensajesDeFragmentos(d.orig.map(o => o.id));
    if (!ms.length) return;
    d.msjs = ms.map(m => ({ id: m.id, y: m.y })); d.dyMin = PRIMERO - Math.min(...ms.map(m => m.y));
    d.alCorrer = (dy) => { for (const o of d.msjs) { const m = getEdge(o.id); if (m) m.y = o.y + dy; } };
  },
  alCorrer: (ids, dx, dy) => {                      // con las flechas del teclado y al alinear
    const ms = mensajesDeFragmentos(ids);
    if (ms.some(m => m.y + dy < PRIMERO)) return false;
    for (const m of ms) m.y += dy;
  },
  // una respuesta que sale de lo dibujado sale siempre por una puerta: no hay respuestas perdidas
  alCargar: () => { for (const e of S.edges) if (e.type === "resp") for (const x of [e.from, e.to]) if (!x.id) x.puerta = true; },
  nodoEn: nodoParaNota, alApretar: apretarEnSecuencia, alMover: moverEnSecuencia, alSoltar: soltarEnSecuencia, alCancelar: cancelarEnSecuencia,
  alMoverNodo: (n, o) => { if (esLinea(n)) n.y = o.y; if (n.type === "inv" && S.sel.includes(n.id)) pegarInvariante(n); },
  alPoner: (n) => { if (n.type === "inv") pegarInvariante(n); acomodar(); },
  alEstirar: (n, d) => { if (n.type === "frag" && d.dir.includes("n")) n.cortes = d.orig.cortes.map(c => c + (d.orig.y - d.orig.h / 2) - (n.y - n.h / 2)); },
  alDobleClic: dobleClicSecuencia,
  alPegar: (e, map, desp, dy) => { if (e.type !== "ancla") e.y += dy; },
  corrimiento: corrimientoSecuencia,
  tecla: teclaSecuencia,
  superpuesto: superpuestoSecuencia,
};
