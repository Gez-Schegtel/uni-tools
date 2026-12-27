/* Máquinas de estados: lo que se escribe, las reglas y hacerlas andar, contra UML 2.5.1 (cláusula 14).
   Los casos de ejecución se hicieron a mano con el texto de la norma, no con el programa. */
const test = require("node:test"), assert = require("node:assert/strict");
const { cargar, clonar } = require("./cargar");

const M = cargar("src/uml/sintaxis.js", "src/estados/maquina.js", "src/estados/reglas.js");
const n = (id, type, label = "", mas) => ({ id, type, label, acts: "", ...mas });
const t = (id, a, b, label = "") => ({ id, type: "transicion", label, from: { id: a }, to: { id: b } });
/* dentro: { hijo: compuesto } */
const armar = (nodes, edges, dentro = {}) => M.armarMaquina(nodes, edges, (x) => dentro[x.id] || "");
const hechos = (r) => clonar(r.hecho).filter((h) => h.que !== "entra").map((h) => `${h.que} ${h.t}`);
const opciones = (m, est) => clonar(M.opcionesDe(m, est)).map((o) => (o.evento || (o.alTerminar ? "·" : "")) + (o.guarda ? `[${o.guarda}]` : ""));
/* Hace andar la máquina: cada paso se elige por cómo se lee la opción */
function andar(m, ...pasos) {
  let r = M.arrancarMaquina(m);
  assert.equal(r.error, undefined);
  for (const p of pasos) {
    const i = opciones(m, r.est).indexOf(p);
    assert.notEqual(i, -1, `«${p}» no está entre ${opciones(m, r.est)}`);
    r = M.seguir(m, r.est, M.opcionesDe(m, r.est)[i].t);
    assert.equal(r.error, undefined);
  }
  return r;
}

test("una transición se lee como en 14.2.4.8 y 13.3.4", () => {
  const lee = (x) => clonar(M.leerTransicion(x));
  assert.deepEqual(lee(""), { disparadores: [], guarda: "", efecto: "" });
  assert.deepEqual(lee("cancelar, vencer(plazo) [no pagó] / avisar(), cerrar"), { disparadores: ["cancelar", "vencer(plazo)"], guarda: "no pagó", efecto: "avisar(), cerrar" });
  assert.deepEqual(lee("extraer(monto) [saldo < monto] / avisar"), { disparadores: ["extraer(monto)"], guarda: "saldo < monto", efecto: "avisar" });
  assert.deepEqual(lee("[lista[0] = 1]"), { disparadores: [], guarda: "lista[0] = 1", efecto: "" });
  assert.deepEqual(lee("/ guardar"), { disparadores: [], guarda: "", efecto: "guardar" });
  assert.deepEqual(lee("after (10 min)").disparadores, ["after (10 min)"]);
  assert.deepEqual(lee("at Jan. 1, 2000, Noon").disparadores, ["at Jan. 1, 2000, Noon"]);           // el ejemplo de la norma
  for (const [x, e] of [["pagar [monto > 0", "cerrar el corchete"], ["pagar monto > 0]", "abrir el corchete"], ["pagar []", "guarda está vacía"], ["pagar /", "falta lo que hace"],
    ["pagar [ok] avisar", "sobra «avisar»"], ["a,, b", "coma"], ["pagar(monto", "paréntesis"], ["after", "falta el tiempo"], ["when", "falta la condición"]]) assert.match(lee(x).error || "", new RegExp(e), x);
});

test("lo de adentro de un estado (14.2.4.4) y varias transiciones en una flecha", () => {
  const lee = (x) => clonar(M.leerInterna(x));
  assert.deepEqual(lee("entry / setEchoInvisible()"), { tipo: "entry", accion: "setEchoInvisible()" });     // figura 14.6
  assert.deepEqual(lee("DO/contar"), { tipo: "do", accion: "contar" });
  assert.deepEqual(lee("character / handleCharacter()"), { tipo: "interna", disparadores: ["character"], guarda: "", efecto: "handleCharacter()" });
  // lo que hace es optativo, en las dos sintaxis de 14.2.4.4; con la barra puesta, no
  assert.deepEqual(lee("exit"), { tipo: "exit", accion: "" }); assert.deepEqual(lee("cargar [abierto]"), { tipo: "interna", disparadores: ["cargar"], guarda: "abierto", efecto: "" });
  assert.match(lee("exit /").error, /falta lo que hace/); assert.match(lee("cargar /").error, /falta lo que hace/); assert.match(lee("/ guardar").error, /falta entry/);
  assert.deepEqual(clonar(M.transicionesDe("pagar\n[completo]\n/ cerrar\ncancelar")), ["pagar [completo] / cerrar", "cancelar"]);
  assert.deepEqual(clonar(M.transicionesDe("")), [""]);
  // una guarda larga partida en dos renglones es una sola transición
  assert.deepEqual(clonar(M.transicionesDe("[hay lugar\ny está al día]\n/ mostrar\nvolver")), ["[hay lugar y está al día] / mostrar", "volver"]);
  assert.deepEqual(clonar(M.transicionesDe("pagar [ok\ncancelar")).map((x) => !!M.leerTransicion(x).error), [true]);      // si nunca se cierra, se dice
});

