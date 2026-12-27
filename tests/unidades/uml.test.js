/* Sintaxis y reglas de UML 2.5.1 (src/uml, src/casos, src/clases, src/secuencia), sin navegador.
   Los ejemplos marcados con su cláusula están tomados de la norma (OMG formal/2017-12-05). */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { cargar, clonar } = require("./cargar");

const u = cargar("src/uml/sintaxis.js", "src/uml/grafos.js");
const casos = cargar("src/uml/sintaxis.js", "src/uml/grafos.js", "src/casos/reglas.js");
const clases = cargar("src/uml/sintaxis.js", "src/uml/grafos.js", "src/clases/reglas.js");
const sec = cargar("src/uml/sintaxis.js", "src/uml/grafos.js", "src/secuencia/reglas.js");
const vale = (f, t) => { const r = clonar(f(t)); assert.equal(r.error, undefined, `«${t}»: ${r.error}`); return r; };
const noVale = (f, t, re) => { const r = f(t); assert.ok(r.error, `«${t}» no debería valer`); if (re) assert.match(r.error, re, t); };
const clausulas = (obs) => clonar(obs).map(o => o.clausula).sort();

/* ---------- 7.5.4 ---------- */
test("multiplicidad: rangos, equivalencias y adornos de la norma", () => {
  const m = (t) => { const r = vale(u.leerMultiplicidad, t); return [r.min, r.max]; };
  assert.deepEqual(m("1"), [1, 1]); assert.deepEqual(m("1..1"), [1, 1]);
  assert.deepEqual(m("*"), [0, Infinity]); assert.deepEqual(m("0..*"), [0, Infinity]);
  assert.deepEqual(m("0..1"), [0, 1]); assert.deepEqual(m(" 2 .. 5 "), [2, 5]);
  m("1..* {ordered, nonunique}"); m("* {unique}"); m("1..MAX");
  for (const t of ["", "5..2", "*..1", "1..2..3", "1,3", "-1", "1..", "a b", "1..* {readOnly}", "1 {ordered, unordered}"]) noVale(u.leerMultiplicidad, t);
  noVale(u.leerMultiplicidad, "1, 5..7", /comas/); noVale(u.leerMultiplicidad, "5..2", /mínimo/);
});

/* ---------- 9.5.4 / 9.5.5 ---------- */
test("atributos: los ejemplos de la norma se leen enteros", () => {
  assert.equal(vale(u.leerAtributo, "name: String").tipo, "String");
  const s = vale(u.leerAtributo, "+size: Integer[0..1]");
  assert.deepEqual([s.vis, s.nombre, s.tipo, s.mult], ["+", "size", "Integer", { min: 0, max: 1 }]);
  const a = vale(u.leerAtributo, "/area: Integer {readOnly}");
  assert.deepEqual([a.derivado, a.nombre, a.mods], [true, "area", ["readOnly"]]);
  assert.equal(vale(u.leerAtributo, "height: Integer = 5").defecto, "5");
  assert.deepEqual(vale(u.leerAtributo, "id {redefines name}").mods, ["redefines name"]);
  assert.equal(vale(u.leerAtributo, "^+size: Integer[0..1]").heredado, true);
  assert.deepEqual([vale(u.leerAtributo, "/width").derivado, vale(u.leerAtributo, "shape: Rectangle").nombre], [true, "shape"]);
});
test("atributos: combinaciones y errores", () => {
  const t = vale(u.leerAtributo, "static -cuentas : Map<String, List<int>> [0..*] = {} {ordered, readOnly}");
  assert.deepEqual([t.estatico, t.vis, t.tipo, t.mods], [true, "-", "Map<String, List<int>>", ["ordered", "readOnly"]]);
  assert.equal(vale(u.leerAtributo, 'saludo: String = "a: {b} = c"').defecto, '"a: {b} = c"');
  noVale(u.leerAtributo, "", /nombre/); noVale(u.leerAtributo, "+", /nombre/); noVale(u.leerAtributo, "edad:", /tipo/);
  noVale(u.leerAtributo, "edad: int[5..1]", /mínimo/); noVale(u.leerAtributo, "edad: int[1", /corchete/);
  noVale(u.leerAtributo, "edad: int =", /valor/); noVale(u.leerAtributo, "calcular()", /paréntesis/); noVale(u.leerAtributo, "x {a,}", /vacío/);
});

