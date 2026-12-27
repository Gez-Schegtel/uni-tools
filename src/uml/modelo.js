/* ======================= el modelo =======================
   nodes: elementos { id, type, x, y (centro), w, h, label, color, … }
   edges: relaciones { id, type, label, from: { id, … }, to: { id, … }, color, … }
   Qué tipos hay y qué más lleva cada uno lo dice UML (herramienta.js de cada página). Lo que
   se calcula al dibujar (el recorrido, las medidas de lo que se ajusta solo) no se guarda. */
const getNode = (id) => S.nodes.find(n => n.id === id);
const getEdge = (id) => S.edges.find(e => e.id === id);
const tieneClave = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const tipoUML = (n) => UML.tipos[n.type];
const CALCULADO = ["pts", "centro", "variant"];
function guardable(o) {
  const r = {};
  for (const k in o) if (k[0] !== "_" && !CALCULADO.includes(k) && o[k] !== undefined) r[k] = o[k];
  if (o.type && UML.tipos[o.type]) for (const k of UML.tipos[o.type].calcula || ["w", "h"]) delete r[k];
  if (o.from) { r.from = Object.assign({}, o.from); r.to = Object.assign({}, o.to); delete r.from.port; delete r.to.port; }
  return r;
}
function docDatos() {
  alDia();                                         // una clase con un renglón más se corre: que se guarde ya corrida
  return { version: VERSION_DOC, herramienta: HERRAMIENTA.clave, nombre: S.nombre, marco: Object.assign({}, S.marco),
  nodes: S.nodes.map(guardable), edges: S.edges.map(guardable), tema: S.tema, hoja: S.hoja };
}
function restore(js) {
  const d = JSON.parse(js);
  S.nodes = d.nodes; S.edges = d.edges; S.tema = Object.assign({}, TEMA_DEF, d.tema); S.hoja = d.hoja || null;
  S.marco = d.marco; S.nombre = d.nombre || NOMBRE_DEF; uidc = d.uidc || proximoUid(S.nodes, S.edges);
  S.sel = S.sel.filter(getNode); S.selEdges = S.selEdges.filter(getEdge);
  alDia();
}
function nuevoNodo(type, x, y, mas) {
  const n = Object.assign({ id: uid("n"), type, x, y, label: "" }, UML.tipos[type].nuevo(), mas);
  medirNodo(n);
  return n;
}
function medirNodo(n) { if (n.type === "nota") medirNota(n); else UML.medir(n); }
/* Medidas y, si la herramienta los tiene, los lugares que salen de otros datos */
const alDia = () => HERRAMIENTA.actualizarDerivados ? HERRAMIENTA.actualizarDerivados() : medirTodo();
function medirTodo() { for (const n of S.nodes) medirNodo(n); }

/* Un archivo mal armado no tumba la página: lo que no se puede dibujar se descarta y lo que falta se
   completa. campos dice qué se acepta y con qué valor por defecto: { mult: "", nav: ["", "si", "no"] } */