/* La figura 14.2 de la norma: S11 -sig/t1-> salida de S1 -/t2-> borde de T1 -/t3-> T111. Sin puntos de
   salida, el tramo del medio es una sola transición, y el orden tiene que ser el mismo. */
test("el orden al salir y entrar es el de 14.2.3.9.6", () => {
  const m = armar([n("i", "inicial"), n("S1", "compuesto", "S1", { acts: "exit / xS1" }), n("S11", "estado", "S11", { acts: "exit / xS11" }), n("T1", "compuesto", "T1", { acts: "entry / eT1" }),
    n("T11", "compuesto", "T11", { acts: "entry / eT11" }), n("j", "inicial"), n("T111", "estado", "T111", { acts: "entry / eT111" })],
  [t("a", "i", "S11"), t("b", "S11", "T11", "sig / t2"), t("c", "j", "T111", "/ t3")], { S11: "S1", T11: "T1", j: "T11", T111: "T11" });
  const r = andar(m, "sig");
  assert.deepEqual(hechos(r), ["exit xS11", "exit xS1", "efecto t2", "entry eT1", "entry eT11", "efecto t3", "entry eT111"]);
  assert.equal(r.est.donde, "T111");
});

test("interna, a sí mismo, desde el compuesto y prioridad del subestado", () => {
  const nodes = [n("i", "inicial"), n("C", "compuesto", "C", { acts: "entry / eC\nexit / xC\nayuda / mostrar\nsalir / nada" }), n("j", "inicial"),
    n("A", "estado", "A", { acts: "entry / eA\nexit / xA\ndo / trabajar" }), n("B", "estado", "B"), n("F", "estado", "Fuera")];
  const edges = [t("1", "i", "C"), t("2", "j", "A"), t("3", "A", "A", "otra vez / x"), t("4", "A", "B", "seguir"), t("5", "C", "F", "cortar"), t("6", "B", "F", "ayuda"), t("7", "A", "F", "cortar [rápido]")];
  const m = armar(nodes, edges, { j: "C", A: "C", B: "C" });
  assert.deepEqual(hechos(andar(m)), ["entry eC", "entry eA", "do trabajar"]);
  assert.deepEqual(hechos(andar(m, "ayuda")), ["efecto mostrar"]);                                    // 14.2.3.8.1: ni sale ni entra
  assert.deepEqual(hechos(andar(m, "otra vez")), ["corta trabajar", "exit xA", "efecto x", "entry eA", "do trabajar"]);
  assert.deepEqual(hechos(andar(m, "cortar")), ["corta trabajar", "exit xA", "exit xC"]);
  assert.deepEqual(opciones(m, andar(m).est), ["otra vez", "seguir", "cortar[rápido]", "ayuda", "salir", "cortar"]);       // con guarda no tapa al del compuesto
  assert.deepEqual(opciones(m, andar(m, "seguir").est), ["ayuda", "salir", "cortar"]);                // 14.2.3.9.4: la ayuda de B tapa a la de C
  assert.equal(andar(m, "seguir", "ayuda").est.donde, "F");
});

test("decisión, final y la salida al terminar del compuesto (14.2.3.8.3)", () => {
  const m = armar([n("i", "inicial"), n("C", "compuesto", "C"), n("j", "inicial"), n("A", "estado", "A", { acts: "do / contar" }), n("d", "decision"), n("f", "final"), n("Z", "estado", "Z"), n("g", "final")],
    [t("1", "i", "C"), t("2", "j", "A"), t("3", "A", "d", "/ medir"), t("4", "d", "A", "[else] / repetir"), t("5", "d", "f", "[listo]"), t("6", "C", "Z", "/ avisar"), t("7", "Z", "g", "apagar"), t("8", "C", "Z", "parar")],
    { j: "C", A: "C", d: "C", f: "C" });
  assert.deepEqual(opciones(m, andar(m).est), ["·", "parar"]);                                        // la de C sin evento todavía no
  assert.deepEqual(hechos(andar(m, "·")), ["termina contar", "efecto medir"]);
  assert.deepEqual(opciones(m, andar(m, "·").est), ["[listo]", "[else]"]);
  assert.deepEqual(hechos(andar(m, "·", "[else]")), ["efecto repetir", "do contar"]);
  assert.deepEqual(opciones(m, andar(m, "·", "[listo]").est), ["·", "parar"]);
  const fin = andar(m, "·", "[listo]", "·", "apagar");
  assert.equal(fin.est.fin, true); assert.deepEqual(opciones(m, fin.est), []);
});

