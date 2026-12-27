/* ======================= la secuencia contra las clases =======================
   Lo que un diagrama de secuencia le pide a cada clase tiene que estar en el de clases: que la clase
   exista (17.3.4), que tenga la operación, con el mismo nombre (17.12.18.7, signature_refer_to) y con
   los argumentos que corresponden a sus parámetros (signature_is_operation_request).
   Sin DOM: lo prueba tests/unidades/cruce.test.js. Los dos documentos llegan como se guardan. */

/* De un documento de otra herramienta sólo se usan textos: lo que no lo sea se descarta */
function docLeible(d) {
  const lista = (x) => (Array.isArray(x) ? x : []).filter(o => o && typeof o === "object" && !Array.isArray(o) && typeof o.type === "string");
  const nodes = lista(d && d.nodes).map(n => {
    const r = Object.assign({}, n);
    for (const k of ["label", "attrs", "ops", "recs"]) r[k] = typeof n[k] === "string" ? n[k] : "";
    return r;
  });
  const extremo = (x) => x && typeof x === "object" ? x : {};
  return { nodes, edges: lista(d && d.edges).map(e => Object.assign({}, e, { label: typeof e.label === "string" ? e.label : "", from: extremo(e.from), to: extremo(e.to) })) };
}
/* A qué clase representa una línea de vida: { clase, coleccion } o null si no lo dice.
   LP(*) : Pago es la colección de pagos y no un pago; también lo son LP[*] y : List<Pago>. En cambio
   LP(i) es uno de ellos. Sin dos puntos, vale el nombre si es el de una clase (existe). */
function claseDeLinea(n, existe) {
  const r = leerLineaDeVida(n.label);
  if (r.error) return null;
  const g = /^(?:List|Lista|Set|Conjunto|Collection|Colecci[oó]n|ArrayList|Array)\s*<\s*(.+?)\s*>$/i.exec(r.tipo) || /^(.+?)\s*\[(?:\d+\.\.)?\*?\]$/.exec(r.tipo);
  const clase = g ? g[1] : r.tipo || (existe && existe(r.nombre) ? r.nombre : "");
  return clase ? { clase, coleccion: !!g || r.selector === "*" || /\(\s*\*\s*\)$/.test(r.nombre) } : null;
}
const DE_COLECCION = new Set(["create", "crear", "new", "destroy", "destruir", "add", "agregar", "rem", "remove", "quitar", "eliminar", "get", "getall", "obtener", "set", "next", "siguiente", "hasnext", "first", "primero", "size", "cantidad", "contains", "contiene", "isempty", "estavacia", "iterator"]);
const CONSTRUCTORES = new Set(["create", "crear", "new", "<<create>>", "«create»"]), DESTRUCTORES = new Set(["destroy", "destruir", "delete", "«destroy»"]);
const parejo = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/* Cuántos cambios de una letra hay entre dos nombres, hasta 3 */
function distancia(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let fila = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i];
    for (let j = 1; j <= b.length; j++) nueva[j] = Math.min(fila[j] + 1, nueva[j - 1] + 1, fila[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    fila = nueva;
  }
  return Math.min(3, fila[b.length]);
}
const parecido = (t, nombres) => nombres.find(x => { const a = parejo(t), b = parejo(x); return a === b || a.length > 4 && distancia(a, b) <= 2; }) || "";

/* Cuántos argumentos acepta una operación: los parámetros in e inout, menos los que tienen valor por defecto */
const ABREVIADO = /^(…|\.{2,})$/;                 // create(…): los argumentos se dejaron para después
function aridadDe(op) {
  if (op.params.some(x => ABREVIADO.test(x.nombre))) return { min: 0, max: Infinity };
  const p = op.params.filter(x => x.dir === "in" || x.dir === "inout");
  return { min: p.filter(x => !x.defecto).length, max: p.length };
}
/* Las clases del diagrama por nombre, cada una con lo suyo y lo que hereda (9.2.3.2) */
function indiceDeClases(cla) {
  const porNombre = new Map(), porId = new Map(cla.nodes.map(n => [n.id, n]));
  for (const n of cla.nodes) if (esClasificador(n) && n.label.trim() && !porNombre.has(n.label.trim())) porNombre.set(n.label.trim(), n);
  const padres = (n) => cla.edges.filter(e => (e.type === "generalizacion" || e.type === "realizacion") && e.from.id === n.id).map(e => porId.get(e.to.id)).filter(Boolean);
  const linaje = (n) => { const v = []; for (const c = [n]; c.length;) { const x = c.shift(); if (!v.includes(x)) { v.push(x); c.push(...padres(x)); } } return v; };
  const operaciones = (n, conRecs) => linaje(n).flatMap(c => ["ops"].concat(conRecs ? "recs" : []).flatMap(k => renglonesDe(c[k]).map(t => ({ clase: c, texto: t.trim(), op: leerOperacion(t) })))).filter(o => !o.op.error);
  const duenio = (nombre) => [...porNombre].filter(([, n]) => operaciones(n).some(o => o.clase === n && o.op.nombre === nombre)).map(([k]) => k)[0] || "";
  return { porNombre, linaje, operaciones, duenio };
}

