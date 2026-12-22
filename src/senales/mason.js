/* ======================= Mason =======================
   Todo el análisis sale de recorrer el grafo: caminos simples de la entrada a la
   salida, ciclos simples, y qué ciclos no se tocan entre sí. */
const nodosDeRamas = (ramas) => {
  const s = new Set();
  for (const r of ramas) { s.add(r.de); s.add(r.a); }
  return s;
};
const salientesDe = (id) => S.ramas.filter(r => r.de === id);
/* Topes para que un grafo muy denso no congele la página. Con 200 lazos ya se cortaba un
   grafo de 7 nodos todos contra todos (409 lazos), que se calcula en 20 ms; con estos, ése da
   exacto y uno de 9 se corta en menos de un segundo, una sola vez (después queda en la caché).
   Las combinaciones disjuntas se calculan rápido (17 autolazos, 131 071 combinaciones, en
   unos 70 ms); la ventana de análisis las muestra resumidas (deltaParaMostrar en analisis.js).
   MAX_COMB vale para Δ y para cada cofactor; MAX_COMB_TOTAL, para todos juntos.
   Si se corta, no se da la función de transferencia ni se calculan los cofactores. */
const MAX_CAMINOS = 5000, MAX_LAZOS = 5000, MAX_COMB = 200000, MAX_COMB_TOTAL = 1000000;
let _truncadoMason = false, _combMason = 0;
let _cacheMason = { clave: "", valor: null };

function firmaMason() {
  let s = "";
  for (const n of S.nodos) s += n.id + ":" + n.nombre + ":" + n.tipo + ";";
  s += "|";
  for (const r of S.ramas) s += r.id + ":" + r.de + ">" + r.a + "=" + r.g + ";";
  return s;
}

function trayectorias(desde, hasta) {
  const res = [];
  if (!desde || !hasta || desde === hasta) return res;
  const paso = (actual, visitados, ramas) => {
    if (res.length >= MAX_CAMINOS) { _truncadoMason = true; return; }
    for (const r of salientesDe(actual)) {
      if (res.length >= MAX_CAMINOS) { _truncadoMason = true; return; }
      if (r.a === hasta) { res.push(ramas.concat(r)); continue; }
      if (visitados.has(r.a)) continue;
      visitados.add(r.a); ramas.push(r);
      paso(r.a, visitados, ramas);
      ramas.pop(); visitados.delete(r.a);
    }
  };
  paso(desde, new Set([desde]), []);
  return res;
}
/* Cada ciclo se cuenta una sola vez: arranca siempre por su nodo de menor índice */
function lazos() {
  const res = [];
  const idx = new Map(S.nodos.map((n, i) => [n.id, i]));
  for (const inicio of S.nodos) {
    if (res.length >= MAX_LAZOS) { _truncadoMason = true; break; }
    const i0 = idx.get(inicio.id);
    const paso = (actual, visitados, ramas) => {
      if (res.length >= MAX_LAZOS) { _truncadoMason = true; return; }
      for (const r of salientesDe(actual)) {
        if (res.length >= MAX_LAZOS) { _truncadoMason = true; return; }
        if (r.a === inicio.id) { res.push(ramas.concat(r)); continue; }
        if (idx.get(r.a) < i0 || visitados.has(r.a)) continue;
        visitados.add(r.a); ramas.push(r);
        paso(r.a, visitados, ramas);
        ramas.pop(); visitados.delete(r.a);
      }
    };
    paso(inicio.id, new Set([inicio.id]), []);
  }
  return res;
}
/* Si dos lazos se tocan se pregunta millones de veces, así que cada uno lleva sus nodos como
   máscara de bits (un entero de 32 cada 32 nodos): alcanza con un «y» en vez de recorrer conjuntos. */
function mascaraDe(nodos, idx) {
  const m = new Int32Array(Math.max(1, Math.ceil(idx.size / 32)));
  for (const id of nodos) { const i = idx.get(id); m[i >> 5] |= 1 << (i & 31); }
  return m;
}
const seTocan = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] & b[i]) return true; return false; };

/* Todas las combinaciones de lazos que no se tocan, agrupadas por cuántos son */
function combinacionesDisjuntas(ls) {
  const porTamano = {};
  let total = 0;
  const lleno = () => total >= MAX_COMB || _combMason >= MAX_COMB_TOTAL;
  // ocupados[k]: los nodos que tocan los k primeros lazos elegidos (un renglón por profundidad)
  const W = ls.length ? ls[0].mascara.length : 1, ocupados = [new Int32Array(W)];
  const paso = (desde, actual) => {
    const k = actual.length, mios = ocupados[k];
    if (k >= 2) {
      (porTamano[k] = porTamano[k] || []).push(actual.slice());
      total++; _combMason++;
    }
    const abajo = ocupados[k + 1] || (ocupados[k + 1] = new Int32Array(W));
    for (let i = desde; i < ls.length; i++) {
      const m = ls[i].mascara;
      if (seTocan(mios, m)) continue;
      if (lleno()) { _truncadoMason = true; return; }
      for (let w = 0; w < W; w++) abajo[w] = mios[w] | m[w];
      actual.push(i); paso(i + 1, actual); actual.pop();
    }
  };
  paso(0, []);
  return porTamano;
}
/* Δ = 1 − ΣL + ΣLL − ΣLLL + …  Se arma para el grafo entero o para el subconjunto
   de lazos que no tocan una trayectoria (ahí sale el cofactor). */