test("historia superficial y profunda (14.2.3.4.4 y 14.2.3.4.5)", () => {
  const con = (honda, porDefecto) => armar([n("i", "inicial"), n("P", "estado", "Pausa"), n("C", "compuesto", "C"), n("j", "inicial"), n("A", "estado", "A"), n("D", "compuesto", "D"), n("k", "inicial"), n("D1", "estado", "D1"), n("D2", "estado", "D2"), n("h", "historia", "", { honda }), n("f", "final")],
    [t("1", "i", "P"), t("2", "P", "h", "volver"), t("3", "C", "P", "pausar"), t("4", "j", "A"), t("5", "A", "D", "x"), t("6", "k", "D1"), t("7", "D1", "D2", "y"), t("8", "D2", "f", "z")].concat(porDefecto ? t("9", "h", "D") : []),
    { j: "C", A: "C", D: "C", h: "C", f: "C", k: "D", D1: "D", D2: "D" });
  assert.equal(andar(con(false), "volver").est.donde, "A");                                          // primera vez, sin transición propia: la entrada común
  assert.equal(andar(con(false, true), "volver").est.donde, "D1");                                   // primera vez, con la suya
  assert.equal(andar(con(false), "volver", "x", "y", "pausar", "volver").est.donde, "D1");           // recuerda D y entra por su inicial
  assert.equal(andar(con(true), "volver", "x", "y", "pausar", "volver").est.donde, "D2");            // recuerda hasta el fondo
  assert.equal(andar(con(true), "volver", "x", "y", "z", "pausar", "volver").est.donde, "A");        // había terminado: como la primera vez
  const m = con(true), r1 = andar(m, "volver", "x"), antes = JSON.stringify(r1.est); M.seguir(m, r1.est, M.opcionesDe(m, r1.est)[0].t); assert.equal(JSON.stringify(r1.est), antes);   // un paso no toca el anterior
});

test("una máquina que no puede arrancar o que da vueltas lo dice y no se cuelga", () => {
  assert.match(M.arrancarMaquina(armar([n("a", "estado", "A")], [])).error, /Falta el inicial/);
  assert.match(M.arrancarMaquina(armar([n("i", "inicial")], [])).error, /no sale ninguna/);
  assert.match(M.arrancarMaquina(armar([n("i", "inicial"), n("d", "decision"), n("e", "decision")], [t("1", "i", "d"), t("2", "d", "e"), t("3", "e", "d")])).error, /da vueltas/);
  assert.match(M.arrancarMaquina(armar([n("i", "inicial"), n("h", "historia")], [t("1", "i", "h")])).error, /adentro de un estado compuesto/);
});

test("la tabla de estados por eventos pasa por las decisiones", () => {
  const m = armar([n("i", "inicial"), n("A", "estado", "A", { acts: "ayuda / mostrar" }), n("d", "decision"), n("B", "estado", "B"), n("f", "final")],
    [t("1", "i", "A"), t("2", "A", "d", "pagar(x), abonar / anotar"), t("3", "d", "B", "[alcanza] / cobrar"), t("4", "d", "A", "[else]"), t("5", "B", "f")]);
  const r = clonar(M.tablaDeEstados(m, ["A", "B"]));
  assert.deepEqual(r.eventos, ["ayuda", "pagar(x)", "abonar", ""]);
  const pago = [{ guarda: "alcanza", efecto: "anotar; cobrar", a: "B" }, { guarda: "else", efecto: "anotar", a: "A" }];
  assert.deepEqual(r.filas, [{ id: "A", celdas: [[{ guarda: "", efecto: "mostrar", a: "" }], pago, pago, []] }, { id: "B", celdas: [[], [], [], [{ guarda: "", efecto: "", a: "f" }]] }]);
});

