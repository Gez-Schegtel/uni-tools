/* La descripción de un caso de uso (src/casos/descripcion.js), sin navegador. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { cargar, clonar } = require("./cargar");
const u = cargar("src/comun/utiles.js", "src/casos/descripcion.js");

const P = (...ts) => ts.map((t, i) => ({ id: "p" + (i + 1), t }));
const D = (mas) => ({ actores: "", pre: "", pos: "", pasos: P("Pide", "Valida", "Guarda"), alts: [], ...mas });
const A = (paso, cond, pasos = ["Avisa"], fin = "") => ({ paso, cond, pasos, fin });
const nums = (d) => clonar(u.numerarDescripcion(d)).alts.map((a) => [a.num, a.cond, a.fin]);

test("los alternativos se numeran por el paso y siguen al paso cuando se inserta, se mueve o se borra otro", () => {
  const d = D({ alts: [A("p3", "sin lugar"), A("p2", "vencido", ["Avisa"], "p1"), A("p2", "no existe", ["Avisa"], "p3")] });
  assert.deepEqual(nums(d), [["2.a", "vencido", "Ir a 1"], ["2.b", "no existe", "Ir a 3"], ["3.a", "sin lugar", "Finaliza el caso de uso"]]);
  d.pasos.splice(1, 0, clonar(u.pasoNuevo(d, "Busca"))); assert.equal(d.pasos[1].id, "p4");
  assert.deepEqual(nums(d), [["3.a", "vencido", "Ir a 1"], ["3.b", "no existe", "Ir a 4"], ["4.a", "sin lugar", "Finaliza el caso de uso"]]);
  u.sacarPaso(d, 2);                                 // se borra el paso al que estaban enganchados dos: pasan al anterior
  assert.deepEqual(nums(d), [["2.a", "vencido", "Ir a 1"], ["2.b", "no existe", "Ir a 3"], ["3.a", "sin lugar", "Finaliza el caso de uso"]]);
});
test("lo que falta se sugiere, y una descripción completa no tiene observaciones", () => {
  const n = (desc) => ({ id: "c", type: "caso", label: "Prestar", desc }), act = { id: "a", type: "actor", label: "Socia" }, inc = { id: "i", type: "caso", label: "Validar carné" };
  const e = [{ type: "asociacion", from: { id: "a" }, to: { id: "c" } }], r = (d, edges = e) => clonar(u.revisarDescripcion(n(d), [n(d), act, inc], edges));
  assert.deepEqual(r(null), []); assert.deepEqual(r(D({ pasos: P("") })), []);          // sin escribir nada no se avisa nada
  assert.deepEqual(r(D({ alts: [A("p2", "vencido")] })), []);
  assert.match(r(D({ pasos: P("Pide", "") }))[0], /paso 2 está vacío/); assert.match(r(D({ pasos: P(""), pre: "x" }))[0], /falta el camino/);
  assert.match(r(D({ alts: [A("p2", "")] }))[0], /2\.a le falta la condición/); assert.match(r(D({ alts: [A("p2", "x", [""])] }))[0], /2\.a no dice qué pasa/); assert.match(r(D({ alts: [A("", "x")] }))[0], /no dice en qué paso/);
  assert.match(r(D(), [])[0], /falta el actor/); assert.deepEqual(r(D({ actores: "Socia" }), []), []);
  const conInc = e.concat({ type: "include", from: { id: "c" }, to: { id: "i" } });
  assert.match(r(D(), conInc)[0], /nombra a «Validar carné»/); assert.deepEqual(r(D({ pasos: P("Pide", "Incluye VALIDAR CARNE") }), conInc), []);
});
test("lo pegado de un apunte se parte en pasos, sin números ni viñetas", () => {
  assert.deepEqual(clonar(u.partirPasos("1. Pide\n2) Valida\r\n\n - Guarda\n3.a. Avisa\n10 cuotas")), ["Pide", "Valida", "Guarda", "Avisa", "10 cuotas"]);
});
test("la tabla y el texto traen todo, numerado y escapado", () => {
  const n = { label: "Prestar <libro>", desc: D({ pre: "Hay ejemplares", pos: "Prestado", alts: [A("p2", "vencido", ["Avisa", "Ofrece renovar"], "p1")] }) };
  const t = u.descripcionTexto(n, ["Socia", "Bibliotecaria"]), h = u.descripcionHTML(n, ["Socia"]);
  for (const x of ["Descripción de caso de uso: «Prestar <libro>»", "Actores: Socia, Bibliotecaria", "2. Valida", "2.a. vencido", "2.a.2. Ofrece renovar", "2.a.3. Ir a 1", "Poscondición: Prestado"]) assert.ok(t.includes(x), x + "\n" + t);
  // el orden es el de la plantilla de la cátedra (SPEC-73)
  const orden = ["Descripción de caso de uso", "Actores", "Precondición", "Poscondición", "Camino estándar", "Caminos alternativos"].map((x) => t.indexOf(x + ":"));
  assert.ok(orden[0] === 0 && orden.every((p, i) => !i || p > orden[i - 1]), orden.join());
  assert.ok(h.includes("Prestar &lt;libro&gt;") && !h.includes("<libro>")); assert.match(h, /<th[^>]*>Actor<\/th>/);
});
test("un archivo mal armado se completa o se descarta", () => {
  for (const v of [null, 3, "x", []]) assert.equal(u.descValida(v), null);
  const d = clonar(u.descValida({ pre: 5, pasos: [{ id: "p1", t: "a" }, { id: "p1", t: "b" }, null, { t: 7 }, { id: "<b>" }], alts: [{ paso: "p9", pasos: "x", fin: "p1" }, 4] }));
  assert.equal(new Set(d.pasos.map(p => p.id)).size, 4); assert.deepEqual(d.pasos.map(p => p.t), ["a", "b", "", ""]);
  assert.deepEqual(d.alts, [{ paso: "", cond: "", pasos: [], fin: "p1" }]); assert.equal(d.pre, "");
});
