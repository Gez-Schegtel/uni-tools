/* ======================= los elementos y las relaciones =======================
   Notación de UML 2.5.1: 9.2.4, 9.5.4, 9.6.4, 10.2.4, 10.4.4, 11.4.4, 11.5.4, 7.7.4 y 12.2.4.
   Las reglas están en reglas.js y los recorridos en ruteo.js. */
const RENGLON = 16;
const COMPARTIMENTOS = [["attrs", "verAttrs"], ["ops", "verOps"], ["recs", "verRecs"], ["lits", "verLits"]];
const clavesDe = (n) => [n.type === "interfaz" ? "interface" : n.type === "enum" ? "enumeration" : n.type === "dato" ? (n.primitivo ? "primitive" : "dataType") : "", (n.estereotipo || "").trim()].filter(Boolean);
const compartimentosDe = (n) => COMPARTIMENTOS.filter(([c, ver]) => ver === "verLits" ? n.type === "enum" : n[ver]).map(([c]) => c);

function medirElemento(n) {
  if (n.type === "naria") { n.w = 44; n.h = 32; return; }
  if (n.type === "paquete") { n._pestana = Math.min(n.w - 10, Math.max(56, Math.ceil(anchoTexto(n.label, 12.5, "b")) + 20)); return; }
  const filas = clavesDe(n).map(t => ({ t: comillas(t), tam: 11.5 }));
  filas.push({ t: n.label.trim(), tam: 13.5, estilo: n.abstracta ? "bi" : "b" });
  let ancho = Math.max(...filas.map(f => anchoTexto(f.t, f.tam, f.estilo))), y = 7;
  for (const f of filas) { f.dy = y + RENGLON / 2; y += RENGLON; }
  y += 7;
  const comps = [];
  for (const campo of compartimentosDe(n)) {
    const c = { campo, dy: y, filas: [] };
    for (const t of renglonesDe(n[campo])) {
      const f = { t: t.trim().replace(/^static\s+/, ""), tam: 12, subrayado: /^\s*static\s+/.test(t) };
      f.dy = y + 5 + (c.filas.length + .5) * RENGLON; c.filas.push(f);
      ancho = Math.max(ancho, anchoTexto(f.t, 12));
    }
    y += c.filas.length ? c.filas.length * RENGLON + 10 : 12;
    comps.push(c);
  }
  const h = y % 2 ? y + 1 : y;
  // al agregarle un renglón crece para abajo: el borde de arriba se queda donde estaba
  if (n._alto && n._alto !== h) n.y += (h - n._alto) / 2;
  n._alto = n.h = h; n._filas = filas; n._comps = comps;
  n.w = Math.ceil(Math.max(100, ancho + (n.activa ? 34 : 22)) / 20) * 20;
}
function dibujarElemento(g, n) {
  const R = rectOf(n);
  if (n.type === "naria") { el("path", { class: "u-caja", d: `M${R.l} ${n.y}L${n.x} ${R.t}L${R.r} ${n.y}L${n.x} ${R.b}Z` }, g); return; }
  if (n.type === "paquete") {
    const y = R.t + ALTO_PESTANA, p = n._pestana;
    el("rect", { class: "u-caja sin-agarre", x: R.l, y, width: n.w, height: n.h - ALTO_PESTANA }, g);
    el("rect", { class: "u-hit", x: R.l, y, width: n.w, height: n.h - ALTO_PESTANA }, g);
    el("rect", { class: "u-caja", x: R.l, y: R.t, width: p, height: ALTO_PESTANA }, g);
    if (n._lleno) escribir(g, n.label, R.l + 10, R.t + ALTO_PESTANA / 2, { tam: 12.5, estilo: "b", ancla: "start" });
    else escribir(g, n.label, n.x, n.y + ALTO_PESTANA / 2, { tam: 13.5, estilo: "b" });
    return;
  }
  el("rect", { class: "u-caja", x: R.l, y: R.t, width: n.w, height: n.h }, g);
  if (n.activa) el("path", { class: "u-raya", d: `M${R.l + 6} ${R.t}V${R.b}M${R.r - 6} ${R.t}V${R.b}` }, g);
  n._filas.forEach(f => escribir(g, f.t, n.x, R.t + f.dy, f));
  const a = n.activa ? 6 : 0;
  for (const c of n._comps) {
    el("path", { class: "u-raya", d: `M${R.l + a} ${R.t + c.dy}H${R.r - a}` }, g);
    for (const f of c.filas) escribir(g, f.t, R.l + 10 + a, R.t + f.dy, { tam: 12, ancla: "start", subrayado: f.subrayado });
  }
}
/* ---------- relaciones ---------- */
/* Hacia dónde sale la línea en ese extremo y desde qué punto */
function extremoDibujado(e, x) {
  const p = e.pts, k = p.length - 1, P = x === e.from ? p[0] : p[k], Q = x === e.from ? p[1] : p[k - 1], l = Math.hypot(Q.x - P.x, Q.y - P.y) || 1;
  return { P, u: { x: (Q.x - P.x) / l, y: (Q.y - P.y) / l } };
}
/* Lo que ocupa la punta en ese extremo, para escribir después de ella */
function ocupa(e, x) {
  const nav = x.nav === "si" ? LARGO_PUNTA.abierta : x.nav === "no" ? LARGO_PUNTA.equis : 0;
  return (x === e.from && e.agr ? 20 : 0) + nav;
}
const textoRelacion = (e) => (e.type === "dependencia" && e.clave ? [comillas(e.clave)] : []).concat(e.label.trim() || []).join(" ");
function rotulosClases(e) {
  const out = [], t = e.type === "ancla" ? "" : textoRelacion(e);
  if (t) {
    const m = tramoMayor(e), acostada = Math.abs(m.dx) >= Math.abs(m.dy);
    out.push(acostada ? { t, x: m.x, y: m.y - 11 } : { t, x: m.x + 9, y: m.y, ancla: "start" });
  }
  if (e.type !== "asociacion") return out;
  for (const x of e._rama ? [e.to] : [e.from, e.to]) {
    const { P, u } = extremoDibujado(e, x), k = ocupa(e, x) + 7, acostada = Math.abs(u.x) >= Math.abs(u.y);
    // la multiplicidad de un lado de la línea y el rol del otro (11.5.4)
    if (x.mult.trim()) out.push(acostada ? { t: x.mult.trim(), x: P.x + u.x * k, y: P.y + u.y * k - 10, ancla: u.x > 0 ? "start" : "end" }
                                         : { t: x.mult.trim(), x: P.x + u.x * k + 7, y: P.y + u.y * (k + 5), ancla: "start" });
    if (x.rol.trim()) out.push(acostada ? { t: x.rol.trim(), x: P.x + u.x * k, y: P.y + u.y * k + 11, ancla: u.x > 0 ? "start" : "end" }
                                        : { t: x.rol.trim(), x: P.x + u.x * k - 7, y: P.y + u.y * (k + 5), ancla: "end" });
  }
  return out;
}
function adornosClases(g, e) {
  if (e.type !== "asociacion") return;
  if (e.agr && e.from.nav) {                        // el rombo y además la navegabilidad: una atrás del otro
    const { P, u } = extremoDibujado(e, e.from);
    dibujarPunta(g, e.from.nav === "si" ? "abierta" : "equis", { x: P.x + u.x * 20, y: P.y + u.y * 20 }, { x: P.x + u.x * 40, y: P.y + u.y * 40 });
  }
  if (e.lectura && e.label.trim()) {                // el triángulo lleno que dice en qué sentido se lee el nombre
    const m = tramoMayor(e), s = e.lectura === "ida" ? 1 : -1, a = Math.atan2(m.dy * s, m.dx * s) * 180 / Math.PI, acostada = Math.abs(m.dx) >= Math.abs(m.dy);
    const w = anchoTexto(textoRelacion(e), 12);
    const c = acostada ? { x: m.x + (m.dx * s > 0 ? 1 : -1) * (w / 2 + 10), y: m.y - 11 } : { x: m.x + 14, y: m.y + (m.dy * s > 0 ? 1 : -1) * 15 };
    el("path", { class: "u-llena", d: "M5 0L-4 -4.5L-4 4.5Z", transform: `translate(${r1(c.x)} ${r1(c.y)}) rotate(${r1(a)})`, "data-punta": "lectura" }, g);
  }
  for (const x of [e.from, e.to]) if (x.cal.trim()) {   // el calificador, pegado a la clase
    const { P, u } = extremoDibujado(e, x), w = anchoCalificador(x), h = altoCalificador(x);
    const recta = esRecta(e), cx = P.x - (recta ? 0 : u.x * w / 2), cy = P.y - (recta ? 0 : u.y * h / 2);
    el("rect", { class: "u-caja", x: r1(cx - w / 2), y: r1(cy - h / 2), width: w, height: h, "data-calificador": "" }, g);
    x.cal.split(",").forEach((t, i) => escribir(g, t.trim(), cx, cy - h / 2 + 10 + i * 14, { tam: 11.5 }));
  }
  const otra = excluyenteDe(e);
  if (otra && otra.pts) dibujarXor(g, e, otra);
  const c = e.clase && getNode(e.clase);
  if (c) {                                          // clase asociación: rayada, sin punta, a la línea
    const m = tramoMayor(e), [, B] = rectaEntre({ type: "punto", x: m.x, y: m.y, w: 0, h: 0 }, c);
    el("path", { class: "u-rel u-rayada", d: `M${r1(m.x)} ${r1(m.y)}L${B.x} ${B.y}`, "data-clase-asociacion": "" }, g);
  }
}
function puntasClases(e) {
  const nav = (x) => x.nav === "si" ? "abierta" : x.nav === "no" ? "equis" : null;
  if (e.type === "asociacion") return [e.agr === "compuesta" ? "romboLleno" : e.agr === "compartida" ? "rombo" : nav(e.from), nav(e.to)];
  return [null, deHerencia(e) ? "triangulo" : e.type === "dependencia" ? "abierta" : null];
}