/* ---------- 9.6.4 / 9.6.5 ---------- */
test("operaciones: los ejemplos de la norma se leen enteros", () => {
  assert.equal(vale(u.leerOperacion, "display ()").nombre, "display");
  assert.equal(vale(u.leerOperacion, "-hide ()").vis, "-");
  const c = vale(u.leerOperacion, "+createWindow (location: Coordinates, container: Container [0..1]): Window");
  assert.deepEqual([c.nombre, c.params.map(p => p.nombre + ":" + p.tipo), c.tipo], ["createWindow", ["location:Coordinates", "container:Container"], "Window"]);
  assert.deepEqual(c.params[1].mult, { min: 0, max: 1 });
  assert.equal(vale(u.leerOperacion, "+toString (): String").tipo, "String");
});
test("operaciones: direcciones, valores por defecto, propiedades y errores", () => {
  const o = vale(u.leerOperacion, "#buscar(in clave: String, inout n: int = 0, out r: Map<K, V>): Cuenta[0..*] {query, ordered}");
  assert.deepEqual([o.params.map(p => p.dir), o.mods, o.mult.max], [["in", "inout", "out"], ["query", "ordered"], Infinity]);
  vale(u.leerOperacion, "static crear(): Cuenta"); vale(u.leerOperacion, "f() {query}"); vale(u.leerOperacion, "f(): [1..2]");
  noVale(u.leerOperacion, "calcular", /paréntesis/); noVale(u.leerOperacion, "f(a: int", /cerrar/); noVale(u.leerOperacion, "(a: int)", /nombre/);
  // sin el tipo del parámetro se lee igual: la revisión lo sugiere (9.4.4)
  assert.deepEqual(vale(u.leerOperacion, "+f(a, b: int): T").params.map(p => [p.nombre, !!p.sinTipo]), [["a", true], ["b", false]]);
  noVale(u.leerOperacion, "f(a:)", /tipo/); noVale(u.leerOperacion, "f(a: int,)", /nombre/); noVale(u.leerOperacion, "f(): int = 3", /no se entiende/);
});

/* ---------- 17.3.4 / 17.4.4 / 17.6.4 ---------- */
test("rótulos de línea de vida, pedidos, respuestas y ciclos", () => {
  assert.deepEqual([vale(sec.leerLineaDeVida, "cuentas[i] : Cuenta").selector, vale(sec.leerLineaDeVida, ":Usuario").tipo], ["i", "Usuario"]);
  vale(sec.leerLineaDeVida, "self"); vale(sec.leerLineaDeVida, "cajero"); assert.equal(vale(sec.leerLineaDeVida, "s : Servidor ref Atender strict").ref, "Atender");
  noVale(sec.leerLineaDeVida, "  ", /vacío/); noVale(sec.leerLineaDeVida, "a:", /tipo/); noVale(sec.leerLineaDeVida, "[i]: X", /selector/);
  for (const t of ["m", "m()", "m(14, -, 3.14, \"hello\")", "m(p1 = 1, p2 = 2)", "*"]) vale(sec.leerPedido, t);
  noVale(sec.leerPedido, "m(a = 1, 2)", /todos/); noVale(sec.leerPedido, "m(1", /cerrar/); noVale(sec.leerPedido, "", /nombre/);
  noVale(sec.leerPedido, "m(): 3", /respuesta/); noVale(sec.leerPedido, "m(1,,2)", /vacío/);
  const r = vale(sec.leerRespuesta, "x = foo(_): 42"); assert.deepEqual([r.destino, r.nombre, r.valor], ["x", "foo", "42"]);
  vale(sec.leerRespuesta, ""); vale(sec.leerRespuesta, "*"); noVale(sec.leerRespuesta, "= foo", /asigna/); noVale(sec.leerRespuesta, "foo:", /valor/);
  assert.deepEqual([vale(sec.leerCiclo, ""), vale(sec.leerCiclo, "3"), vale(sec.leerCiclo, "1,*")].map(x => [x.min, x.max]), [[0, Infinity], [3, 3], [1, Infinity]]);
  noVale(sec.leerCiclo, "5,2", /menor/); noVale(sec.leerCiclo, "1,2,3"); noVale(sec.leerCiclo, "*,2"); noVale(sec.leerCiclo, "a b");
});

