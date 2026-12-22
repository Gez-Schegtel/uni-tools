/* Las cuentas de la respuesta en frecuencia (src/frecuencia/calculo.js y ejercicios.js), sin navegador.
   Se comparan contra referencias independientes: fórmulas cerradas de casos de libro, la definición
   de cada margen (con ese cambio de ganancia o de fase el lazo cerrado llega al eje imaginario) y
   un resolvedor de raíces distinto del de la página (Durand–Kerner). */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { cargar, clonar } = require("./cargar");

const m = cargar("src/comun/polinomios.js", "src/frecuencia/calculo.js", "src/frecuencia/ejercicios.js");
const EJERCICIOS = vm.runInContext("EJERCICIOS", m), ejercicio = (id) => EJERCICIOS.find(e => e.id === id);
const casi = (a, b, tol = 1e-6, que = "") => assert.ok(Math.abs(a - b) <= tol * (1 + Math.abs(b)), `${que} ${a} ≠ ${b}`);

const C = (re, im = 0) => ({ re, im });
const mul = (x, y) => C(x.re * y.re - x.im * y.im, x.re * y.im + x.im * y.re);
const div = (x, y) => { const d = y.re * y.re + y.im * y.im; return C((x.re * y.re + x.im * y.im) / d, (x.im * y.re - x.re * y.im) / d); };
const eval_ = (p, z) => p.reduce((r, c) => { const t = mul(r, z); return C(t.re + c, t.im); }, C(0));
const suma = (D, N, K) => { const n = Math.max(D.length, N.length), r = new Array(n).fill(0);
  D.forEach((c, i) => r[n - D.length + i] += c); N.forEach((c, i) => r[n - N.length + i] += K * c); return r; };
function raices(p) {
  while (p.length > 1 && p[0] === 0) p = p.slice(1);
  const n = p.length - 1, a = p.map(c => c / p[0]), r0 = 1 + Math.max(0, ...a.slice(1).map(Math.abs));
  let z = Array.from({ length: n }, (_, k) => C(0.9 * r0 * Math.cos(2 * Math.PI * k / n + 0.7), 0.9 * r0 * Math.sin(2 * Math.PI * k / n + 0.7)));
  for (let it = 0; it < 4000; it++) z = z.map((zi, i) => {
    let d = C(1); z.forEach((zj, j) => { if (j !== i) d = mul(d, C(zi.re - zj.re, zi.im - zj.im)); });
    const w = div(eval_(a, zi), d); return C(zi.re - w.re, zi.im - w.im);
  });
  return z;
}

test("el ejemplo del apunte: k(s+2,7)/s² con margen de fase de 28°", () => {
  const w = 2.7 * Math.tan(28 * Math.PI / 180), sols = clonar(m.kParaMargen({ K: 1, num: [1, 2.7], den: [1, 0, 0] }, 28));
  assert.equal(sols.length, 1);
  casi(sols[0].w, w); casi(sols[0].K, w * w / Math.hypot(w, 2.7));
  const M = m.margenes({ K: sols[0].K, num: [1, 2.7], den: [1, 0, 0] });
  casi(M.mfCrit, 28); assert.equal(M.mgCrit, Infinity); assert.equal(M.cf.length, 0);
});

test("cada margen cumple su definición en todos los ejercicios", () => {
  let cruces = 0;
  for (const e of EJERCICIOS) {
    const tf = clonar(m.tfDeEjercicio(e)), M = clonar(m.margenes(tf));
    for (const { w, mf } of M.cg) {                 // |G| = 1, y con −MF de fase extra G vale −1
      const G = div(eval_(tf.num, C(0, w)), eval_(tf.den, C(0, w))), a = -mf * Math.PI / 180;
      const r = mul(C(tf.K * G.re, tf.K * G.im), C(Math.cos(a), Math.sin(a)));
      casi(r.re, -1, 1e-6, e.id); casi(r.im, 0, 1e-6, e.id); cruces++;
    }
    for (const { w, mg } of M.cf) {                 // con esa ganancia extra, ±jω son polos de lazo cerrado
      const p = suma(tf.den, tf.num, tf.K * Math.pow(10, mg / 20)), z = C(0, w), v = eval_(p, z);
      const escala = p.reduce((s, c, i) => s + Math.abs(c) * w ** (p.length - 1 - i), 0);
      casi(Math.hypot(v.re, v.im) / escala, 0, 1e-6, e.id); cruces++;
    }
  }
  assert.ok(cruces > 25, "tiene que haber cruces que probar: " + cruces);
});

test("la estabilidad coincide con las raíces calculadas por otro método", () => {
  const vistas = new Set();
  for (const e of EJERCICIOS) {
    const tf = clonar(m.tfDeEjercicio(e)), E = m.estabilidad(tf), re = raices(suma(tf.den, tf.num, tf.K)).map(z => z.re);
    if (re.some(x => Math.abs(x) < 1e-3)) continue;                                   // el límite se prueba abajo
    assert.equal(E.clase, re.some(x => x > 0) ? "inestable" : "estable", e.id);
    assert.equal(E.derecha, re.filter(x => x > 0).length, e.id);
    vistas.add(E.clase);
  }
  assert.equal(vistas.size, 2);
});