/* Compara. Devuelve { obs, ajena, faltan, sinUso, comparados }:
     obs       [{ id, nivel, clausula, texto, agregar? }]; agregar = { clase, renglon } es lo que lo resuelve
     ajena     la mayoría de las clases de la secuencia no está: es de otro diagrama y va un solo aviso
     sinUso    [{ clase, ops }] de las clases que participan */
function compararConClases(secuencia, clasesDoc) {
  const s = docLeible(secuencia), I = indiceDeClases(docLeible(clasesDoc)), obs = [], ya = new Map(), usadas = new Set();
  const porId = new Map(s.nodes.map(n => [n.id, n])), de = new Map();
  /* una sola observación por cosa que falta, aunque se la pida diez veces */
  const ver = (clave, o) => { if (ya.has(clave)) ya.get(clave).veces++; else { o.veces = 1; ya.set(clave, o); obs.push(o); } };
  const lineas = s.nodes.filter(n => n.type === "linea").sort((a, b) => a.x - b.x);
  for (const n of lineas) {
    const r = claseDeLinea(n, t => I.porNombre.has(t));
    if (r) de.set(n.id, Object.assign(r, { n: I.porNombre.get(r.clase) }));
    else ver("sin" + n.id, { id: n.id, nivel: "sugerencia", clausula: "17.3.4", texto: `La línea «${n.label.trim()}» no dice de qué clase es (nombre : Clase), así que sus mensajes no se comparan` });
  }
  const pedidas = [...new Set([...de.values()].map(r => r.clase))], faltan = pedidas.filter(c => !I.porNombre.has(c));
  const base = { faltan, sinUso: [], comparados: 0 };
  if (pedidas.length > 1 && faltan.length > pedidas.length / 2)
    return Object.assign(base, { ajena: true, obs: [{ id: lineas[0].id, nivel: "error", clausula: "17.3.4", veces: 1, texto: `Parecen ser de trabajos distintos: de las ${pedidas.length} clases de esta secuencia, ${faltan.length} no están en el diagrama de clases (${faltan.join(", ")})` }] });
  for (const c of faltan) {
    const n = lineas.find(l => de.has(l.id) && de.get(l.id).clase === c), p = parecido(c, [...I.porNombre.keys()]);
    ver("clase" + c, { id: n.id, nivel: "error", clausula: "17.3.4", texto: `La clase «${c}» no está en el diagrama de clases${p ? `: ¿es «${p}»?` : ""}`, agregar: p ? null : { clase: c, renglon: "" } });
  }
  for (const m of s.edges.filter(e => ["sinc", "asinc", "crear", "destruir"].includes(e.type)).sort((a, b) => a.y - b.y)) {
    const r = de.get(m.to.id), quien = de.get(m.from.id);
    if (!r || !r.n) continue;
    const t = m.label.trim(), p = leerPedido(t);
    if (p.error || p.nombre === "*") continue;
    base.comparados++;
    const nace = m.type === "crear" || CONSTRUCTORES.has(p.nombre.toLowerCase()), nombre = `«${p.nombre}»`;
    if (r.coleccion) {
      if (!DE_COLECCION.has(p.nombre.toLowerCase())) ver("col" + r.clase + p.nombre, { id: m.id, nivel: "sugerencia", clausula: "17.12.18.7", texto: `${nombre} se le pide a la lista de «${r.clase}» y no a uno de sus elementos: si es de «${r.clase}», va a la línea de un elemento, como L(i) : ${r.clase}` });
      continue;
    }
    if (nace && (r.n.abstracta || r.n.type === "interfaz")) ver("abs" + r.clase, { id: m.id, nivel: "error", clausula: "9.2.3.2", texto: `Se crea un objeto de «${r.clase}», que es ${r.n.type === "interfaz" ? "una interfaz" : "abstracta"} y no tiene instancias propias: se crea una de sus clases concretas` });
    const todas = I.operaciones(r.n, m.type === "asinc"), iguales = todas.filter(o => o.op.nombre === p.nombre);
    iguales.forEach(o => usadas.add(o.clase.id + "|" + o.texto));
    if (!iguales.length) {
      if (nace || m.type === "destruir" || DESTRUCTORES.has(p.nombre.toLowerCase())) continue;      // crear y destruir no hace falta escribirlos
      const q = parecido(p.nombre, todas.map(o => o.op.nombre)), otra = q ? "" : I.duenio(p.nombre), args = p.args.map((a, i) => nombreDeParametro(a, i));
      ver("op" + r.clase + p.nombre, { id: m.id, nivel: "error", clausula: "17.12.18.7", texto: `«${r.clase}» no tiene la operación ${nombre}${q ? `: ¿es «${q}»?` : otra ? ` (sí está en «${otra}»)` : ""}`, agregar: q && parejo(q) === parejo(p.nombre) ? null : { clase: r.clase, renglon: `+ ${p.nombre}(${args.join(", ")})` } });
      continue;
    }
    // m sin paréntesis o con puntos suspensivos no dice cuántos argumentos lleva
    if (t.includes("(") && !p.args.some(a => ABREVIADO.test(a))) {
      const k = p.args.length, L = iguales.map(o => aridadDe(o.op));
      if (!L.some(a => k >= a.min && k <= a.max)) ver("ar" + r.clase + p.nombre + k, { id: m.id, nivel: "error", clausula: "17.12.18.7", texto: `«${t}» lleva ${k === 1 ? "1 argumento" : k + " argumentos"} y en «${iguales[0].clase.label.trim()}» la operación es ${iguales.map(o => o.texto.replace(/^static\s+/, "")).join(" o ")}` });
    }
    // privada, sólo la propia clase; protegida, también las que heredan
    if (quien && quien.clase !== r.clase) {
      const suya = quien.n ? I.linaje(quien.n) : [], veda = (o) => o.op.vis === "-" || o.op.vis === "#" && !suya.includes(o.clase);
      if (iguales.every(veda)) ver("vis" + r.clase + p.nombre + quien.clase, { id: m.id, nivel: "error", clausula: "7.4.3", texto: `«${quien.clase}» le pide ${nombre} a «${r.clase}», pero ahí es ${iguales[0].op.vis === "-" ? "privada (-)" : "protegida (#)"}` });
    }
  }
  for (const c of new Set([...de.values()].filter(r => r.n && !r.coleccion).map(r => r.n))) {
    const ops = I.operaciones(c).filter(o => o.clase === c && !usadas.has(c.id + "|" + o.texto) && !CONSTRUCTORES.has(o.op.nombre.toLowerCase()) && !DESTRUCTORES.has(o.op.nombre.toLowerCase())).map(o => o.op.nombre + "()");
    if (ops.length) base.sinUso.push({ clase: c.label.trim(), ops });
  }
  return Object.assign(base, { ajena: false, obs });
}
/* El argumento, si sirve de nombre de parámetro; un valor ("Ana", 14) no */
const nombreDeParametro = (a, i) => { const m = /^([\p{L}_][\p{L}\d_]*)(\s*=.*)?$/u.exec(a); return m ? m[1] : "p" + (i + 1); };