test("un evento interno sin acción vale: se sugiere, no se marca, y al ocurrir no hace nada (14.2.4.4)", () => {
  const nodos = (acts) => [n("i", "inicial"), n("A", "estado", "Armando", { acts }), n("f", "final")], flechas = [t("1", "i", "A"), t("2", "A", "f", "cerrar")];
  const rev = (acts) => clonar(M.revisarEstados(nodos(acts), flechas, () => "")).map((o) => [o.nivel, o.clausula, o.texto]);
  for (const x of ["sumar una silla", "exit"]) { const r = rev(x); assert.equal(r.length, 1); assert.deepEqual(r[0].slice(0, 2), ["sugerencia", "14.2.4.4"]); }
  assert.match(rev("sumar una silla")[0][2], /do \/ sumar una silla/); assert.deepEqual(rev("sumar una silla / anotar\nexit / avisar"), []);
  const r = andar(armar(nodos("sumar una silla"), flechas), "sumar una silla"); assert.equal(r.est.donde, "A"); assert.deepEqual(hechos(r), []);
});
test("la revisión nombra la cláusula y no marca lo que está bien", () => {
  const rev = (nodes, edges, dentro = {}) => clonar(M.revisarEstados(nodes, edges, (x) => dentro[x.id] || ""));
  const cl = (r, nivel) => r.filter((o) => !nivel || o.nivel === nivel).map((o) => o.clausula).sort();
  const I = n("i", "inicial"), A = n("A", "estado", "A"), B = n("B", "estado", "B"), F = n("f", "final"), base = [t("1", "i", "A"), t("2", "A", "B", "seguir"), t("3", "B", "f", "cerrar")];
  assert.deepEqual(rev([I, A, B, F], base), []);
  assert.deepEqual(rev([I, A, B, F], [t("1", "i", "A", "crear / iniciar")].concat(base.slice(1))), []);          // 14.2.4.6: arriba de todo, el evento que crea el objeto
  assert.deepEqual(cl(rev([I, A, B, F], [t("1", "i", "A", "[ok]")].concat(base.slice(1))), "error"), ["14.5.6.7"]);
  assert.deepEqual(cl(rev([I, A, B, F, n("i2", "inicial")], base.concat(t("4", "i2", "B"))), "error"), ["14.5.8.6"]);
  assert.deepEqual(cl(rev([I, A, B, F], base.concat(t("4", "i", "B"))), "error"), ["14.5.6.7"]);
  const C = n("C", "compuesto", "C"), j = n("j", "inicial"), en = { j: "C", B: "C", f: "C" };
  assert.deepEqual(cl(rev([I, A, B, F, C, j], [t("1", "i", "A"), t("2", "A", "C", "x"), t("3", "j", "B", "ya"), t("4", "B", "f", "y"), t("5", "C", "A")], en), "error"), ["14.2.4.6"]);
  assert.deepEqual(cl(rev([I, A, B, F, C], [t("1", "i", "A"), t("2", "A", "C", "x"), t("4", "B", "f", "y"), t("5", "C", "A")], en)), ["14.2.3.4.5", "14.2.3.8"]);   // sin inicial adentro
  assert.deepEqual(cl(rev([I, A, B, F, n("h", "historia")], base.concat(t("4", "B", "h", "z"))), "error"), ["14.2.3.7"]);
  const d = n("d", "decision"), conD = (...g) => rev([I, A, B, F, d], [base[0], t("2", "A", "d", "seguir"), base[2]].concat(g));
  assert.deepEqual(conD(t("4", "d", "B", "[ok]"), t("5", "d", "A", "[else]")), []);
  assert.deepEqual(cl(conD(t("4", "d", "B", "[ok]"), t("5", "d", "A", "[mal]"))), ["14.2.3.7"]);
  assert.deepEqual(cl(conD(t("4", "d", "B", "pasar [ok]"), t("5", "d", "A", "[else]")), "error"), ["14.5.11.8"]);
  assert.deepEqual(cl(rev([I, A, B, F, d], base), "error"), ["14.5.6.7"]);
  assert.deepEqual(cl(rev([I, A, B, F], base.concat(t("4", "A", "f", "seguir")))), ["14.2.3.9.3"]);
  assert.deepEqual(rev([I, A, B, F], base.concat(t("4", "A", "f", "after 5 s"), t("5", "A", "A", "seguir [falta]"))).map((o) => o.clausula), ["14.2.3.9.3"]);
  assert.deepEqual(cl(rev([I, A, B, F], base.concat(t("4", "A", "f")))), ["14.2.3.8.3"]);
  assert.deepEqual(rev([I, { ...A, acts: "do / contar" }, B, F], base.concat(t("4", "A", "f"))), []);             // mientras cuenta puede llegar el otro
  assert.deepEqual(cl(rev([I, { ...A, acts: "entry / a\nentry / b" }, B, F], base), "error"), ["14.5.9.6"]);
  assert.deepEqual(cl(rev([I, { ...A, acts: "entrada / a" }, B, F], base), "sugerencia"), ["14.2.4.4"]);
  assert.deepEqual(cl(rev([I, A, { ...B, label: "a " }, F], base)), ["14.2.4.4"]);
  assert.deepEqual(cl(rev([I, A, B, n("X", "estado", "X")], base.slice(0, 2))), ["14.2.3.6", "14.2.3.8"]);       // de B no se sale; a X no se llega
  assert.deepEqual(cl(rev([A, B], [t("2", "A", "B", "x"), t("3", "B", "A", "y")])), ["14.2.3.4.5"]);
  assert.match(M.relacionPosible("transicion", F, A).error, /14\.5\.2\.5/); assert.equal(M.relacionPosible("transicion", A, A).tipo, "transicion"); assert.ok(M.relacionPosible("transicion", d, d).error);
});