test("en el eje imaginario: un par simple es el límite; un polo repetido, inestable", () => {
  assert.equal(m.estabilidad({ K: 1, num: [1], den: [1, 0, 3] }).clase, "límite");        // s² + 4
  assert.equal(m.estabilidad({ K: 1, num: [1], den: [1, 0, 0, 0, 0] }).clase, "inestable"); // s⁴ + 1
  assert.equal(m.estabilidad({ K: 1, num: [3], den: [1, 0, 4, 0, 1] }).clase, "inestable"); // (s² + 2)²
  assert.equal(m.estabilidad({ K: 6, num: [1], den: [1, 3, 2, 0] }).clase, "límite");      // K crítico de Routh
  assert.equal(m.estabilidad({ K: 5.9, num: [1], den: [1, 3, 2, 0] }).clase, "estable");
});

test("una fase que vale siempre −180° no es un cruce", () => {
  const M = m.margenes({ K: 1, num: [1], den: [1, 0, 0] });
  assert.equal(M.cf.length, 0); assert.equal(M.cg.length, 1); casi(M.cg[0].w, 1); casi(M.cg[0].mf, 0, 1e-6);
});

test("la fase de las curvas va seguida, sin saltos de 360°, desde su valor en baja frecuencia", () => {
  const f = Array.from(m.curvas({ K: 1, num: [20, 20], den: [1, 7, 20, 50, 0] }).fase);
  casi(f[0], -90, 1e-2); casi(f[f.length - 1], -270, 2e-2);
  for (let i = 1; i < f.length; i++) assert.ok(Math.abs(f[i] - f[i - 1]) < 20);
});

test("se leen números y complejos como se escriben, y se explica lo que no se entiende", () => {
  const c = (t) => { const z = m.leerComplejo(t); return [z.re, z.im]; };
  assert.deepEqual(c("-1+3j"), [-1, 3]); assert.deepEqual(c("-2,5-3,5j"), [-2.5, -3.5]); assert.deepEqual(c("-6-j"), [-6, -1]);
  assert.deepEqual(c("j"), [0, 1]); assert.deepEqual(c("-j"), [0, -1]); assert.deepEqual(c("3j"), [0, 3]); assert.deepEqual(c("4"), [4, 0]);
  assert.deepEqual(c("1e-3+2i"), [1e-3, 2]);
  for (const malo of ["", "abc", "1+", "2+3", "<b>", "1++2j"]) assert.throws(() => m.leerComplejo(malo), malo);
  assert.throws(() => m.polinomioDeRaices([m.leerComplejo("-1+3j")]), /pares conjugados/);
  assert.throws(() => m.leerPolinomio("", "D(s)"), /Falta D\(s\)/);
  assert.throws(() => m.leerPolinomio("0 0", "D(s)"), /no puede ser nulo/);
  assert.throws(() => m.leerPolinomio("1 " + "0 ".repeat(30), "D(s)"), /no puede pasar de 20/);
  assert.deepEqual(clonar(m.separarComplejos("-1 + 3j; -1 - 3j")), ["-1+3j", "-1-3j"]);
  assert.deepEqual(clonar(m.leerPolinomio("0 1 2,7", "N(s)")), [1, 2.7]);
});

test("los números se escriben con coma, con el signo menos y sin ceros de más", () => {
  assert.equal(m.fmt(-1.5), "−1,5"); assert.equal(m.fmt(2e-7), "2·10^−7"); assert.equal(m.fmt(1.25e6), "1,25·10^6");
  assert.equal(m.fmt(Infinity), "∞"); assert.equal(m.fmt(NaN), "—"); assert.equal(m.fmt(0), "0");
});

test("los ejercicios: la respuesta correcta vale, una equivocada no, y «sin solución» se distingue de «no hay»", () => {
  for (const e of EJERCICIOS) {
    const r = clonar(m.valoresEjercicio(e));
    for (const p of e.pregs) {
      const v = r.v[p], buena = v === null ? (r.sinSolucion ? "sin solución" : "no hay") : v === Infinity ? "inf" : String(v).replace(".", ",");
      assert.ok(m.respuestaCorrecta(p, buena, r), `${e.id} ${p}: ${buena}`);
      assert.ok(!m.respuestaCorrecta(p, "", r), `${e.id} ${p}: vacía`);
      assert.ok(!m.respuestaCorrecta(p, "123456", r), `${e.id} ${p}: equivocada`);
    }
  }
  const sin = clonar(m.valoresEjercicio(ejercicio("22-3")));      // (s+a)/s⁴: la fase va de 0° a 90°, nunca −126°
  assert.equal(sin.sinSolucion, true); assert.equal(m.mostrarValor("K", sin), "sin solución");
});

test("con varios cruces se acepta cualquiera, y el que se muestra es el del margen crítico", () => {
  const e = EJERCICIOS.find(x => x.mfObj == null && m.margenes(m.tfDeEjercicio(x)).cg.length > 1);
  assert.ok(e, "tiene que haber un ejercicio con varios cruces");
  const r = clonar(m.valoresEjercicio(e)), M = clonar(m.margenes(m.tfDeEjercicio(e)));
  assert.equal(r.v.wcg, M.cg.find(p => p.mf === M.mfCrit).w);
  for (const p of M.cg) assert.ok(m.respuestaCorrecta("wcg", String(p.w), r));
});
