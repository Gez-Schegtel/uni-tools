/* ======================= los elementos y las relaciones =======================
   Notación de UML 2.5.1, 18.1.4. Las reglas están en reglas.js. */
const RELACION = { asociacion: "Asociación", include: "Include", extend: "Extend", generalizacion: "Generalización", ancla: "Unión de nota" };
const ALTO_FIGURA = 62, PASO = 16;

/* La elipse crece hasta que cada renglón entra a su altura: cerca de los polos es más angosta */
function medirCaso(n) {
  const filas = [], pon = (t, tam, estilo, clase) => filas.push({ t, tam, estilo, w: anchoTexto(t, tam, estilo) });
  if (n.estereotipo.trim()) pon(comillas(n.estereotipo.trim()), 11.5);
  renglones(n.label, 140, 13).forEach(t => pon(t, 13));
  const antes = filas.length, ps = puntosDe(n);
  if (ps.length) { pon("extension points", 11, "b"); ps.forEach(t => pon(t.trim(), 11.5)); }
  const alto = filas.length * PASO + (ps.length ? 10 : 0), b = Math.max(28, alto / 2 * 1.34 + 5);
  let y = -alto / 2, a = 56;
  filas.forEach((f, i) => {
    if (ps.length && i === antes) { n._raya = y + 5; y += 10; }
    f.dy = y + PASO / 2; y += PASO;
    const lejos = Math.min(b * .96, Math.abs(f.dy) + 6);
    a = Math.max(a, (f.w / 2 + 9) / Math.sqrt(1 - (lejos / b) ** 2));
  });
  if (!ps.length) delete n._raya;
  n._filas = filas; n.w = Math.round(a) * 2; n.h = Math.round(b) * 2;
}
function medirActor(n) {
  const filas = renglones(n.label, 130, 13), ancho = Math.max(...filas.map(t => anchoTexto(t, 13)));
  n._filas = filas;
  if (n.forma === "rectangulo") { n.w = Math.max(90, Math.ceil(ancho / 2 + 14) * 2); n.h = 30 + filas.length * PASO; delete n.centro; return; }
  n.w = Math.max(48, Math.ceil(ancho / 2 + 2) * 2); n.h = ALTO_FIGURA + 4 + filas.length * PASO;
  n.centro = { x: n.x, y: n.y - n.h / 2 + 30 };     // las líneas apuntan al cuerpo, no al nombre
}
function dibujarElemento(g, n) {
  const R = rectOf(n);
  if (n.type === "caso") {
    el("ellipse", { class: "u-caja", cx: n.x, cy: n.y, rx: n.w / 2, ry: n.h / 2 }, g);
    if (n._raya !== undefined) {
      const x = n.w / 2 * Math.sqrt(1 - (n._raya / (n.h / 2)) ** 2);
      el("path", { class: "u-raya", d: `M${r1(n.x - x)} ${r1(n.y + n._raya)}H${r1(n.x + x)}` }, g);
    }
    n._filas.forEach(f => escribir(g, f.t, n.x, n.y + f.dy, f));
  } else if (n.type === "actor") {
    if (n.forma === "rectangulo") {
      el("rect", { class: "u-caja", x: R.l, y: R.t, width: n.w, height: n.h }, g);
      escribir(g, comillas("actor"), n.x, R.t + 14, { tam: 11.5 });
      n._filas.forEach((t, i) => escribir(g, t, n.x, R.t + 31 + i * PASO));
      return;
    }
    const x = n.x, t = R.t;
    el("rect", { class: "u-hit lleno", x: x - 24, y: t, width: 48, height: ALTO_FIGURA }, g);
    el("rect", { class: "u-hit lleno", x: R.l, y: t + ALTO_FIGURA, width: n.w, height: n.h - ALTO_FIGURA }, g);
    el("circle", { class: "u-caja", cx: x, cy: t + 10, r: 9 }, g);
    el("path", { class: "u-grueso", d: `M${x} ${t + 19}V${t + 41}M${x - 17} ${t + 27}H${x + 17}M${x} ${t + 41}L${x - 14} ${t + 60}M${x} ${t + 41}L${x + 14} ${t + 60}` }, g);
    n._filas.forEach((s, i) => escribir(g, s, x, t + ALTO_FIGURA + 10 + i * PASO));
  } else {                                          // el sujeto: nombre arriba a la izquierda (18.1.4)
    el("rect", { class: "u-caja sin-agarre", x: R.l, y: R.t, width: n.w, height: n.h }, g);
    el("rect", { class: "u-hit", x: R.l, y: R.t, width: n.w, height: n.h }, g);
    let y = R.t + 16;
    if (n.clave.trim()) { escribir(g, comillas(n.clave.trim()), R.l + 10, y, { tam: 11.5, ancla: "start" }); y += PASO; }
    el("rect", { class: "u-hit lleno", x: R.l, y: R.t, width: Math.min(n.w, anchoTexto(n.label, 13.5, "b") + 24), height: y - R.t + 12 }, g);
    escribir(g, n.label, R.l + 10, y, { tam: 13.5, estilo: "b", ancla: "start" });
  }
}

