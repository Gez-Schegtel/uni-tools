/* ======================= respuesta en frecuencia: las cuentas =======================
   G(s) = K · N(s)/D(s), con los polinomios como arreglos de coeficientes de mayor a menor
   potencia (comun/polinomios.js). Realimentación negativa con H = 1. Sin DOM: lo prueba
   tests/unidades/frecuencia.test.js. */
const PI = Math.PI, RAD = 180 / Math.PI;

/* ---------- formato ---------- */
function fmt(x, d = 4) {
  if (x === Infinity) return "∞";
  if (x === -Infinity) return "−∞";
  if (typeof x !== "number" || !isFinite(x)) return "—";
  if (x === 0) return "0";
  const s = Math.abs(x) >= 1e6 || Math.abs(x) < 1e-3
    ? x.toExponential(d - 1).replace(/\.?0+e/, "e").replace("e+", "·10^").replace("e-", "·10^−")
    : String(Number(x.toPrecision(d)));
  return s.replace(".", ",").replace(/^-/, "−");
}
function fmtComplejo(c) {
  const im = Math.abs(c.im) < 1e-9 ? 0 : c.im;
  return im === 0 ? fmt(c.re) : fmt(c.re) + (im > 0 ? " + " : " − ") + fmt(Math.abs(im)) + "j";
}

/* ---------- lo que se escribe ---------- */
function leerNumero(t) {
  const s = String(t).trim(), v = Number(s.replace(",", "."));
  if (s === "" || !isFinite(v)) throw new Error(`«${s}» no es un número`);
  return v;
}
function leerComplejo(t0) {
  const t = String(t0).trim().replace(/,/g, ".").replace(/−/g, "-");
  const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)?(?:([+-]?(?:\d+\.?\d*|\.\d+)?(?:e[+-]?\d+)?)[ij])?$/i.exec(t);
  if (!m || (m[1] === undefined && m[2] === undefined)) throw new Error(`«${String(t0).trim()}» no es un número ni un complejo como -1+3j`);
  // «3j»: el número se lo llevó la parte real; en realidad es toda la parte imaginaria
  if (m[2] === "" && m[1] !== undefined) return complejo(0, Number(m[1]));
  const im = m[2] === undefined ? 0 : m[2] === "" || m[2] === "+" ? 1 : m[2] === "-" ? -1 : Number(m[2]);
  return complejo(Number(m[1] || 0), im);
}
const separar = (s) => String(s).trim().split(/[\s;]+/).filter(Boolean);
/* Para «-1 + 3j; -1 - 3j»: con punto y coma, los espacios de adentro no separan */
function separarComplejos(s) {
  return /;/.test(s) ? String(s).split(";").map(x => x.replace(/\s+/g, "")).filter(Boolean) : separar(s);
}
function leerPolinomio(s, nombre) {
  const t = separar(s);
  if (!t.length) throw new Error(`Falta ${nombre}`);
  const p = pTrim(t.map(leerNumero), 0);
  if (p.every(c => c === 0)) throw new Error(`${nombre} no puede ser nulo`);
  comprobarGrado(p.length - 1);
  return p;
}
function comprobarGrado(g) {
  if (g > GRADO_MAX) throw new Error(`El grado no puede pasar de ${GRADO_MAX}`);
}
/* El producto de (s − r), con coeficientes reales: los complejos tienen que venir de a pares */
function polinomioDeRaices(rs) {
  comprobarGrado(rs.length);
  const faltan = rs.filter(z => z.im !== 0);
  while (faltan.length) {
    const z = faltan.pop(), k = faltan.findIndex(x => Math.abs(x.re - z.re) < 1e-9 && Math.abs(x.im + z.im) < 1e-9);
    if (k < 0) throw new Error("Los ceros o polos complejos tienen que venir en pares conjugados (por ejemplo -1+3j y -1-3j).");
    faltan.splice(k, 1);
  }
  return pDesdeRaices(rs);
}