/* ---------- reglas ---------- */
const N = (id, type, label = id, mas = {}) => ({ id, type, label, ...mas });
const E = (type, a, b, mas = {}) => ({ id: type + a + b + (mas.y || ""), type, label: "", from: { id: a, ...(mas.de || {}) }, to: { id: b, ...(mas.a || {}) }, ...mas });

test("casos de uso: qué relación vale entre cada par (18.2)", () => {
  const p = (t, a, b) => clonar(casos.relacionPosible(t, N("a", a), N("b", b)));
  assert.equal(p("asociacion", "actor", "caso").tipo, "asociacion"); assert.equal(p("include", "caso", "actor").tipo, "asociacion");
  assert.match(p("asociacion", "actor", "actor").error, /18\.2\.1/); assert.match(p("asociacion", "caso", "caso").error, /18\.2\.5/);
  for (const t of ["include", "extend", "generalizacion"]) assert.equal(p(t, "caso", "caso").tipo, t);
  assert.equal(p("generalizacion", "actor", "actor").tipo, "generalizacion"); assert.ok(p("include", "actor", "actor").error);
  assert.equal(p("asociacion", "nota", "caso").tipo, "ancla"); assert.ok(p("asociacion", "sistema", "caso").error); assert.ok(p("ancla", "caso", "caso").error);
  const c = N("c", "caso"); assert.ok(casos.relacionPosible("include", c, c).error);
});
test("casos de uso: la revisión encuentra cada falta y cita su cláusula", () => {
  const r = (n, e = []) => casos.revisarCasos(n, e);
  assert.deepEqual(clausulas(r([N("a", "actor"), N("b", "caso")], [E("asociacion", "a", "b", { a: { mult: "0..*" } })])), []);
  assert.deepEqual(clausulas(r([N("a", "actor", " "), N("b", "caso", "")])), ["18.2.1", "18.2.5"]);
  assert.deepEqual(clausulas(r([N("a", "caso", "X"), N("b", "caso", "x")])), ["7.4.3"]);
  const abc = ["a", "b", "c"].map(i => N(i, "caso")), ciclo = clonar(r(abc, [E("include", "a", "b"), E("include", "b", "c"), E("include", "c", "a")]));
  assert.equal(ciclo.length, 1); assert.equal(ciclo[0].clausula, "18.2.5"); assert.match(ciclo[0].texto, /«a», «b», «c»/);
  assert.deepEqual(clausulas(r([N("a", "caso", "a", { puntos: "p1: algo\np1\n: x" })])), ["18.1.3.2", "18.2.3"]);
  assert.deepEqual(clausulas(r([N("a", "caso"), N("b", "caso", "b", { puntos: "p1" })], [E("extend", "a", "b", { puntos: ["p1", "p2"] })])), ["18.2.2"]);
  assert.deepEqual(clausulas(r([N("a", "actor"), N("b", "actor")], [E("generalizacion", "a", "b"), E("generalizacion", "b", "a")])), ["9.9.4"]);
  assert.deepEqual(clausulas(r([N("a", "actor"), N("b", "caso")], [E("asociacion", "a", "b", { de: { mult: "3..1" } })])), ["7.5.4"]);
});
test("clases: qué relación vale entre cada par", () => {
  const p = (t, a, b, agr) => clonar(clases.relacionPosible(t, N("a", a), N("b", b), agr));
  assert.equal(p("generalizacion", "clase", "interfaz").tipo, "realizacion"); assert.equal(p("realizacion", "interfaz", "clase").invertir, true);
  assert.equal(p("realizacion", "interfaz", "interfaz").tipo, "generalizacion"); assert.ok(p("realizacion", "clase", "clase").error);
  assert.equal(p("asociacion", "naria", "clase", "compuesta").sinAgr, true); assert.ok(p("generalizacion", "naria", "clase").error); assert.ok(p("asociacion", "naria", "naria").error);
  assert.equal(p("dependencia", "paquete", "paquete").tipo, "dependencia"); assert.ok(p("asociacion", "paquete", "clase").error);
  const c = N("c", "clase"); assert.equal(clases.relacionPosible("asociacion", c, c).tipo, "asociacion"); assert.ok(clases.relacionPosible("generalizacion", c, c).error);
});
test("clases: la revisión encuentra cada falta y cita su cláusula", () => {
  const r = (n, e = [], p) => clases.revisarClases(n, e, p);
  const A = N("a", "clase", "A", { attrs: "+x: int\n-y: T[0..*]", ops: "+f(a: int): T" }), B = N("b", "clase", "B"), I = N("i", "interfaz", "I");
  assert.deepEqual(clausulas(r([A, B, I], [E("asociacion", "a", "b", { agr: "compuesta", de: { mult: "1" }, a: { mult: "*" } }), E("realizacion", "a", "i")])), []);
  assert.deepEqual(clausulas(r([A, B], [E("asociacion", "a", "b", { agr: "compuesta", de: { mult: "*" }, a: { mult: "1" } })])), ["9.5.3"]);
  assert.deepEqual(clausulas(r([A, B], [E("asociacion", "a", "b", { agr: "compartida", de: { mult: "*" }, a: { mult: "1" } })])), []);
  assert.deepEqual(clausulas(r([N("a", "clase", "A", { attrs: "x: ", ops: "f", recs: "g(" })])), ["10.3.4", "9.5.4", "9.6.4"]);
  assert.deepEqual(clausulas(r([A, B], [E("generalizacion", "a", "b"), E("generalizacion", "b", "a")])), ["9.9.4"]);
  assert.deepEqual(clausulas(r([A, I], [E("generalizacion", "a", "i"), E("realizacion", "i", "a")])), ["10.4", "9.9.4"]);
  assert.deepEqual(clausulas(r([N("n", "naria", ""), A, B], [E("asociacion", "n", "a"), E("asociacion", "n", "b")])), ["11.5.4"]);
  assert.deepEqual(clausulas(r([A, N("z", "clase", "A")])), ["7.4.3"]);
  assert.deepEqual(clausulas(r([A, N("z", "clase", "A")], [], n => n.id)), []);            // en paquetes distintos, vale
  assert.deepEqual(clonar(r([N("e", "enum", "E", { lits: "" })])).map(o => o.nivel), ["sugerencia"]);
});