/* ---------- relaciones ---------- */
function trazarCasos() {
  const pares = new Map(), clave = (e) => [e.from.id, e.to.id].sort().join("|");
  for (const e of S.edges) { const k = clave(e); if (!pares.has(k)) pares.set(k, []); pares.get(k).push(e.id); }
  for (const e of S.edges) {
    const a = getNode(e.from.id), b = getNode(e.to.id), l = pares.get(clave(e));
    // dos líneas entre los mismos elementos van una al lado de la otra
    e.pts = rectaEntre(a, b, (l.indexOf(e.id) - (l.length - 1) / 2) * 18 * (e.from.id < e.to.id ? 1 : -1));
  }
}
const textoExtend = (e) => [e.cond.trim() && `condition: {${e.cond.trim()}}`, e.puntos.length && `extension points: ${e.puntos.join(", ")}`].filter(Boolean).join("\n");
/* La nota de un extend (18.1.4): se arma sola con la condición y los puntos, y se puede correr */
function notaExtend(e) {
  const t = textoExtend(e);
  if (!t || !e.pts) return null;
  const f = renglones(t, 190, TAM_NOTA), m = mitadDe(e.pts), w = Math.ceil(Math.max(...f.map(s => anchoTexto(s, TAM_NOTA)))) + 28;
  return { m, f, w, h: f.length * PASO_NOTA + 18, x: m.x + e.ndx, y: m.y + e.ndy };
}
/* Un rótulo al costado de la línea que va en la dirección d, justo a la distancia en que su caja ya no
   la toca: arriba si va a lo ancho, a la derecha si va a lo alto. lejos (un punto) manda para el otro
   lado; a lo largo, lo corre desde p hacia adentro de la línea hasta que tampoco toca el extremo. */
