/* ======================= ejercicios =======================
   Los de la Guía 4 y los ejemplos de los apuntes. Los valores no están escritos: salen de la
   misma cuenta que usa la herramienta (calculo.js). Sin DOM: lo prueba tests/unidades/frecuencia.test.js. */
const EJ_CERO_POLO = [
  { ceros: ["-1+3j", "-1-3j", "-6"], polos: ["6", "2", "-5", "-7", "-10"] },
  { ceros: ["-7+2j", "-7-2j", "6"], polos: ["-1", "-3", "-2,5", "2,5", "4"] },
  { ceros: ["-1", "-4", "6"], polos: ["-6-j", "-6+j", "-2", "5", "-6"] },
  { ceros: ["0", "2"], polos: ["-1", "-2,5+3j", "-2,5-3j"] },
  { ceros: ["-5+7j", "-5-7j", "6", "-5"], polos: ["-8-3j", "-8+3j", "2", "-2", "-6"] },
  { ceros: ["-4-7j", "-4+7j", "-7"], polos: ["1-2j", "1+2j", "0", "-3", "-6"] }
];
const EJ_CARACTERISTICA = [
  { num: [1, 12, 30, -36, -160], den: [1, 26, 196, 216, -1440, 0] },
  { num: [1, 10, 76, 344, -1088], den: [1, 22, 184, 696, 263, -5166] },
  { num: [1, -1, -13, 41, 52], den: [1, 20, 151, 500, 600, 0] },
  { num: [1, 11, 57, 203], den: [1, 10, -100, -1000, -576, 5760] },
  { num: [1, 15, 206.8, -222.8], den: [1, 0, -35, 110, -276, -2520] },
  { num: [1, -2, -15, 0], den: [1, 14, 105, 432, 540, 0] }
];
const EJ_22 = [
  [2.7, 2, 38], [3.6, 2, 48], [8.6, 4, 54], [4.87, 4, 56], [2.65, 6, 46], [1.73, 6, 24],
  [2.5, 2, 26], [2.8, 4, 31], [3.9, 4, 26], [2.2, 2, 51], [2.96, 6, 35], [3.7, 6, 88]
];

const EJERCICIOS = [
  /* 2.1: lectura de Bode (las curvas están en la guía; acá la función para comparar) */
  { id: "21-1", grupo: "Guía 4 · 2.1 · Bode", titulo: "2.1 · Diagrama 1", enunciado: "Leé el diagrama de Bode de la guía y completá los valores.",
    num: [25], den: [1, 4, 25], K: 1, pregs: ["mg", "mf", "wcg", "wcf", "estab"] },
  { id: "21-2", grupo: "Guía 4 · 2.1 · Bode", titulo: "2.1 · Diagrama 2", enunciado: "Leé el diagrama de Bode de la guía y completá los valores.",
    num: [9, 1.8, 9], den: [1, 1.2, 9, 0], K: 1, pregs: ["mg", "mf", "wcg", "wcf", "estab"] },
  { id: "21-3", grupo: "Guía 4 · 2.1 · Bode", titulo: "2.1 · Diagrama 3", enunciado: "Leé el diagrama de Bode de la guía y completá los valores.",
    num: [1], den: [1, 0.8, 1], K: 1, pregs: ["mg", "mf", "wcg", "wcf", "estab"] },
  { id: "21-4", grupo: "Guía 4 · 2.1 · Bode", titulo: "2.1 · Diagrama 4", enunciado: "Leé el diagrama de Bode de la guía y completá los valores.",
    num: [1], den: [1, 1, 0], K: 1, pregs: ["mg", "mf", "wcg", "wcf", "estab"] },
  { id: "21-5", grupo: "Guía 4 · 2.1 · Bode", titulo: "2.1 · Diagrama 5", enunciado: "Leé el diagrama de Bode de la guía y completá los valores.",
    num: [20, 20], den: [1, 7, 20, 50, 0], K: 1, pregs: ["mg", "mf", "wcg", "wcf", "estab"] },

  ...EJ_22.map((v, i) => {
    const [a, n, mf] = v;
    const den = [1, ...new Array(n).fill(0)];
    return { id: "22-" + (i + 1), grupo: "Guía 4 · 2.2 · Calcular K", titulo: `2.2 · ejercicio ${i + 1}`,
      enunciado: `G(s) = K(s + ${String(a).replace(".", ",")}) / s<sup>${n}</sup>, H(s) = 1, margen de fase = ${mf}°.`,
      num: [1, a], den, K: 1, mfObj: mf, pregs: ["wcg", "K", "wcf", "mg"],
      nota: "Si ningún K cumple ese margen de fase con este G(s), la respuesta es «sin solución»." };
  }),

  ...EJ_CARACTERISTICA.map((e, i) => ({ id: "31-" + (i + 1), grupo: "Guía 4 · 3.1 · Ecuación característica",
    titulo: `3.1 · ejercicio ${i + 1}`, enunciado: "Lazo abierto G(s) = N(s)/D(s) con K = 1 (1 + K·G = 0).",
    num: e.num, den: e.den, K: 1, pregs: ["mf", "mg", "wcg", "wcf", "estab"] })),

  ...EJ_CERO_POLO.map((e, i) => ({ id: "32-" + (i + 1), grupo: "Guía 4 · 3.2 · Ceros y polos",
    titulo: `3.2 · ejercicio ${i + 1}`, enunciado: "Lazo abierto con los ceros y polos indicados, K = 1.",
    ceros: e.ceros, polos: e.polos, K: 1, pregs: ["mf", "mg", "wcg", "wcf", "estab"] })),

  { id: "ej-pdf", grupo: "Ejemplos", titulo: "PDF · k(s+2,7)/s², MF = 28°",
    enunciado: "G(s) = k(s + 2,7)/s², H(s) = 1, margen de fase de 28°.",
    num: [1, 2.7], den: [1, 0, 0], K: 1, mfObj: 28, pregs: ["wcg", "K", "wcf", "mg"],
    nota: "En el PDF se obtiene k = 0,67 porque redondea ω<sub>cg</sub> a 1,44. Sin redondear, k = 0,674: dentro del 2 %." },
  { id: "tut-1", grupo: "Ejemplos", titulo: "Tutorial MATLAB/SciLab · (s + 8,26)/s²",
    enunciado: "G(s) = (s + 8,26)/s², H(s) = 1, K = 1.",
    num: [1, 8.26], den: [1, 0, 0], K: 1, pregs: ["mf", "wcg", "wcf", "mg"],
    nota: "El tutorial da MF = 19,7° y ω<sub>cg</sub> = 2,96 rad/s, y MG = ∞ porque no hay cruce de fase." },
  { id: "tut-2", grupo: "Ejemplos", titulo: "Tutorial MATLAB/SciLab · (s² + 0,1s + 7,5)/(s⁴ + 0,12s³ + 9s²)",
    enunciado: "G(s) = (s² + 0,1s + 7,5)/(s⁴ + 0,12s³ + 9s²), H(s) = 1, K = 1.",
    num: [1, 0.1, 7.5], den: [1, 0.12, 9, 0, 0], K: 1, pregs: ["mg", "mf", "wcf", "wcg"],
    nota: "Atención: el tutorial publica MG = −17,3 dB, MF = 40,6°, ω<sub>cf</sub> = 2,822 y ω<sub>cg</sub> = 1,8903 rad/s, pero esos valores no salen de la G(s) escrita. Con esa función, el cálculo (y una búsqueda por fuerza bruta) da ω<sub>cg</sub> ≈ 0,904 rad/s con MF ≈ 0° y no hay cruce de fase cercano a 2,8 rad/s." }
];