/* 7.6.4: una restricción entre dos asociaciones es una línea rayada que las une, con su texto. {xor}: cada
   objeto participa en una de las dos y no en ambas. La guarda una sola de ellas, con el id de la otra */
function excluyenteDe(e) { const o = e.xor ? getEdge(e.xor) : null; return o && o !== e && o.type === "asociacion" ? o : null; }
function puntoDeXor(e) {                              // el medio de la línea, corrido para no tapar su nombre
  const m = tramoMayor(e), acostada = Math.abs(m.dx) >= Math.abs(m.dy), t = textoRelacion(e), s = (acostada ? m.dx : m.dy) < 0 ? -1 : 1;
  const k = t ? Math.min(m.largo / 2 - 8, acostada ? anchoTexto(t, 12) / 2 + 26 : 18) * s / m.largo : 0;
  return { x: r1(m.x + m.dx * k), y: r1(m.y + m.dy * k) };
}
function dibujarXor(g, e, otra) {
  const A = puntoDeXor(e), B = puntoDeXor(otra), parada = Math.abs(A.y - B.y) >= Math.abs(A.x - B.x), x = (A.x + B.x) / 2, y = (A.y + B.y) / 2;
  el("path", { class: "u-rel u-rayada", d: `M${A.x} ${A.y}L${B.x} ${B.y}`, "data-xor": "" }, g);
  escribir(g, "{xor}", r1(parada ? x + 8 : x), r1(parada ? y : y - 11), { tam: 12, ancla: parada ? "start" : "middle", clase: "u-rotulo" });
}
const MIEMBROS = { label: "Clase", estereotipo: "", abstracta: false, activa: false, attrs: "", ops: "", recs: "", lits: "", primitivo: false, verAttrs: true, verOps: true, verRecs: false, crc: null };
const ICONO_CAJA = (t) => `<rect class="h" x="4" y="1.5" width="26" height="19"/><path d="M4 9.5h26M4 15h26"/>${t ? `<text x="17" y="7.6">${t}</text>` : ""}`;
const ICONO_REL = (d, punta = "") => `<path${d ? ' class="d"' : ""} d="M3 11H31"/>${punta}`;
const UML = {
  marco: "class", conMarco: false, suelto: false, tramos: true,
  acciones: [{ id: "b-crc", texto: "Tarjetas CRC", titulo: "Propósito, responsabilidades y colaboradores de cada clase", al: () => mostrarTarjetas() },
    { id: "b-patrones", texto: "Patrones", titulo: "Los once patrones: cuándo sirven, y su estructura para insertar", al: () => verPatrones() },
    { id: "b-codigo", texto: "Código", titulo: "El esqueleto de las clases, con lo que guarda cada una según la navegabilidad", al: () => verCodigo() }],
  tipos: {
    clase: { nombre: "Clase", tecla: "C", campos: { crc: crcValida }, nuevo: () => Object.assign({}, MIEMBROS), icono: ICONO_CAJA(""), ayuda: "Con sus atributos y operaciones" },
    interfaz: { nombre: "Interfaz", tecla: "I", campos: { crc: crcValida }, nuevo: () => Object.assign({}, MIEMBROS, { label: "Interfaz", verAttrs: false }), icono: ICONO_CAJA("«I»"), ayuda: "«interface»" },
    enum: { nombre: "Enumeración", tecla: "E", campos: { crc: crcValida }, nuevo: () => Object.assign({}, MIEMBROS, { label: "Enumeración", lits: "UNO\nDOS", verAttrs: false, verOps: false }), icono: ICONO_CAJA("«E»"), ayuda: "«enumeration», con sus literales" },
    dato: { nombre: "Tipo de dato", tecla: "D", campos: { crc: crcValida }, nuevo: () => Object.assign({}, MIEMBROS, { label: "Tipo", verOps: false }), icono: ICONO_CAJA("«D»"), ayuda: "«dataType» o «primitive»" },
    paquete: { nombre: "Paquete", tecla: "P", atras: true, contiene: true, redim: true, recuadro: true, calcula: [], nuevo: () => ({ label: "Paquete", w: 300, h: 220 }),
      icono: '<path class="h" d="M3 7h28v13H3z"/><path class="h" d="M3 2.5h12V7H3z"/>', ayuda: "Lo que tiene adentro se mueve con él" },
    naria: { nombre: "Asociación n-aria", forma: "rombo", corto: "N-aria", tecla: "R", nuevo: () => ({}), icono: '<path class="h" d="M5 11l12-7 12 7-12 7z"/>', ayuda: "Un rombo unido a tres clases o más" },
    nota: { nombre: "Nota", tecla: "N", redim: true, calcula: ["h"], nuevo: () => ({ label: "Nota", w: 150, h: 50, alto: 0 }),
      icono: '<path class="h" d="M4 3h21l5 5v11H4z"/><path d="M25 3v5h5"/>', ayuda: "Un comentario, suelto o unido a un elemento" },
  },
  extremo: { mult: "", rol: "", nav: ["", "si", "no"], cal: "", lado: ["", "l", "r", "t", "b"] },
  relaciones: {
    asociacion: { conNombre: true, campos: { agr: ["", "compartida", "compuesta"], lectura: ["", "ida", "vuelta"], recta: false, clase: "", xor: "" } },
    generalizacion: { conNombre: true, campos: { recta: false } }, realizacion: { conNombre: true, campos: { recta: false } },
    dependencia: { conNombre: true, campos: { clave: "", recta: false } }, ancla: {},
  },
  menu: [
    { clave: "asociacion", tipo: "asociacion", nombre: "Asociación", tecla: "1", icono: ICONO_REL(), pista: "De una clase a otra (o a sí misma)" },
    { clave: "agregacion", tipo: "asociacion", mas: { agr: "compartida" }, nombre: "Agregación", tecla: "2", icono: ICONO_REL(0, '<path class="h" d="M2 11l6-4 6 4-6 4z"/>'), pista: "Del todo a la parte: el rombo queda en el todo" },
    { clave: "composicion", tipo: "asociacion", mas: { agr: "compuesta" }, nombre: "Composición", tecla: "3", icono: ICONO_REL(0, '<path class="l" d="M2 11l6-4 6 4-6 4z"/>'), pista: "Del todo a la parte: el rombo queda en el todo" },
    { clave: "generalizacion", tipo: "generalizacion", nombre: "Generalización", tecla: "4", icono: '<path d="M3 11H22"/><path class="h" d="M31 11l-9-5v10z"/>', pista: "De la clase particular a la general" },
    { clave: "realizacion", tipo: "realizacion", nombre: "Realización", tecla: "5", icono: '<path class="d" d="M3 11H22"/><path class="h" d="M31 11l-9-5v10z"/>', pista: "De la clase a la interfaz" },
    { clave: "dependencia", tipo: "dependencia", nombre: "Dependencia", tecla: "6", icono: ICONO_REL(1, '<path d="M25 7l6 4-6 4"/>'), pista: "De quien usa a lo usado" },
    { clave: "ancla", tipo: "ancla", nombre: "Unir nota", tecla: "7", icono: ICONO_REL(1), pista: "De una nota a lo que comenta" },
  ],
  relPorDefecto: (n) => n.type === "nota" ? "ancla" : n.type === "paquete" ? "dependencia" : "asociacion",
  sirve: (e, a, b) => { const p = relacionPosible(e.type, a, b, e.agr); return !p.error && (p.tipo === "ancla") === (e.type === "ancla"); },
  alCargar: () => { const ids = new Set(S.nodes.filter(n => n.type === "clase").map(n => n.id)); for (const e of S.edges) if (e.clase && !ids.has(e.clase)) e.clase = ""; for (const e of S.edges) if (e.xor && !excluyenteDe(e)) e.xor = ""; _firmaRutas = null; },
  alPegar: (e, map) => { for (const k of ["clase", "xor"]) if (e[k]) e[k] = map[e[k]] || ""; },
  medir: medirElemento,
  trazar: (arrastrando) => {
    for (const n of S.nodes) if (n.type === "paquete") n._lleno = contenidos(n).length > 0;
    trazarRutas(arrastrando);
  },
  dibujarNodo: dibujarElemento,
  camino: (e) => pathD(e.pts, 0),
  rayada: (e) => ["realizacion", "dependencia", "ancla"].includes(e.type),
  puntas: puntasClases,
  rotulos: rotulosClases,
  adornos: adornosClases,
  extra: (o) => { const c = o.from && o.clase && getNode(o.clase); const x = o.from && excluyenteDe(o); return (c ? [c.x, c.y, c.w, c.h].join() : "") + (x ? JSON.stringify([x.pts, x.label]) : ""); },
  dondeNombre: (n) => n.type === "paquete" ? (n._lleno ? { x: n.x - n.w / 2 + 70, y: n.y - n.h / 2 + 10 } : { x: n.x, y: n.y + 10 }) : { x: n.x, y: n.y - n.h / 2 + (n._filas ? n._filas[n._filas.length - 1].dy : n.h / 2) },
  alDobleClic: editarRenglon,
  revisar: (nodes, edges) => revisarClases(nodes, edges, contenedorDe),
  panel: panelClases,
};
/* Doble clic en un compartimento: edita ese renglón o, más abajo del último, agrega uno. Vacío, lo borra */
function editarRenglon(t, w) {
  const g = cerca(t, "[data-id]"), n = g && getNode(g.getAttribute("data-id"));
  if (!n) return false;
  if (n.type === "naria") return true;              // no tiene nombre que editar
  if (!n._comps) return false;
  const dy = w.y - (n.y - n.h / 2), c = n._comps.slice().reverse().find(x => dy >= x.dy);
  if (!c) return false;
  const filas = renglonesDe(n[c.campo]), i = Math.min(filas.length, Math.max(0, Math.floor((dy - c.dy - 5) / RENGLON)));
  S.sel = [n.id]; S.selEdges = []; render();
  editarEnLaHoja(n.x, n.y - n.h / 2 + c.dy + 5 + (i + .5) * RENGLON - (i === filas.length && i ? 5 : 0), filas[i] || "", Math.max(170, n.w * S.zoom), v => {
    if (v.trim()) filas[i] = v; else filas.splice(i, 1);
    n[c.campo] = filas.join("\n");
  });
  return true;
}
/* Una clase nueva para la asociación, al costado de la línea */
function nuevaClaseAsociacion(e) {
  const m = tramoMayor(e), acostada = Math.abs(m.dx) >= Math.abs(m.dy);
  const n = nuevoNodo("clase", snapV(m.x + (acostada ? 0 : 160)), snapV(m.y + (acostada ? 110 : 0)), { label: "ClaseAsociación" });
  S.nodes.push(n); e.clase = n.id;
}
function panelClases(o) {
  const nombre = { de: o, k: "label", et: "Nombre", tipo: "texto" };
  if (!o.from) {
    if (o.type === "nota") return [{ titulo: "Nota", campos: [{ de: o, k: "label", et: "Texto", tipo: "area", filas: 5 }], pista: "Con «Unir nota» se la une a lo que comenta (7.2.4)." }];
    if (o.type === "naria") return [{ titulo: "Asociación n-aria", campos: [nombre], pista: "Unila con «Asociación» a cada clase que participa: tres o más (11.5.4)." }];
    if (o.type === "paquete") return [{ titulo: "Paquete", campos: [nombre], pista: "Lo que está adentro se mueve con él y comparte su espacio de nombres. El nombre pasa a la pestaña cuando tiene algo adentro." }];
    const area = (k, et) => ({ de: o, k, et, tipo: "area", filas: Math.min(12, Math.max(3, String(o[k]).split("\n").length + 1)) });
    const cabeza = { titulo: UML.tipos[o.type].nombre, campos: [nombre, { de: o, k: "estereotipo", et: "Estereotipo", tipo: "texto" }] };
    if (o.type !== "dato") cabeza.campos.push({ de: o, k: "abstracta", et: "Abstracta (en cursiva)", tipo: "casilla" });
    if (o.type === "clase") cabeza.campos.push({ de: o, k: "activa", et: "Activa (doble borde a los costados)", tipo: "casilla" });
    if (o.type === "dato") cabeza.campos.push({ de: o, k: "primitivo", et: "Primitivo («primitive»)", tipo: "casilla" });
    const s = [cabeza];
    if (o.type === "enum") s.push({ titulo: "Literales", campos: [area("lits", "Uno por renglón")] });
    const seccion = (titulo, ver, k, pista) => s.push({ titulo, campos: [{ de: o, k: ver, et: "Mostrar", tipo: "casilla" }].concat(o[ver] ? [area(k, "Uno por renglón")] : []), pista: o[ver] ? pista : "" });
    seccion("Atributos", "verAttrs", "attrs", "<code>+ nombre: Tipo [0..1] = valor {readOnly}</code><br>Visibilidad: <code>+ - # ~</code>. Con <code>/</code> es derivado y con <code>static</code> adelante sale subrayado.");
    seccion("Operaciones", "verOps", "ops", "<code>+ nombre(p: Tipo, q: Tipo): Tipo</code>");
    if (o.type === "clase") seccion("Recepciones", "verRecs", "recs", "Las señales que atiende, escritas como operaciones.");
    return s;
  }
  const a = getNode(o.from.id), b = getNode(o.to.id), nom = (n) => n.type === "naria" ? "el rombo" : n.label.trim() || "sin nombre", H = (n) => `<b>${esc(nom(n))}</b>`;
  if (o.type === "ancla") return [{ titulo: "Unión de nota", campos: [], pista: `Une ${H(a)} con ${H(b)}.` }];
  const trazado = { de: o, k: "recta", et: "Línea recta (sin ángulos)", tipo: "casilla", poner: v => { o.recta = v; delete o.manual; } };
  const forma = { titulo: "Trazado", campos: o.from.id === o.to.id ? [] : [trazado], pista: "En ángulo recto, cada tramo se puede correr con el mouse." };
  if (o.manual) forma.campos.push({ tipo: "boton", id: "f-ruta", et: "Volver a la ruta automática", al: () => { rutaAuto(o); delete o.variant; } });
  const invertir = { tipo: "boton", id: "f-invertir", et: "Invertir el sentido", al: () => { [o.from, o.to] = [o.to, o.from]; delete o.manual; if (o.lectura) o.lectura = o.lectura === "ida" ? "vuelta" : "ida"; } };
  const t = o.type === "asociacion" ? (o.agr === "compuesta" ? "Composición" : o.agr ? "Agregación" : "Asociación") : { generalizacion: "Generalización", realizacion: "Realización", dependencia: "Dependencia" }[o.type];
  const s = [{ titulo: t, campos: [nombre], pista: o.agr ? `El todo es ${H(a)} y la parte, ${H(b)}.` : `De ${H(a)} a ${H(b)}.` }];
  if (o.type === "dependencia") s[0].campos.unshift({ de: o, k: "clave", et: "Palabra clave", tipo: "texto", pista: "use, create, call, import…" });
  if (o.type !== "asociacion") {
    if (o.type === "dependencia" || relacionPosible(o.type, b, a).tipo === o.type && !relacionPosible(o.type, b, a).invertir) s[0].campos.push(invertir);
    return s.concat(forma);
  }
  s[0].campos.push({ de: o, k: "lectura", et: "Se lee", tipo: "opcion", tabla: { "": "Sin indicar", ida: "Hacia " + nom(b), vuelta: "Hacia " + nom(a) } });
  if (a.type !== "naria" && b.type !== "naria") {
    s[0].campos.push({ de: o, k: "agr", et: "Tipo", tipo: "opcion", tabla: { "": "Asociación", compartida: "Agregación (rombo hueco)", compuesta: "Composición (rombo lleno)" } });
    if (o.agr) s[0].campos.push(Object.assign(invertir, { et: "Cambiar cuál es el todo" }));
    const otras = S.edges.filter(x => x !== o && x.type === "asociacion" && [x.from.id, x.to.id].some(id => id === a.id || id === b.id)), par = excluyenteDe(o) || S.edges.find(x => excluyenteDe(x) === o);
    if (otras.length) s[0].campos.push({ id: "f-xor", de: { xor: par ? par.id : "" }, k: "xor", et: "Excluyente con", tipo: "opcion", tabla: Object.assign({ "": "Ninguna" }, Object.fromEntries(otras.map(x => [x.id, [x.from.id, x.to.id].map(id => nom(getNode(id))).join(" – ") + (x.label.trim() ? `: ${x.label.trim()}` : "")]))),
      poner: (v) => { for (const x of S.edges) if (excluyenteDe(x) === o) x.xor = ""; o.xor = v; } });
    if (otras.length) s[0].pista += " «Excluyente con» dibuja un <b>{xor}</b>: cada objeto está en una de las dos asociaciones y no en ambas (7.6.4).";
  }
  for (const [x, n, q] of [[o.from, a, "de"], [o.to, b, "a"]]) if (n.type !== "naria") s.push({ titulo: "Extremo en " + nom(n), campos: [
    { id: `f-${q}-mult`, de: x, k: "mult", et: "Multiplicidad", tipo: "texto", pista: "1, 0..1, 1..*" }, { id: `f-${q}-rol`, de: x, k: "rol", et: "Rol", tipo: "texto", pista: "+titular" },
    { id: `f-${q}-nav`, de: x, k: "nav", et: "Navegable", tipo: "opcion", tabla: { "": "Sin especificar", si: "Sí (flecha)", no: "No (×)" } },
    { id: `f-${q}-cal`, de: x, k: "cal", et: "Calificador", tipo: "texto", pista: "numero: Integer" }] });
  if (a.type !== "naria" && b.type !== "naria") {
    const clases = S.nodes.filter(n => n.type === "clase");
    s.push({ titulo: "Clase asociación", campos: [{ de: o, k: "clase", et: "Es la clase", tipo: "opcion", tabla: Object.assign({ "": "Ninguna" }, Object.fromEntries(clases.map(n => [n.id, n.label || "sin nombre"]))) }]
      .concat(o.clase && getNode(o.clase) ? [] : [{ tipo: "boton", id: "f-crear-clase", et: "Crear una", al: () => nuevaClaseAsociacion(o) }]), pista: "Para los atributos que son de la relación y no de una de las clases." });
  }
  return s.concat(forma);
}