test("clases: las sugerencias de diseño, una de cada una para todo el diagrama (SPEC-73)", () => {
  const r = (n, e) => clonar(clases.revisarClases(n, e)).map(o => [o.clausula, o.nivel, o.texto]), mult = { de: { mult: "1" }, a: { mult: "*" } };
  const C = ["A", "B", "C", "D", "E", "F"].map(x => N(x, "clase", x)), en = (mas) => C.slice(1).map(c => E("asociacion", "A", c.id, mas));
  let o = r(C, en({ de: { mult: "1" } }));
  assert.deepEqual(o.map(x => x.slice(0, 2)), [["7.5.4", "sugerencia"], ["diseño", "sugerencia"]]); assert.match(o[0][2], /«A» y «B», .* y 1 más/); assert.match(o[1][2], /^No tienen nombre ni rol las asociaciones/);
  // alcanza con el nombre, un rol, la clase asociación o el rombo; y si sólo se va hacia un lado, la del otro no se pide
  for (const mas of [{ label: "tiene" }, { a: { mult: "*", rol: "-hijos" } }, { clase: "C" }, { agr: "compuesta" }]) assert.deepEqual(r([C[0], C[1]], [E("asociacion", "A", "B", { ...mult, ...mas })]), [], JSON.stringify(mas));
  assert.deepEqual(r([C[0], C[1]], [E("asociacion", "A", "B", { label: "usa", a: { mult: "1", nav: "si" } })]), []);
  // la pantalla con su control y el control con la clase raíz se entienden solas
  assert.deepEqual(r([N("u", "clase", "UIPrestar"), N("k", "clase", "CTRLPrestar"), N("b", "clase", "Biblioteca")], [E("asociacion", "u", "k", mult), E("asociacion", "k", "b", mult)]), []);
  // el tipo de un atributo que ya es una clase del diagrama; la propia clase (Singleton) o una enumeración, no
  o = r([N("p", "clase", "Pedido", { attrs: "- cliente: Cliente\n- lineas: List<Linea>\n- estado: Estado\n- otro: Pedido\n- x: int" }), N("c", "clase", "Cliente"), N("l", "clase", "Linea"), N("e", "enum", "Estado", { lits: "UNO" })], []);
  assert.equal(o.length, 1); assert.match(o[0][2], /«cliente» de «Pedido», «lineas» de «Pedido»: sus tipos son clases/);
});
test("secuencia: el control dirige y la persona usa la pantalla, si las líneas se llaman así (SPEC-73)", () => {
  const L = (id, x, label, type = "linea") => N(id, type, label, { x, y: 40, w: 80, h: 30 }), M = (type, a, b, y, label = "m()") => E(type, a, b, { y, label });
  const base = [L("s", 0, "Socia", "actor"), L("u", 100, ": UIPrestar"), L("k", 200, ": CTRLPrestar"), L("p", 300, "p : Prestamo")];
  const r = (e, n = base) => clonar(sec.revisarSecuencia(n, e)).map(o => [o.clausula, o.nivel, o.texto.split(":")[0]]);
  assert.deepEqual(r([M("sinc", "s", "u", 80), M("sinc", "u", "k", 100), M("sinc", "k", "p", 120), M("sinc", "k", "u", 140), M("crear", "s", "k", 60, "")]), []);
  assert.equal(r([M("sinc", "p", "k", 100), M("sinc", "p", "k", 120)]).length, 1);          // una vez por par
  assert.deepEqual(r([M("sinc", "p", "k", 100)]), [["diseño", "sugerencia", "«p "]]);
  assert.match(clonar(sec.revisarSecuencia(base, [M("sinc", "s", "k", 100)]))[0].texto, /una persona usa la pantalla/);
  assert.deepEqual(r([M("sinc", "s", "k", 100)], base.filter(n => n.id !== "u")), []);         // sin pantalla dibujada, no se dice
  for (const [t, papel] of [["UIPrestar", "pantalla"], ["UI_Prestar", "pantalla"], ["Uisge", ""], ["CTRLPrestar", "control"], ["ControladorPrestar", "control"], ["Controles", ""], ["Prestamo", ""]]) assert.equal(u.papelDeClase(t), papel, t);
});
test("clases: miembros repetidos, privados en una interfaz y las confusiones de siempre", () => {
  const r = (tipo, mas) => clonar(clases.revisarClases([N("a", tipo, "A", mas)], [])).map(o => [o.clausula, o.nivel]), S = "sugerencia";
  assert.deepEqual(r("interfaz", { ops: "-f()\n+g()\nh()" }), [["10.5.5.5", "error"]]);
  assert.deepEqual(r("clase", { attrs: "+x: int\n-x: int" }), [["7.4.3", "error"]]);
  assert.deepEqual(r("clase", { ops: "+f(a: int)\n+f(b: int): T" }), [["7.4.3", "error"]]);
  assert.deepEqual(r("clase", { ops: "+f(a: int)\n+f(a: String)\n+f()" }), []);                // sobrecarga: vale
  assert.deepEqual(r("enum", { lits: "UNO\nDOS\nUNO" }), [["7.4.3", "error"]]);
  assert.deepEqual(r("clase", { attrs: "+nombre String" }), [["9.5.4", S]]); assert.deepEqual(r("clase", { ops: "+abstract calcular()" }), [["9.6.4", S]]);
  const t = (attrs) => clonar(clases.revisarClases([N("a", "clase", "A", { attrs })], []))[0].texto;
  assert.match(t("String nombre"), /nombre: String/); assert.match(t("+fecha Date"), /fecha: Date/);
  // sin tipos en los parámetros: una sola para todo el diagrama, no una por operación
  const n = ["A", "B", "C", "D", "E"].map((x, i) => N("n" + i, "clase", x, { ops: "+f(a)\n+g(b, c)" })), obs = clonar(clases.revisarClases(n, []));
  assert.deepEqual(obs.map(o => [o.clausula, o.nivel]), [["9.4.4", S]]); assert.match(obs[0].texto, /«A», «B», «C», «D» y 1 más/);
});
test("secuencia: una guarda, un número o una asignación escritos en el mensaje se sugieren en su lugar", () => {
  const L = (id, x) => N(id, "linea", id, { x, y: 40, w: 80, h: 30 }), r = (label) => clonar(sec.revisarSecuencia([L("a", 100), L("b", 300)], [E("sinc", "a", "b", { y: 100, label })])).map(o => [o.clausula, o.nivel]);
  assert.deepEqual(r("[saldo > 0] retirar(monto)"), [["17.6.3", "sugerencia"]]);
  assert.deepEqual(r("1.1: retirar(monto)"), [["17.9.1.3", "sugerencia"]]);
  assert.deepEqual(r("monto = saldo()"), [["17.4.4", "sugerencia"]]);
  for (const t of ["retirar(monto)", "retirar(monto = 3)", "esIgual(a == b)"]) assert.deepEqual(r(t), [], t);
});