const ejercicio = (id) => EJERCICIOS.find(e => e.id === id);
const gruposDeEjercicios = () => [...new Set(EJERCICIOS.map(e => e.grupo))];

function tfDeEjercicio(e) {
  return e.ceros
    ? { K: 1, num: polinomioDeRaices(e.ceros.map(leerComplejo)), den: polinomioDeRaices(e.polos.map(leerComplejo)) }
    : { K: e.K ?? 1, num: e.num.slice(), den: e.den.slice() };
}
/* Lo que corresponde a cada pregunta. Un cruce que no existe es null; un margen sin cruce, Infinity;
   si ningún K cumple el margen pedido, todo null y sinSolucion. Las frecuencias son las del margen
   crítico, y en cruces quedan todas: cualquiera de ellas es una respuesta válida. */
function valoresEjercicio(e) {
  let tf = tfDeEjercicio(e), K = null;
  if (e.mfObj != null) {
    const sols = kParaMargen(tf, e.mfObj);
    if (!sols.length) return { tf, sinSolucion: true, v: { K: null, wcg: null, wcf: null, mg: null, mf: null, estab: null }, cruces: {} };
    K = sols[0].K;
    tf = { ...tf, K };
  }
  const M = margenes(tf);
  const critico = (lista, k, val) => lista.length ? lista.find(p => p[k] === val).w : null;
  return { tf, sinSolucion: false, cruces: { wcg: M.cg.map(p => p.w), wcf: M.cf.map(p => p.w) },
    v: { K, mf: M.mfCrit, mg: M.mgCrit, estab: estabilidad(tf).clase,
         wcg: critico(M.cg, "mf", M.mfCrit), wcf: critico(M.cf, "mg", M.mgCrit) } };
}
/* ¿La respuesta escrita vale? Tolerancias: frecuencias y K ±2 %, MF ±1°, MG ±0,3 dB */
function respuestaCorrecta(p, texto, r) {
  const t = String(texto).trim().toLowerCase().replace(",", "."), val = r.v[p];
  if (p === "estab") return t !== "" && t === val;
  const noHay = /^(sin\b|no\b|ningun)/.test(t);
  if (val === null) return noHay;
  if (val === Infinity) return noHay || /^\+?(inf|∞)/.test(t);
  const v = Number(t);
  if (t === "" || !isFinite(v)) return false;
  const cerca = (x) => Math.abs(v - x) <= (p === "mf" ? 1 : p === "mg" ? 0.3 : Math.max(0.02 * Math.abs(x), 0.005));
  return cerca(val) || (r.cruces[p] || []).some(cerca);
}
function mostrarValor(p, r) {
  const val = r.v[p];
  if (r.sinSolucion) return "sin solución";
  if (p === "estab") return val;
  if (val === null) return "no hay";
  if (val === Infinity) return "∞";
  const u = { mf: "°", mg: " dB", wcg: " rad/s", wcf: " rad/s" }[p] || "";
  const otras = (r.cruces[p] || []).filter(w => w !== val);
  return fmt(val) + u + (otras.length ? ` (también cruza en ${otras.map(w => fmt(w)).join(" y ")})` : "");
}
