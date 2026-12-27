/* La secuencia contra las clases (src/uml/cruce.js), sin navegador. El caso es inventado: una biblioteca. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { cargar, clonar } = require("./cargar");
const c = cargar("src/uml/sintaxis.js", "src/uml/grafos.js", "src/uml/cruce.js");

const N = (id, type, label, mas) => Object.assign({ id, type, label, x: 0, y: 0 }, mas), E = (id, type, a, b, mas) => Object.assign({ id, type, from: { id: a }, to: { id: b }, label: "" }, mas);
const CLASES = { nodes: [
  N("a", "clase", "UIPrestar", { ops: "+mostrar(libros)" }), N("b", "clase", "CTRLPrestar", { ops: "+buscar(titulo)\n+prestar(libro: Libro, dias: int = 7)\n-anotar()" }),
  N("c", "clase", "Libro", { ops: "+estaLibre(fecha)\n+getTitulo(): String\n+avisar()", abstracta: true }), N("d", "clase", "LibroRaro", { ops: "#revisar()" }), N("e", "interfaz", "Avisable", { ops: "+avisarA(correo)" }),
], edges: [E("h", "generalizacion", "d", "c"), E("r", "realizacion", "c", "e")] };
const LINEAS = [N("u", "actor", "Bibliotecaria"), N("1", "linea", "ui : UIPrestar"), N("2", "linea", "ctrl : CTRLPrestar"), N("3", "linea", "LL(*) : Libro"), N("4", "linea", "LL(i) : Libro"), N("5", "linea", "r : LibroRaro")];
let y = 0;
const M = (type, a, b, label) => E("m" + (y += 10), type, a, b, { y, label });
const comparar = (ms, clases = CLASES, lineas = LINEAS) => clonar(c.compararConClases({ nodes: lineas, edges: ms }, clases));
const faltas = (...a) => comparar(...a).obs.map(o => [o.clausula, o.nivel, o.texto]);

test("lo que coincide no tiene observaciones: herencia, listas, valores por defecto, puntos suspensivos y respuestas", () => {
  assert.deepEqual(faltas([M("sinc", "u", "1", "mostrar(…)"), M("sinc", "1", "2", "buscar(titulo)"), M("sinc", "2", "3", "get(i)"), M("sinc", "2", "4", "estaLibre(hoy)"), M("resp", "4", "2", "si"),
    M("sinc", "1", "2", "prestar(libro)"), M("sinc", "1", "2", "prestar(libro, 14)"), M("sinc", "2", "2", "anotar()"), M("sinc", "2", "5", "estaLibre(hoy)"), M("sinc", "2", "5", "avisarA(correo)"),
    M("sinc", "2", "5", "getTitulo"), M("crear", "2", "5", "create(titulo)"), M("destruir", "2", "1", "destroy()"), M("sinc", "2", "u", "cualquiera()")]), []);
});
test("una operación que falta se dice una vez, con cuántas la piden y el renglón que la agrega", () => {
  const r = comparar([M("sinc", "2", "4", "prestarA(socio, 3)"), M("sinc", "2", "4", "prestarA(otro, 5)")]);
  assert.equal(r.obs.length, 1); assert.equal(r.obs[0].veces, 2); assert.equal(r.comparados, 2);
  assert.deepEqual(r.obs[0].agregar, { clase: "Libro", renglon: "+ prestarA(socio, p2)" });
  const doc = clonar(c.agregarAClases(clonar(CLASES), r.obs[0].agregar)); assert.match(doc.nodes[2].ops, /\n\+ prestarA\(socio, p2\)$/);
  assert.deepEqual(comparar([M("sinc", "2", "4", "prestarA(socio, 3)")], doc).obs, []);
});
test("si la operación está en otra clase lo dice, y una operación abreviada acepta cualquier cantidad", () => {
  assert.match(faltas([M("sinc", "1", "2", "revisar()")])[0][2], /sí está en «LibroRaro»/);
  const abrev = { nodes: CLASES.nodes.map(n => n.id === "b" ? { ...n, ops: "+create(…)\n+buscar(...)" } : n), edges: CLASES.edges };
  assert.deepEqual(faltas([M("crear", "1", "2", "create(a, b, c)"), M("sinc", "1", "2", "buscar(x)")], abrev), []);
});
test("un nombre parecido se pregunta en vez de darlo por nuevo", () => {
  assert.match(faltas([M("sinc", "2", "4", "estalibre(f)")])[0][2], /¿es «estaLibre»\?/); assert.match(faltas([M("sinc", "1", "2", "buscra(t)")])[0][2], /¿es «buscar»\?/);
  assert.match(faltas([], CLASES, LINEAS.slice(0, 5).concat(N("9", "linea", "x : LibrosRaro")))[0][2], /¿es «LibroRaro»\?/);
});
test("argumentos de más o de menos", () => {
  const r = faltas([M("sinc", "1", "2", "buscar(titulo, autor)"), M("sinc", "1", "2", "prestar()")]);
  assert.deepEqual(r.map(x => x[0]), ["17.12.18.7", "17.12.18.7"]); assert.match(r[0][2], /lleva 2 argumentos.*buscar\(titulo\)/); assert.match(r[1][2], /lleva 0 argumentos/);
});
test("a la colección se le pide lo de una colección, y a un elemento lo suyo", () => {
  const r = faltas([M("sinc", "2", "3", "estaLibre(hoy)")]); assert.deepEqual(r.map(x => x.slice(0, 2)), [["17.12.18.7", "sugerencia"]]); assert.match(r[0][2], /L\(i\) : Libro/);
  for (const t of ["LL[*] : Libro", ": List<Libro>", "libros : Libro[*]"]) assert.deepEqual(faltas([M("sinc", "2", "3", "add(x)")], CLASES, LINEAS.map(l => l.id === "3" ? N("3", "linea", t) : l)), [], t);
  for (const op of ["get(i)", "add(x)", "rem(x)"]) assert.deepEqual(faltas([M("sinc", "2", "3", op)]), [], op);       // las tres de la cátedra
});
test("privada, protegida y clases que no se pueden crear", () => {
  assert.deepEqual(faltas([M("sinc", "1", "2", "anotar()")]).map(x => x[0]), ["7.4.3"]); assert.deepEqual(faltas([M("sinc", "2", "5", "revisar()")]).map(x => x[0]), ["7.4.3"]);
  assert.deepEqual(faltas([M("crear", "2", "4", "")]).map(x => x[0]), []);                        // sin rótulo no hay nada que comparar
  assert.deepEqual(faltas([M("crear", "2", "4", "create()")]).map(x => x[0]), ["9.2.3.2"]);
});
test("una secuencia de otro trabajo da un solo aviso; una clase suelta que falta se puede agregar", () => {
  const otras = [N("1", "linea", "a : Turno"), N("2", "linea", "b : Cancha"), N("3", "linea", "ui : UIPrestar")], r = comparar([M("sinc", "1", "2", "reservar()")], CLASES, otras);
  assert.equal(r.ajena, true); assert.equal(r.obs.length, 1); assert.deepEqual(r.faltan, ["Turno", "Cancha"]);
  const una = comparar([M("sinc", "2", "9", "cobrar()")], CLASES, LINEAS.concat(N("9", "linea", "m : Multa")));
  assert.deepEqual(una.obs.map(o => o.agregar), [{ clase: "Multa", renglon: "" }]);
  const doc = c.agregarAClases(clonar(CLASES), una.obs[0].agregar); assert.equal(doc.nodes.length, 6); assert.equal(new Set(doc.nodes.map(n => n.id)).size, 6);
});
test("las operaciones que la secuencia no usa se listan aparte, sin crear ni destruir", () => {
  const r = comparar([M("sinc", "1", "2", "buscar(t)")], { nodes: CLASES.nodes.map(n => n.id === "b" ? { ...n, ops: n.ops + "\n+create()\n+destroy()" } : n), edges: CLASES.edges });
  assert.deepEqual(r.sinUso.find(x => x.clase === "CTRLPrestar").ops, ["prestar()", "anotar()"]);
});
test("un documento mal armado no la rompe", () => {
  for (const mal of [null, {}, { nodes: 3, edges: "x" }, { nodes: [null, 1, { type: "clase", label: 5, ops: {} }, { type: "linea" }], edges: [null, { type: "sinc" }, { type: "generalizacion", from: 3 }] }]) {
    assert.doesNotThrow(() => c.compararConClases(mal, CLASES)); assert.doesNotThrow(() => c.compararConClases({ nodes: LINEAS, edges: [M("sinc", "1", "2", "buscar(t)")] }, mal));
  }
});