/* ---------- G(jω) ---------- */
function evaluarEnJw(p, w) {                     // Horner con s = jω
  let re = 0, im = 0;
  for (const c of p) { const r = -im * w + c; im = re * w; re = r; }
  return complejo(re, im);
}
function respuesta(tf, w) {
  const q = cDiv(evaluarEnJw(tf.num, w), evaluarEnJw(tf.den, w));
  return complejo(tf.K * q.re, tf.K * q.im);
}
const fase = (g) => Math.atan2(g.im, g.re);
const enDB = (g) => 20 * Math.log10(Math.max(cAbs(g), 1e-300));
const vuelta = (x) => { const y = x - 360 * Math.round(x / 360); return y <= -180 ? y + 360 : y; };   // a (−180, 180]
/* La fase cuando ω → 0: la pone la potencia más baja de s que tenga el polinomio */
function faseInicial(p) {
  let i = p.length - 1;
  while (i >= 0 && p[i] === 0) i--;
  return i < 0 ? 0 : (p[i] < 0 ? PI : 0) + (p.length - 1 - i) * PI / 2;
}
/* Frecuencias en escala logarítmica, con aire a los dos lados de los ceros y polos */
function rejilla(tf) {
  const ms = raicesPoli(tf.num).concat(raicesPoli(tf.den)).map(cAbs).filter(x => x > 1e-9 && isFinite(x));
  const lo = Math.max((ms.length ? Math.min(...ms) : 1) / 1000, 1e-5);
  const hi = Math.max(Math.min(Math.max((ms.length ? Math.max(...ms) : 1) * 100, 1), 1e6), lo * 100);
  const N = 2400;
  return Array.from({ length: N }, (_, k) => lo * Math.pow(hi / lo, k / (N - 1)));
}
/* Las curvas: la fase va desenrollada (sin saltos de 360°) a partir de su valor en ω → 0 */
function curvas(tf) {
  const ws = rejilla(tf), G = ws.map(w => respuesta(tf, w));
  let previa = (tf.K < 0 ? PI : 0) + faseInicial(tf.num) - faseInicial(tf.den);
  const grados = G.map(g => {
    let f = fase(g);
    f += 2 * PI * Math.round((previa - f) / (2 * PI));
    previa = f;
    return f * RAD;
  });
  return { ws, G, dB: G.map(g => Math.max(enDB(g), -200)), fase: grados };
}

/* ---------- cruces y márgenes ---------- */
/* Dónde fn(ω) pasa por cero: cambios de signo afinados por bisección. saltoMax descarta los
   saltos de 360° de la fase. Si fn es cero en todo un tramo (la fase de 1/s² es siempre −180°)
   ahí no hay un cruce, sino coincidencia: no se cuenta. */
function cruces(fn, ws, saltoMax) {
  const CERO = 1e-9, out = [], v = ws.map(fn);
  const anotar = (w) => { if (!out.length || Math.abs(w - out[out.length - 1]) > 1e-7 * w) out.push(w); };
  let i = 0;                                       // el último punto que no es cero
  while (i < v.length && Math.abs(v[i]) <= CERO) i++;
  for (let k = i + 1; k < v.length; k++) {
    if (Math.abs(v[k]) <= CERO) continue;
    if (v[i] * v[k] < 0 && Math.abs(v[k] - v[i]) < saltoMax && k - i <= 2) {
      let a = ws[i], b = ws[k], fa = v[i];
      for (let it = 0; it < 70; it++) {
        const m = Math.sqrt(a * b), fm = fn(m);
        if (fa * fm <= 0) b = m; else { a = m; fa = fm; }
      }
      anotar(Math.sqrt(a * b));
    }
    i = k;
  }
  return out;
}
/* Margen de fase en cada ω donde |G| = 1 y margen de ganancia en cada ω donde la fase es −180°.
   El crítico es el menor de cada uno. */
function margenes(tf) {
  const ws = rejilla(tf);
  const desdeMenos180 = (w) => vuelta(fase(respuesta(tf, w)) * RAD + 180);
  const cg = cruces(w => enDB(respuesta(tf, w)), ws, Infinity).map(w => ({ w, mf: desdeMenos180(w) }));
  const cf = cruces(desdeMenos180, ws, 180).map(w => ({ w, mg: -enDB(respuesta(tf, w)) }));
  return { cg, cf, mfCrit: Math.min(Infinity, ...cg.map(p => p.mf)), mgCrit: Math.min(Infinity, ...cf.map(p => p.mg)) };
}
/* Los polos de lazo cerrado, 1 + G = 0, son las raíces de D + K·N. En el eje imaginario un polo
   simple deja al sistema en el límite; uno repetido lo hace inestable. */
function estabilidad(tf) {
  const p = pTrim(pAdd(tf.den, pScale(tf.num, tf.K)));
  if (p.every(c => c === 0)) return { polos: [], clase: "indefinida", derecha: 0 };
  const gs = agrupar(limpiar(raicesPoli(p))), enElEje = (g) => Math.abs(g.z.re) <= 1e-6 * (1 + cAbs(g.z));
  const derecha = gs.filter(g => g.z.re > 0 && !enElEje(g)).reduce((a, g) => a + g.mult, 0);
  const eje = gs.filter(enElEje);
  return { polos: expandir(gs), derecha,
    clase: derecha || eje.some(g => g.mult > 1) ? "inestable" : eje.length ? "límite" : "estable" };
}
/* Los K que dan ese margen de fase: K no cambia la fase, así que ω sale de la fase y K del módulo */
function kParaMargen(tf, mf) {
  const g1 = { K: 1, num: tf.num, den: tf.den };
  return cruces(w => vuelta(fase(respuesta(g1, w)) * RAD + 180 - mf), rejilla(g1), 180)
    .map(w => ({ w, K: 1 / cAbs(respuesta(g1, w)) }));
}