function soloCampos(o, campos) {
  const r = {};
  for (const k in campos) {
    const d = campos[k], v = o[k];
    if (Array.isArray(d)) r[k] = d.includes(v) ? v : d[0];                          // una opción de la lista
    else if (typeof d === "function") r[k] = d(v);
    else if (typeof d === "number") r[k] = Math.max(-1e6, Math.min(1e6, num(v, d)));
    else if (typeof d === "boolean") r[k] = typeof v === "boolean" ? v : d;
    else r[k] = typeof v === "string" ? v.slice(0, 4000) : d;
  }
  return r;
}
function completarNodo(n) {
  if (!esObj(n) || typeof n.type !== "string" || !tieneClave(UML.tipos, n.type)) return null;
  const T = UML.tipos[n.type], def = T.nuevo();
  const r = Object.assign({ id: n.id, type: n.type }, soloCampos(n, Object.assign({ x: 0, y: 0, label: "" }, def, T.campos)));
  for (const k of ["w", "h"]) if (k in def) r[k] = Math.max(20, r[k]);
  const c = soloColores(n.color); if (c) r.color = c;
  return r;
}
function completarRelacion(e) {
  if (!esObj(e) || !esObj(e.from) || !esObj(e.to) || typeof e.type !== "string" || !tieneClave(UML.relaciones, e.type)) return null;
  const R = UML.relaciones[e.type], extremo = (x) => {
    const r = soloCampos(x, UML.extremo || {});
    if (typeof x.id === "string") r.id = x.id; else if (UML.suelto) { r.x = num(x.x, 0); if (x.puerta === true) r.puerta = true; }
    return r;
  };
  const r = Object.assign({ id: e.id, type: e.type, from: extremo(e.from), to: extremo(e.to) }, soloCampos(e, Object.assign({ label: "" }, R.campos)));
  if (UML.tramos && esObj(e.manual) && sonLineas(e.manual.c)) r.manual = { c: e.manual.c.slice() };
  const c = soloColores(e.color); if (c) r.color = c;
  return r;
}
function cargarDoc(d, desdeArchivo) {
  const lista = (x) => Array.isArray(x) ? x : [];
  S.nodes = lista(d.nodes).map(completarNodo).filter(Boolean);
  S.edges = lista(d.edges).map(completarRelacion).filter(Boolean);
  S.tema = Object.assign({}, TEMA_DEF, soloColores(d.tema) || {});
  S.hoja = hojaValida(d.hoja);
  const m = esObj(d.marco) ? d.marco : {};
  S.marco = { ver: typeof m.ver === "boolean" ? m.ver : UML.conMarco, nombre: typeof m.nombre === "string" ? m.nombre.slice(0, 200) : "" };
  S.nombre = limpiarNombre(desdeArchivo || d.nombre || NOMBRE_DEF);
  uidc = proximoUid(S.nodes, S.edges);
  const vistos = new Set(), rep = sanearIds(S.nodes, "n", vistos) + sanearIds(S.edges, "e", vistos);
  const ids = new Set(S.nodes.map(n => n.id));
  // sin los extremos (o con una relación que la norma no permite entre esos dos) no hay nada que dibujar
  S.edges = S.edges.filter(e => (e.from.id || e.to.id) && [e.from, e.to].every(x => x.id ? ids.has(x.id) : UML.suelto) && UML.sirve(e, getNode(e.from.id), getNode(e.to.id)));
  if (UML.alCargar) UML.alCargar();
  if (rep) setTimeout(() => toast("Se renumeraron " + rep + " ids repetidos"), 60);
  S.sel = []; S.selEdges = [];
  alDia();
}
function insertar(cop, desp) {
  const map = {}, nuevos = [], { dx, dy } = UML.corrimiento ? UML.corrimiento(cop, desp) : { dx: desp, dy: desp };
  for (const n of cop.nodes) {
    const c = clonar(guardable(n)); c.id = map[n.id] = uid("n"); c.x += dx; c.y += dy;
    S.nodes.push(c); medirNodo(c); nuevos.push(c.id);
  }
  for (const e of cop.edges) map[e.id] = uid("e");  // antes de copiarlas: una puede nombrar a otra
  for (const e of cop.edges) {
    const c = clonar(guardable(e)); c.id = map[e.id];
    for (const x of [c.from, c.to]) if (x.id) x.id = map[x.id]; else x.x += dx;
    if (c.manual) c.manual.c = c.manual.c.map(v => v + desp);      // las dos coordenadas se corren lo mismo
    if (UML.alPegar) UML.alPegar(c, map, dx, dy);
    S.edges.push(c);
  }
  S.sel = nuevos; S.selEdges = [];
}
/* Lo que contiene un sistema o un paquete: lo que está entero adentro de su recuadro */
const esContenedor = (n) => !!tipoUML(n).contiene;
function contenidos(n) {
  const R = rectOf(n);
  return S.nodes.filter(m => { if (m === n) return false; const q = rectOf(m); return q.l >= R.l && q.r <= R.r && q.t >= R.t && q.b <= R.b && !(esContenedor(m) && m.w * m.h >= n.w * n.h); });
}
/* El id del contenedor más chico que encierra al elemento, o "": el espacio de nombres de una clase
   (7.4) o el estado compuesto del que otro es subestado */
function contenedorDe(n) {
  const R = rectOf(n);
  let r = "", area = Infinity;
  for (const p of S.nodes) if (p !== n && esContenedor(p) && p.w * p.h < area && !(esContenedor(n) && n.w * n.h >= p.w * p.h)) {
    const P = rectOf(p);
    if (R.l >= P.l && R.r <= P.r && R.t >= P.t && R.b <= P.b) { r = p.id; area = p.w * p.h; }
  }
  return r;
}
