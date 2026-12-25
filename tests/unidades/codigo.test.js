/* De las clases al código, los patrones y las tarjetas CRC (src/clases), sin navegador. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { cargar, clonar } = require("./cargar");
const u = cargar("src/comun/utiles.js", "src/uml/sintaxis.js", "src/uml/grafos.js", "src/uml/cruce.js", "src/clases/reglas.js", "src/clases/crc.js", "src/clases/codigo.js", "src/clases/patrones.js");
const vm = require("node:vm"), de = (t) => vm.runInContext(t, u);        // las const no son propiedades del contexto

const N = (id, label, mas) => ({ id, type: "clase", label, attrs: "", ops: "", lits: "", ...mas }), X = (id, mas) => ({ id, mult: "", rol: "", nav: "", cal: "", ...mas });
const R = (a, b, mas) => ({ id: a.id + b.id, type: "asociacion", agr: "", clase: "", label: "", from: a, to: b, ...mas });
const S = N("s", "Socio"), P = N("p", "Pago"), T = N("t", "Tutor");
const cod = (ns, es, estilo) => { const r = clonar(u.codigoDeClases(ns, es, estilo)); return { r, de: (n) => r.clases.find((c) => c.nombre === n).renglones.slice(1, -1).map((x) => x.t.trim()).filter(Boolean), avisos: r.avisos.map((a) => a.t) }; };

test("lo que guarda cada clase sale de la navegabilidad y la multiplicidad", () => {
  // una flecha a muchos es una lista; a uno, un atributo; la otra punta no guarda nada
  let c = cod([S, P], [R(X("s"), X("p", { mult: "0..*", nav: "si" }))]); assert.deepEqual([c.de("Socio"), c.de("Pago")], [["private List<Pago> pagos"], []]);
  c = cod([S, T], [R(X("s"), X("t", { mult: "0..1", nav: "si" }))]); assert.deepEqual(c.de("Socio"), ["private Tutor tutor"]);
  // en los dos sentidos, las dos
  c = cod([S, P], [R(X("s", { mult: "1", nav: "si" }), X("p", { mult: "1..*", nav: "si" }))]); assert.deepEqual([c.de("Socio"), c.de("Pago")], [["private List<Pago> pagos"], ["private Socio socio"]]);
  // composición sin flechas: el todo tiene las partes, y la parte no sabe del todo; con flecha al todo, sí
  c = cod([S, P], [R(X("s", { mult: "1" }), X("p", { mult: "1..*" }), { agr: "compuesta" })]); assert.deepEqual([c.de("Socio"), c.de("Pago"), c.avisos], [["private List<Pago> pagos"], [], []]);
  c = cod([S, P], [R(X("s", { mult: "1", nav: "si" }), X("p", { mult: "1..*" }), { agr: "compuesta" })]); assert.deepEqual([c.de("Socio"), c.de("Pago")], [[], ["private Socio socio"]]);
  // sin flecha ni rombo no está dicho: se avisa y no se inventa
  c = cod([S, P], [R(X("s"), X("p", { mult: "*" }))]); assert.deepEqual([c.de("Socio"), c.de("Pago")], [[], []]); assert.match(c.avisos[0], /no hay flecha/);
  c = cod([S, P], [R(X("s"), X("p", { nav: "si" }))]); assert.deepEqual(c.de("Socio"), ["private Pago pago"]); assert.match(c.avisos[0], /Falta la multiplicidad/);
});
test("el rol da nombre y visibilidad; el calificador, un mapa; en una clase con hijas, protegido", () => {
  assert.deepEqual(cod([S, P], [R(X("s"), X("p", { mult: "*", nav: "si", rol: "+cuotas" }))]).de("Socio"), ["public List<Pago> cuotas"]);
  assert.deepEqual(cod([S, P], [R(X("s", { cal: "numero: Integer" }), X("p", { mult: "0..1", nav: "si" }))]).de("Socio"), ["private Map<Integer, Pago> pagos"]);
  const c = cod([N("a", "Persona", { abstracta: true, attrs: "#nombre: String" }), S, P], [{ id: "g", type: "generalizacion", from: { id: "s" }, to: { id: "a" } }, R(X("a"), X("p", { mult: "*", nav: "si" }))]);
  assert.deepEqual(c.de("Persona"), ["protected String nombre", "protected List<Pago> pagos"]);
  assert.equal(c.r.clases[0].renglones[0].t, "public abstract class Persona {"); assert.equal(c.r.clases[1].renglones[0].t, "public class Socio extends Persona {");
});
test("clase asociación, n-aria, dato repetido y herencia múltiple", () => {
  let c = cod([S, P, N("i", "Inscripcion")], [R(X("s", { nav: "si", mult: "*" }), X("p", { nav: "si", mult: "*" }), { clase: "i" })]);
  assert.deepEqual([c.de("Socio"), c.de("Inscripcion")], [["private List<Inscripcion> inscripciones"], ["private Socio socio", "private Pago pago"]]);
  c = cod([S, P, { id: "n", type: "naria", label: "" }], [R(X("s"), X("n"))]); assert.match(c.avisos[0], /n-aria/);
  c = cod([N("s", "Socio", { attrs: "-pago: Pago" }), P], [R(X("s"), X("p", { mult: "1", nav: "si" }))]); assert.deepEqual(c.de("Socio"), ["private Pago pago"]); assert.match(c.avisos[0], /alcanza con uno/);
  c = cod([S, P, T], ["p", "t"].map((x) => ({ id: "g" + x, type: "generalizacion", from: { id: "s" }, to: { id: x } }))); assert.match(c.avisos[0], /hereda de 2/);
});
test("Java: cuerpos, valores devueltos, constructor, interfaz, enumeración e imports", () => {
  const ns = [N("s", "Socio", { attrs: "-edad: int = 0\nstatic +total: int {readOnly}\n-mails: String[*]", ops: "+Socio(n: String)\n+pagar(monto)\n+edad(): int\n+esta(): boolean\n+buscar(): Pago" }), N("i", "Avisable", { type: "interfaz", ops: "+avisar(t: String)" }), N("e", "Dia", { type: "enum", lits: "LUNES\nMARTES" })];
  const r = u.codigoDeClases(ns, [{ id: "r", type: "realizacion", from: { id: "s" }, to: { id: "i" } }], "java"), t = u.textoDelCodigo(r, "java");
  for (const x of ["import java.util.List;", "public class Socio implements Avisable {", "    private int edad = 0;", "    public static final int total;", "    private List<String> mails;", "    public Socio(String n) { }", "    public void pagar(Object monto) { }", "    public int edad() { return 0; }",
    "    public boolean esta() { return false; }", "    public Pago buscar() { return null; }", "public interface Avisable {", "    void avisar(String t);", "public enum Dia {", "    LUNES, MARTES"]) assert.ok(t.split("\n").includes(x), x + "\n" + t);
  const p = u.textoDelCodigo(u.codigoDeClases(ns, []), "pseudo"); assert.ok(p.includes("    public pagar(monto)\n") && !p.includes(";") && !p.includes("import"));
});
test("los once patrones: sin observaciones, con sus papeles explicados y clases que se pasan a código", () => {
  const ps = clonar(de("PATRONES")); assert.equal(ps.length, 11); assert.equal(new Set(ps.map((p) => p.id)).size, 11);
  for (const p of ps) {
    const d = clonar(u.patronComoDiagrama(p)); for (const e of d.edges) { e.from = X(e.from.id, e.from); e.to = X(e.to.id, e.to); e.agr = e.agr || ""; }
    assert.deepEqual(clonar(u.revisarClases(d.nodes, d.edges)), [], p.nombre);
    for (const k of ["problema", "solucion", "ejemplo", "gana", "cuesta"]) assert.ok(p[k].length > 20, p.nombre + " " + k);
    for (const k of Object.keys(p.papeles)) assert.ok(p.clases.some((c) => c.papel === k), `${p.nombre}: ${k}`);
    for (const e of d.edges) assert.ok(e.from.id && e.to.id, p.nombre);
    assert.deepEqual(clonar(u.codigoDeClases(d.nodes, d.edges, "java")).avisos, [], p.nombre);
  }
});
test("CRC: lo que se avisa, lo que dice la secuencia y la tabla para pegar", () => {
  const n = N("c", "Caja", { crc: { prop: "Cobrar", filas: [{ r: "Saber si hay plata", c: "Billete, Banco" }] } }), r = (crc, visto) => clonar(u.revisarCRC({ ...n, crc }, ["Caja", "Billete", "Banco"], visto));
  assert.deepEqual(r(n.crc), []); assert.match(r({ prop: "x", filas: [{ r: "cobrar(monto)", c: "" }] })[0], /en palabras/); assert.match(r({ prop: "x", filas: [{ r: "Cobrar", c: "Nadie" }] })[0], /no es una clase/); assert.match(r({ prop: "", filas: [] })[0], /propósito/);
  assert.match(r(n.crc, { a: ["Ticket"], le: [] })[0], /habla a Ticket/);
  const s = { nodes: [["1", "linea", "c : Caja"], ["2", "linea", "LB(*) : Billete"], ["3", "linea", ": Banco"], ["4", "actor", "Ana"]].map(([id, type, label]) => ({ id, type, label })), edges: [["4", "1", "cobrar(m)"], ["1", "2", "get(i)"], ["1", "3", "avisar()"], ["2", "3", "x()"], ["1", "1", "sumar()"]].map(([a, b, label], i) => ({ id: "m" + i, type: "sinc", y: i, label, from: { id: a }, to: { id: b } })) };
  const v = u.vistoEnSecuencia(s); assert.deepEqual(clonar(v.get("Caja")), { a: ["Billete", "Banco"], le: ["cobrar()"] }); assert.equal(v.get("Billete"), undefined);
  assert.ok(u.crcHTML([{ ...n, label: "A<b" }]).includes("A&lt;b")); assert.match(u.crcTexto([n]), /- Saber si hay plata \| Billete, Banco/);
  assert.equal(u.crcValida("x"), null); assert.deepEqual(clonar(u.crcValida({ prop: 3, filas: [null, { r: "a" }] })), { prop: "", filas: [{ r: "a", c: "" }] });
});