function alCostado(p, d, t, { lejos, adentro } = {}) {
  const l = Math.hypot(d.dx, d.dy) || 1, u = { x: d.dx / l, y: d.dy / l }, w = anchoTexto(t, 12) / 2, h = 7;
  let n = { x: -u.y, y: u.x };
  const arriba = Math.abs(u.x) >= Math.abs(u.y) * .6;
  if (lejos ? n.x * (lejos.x - p.x) + n.y * (lejos.y - p.y) > 0 : arriba ? n.y > 0 : n.x < 0) n = { x: -n.x, y: -n.y };
  const k = Math.abs(n.x) * w + Math.abs(n.y) * h + 3, a = adentro ? adentro * (Math.abs(u.x) * w + Math.abs(u.y) * h + 5) : 0;
  return { t, x: p.x + n.x * k + u.x * a, y: p.y + n.y * k + u.y * a };
}
function rotulosCasos(e) {
  const m = mitadDe(e.pts), out = [], [A, B] = e.pts;
  if (e.type === "include") out.push(alCostado(m, m, comillas(e.type)));
  if (e.type === "extend") out.push(alCostado(m, m, comillas(e.type), { lejos: notaExtend(e) }));   // del otro lado que su nota
  if (e.type !== "asociacion") return out;
  if (e.label.trim()) out.push(alCostado(m, m, e.label.trim()));
  for (const [x, P, s] of [[e.from, A, 1], [e.to, B, -1]]) if (x.mult.trim())
    out.push(alCostado(P, { dx: B.x - A.x, dy: B.y - A.y }, x.mult.trim(), { adentro: s }));
  return out;
}
const ICONO_LINEA = (d, resto = "") => `<path${d ? ' class="d"' : ""} d="M2 17L30 5"/>${resto}`;
const PUNTA_ICONO = '<path d="M23.5 4.6L30 5l-4.2 5"/>';
const UML = {
  marco: "uc", conMarco: false, suelto: false,
  acciones: [{ id: "b-describir", texto: "Descripción", titulo: "Escribir la descripción del caso de uso: precondición, caminos y poscondición", al: () => describir() }],
  tipos: {
    actor: { nombre: "Actor", tecla: "A", nuevo: () => ({ label: "Actor", forma: "monigote" }), campos: { forma: ["monigote", "rectangulo"] },
      icono: '<circle class="h" cx="17" cy="4.5" r="3"/><path d="M17 7.5v7M11.5 10h11M17 14.5l-4.5 6M17 14.5l4.5 6"/>', ayuda: "Quien usa el sistema: una persona u otro sistema" },
    caso: { nombre: "Caso de uso", forma: "elipse", corto: "Caso", tecla: "U", nuevo: () => ({ label: "Caso de uso", estereotipo: "", puntos: "", desc: null }), campos: { desc: descValida },
      icono: '<ellipse class="h" cx="17" cy="11" rx="15" ry="8.5"/>', ayuda: "Algo que el sistema hace para un actor" },
    sistema: { nombre: "Sistema", tecla: "S", atras: true, contiene: true, redim: true, recuadro: true, sinLinea: true, calcula: [], nuevo: () => ({ label: "Sistema", clave: "", w: 300, h: 260 }),
      icono: '<rect class="h" x="3" y="2" width="28" height="18"/><path d="M6 6.5h11"/>', ayuda: "El límite: los casos van adentro y se mueven con él" },
    nota: { nombre: "Nota", tecla: "N", redim: true, calcula: ["h"], nuevo: () => ({ label: "Nota", w: 150, h: 50, alto: 0 }),
      icono: '<path class="h" d="M4 3h21l5 5v11H4z"/><path d="M25 3v5h5"/>', ayuda: "Un comentario, suelto o unido a un elemento" },
  },
  extremo: { mult: "" },
  relaciones: {
    asociacion: { conNombre: true }, include: {}, generalizacion: {}, ancla: {},
    extend: { campos: { cond: "", puntos: (v) => (Array.isArray(v) ? v : []).filter(x => typeof x === "string").slice(0, 50), ndx: 0, ndy: -70 } },
  },
  menu: [
    { clave: "asociacion", tipo: "asociacion", nombre: "Asociación", tecla: "1", icono: ICONO_LINEA(), pista: "De un actor a un caso de uso" },
    { clave: "include", tipo: "include", nombre: "Include", tecla: "2", icono: ICONO_LINEA(1, PUNTA_ICONO), pista: "Del caso base al que incluye" },
    { clave: "extend", tipo: "extend", nombre: "Extend", tecla: "3", icono: ICONO_LINEA(1, PUNTA_ICONO), pista: "Del caso que extiende al extendido" },
    { clave: "generalizacion", tipo: "generalizacion", nombre: "Generalización", tecla: "4", icono: '<path d="M2 17L22 8.5"/><path class="h" d="M30 5l-6.2 7-3-6.6z"/>', pista: "Del particular al general" },
    { clave: "ancla", tipo: "ancla", nombre: "Unir nota", tecla: "5", icono: ICONO_LINEA(1), pista: "De una nota a lo que comenta" },
  ],
  relPorDefecto: (n) => n.type === "nota" ? "ancla" : n.type === "actor" ? "asociacion" : "include",
  sirve: (e, a, b) => !relacionPosible(e.type, a, b).error,
  medir: (n) => { if (n.type === "caso") medirCaso(n); else if (n.type === "actor") medirActor(n); },
  trazar: trazarCasos,
  dibujarNodo: dibujarElemento,
  rayada: (e) => ["include", "extend", "ancla"].includes(e.type),
  puntas: (e) => [null, e.type === "include" || e.type === "extend" ? "abierta" : e.type === "generalizacion" ? "triangulo" : null],
  rotulos: rotulosCasos,
  adornos: (g, e) => {
    const n = e.type === "extend" && notaExtend(e); if (!n) return;
    const q = el("g", { "data-propio": "nota", "data-de": e.id }, g), [, B] = rectaEntre({ type: "p", x: n.m.x, y: n.m.y, w: 0, h: 0 }, { type: "nota", x: n.x, y: n.y, w: n.w, h: n.h });
    el("path", { class: "u-rel u-rayada", d: `M${r1(n.m.x)} ${r1(n.m.y)}L${B.x} ${B.y}` }, q);
    dibujarNota(q, r1(n.x), r1(n.y), n.w, n.h, n.f);
  },
  extender: (suma) => { for (const e of S.edges) { const n = e.type === "extend" && notaExtend(e); if (n) suma(rectOf(n)); } },
  alApretar: (w, t) => {
    const g = cerca(t, '[data-propio="nota"]'), e = g && getEdge(g.getAttribute("data-de"));
    if (!e || herr) return false;
    S.selEdges = [e.id]; S.sel = [];
    drag = { kind: "nota-extend", id: e.id, w0: w, dx: e.ndx, dy: e.ndy, moved: false };
    return true;
  },
  alMover: (d, w) => {
    const e = d.kind === "nota-extend" && getEdge(d.id); if (!e) return;
    const x = snapV(d.dx + w.x - d.w0.x), y = snapV(d.dy + w.y - d.w0.y);
    if (x === e.ndx && y === e.ndy) return;
    e.ndx = x; e.ndy = y; d.moved = true; render("lienzo");
  },
  alSoltar: (d) => { if (d.kind === "nota-extend" && d.moved) commit(); },
  alCancelar: (d) => { const e = d.kind === "nota-extend" && getEdge(d.id); if (e) { e.ndx = d.dx; e.ndy = d.dy; } },
  dondeNombre: (n) => n.type === "sistema" ? { x: n.x - n.w / 2 + Math.min(n.w / 2, 90), y: n.y - n.h / 2 + 18 }
    : n.type === "actor" && n.forma !== "rectangulo" ? { x: n.x, y: n.y - n.h / 2 + ALTO_FIGURA + 10 } : { x: n.x, y: n.y },
  revisar: (nodes, edges) => revisarCasos(nodes, edges).concat(nodes.filter(n => n.type === "caso").flatMap(n => revisarDescripcion(n, nodes, edges).map(texto => ({ id: n.id, nivel: "sugerencia", texto, clausula: "18.1.3.1" })))),
  panel: panelCasos,
};
function panelCasos(o) {
  if (!o.from) {
    const nombre = { de: o, k: "label", et: "Nombre", tipo: "texto" };
    if (o.type === "nota") return [{ titulo: "Nota", campos: [{ de: o, k: "label", et: "Texto", tipo: "area", filas: 5 }], pista: "Con «Unir nota» se la une a lo que comenta (7.2.4)." }];
    if (o.type === "actor") return [{ titulo: "Actor", campos: [nombre, { de: o, k: "forma", et: "Se dibuja", tipo: "opcion", tabla: { monigote: "Monigote", rectangulo: "Rectángulo «actor»" } }] }];
    if (o.type === "sistema") return [{ titulo: "Sistema", campos: [nombre, { de: o, k: "clave", et: "Palabra clave", tipo: "texto", pista: "Subsystem" }], pista: "Al moverlo se mueven los casos que tiene adentro. Se estira de las esquinas y los lados." }];
    return [{ titulo: "Caso de uso", campos: [nombre, { de: o, k: "estereotipo", et: "Estereotipo", tipo: "texto" }] },
      { titulo: "Puntos de extensión", campos: [{ de: o, k: "puntos", et: "Uno por renglón: nombre: explicación", tipo: "area", filas: 3 }], pista: "Son los lugares donde otro caso puede extender a éste." },
      { titulo: "Descripción", campos: [{ tipo: "boton", id: "f-describir", et: hayDescripcion(o) ? "Ver la descripción…" : "Escribir la descripción…", al: () => setTimeout(() => describir(o.id)) }],
        pista: hayDescripcion(o) ? resumenDescripcion(o.desc) : "Precondición, camino estándar, alternativos y poscondición." }];
  }
  const a = getNode(o.from.id), b = getNode(o.to.id), nom = (n) => esc(n.label || "sin nombre");
  const s = [{ titulo: RELACION[o.type], campos: [], pista: `De <b>${nom(a)}</b> a <b>${nom(b)}</b>.` }];
  if (o.type === "asociacion") s[0].campos = [{ de: o, k: "label", et: "Nombre", tipo: "texto" },
    { id: "f-de-mult", de: o.from, k: "mult", et: a.type === "actor" ? "En el actor" : "En el caso", tipo: "texto", pista: "1, 0..1, 1..*" },
    { id: "f-a-mult", de: o.to, k: "mult", et: b.type === "actor" ? "En el actor" : "En el caso", tipo: "texto", pista: "1, 0..1, 1..*" }];
  else if (o.type !== "ancla") s[0].campos = [{ tipo: "boton", id: "f-invertir", et: "Invertir el sentido", al: () => { [o.from, o.to] = [o.to, o.from]; if (o.puntos) o.puntos = []; } }];
  if (o.type === "include") s[0].pista += " El caso base siempre ejecuta el incluido.";
  if (o.type === "extend") {
    const hay = puntosDe(b).map(t => leerPuntoDeExtension(t).nombre).filter(Boolean), todos = [...new Set(hay.concat(o.puntos))];
    s[0].pista += " El extendido funciona igual sin éste.";
    s.push({ titulo: "Cuándo extiende", campos: [{ de: o, k: "cond", et: "Condición", tipo: "texto", pista: "pide ayuda" }].concat(todos.map((p, i) => ({
      id: "f-punto-" + i, de: { v: o.puntos.includes(p) }, k: "v", et: p + (hay.includes(p) ? "" : " (ya no existe)"), tipo: "casilla",
      poner: (v) => { o.puntos = v ? o.puntos.concat(p) : o.puntos.filter(x => x !== p); } }))),
      pista: todos.length ? "La condición y los puntos aparecen en una nota que se puede correr." : `Para elegir dónde, agregale puntos de extensión a <b>${nom(b)}</b>.` });
  }
  return s;
}