function determinante(ls) {
  const combos = combinacionesDisjuntas(ls);
  const terminos = [];                       // { orden, indices }
  ls.forEach((l, i) => terminos.push({ orden: 1, indices: [i] }));
  Object.keys(combos).map(Number).sort((a, b) => a - b)
    .forEach(k => combos[k].forEach(c => terminos.push({ orden: k, indices: c })));
  return { terminos, combos };
}
const gananciaDe = (ramas) => ramas.map(r => (r.g === "" || r.g == null) ? "1" : String(r.g));
/* Producto simbólico: saca los 1 y encierra el factor que lo necesite, incluido
   el negativo, para que no quede un "G_1·-H_1" difícil de leer */
function producto(factores) {
  const utiles = factores.filter(f => f !== "1");
  if (!utiles.length) return "1";
  if (utiles.length === 1) return utiles[0];
  return utiles.map(f => /^[\w.]+$/.test(f) ? f : "(" + f + ")").join("·");
}
const rutaDe = (ramas) => {
  if (!ramas.length) return "";
  const nombres = [nombreNodo(ramas[0].de)].concat(ramas.map(r => nombreNodo(r.a)));
  return nombres.join(" → ");
};
const nombreNodo = (id) => { const n = getNodo(id); return n ? n.nombre : "?"; };
const numerico = (s) => { const v = Number(String(s).trim()); return Number.isFinite(v) ? v : null; };

function analizar() {
  const clave = firmaMason();
  if (_cacheMason.valor && _cacheMason.clave === clave) {
    const c = _cacheMason.valor;
    return Object.assign({}, c, {
      entrada: S.nodos.find(n => n.tipo === "entrada"),
      salida: S.nodos.find(n => n.tipo === "salida"),
    });
  }
  _truncadoMason = false; _combMason = 0;
  const idx = new Map(S.nodos.map((n, i) => [n.id, i]));
  const entrada = S.nodos.find(n => n.tipo === "entrada");
  const salida = S.nodos.find(n => n.tipo === "salida");
  const P = trayectorias(entrada && entrada.id, salida && salida.id).map((ramas, i) => ({
    simbolo: "P" + (i + 1), ramas, mascara: mascaraDe(nodosDeRamas(ramas), idx),
    gan: producto(gananciaDe(ramas)), ruta: rutaDe(ramas)
  }));
  const L = lazos().map((ramas, i) => ({
    simbolo: "L" + (i + 1), ramas, mascara: mascaraDe(nodosDeRamas(ramas), idx),
    gan: producto(gananciaDe(ramas)), ruta: rutaDe(ramas)
  }));
  const det = determinante(L);
  // cofactores: el mismo Δ pero sólo con los lazos que no tocan esa trayectoria. Dependen sólo de
  // por qué nodos pasa, así que las trayectorias que pasan por los mismos comparten el cálculo.
  const cof = [], porNodos = new Map();
  for (const p of P) {
    if (_truncadoMason) break;                       // con una parte de los lazos saldrían mal
    const k = p.mascara.join();
    let c = porNodos.get(k);
    if (!c) {
      const libres = L.filter(l => !seTocan(l.mascara, p.mascara));
      porNodos.set(k, c = { libres, det: determinante(libres) });
    }
    cof.push({ p, libres: c.libres, det: c.det });
  }
  const res = { entrada, salida, P, L, det, cof, truncado: _truncadoMason };
  if (_truncadoMason) res.cof = [];
  _cacheMason = { clave, valor: res };
  return res;
}
/* Δ escrito como texto, a partir de los términos y de cómo se llama cada lazo */
function textoDelta(ls, det) {
  if (!ls.length) return "1";
  let s = "1";
  const porOrden = {};
  det.terminos.forEach(t => (porOrden[t.orden] = porOrden[t.orden] || []).push(t));
  Object.keys(porOrden).map(Number).sort((a, b) => a - b).forEach(k => {
    const signo = k % 2 ? " − " : " + ";
    s += signo + porOrden[k].map(t => t.indices.map(i => ls[i].simbolo).join("")).join(signo === " − " ? " − " : " + ");
  });
  return s;
}
function valorDelta(ls, det) {
  if (ls.some(l => l.valor === null)) return null;
  let v = 1;
  det.terminos.forEach(t => {
    const prod = t.indices.reduce((a, i) => a * ls[i].valor, 1);
    v += (t.orden % 2 ? -1 : 1) * prod;
  });
  return v;
}
/* Si todas las transmitancias son números, además del simbólico da el resultado */
function conValores(items) {
  items.forEach(it => {
    const vs = gananciaDe(it.ramas).map(numerico);
    it.valor = vs.some(v => v === null) ? null : vs.reduce((a, b) => a * b, 1);
  });
  return items;
}

/* ======================= sistema de ecuaciones ======================= */
function ecuaciones() {
  return S.nodos.map(n => {
    const entra = S.ramas.filter(r => r.a === n.id);
    if (!entra.length) return { nodo: n, texto: n.nombre + " = " + (n.tipo === "entrada" ? "entrada del sistema" : "0") };
    // el término negativo se escribe restando, en vez de quedar como "+ -H·x"
    const partes = entra.map(r => {
      let g = ((r.g === "" || r.g == null) ? "1" : String(r.g)).trim();
      let signo = "+";
      if (g[0] === "-") { signo = "−"; g = g.slice(1).trim() || "1"; }
      const factor = g === "1" ? "" : (/^[\w.]+$/.test(g) ? g : "(" + g + ")") + "·";
      return { signo, txt: factor + nombreNodo(r.de) };
    });
    const texto = n.nombre + " = " + partes.map((p, i) =>
      (i === 0 ? (p.signo === "−" ? "−" : "") : " " + p.signo + " ") + p.txt).join("");
    return { nodo: n, texto };
  });
}