test("ejecuciones: llamada y respuesta, anidadas, a sí mismo, sin respuesta y destrucción", () => {
  const ej = (...ms) => clonar(sec.ejecuciones(ms)), M = (type, a, b, y, mas) => E(type, a, b, { y, ...mas });
  assert.deepEqual(ej(M("sinc", "u", "s", 100), M("resp", "s", "u", 180)), [{ linea: "s", y1: 100, y2: 180, nivel: 0 }]);
  // s llama a b adentro de su propia ejecución, y b responde
  assert.deepEqual(ej(M("sinc", "u", "s", 100), M("sinc", "s", "b", 120), M("resp", "b", "s", 140), M("resp", "s", "u", 160)),
    [{ linea: "s", y1: 100, y2: 160, nivel: 0 }, { linea: "b", y1: 120, y2: 140, nivel: 0 }]);
  // a sí mismo: una anidada, que no pasa de la de afuera
  const self = ej(M("sinc", "u", "s", 100), M("sinc", "s", "s", 120), M("resp", "s", "u", 200));
  assert.deepEqual([self[1].nivel, self[1].y1], [1, 140]); assert.ok(self[1].y2 > 140 && self[1].y2 < 200); assert.equal(self[0].y2, 200);
  // sin respuesta: hasta un poco después de lo último que pasó
  const sin = ej(M("sinc", "u", "s", 100), M("asinc", "s", "b", 150)); assert.equal(sin.length, 1); assert.ok(sin[0].y2 > 150 && sin[0].y2 < 180);
  assert.equal(ej(M("asinc", "u", "s", 100)).length, 0); assert.equal(ej(M("asinc", "u", "s", 100, { activa: true })).length, 1);
  assert.equal(ej(M("sinc", "u", "s", 100), M("destruir", "x", "s", 150))[0].y2, 150);
  // quien llamó estaba esperando: si manda otra cosa, la llamada sin respuesta ya había terminado
  const dos = ej(M("sinc", "u", "s", 100), M("sinc", "u", "s", 200)); assert.deepEqual(dos.map(x => [x.y1, x.y2, x.nivel]), [[100, 114, 0], [200, 214, 0]]);
  // salvo que la respuesta esté dibujada más abajo (una llamada de vuelta en el medio)
  const vuelta = ej(M("sinc", "u", "s", 100), M("sinc", "s", "u", 120), M("resp", "u", "s", 140), M("resp", "s", "u", 180));
  assert.deepEqual(vuelta.map(x => [x.linea, x.y1, x.y2]), [["s", 100, 180], ["u", 120, 140]]);
  // el orden lo da la altura y no el orden en que se dibujaron
  assert.deepEqual(ej(M("resp", "s", "u", 180), M("sinc", "u", "s", 100)), [{ linea: "s", y1: 100, y2: 180, nivel: 0 }]);
  // perdidos y encontrados
  assert.deepEqual(ej({ id: "p", type: "sinc", y: 10, from: { id: "a" }, to: { x: 5 } }), []);
  assert.equal(ej({ id: "p", type: "sinc", y: 10, from: { x: 5 }, to: { id: "a" } }).length, 1);
});
test("secuencia: la revisión encuentra cada falta y cita su cláusula", () => {
  const L = (id, x, mas) => N(id, "linea", id, { x, y: 40, w: 80, h: 30, ...mas }), M = (type, a, b, y, label = "m()") => E(type, a, b, { y, label });
  const F = (op, l, r, t, b, mas = {}) => N("f" + op, "frag", "", { op, param: "", guardas: ["x"], cortes: [], x: (l + r) / 2, y: (t + b) / 2, w: r - l, h: b - t, ...mas });
  const r = (n, e = []) => clausulas(sec.revisarSecuencia(n, e)), A = L("a", 100), B = L("b", 300), C = L("c", 500);
  assert.deepEqual(r([A, B], [M("sinc", "a", "b", 100), M("resp", "b", "a", 140, "")]), []);
  assert.deepEqual(r([N("a", "linea", " ", { x: 1, y: 1, w: 1, h: 1 })]), ["17.3.4"]);
  assert.deepEqual(r([A, B], [M("sinc", "a", "b", 100, "m(1,b=2)")]), ["17.4.4"]);
  assert.deepEqual(r([A, B], [M("resp", "b", "a", 100, "")]), ["17.4.3"]);
  assert.deepEqual(r([A, B], [M("sinc", "a", "b", 80), M("crear", "a", "b", 100, "")]), ["17.4.3"]);
  assert.deepEqual(r([A, B], [M("destruir", "a", "b", 100, ""), M("asinc", "a", "b", 120)]), ["17.4.4"]);
  assert.deepEqual(r([A, B, F("opt", 50, 350, 80, 200, { cortes: [60], guardas: ["x", "y"] })]), ["17.12.3"]);
  assert.deepEqual(r([A, B, F("loop", 50, 350, 80, 200, { param: "5,2" })]), ["17.6.4.9"]);
  assert.deepEqual(r([A, B, F("ignore", 50, 350, 80, 200)]), ["17.6.4.4"]);
  assert.deepEqual(r([A, B, C, F("break", 50, 350, 80, 200)]), ["17.12.3"]);
  assert.deepEqual(r([A, B, C, F("break", 60, 340, 90, 190), F("loop", 50, 350, 80, 200)]), []);     // sólo las del que lo contiene
  assert.deepEqual(r([A, F("opt", 400, 450, 80, 200)]), ["17.6.3"]);
  assert.deepEqual(r([A, B, F("opt", 50, 150, 80, 200)], [M("asinc", "a", "b", 100)]), ["17.6.3"]);
  const alt = clonar(sec.revisarSecuencia([A, F("alt", 50, 150, 80, 200, { cortes: [60], guardas: ["x"] })], [])); assert.deepEqual(alt.map(o => o.nivel), ["sugerencia"]);
});
test("secuencia: los operandos de un alt y lo que sigue a un break se excluyen (17.6.3.7, 17.6.3.9)", () => {
  const L = (id, x) => N(id, "linea", id, { x, y: 40, w: 80, h: 30 }), M = (type, a, b, y, label = "") => E(type, a, b, { y, label: label || (type === "sinc" ? "m()" : "") });
  const F = (op, t, b, mas = {}) => N("f" + op, "frag", "", { op, param: "", guardas: ["x", "else"], cortes: [], x: 300, y: (t + b) / 2, w: 560, h: b - t, ...mas });
  const A = L("a", 100), B = L("b", 300), C = L("c", 500), alt = F("alt", 120, 320, { cortes: [100] }), corte = F("break", 120, 200, { guardas: ["mal"] });
  const r = (n, e) => clausulas(sec.revisarSecuencia(n, e)), ej = (n, e) => clonar(sec.ejecuciones(e, sec.exclusiones(n)));
  // una respuesta en cada operando
  const dos = [M("sinc", "a", "b", 100), M("resp", "b", "a", 160, "bien"), M("resp", "b", "a", 260, "mal")];
  assert.deepEqual(r([A, B, alt], dos), []); assert.deepEqual(ej([A, B, alt], dos), [{ linea: "b", y1: 100, y2: 260, nivel: 0 }]);
  assert.deepEqual(r([A, B], dos), ["17.4.3"]);
  assert.deepEqual(r([A, B, alt], dos.concat(M("resp", "b", "a", 300, "otra"))), ["17.4.3"]);       // dos en el mismo operando, no
  // un break con la respuesta de error, y después la normal
  const conCorte = [M("sinc", "a", "b", 100), M("resp", "b", "a", 160, "mal"), M("resp", "b", "a", 260, "bien")];
  assert.deepEqual(r([A, B, corte], conCorte), []); assert.equal(ej([A, B, corte], conCorte)[0].y2, 260);
  // el break corta sólo el fragmento que lo contiene: lo de después del loop sí pasa
  const lazo = F("loop", 110, 220, { guardas: ["i"], param: "" });
  assert.deepEqual(r([A, B, lazo, corte], conCorte), ["17.4.3"]);
  // destruir en un operando y usar en el otro; crear en los dos
  assert.deepEqual(r([A, B, C, alt], [M("destruir", "a", "c", 160), M("sinc", "a", "c", 260)]), []);
  assert.deepEqual(r([A, B, C, alt], [M("destruir", "a", "c", 160), M("sinc", "a", "c", 200)]), ["17.4.4"]);
  assert.deepEqual(r([A, B, C, alt], [M("crear", "a", "c", 160), M("crear", "a", "c", 260), M("sinc", "a", "c", 300)]), []);
  assert.deepEqual(r([A, B, C, alt], [M("crear", "a", "c", 160), M("crear", "a", "c", 200)]), ["17.4.3"]);
  // la línea destruida en un solo operando sigue de largo, con su × donde se destruye
  const v = clonar(sec.vidaDe("c", [M("destruir", "a", "c", 160), M("sinc", "a", "c", 260)], sec.exclusiones([A, B, C, alt])));
  assert.deepEqual([v.muere, v.cruces], [null, [160]]);
});
test("secuencia: la × al pie va debajo de lo último que pasa, y la de una autodestrucción en la punta", () => {
  const n = N("a", "linea", "a", { x: 100, y: 40, w: 80, h: 30 }), f = N("f", "frag", "", { op: "opt", x: 100, y: 200, w: 200, h: 100, cortes: [], guardas: [""] });
  const m = [E("sinc", "b", "a", { y: 180 })];
  assert.equal(sec.pieDe(n, m, [], [n]), 204);
  assert.equal(sec.pieDe(n, m, [], [n, f]), 270);
  assert.deepEqual(clonar(sec.vidaDe("a", [E("destruir", "a", "a", { y: 300 })])), { nace: null, muere: 320, cruces: [320] });
});
test("cada observación nombra una cláusula y un elemento que existe", () => {
  const nodes = [N("a", "clase", "", { attrs: ":" }), N("b", "interfaz", "B")], edges = [E("generalizacion", "a", "b")];
  const obs = clonar(clases.revisarClases(nodes, edges)), ids = nodes.concat(edges).map(o => o.id);
  assert.ok(obs.length >= 3);
  for (const o of obs) { assert.match(o.clausula, /^\d+(\.\d+)+$/); assert.ok(ids.includes(o.id)); assert.ok(o.texto.length > 10); }
});