/* Escribe en el documento de clases lo que falta: { clase, renglon }. La clase se crea si no está */
function agregarAClases(doc, { clase, renglon }) {
  let n = doc.nodes.find(x => x && esClasificador(x) && String(x.label || "").trim() === clase);
  if (!n) {
    const xs = doc.nodes.filter(x => x && typeof x.y === "number"), ids = new Set(doc.nodes.concat(doc.edges || []).map(x => x && x.id));
    let k = 1; while (ids.has("n" + k)) k++;
    n = { id: "n" + k, type: "clase", label: clase, x: xs.length ? Math.min(...xs.map(x => x.x)) : 0, y: xs.length ? Math.max(...xs.map(x => x.y + (x.h || 160))) + 60 : 0, attrs: "", ops: "" };
    doc.nodes.push(n);
  }
  if (renglon) { n.ops = (String(n.ops || "").trimEnd() + "\n" + renglon).trim(); n.verOps = true; }
  return doc;
}
/* Lo que la secuencia dice de cada clase, para las tarjetas CRC: a quiénes les manda mensajes (sus
   colaboradores) y qué le piden. Map(clase -> { a: [clases], le: [operaciones] }) */
function vistoEnSecuencia(secuencia) {
  const s = docLeible(secuencia), de = new Map(), r = new Map(), ficha = (c) => { if (!r.has(c)) r.set(c, { a: [], le: [] }); return r.get(c); }, pon = (l, x) => { if (!l.includes(x)) l.push(x); };
  for (const n of s.nodes) if (n.type === "linea") { const c = claseDeLinea(n, () => true); if (c) de.set(n.id, c); }
  for (const m of s.edges.filter(e => ["sinc", "asinc", "crear", "destruir"].includes(e.type)).sort((a, b) => a.y - b.y)) {
    const a = de.get(m.from.id), b = de.get(m.to.id), p = leerPedido(m.label);
    if (a && b && a.clase !== b.clase && !a.coleccion) pon(ficha(a.clase).a, b.clase);
    if (b && !b.coleccion && a !== b && !p.error && !CONSTRUCTORES.has(p.nombre.toLowerCase()) && !DESTRUCTORES.has(p.nombre.toLowerCase())) pon(ficha(b.clase).le, p.nombre + "()");
  }
  return r;
}
