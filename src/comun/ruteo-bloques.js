/* ======================= ruteo de las flechas de un diagrama de bloques =======================
   Lo usan el editor de bloques y la vista previa del equivalente en bloques del diagrama de
   señales, así que las flechas salen iguales en los dos. rutearFlechas() recibe los
   elementos y las flechas (no lee S); DIRS y portPoint() están en comun/puertos.js. */
function rectOf(n) {
  const w = n.type === "node" ? 12 : n.w, h = n.type === "node" ? 12 : n.h;
  return { l: n.x - w / 2, r: n.x + w / 2, t: n.y - h / 2, b: n.y + h / 2, w, h, cx: n.x, cy: n.y };
}
function puntoEnMarco(p, n) {
  const R = rectOf(n);
  return p.x >= R.l && p.x <= R.r && p.y >= R.t && p.y <= R.b;
}
const dirOf = (p) => DIRS[p[0]];                     // en las clases el puerto dice además en qué parte del lado va: "r@12"

/* ======================= flechas ======================= */
// Dos flechas que salen del mismo punto (o entran al mismo) comparten tronco: se premia
// que viajen juntas en vez de abrirse en canales paralelos.
function sonHermanas(a, b) { return a.from === b.from || a.to === b.to; }
function candidates(A, dA, B, dB, near, all) {
  const stub = 20;
  const a = { x: A.x + dA.x * stub, y: A.y + dA.y * stub };
  const b = { x: B.x + dB.x * stub, y: B.y + dB.y * stub };
  const out = [];
  const push = (mids) => out.push(cleanPts([A, a].concat(mids, [b, B])));
  const hA = dA.x !== 0, hB = dB.x !== 0;
  const offs = [0, 20, -20, 40, -40, 70, -70, 110, -110, 160, -160];

  if (hA && hB) {
    for (const o of offs) {
      const mx = (a.x + b.x) / 2 + o;
      if (Math.abs(a.y - b.y) < .5 && o === 0) push([]);
      else push([{ x: mx, y: a.y }, { x: mx, y: b.y }]);
    }
    const ys = [near.t - 34, near.b + 34, all.t - 34, all.b + 34, (a.y + b.y) / 2];
    for (const base of ys) for (const o of [0, 22, -22, 44, -44, 66, -66])
      push([{ x: a.x, y: base + o }, { x: b.x, y: base + o }]);
  } else if (!hA && !hB) {
    for (const o of offs) {
      const my = (a.y + b.y) / 2 + o;
      if (Math.abs(a.x - b.x) < .5 && o === 0) push([]);
      else push([{ x: a.x, y: my }, { x: b.x, y: my }]);
    }
    const xs = [near.l - 34, near.r + 34, all.l - 34, all.r + 34, (a.x + b.x) / 2];
    for (const base of xs) for (const o of [0, 22, -22, 44, -44])
      push([{ x: base + o, y: a.y }, { x: base + o, y: b.y }]);
  } else {
    push([{ x: b.x, y: a.y }]);
    push([{ x: a.x, y: b.y }]);
    for (const o of offs) {
      if (hA) { const mx = (a.x + b.x) / 2 + o; push([{ x: mx, y: a.y }, { x: mx, y: b.y }]); }
      else { const my = (a.y + b.y) / 2 + o; push([{ x: a.x, y: my }, { x: b.x, y: my }]); }
    }
    const ys = [near.t - 34, near.b + 34, all.b + 34, all.t - 34];
    const xs = [near.l - 34, near.r + 34, all.l - 34, all.r + 34];
    if (hA) for (const y of ys) push([{ x: a.x, y }, { x: b.x, y }]);
    else for (const x of xs) push([{ x, y: a.y }, { x, y: b.y }]);
  }
  return out;
}
/* La ruta de una flecha corrida a mano (e.manual.c, ver «ruta a mano» en comun/ortogonal.js),
   o null si no tiene o ya no sirve para estos puertos */
const aplicarManual = (e, A, B) => e.manual ? rutaPorLineas(e.manual.c, A, B, dirOf(e.from.port), dirOf(e.to.port)) : null;
// vuelve a la ruta automática (también a la alternativa 0): lo que se hace cuando cambian los puertos o se reacomoda todo
function rutaAuto(e) { e.variant = 0; delete e.manual; }
/* ---- plan B: un rodeo cuando todos los candidatos chocan ----
   Los candidatos son un menú fijo de recorridos (en línea recta, en U, por arriba o por abajo de
   todo). Con bloques en el medio puede pasar que todos atraviesen alguno. Entonces se busca un
   camino en ángulo recto (A*) sobre una grilla armada con los bordes de los obstáculos: sale de la
   punta del puerto de origen, llega a la del destino y no entra en ningún bloque (tampoco en los
   propios). Sólo se usa cuando el mejor candidato choca, así que las flechas que no chocaban no
   cambian. */
function rodeo(a, dA, b, dB, cajasTodas, placed, keys) {
  // sólo la zona: los obstáculos y las flechas cerca de las dos puntas (con un margen para rodear)
  const M = 160, zona = { l: Math.min(a.x, b.x) - M, r: Math.max(a.x, b.x) + M, t: Math.min(a.y, b.y) - M, b: Math.max(a.y, b.y) + M };
  const enZona = (R) => !(R.r < zona.l || R.l > zona.r || R.b < zona.t || R.t > zona.b);
  const cajas = cajasTodas.filter(enZona);
  // las líneas posibles: las de las puntas (y a los dos lados, para poder llegar desde cualquier
  // lado), los bordes de cada obstáculo y un contorno por fuera de todo
  const xs = new Set([a.x, b.x, a.x - 20, a.x + 20, b.x - 20, b.x + 20]), ys = new Set([a.y, b.y, a.y - 20, a.y + 20, b.y - 20, b.y + 20]);
  let l = Math.min(a.x, b.x), r = Math.max(a.x, b.x), t = Math.min(a.y, b.y), bb = Math.max(a.y, b.y);
  for (const R of cajas) { xs.add(R.l - 1); xs.add(R.r + 1); ys.add(R.t - 1); ys.add(R.b + 1); l = Math.min(l, R.l); r = Math.max(r, R.r); t = Math.min(t, R.t); bb = Math.max(bb, R.b); }
  xs.add(l - 30); xs.add(r + 30); ys.add(t - 30); ys.add(bb + 30);
  const X = [...xs].sort((p, q) => p - q), Y = [...ys].sort((p, q) => p - q), NY = Y.length;
  if (X.length * NY > 40000) return null;              // zona enorme: mejor no buscar
  // un punto está libre si no cae adentro de ningún obstáculo; como los bordes de los obstáculos
  // son líneas de la grilla, un tramo entre dos líneas vecinas está libre si lo está su punto medio
  const adentro = (x, y) => cajas.some(R => x > R.l && x < R.r && y > R.t && y < R.b);
  // lo ya averiguado: 0 no se sabe, 1 libre, 2 ocupado. En medio, los puntos medios (0 a lo ancho, 1 a lo alto)
  const NX = X.length, celdas = new Uint8Array(NX * NY), medios = [new Uint8Array(NX * NY), new Uint8Array(NX * NY)];
  const libre = (i, j) => (celdas[i * NY + j] || (celdas[i * NY + j] = adentro(X[i], Y[j]) ? 2 : 1)) === 1;
  const libreMedio = (i, j, alto) => {
    const m = medios[alto], k = i * NY + j;
    return (m[k] || (m[k] = adentro(alto ? X[i] : (X[i] + X[i + 1]) / 2, alto ? (Y[j] + Y[j + 1]) / 2 : Y[j]) ? 2 : 1)) === 1;
  };
  /* estado: celda + dirección de llegada (0 der, 1 izq, 2 abajo, 3 arriba). El costo está en las
     mismas unidades que scorePath: largo, quiebres y correr pegado a otra flecha (no hermana) */
  const D = [[1, 0], [-1, 0], [0, 1], [0, -1]], DOBLAR = 16;
  const ajenas = (placed || []).filter(o => !sonHermanas(keys, o.keys) && segRect(o.seg, zona));
  const indice = indiceDe(ajenas), costos = [new Float64Array(NX * NY).fill(-1), new Float64Array(NX * NY).fill(-1)];
  const pegado = (i, j, alto) => {                    // de esa celda a la siguiente (a la derecha o abajo)
    const m = costos[alto], k = i * NY + j;
    if (m[k] < 0) { let c = 0; paralelosCerca([{ x: X[i], y: Y[j] }, alto ? { x: X[i], y: Y[j + 1] } : { x: X[i + 1], y: Y[j] }], indice, (o, q) => { c += 140 + q.ov * 0.6; }); m[k] = c; }
    return m[k];
  };
  const ix = new Map(X.map((v, i) => [v, i])), iy = new Map(Y.map((v, i) => [v, i]));
  const ini = [ix.get(a.x), iy.get(a.y)], fin = [ix.get(b.x), iy.get(b.y)];
  const dirIni = D.findIndex(d => d[0] === Math.sign(dA.x) && d[1] === Math.sign(dA.y));
  const dirFin = D.findIndex(d => d[0] === -Math.sign(dB.x) && d[1] === -Math.sign(dB.y));
  const clave = (i, j, d) => (i * NY + j) * 4 + d;
  const h = (i, j) => (Math.abs(X[i] - b.x) + Math.abs(Y[j] - b.y)) * 0.012;
  // cola de prioridad (montículo binario) por f = g + h
  const monton = [];
  const subir = (n) => { monton.push(n); let i = monton.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (monton[p].f <= monton[i].f) break; [monton[p], monton[i]] = [monton[i], monton[p]]; i = p; } };
  const sacar = () => { const top = monton[0], ult = monton.pop(); if (monton.length) { monton[0] = ult; let i = 0; for (;;) { const a1 = 2 * i + 1, a2 = a1 + 1; let m = i;
    if (a1 < monton.length && monton[a1].f < monton[m].f) m = a1; if (a2 < monton.length && monton[a2].f < monton[m].f) m = a2; if (m === i) break; [monton[m], monton[i]] = [monton[i], monton[m]]; i = m; } } return top; };
  const dist = new Float64Array(NX * NY * 4).fill(Infinity), previo = new Int32Array(NX * NY * 4).fill(-1);
  const k0 = clave(ini[0], ini[1], dirIni); dist[k0] = 0; subir({ k: k0, g: 0, f: h(ini[0], ini[1]), i: ini[0], j: ini[1], d: dirIni });
  let llego = null, pasos = 0;
  while (monton.length && pasos++ < 30000) {           // tope fijo (no de tiempo): siempre el mismo resultado
    const c = sacar();
    if (c.g > dist[c.k]) continue;
    if (c.i === fin[0] && c.j === fin[1] && c.d === dirFin) { llego = c; break; }
    for (let d = 0; d < 4; d++) {
      if (d === (c.d ^ 1)) continue;                  // no se da la vuelta en el lugar
      const ni = c.i + D[d][0], nj = c.j + D[d][1];
      if (ni < 0 || nj < 0 || ni >= X.length || nj >= NY) continue;
      const alto = d > 1 ? 1 : 0, mi = Math.min(c.i, ni), mj = Math.min(c.j, nj);
      if (!libre(ni, nj) || !libreMedio(mi, mj, alto)) continue;
      const g = c.g + (Math.abs(X[ni] - X[c.i]) + Math.abs(Y[nj] - Y[c.j])) * 0.012 + (d === c.d ? 0 : DOBLAR) + pegado(mi, mj, alto);
      const k = clave(ni, nj, d);
      if (dist[k] <= g) continue;
      dist[k] = g; previo[k] = c.k; subir({ k, g, f: g + h(ni, nj), i: ni, j: nj, d });
    }
  }
  if (!llego) return null;
  const camino = [];
  for (let k = llego.k; k >= 0; k = previo[k]) {
    const celda = Math.floor(k / 4); camino.push({ x: X[Math.floor(celda / NY)], y: Y[celda % NY] });
  }
  return camino.reverse();
}

/* soloEstas (un Set de ids, opcional): rutea sólo esas flechas y deja las demás como están,
   usándolas como ya puestas. Es lo que se hace mientras se arrastra (ver rutearAfectadas). */
function rutearFlechas(nodes, edges, soloEstas) {
  const placed = [];
  if (soloEstas) for (const e of edges)
    if (!soloEstas.has(e.id) && e.pts) for (const sg of segsOf(e.pts)) placed.push({ seg: sg, keys: { from: e.from.id + ":" + e.from.port, to: e.to.id + ":" + e.to.port } });
  const porId = new Map(nodes.map(n => [n.id, n]));
  let all = { l: 0, t: 0, r: 400, b: 300 };
  if (nodes.length) {
    all = { l: 1e9, t: 1e9, r: -1e9, b: -1e9 };
    for (const n of nodes) { const R = rectOf(n); all.l = Math.min(all.l, R.l); all.t = Math.min(all.t, R.t); all.r = Math.max(all.r, R.r); all.b = Math.max(all.b, R.b); }
  }
  for (const e of edges) {
    if (soloEstas && !soloEstas.has(e.id)) continue;
    const from = porId.get(e.from.id), to = porId.get(e.to.id);
    if (!from || !to) { e.pts = null; continue; }
    const A = portPoint(from, e.from.port), B = portPoint(to, e.to.port);
    const dA = dirOf(e.from.port), dB = dirOf(e.to.port);
    const Rf = rectOf(from), Rt = rectOf(to);
    const near = { l: Math.min(Rf.l, Rt.l), r: Math.max(Rf.r, Rt.r), t: Math.min(Rf.t, Rt.t), b: Math.max(Rf.b, Rt.b) };
    const keys = { from: e.from.id + ":" + e.from.port, to: e.to.id + ":" + e.to.port };
    const cands = candidates(A, dA, B, dB, near, all);
    /* Un obstáculo que no toca la caja de todos los candidatos no puede tocar ningún tramo
       (segRect es una prueba de cajas), así que se descarta antes: mismo resultado, y con
       muchos bloques cada flecha mira sólo los de su zona. */
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (const c of cands) for (const q of c) { if (q.x < x1) x1 = q.x; if (q.x > x2) x2 = q.x; if (q.y < y1) y1 = q.y; if (q.y > y2) y2 = q.y; }
    const obstacles = nodes.filter(n => n.id !== from.id && n.id !== to.id &&
                                     n.type !== "node" && n.type !== "text" && n.type !== "marco")
                             .map(n => agrandar(rectOf(n), 9))
                             .filter(R => !(x2 < R.l || x1 > R.r || y2 < R.t || y1 > R.b));
    const propios = [from, to].filter(n => n.type !== "node").map(rectOf);
    let lista = null;
    const manual = aplicarManual(e, A, B);
    if (!manual) {
      lista = rutasPorPuntaje(cands, obstacles, placed, keys, 12, propios);
      // ¿el mejor candidato se mete en algún bloque? (se pregunta directo: el puntaje premia a las
      // hermanas que van juntas y un candidato que choca puede quedar con poco puntaje)
      const choca = (pts) => segsOf(pts).some(sg => obstacles.some(R => segRect(sg, R)) || propios.some(R => entraEn(sg, R)));
      if (choca(lista[0])) {
        // todos chocan: el rodeo esquiva los obstáculos de la zona y los propios (con menos margen)
        const a = { x: A.x + dA.x * 20, y: A.y + dA.y * 20 }, b = { x: B.x + dB.x * 20, y: B.y + dB.y * 20 };
        const todos = nodes.filter(n => n.id !== from.id && n.id !== to.id && n.type !== "node" && n.type !== "text" && n.type !== "marco")
                           .map(n => agrandar(rectOf(n), 9)).concat(propios.map(R => agrandar(R, 6)));
        const medio = rodeo(a, dA, b, dB, todos, placed, keys);
        if (medio) {
          const p = cleanPts([A].concat(medio, [B]));
          if (!choca(p)) lista = [p].concat(lista);      // uno que no choca le gana a cualquiera que choque
        }
      }
    }
    e.pts = manual || variante(lista, e.variant);
    for (const sg of segsOf(e.pts)) placed.push({ seg: sg, keys });
  }
}
/* routeAll() no vuelve a rutear si no cambió nada de lo que define las rutas: dónde está y
   cuánto mide cada elemento, y de qué puerto a qué puerto va cada flecha (con su variante y
   su ruta a mano). Seleccionar, escribir en el panel o abrir un menú ya no rehace todas las
   rutas. Si alguna flecha perdió sus puntos (deshacer, pegar, abrir), se rutea igual. */
let _firmaRuteo = null;
function firmaDeRuteo() {
  let f = "";
  for (const n of S.nodes) f += n.id + "," + n.type + "," + n.x + "," + n.y + "," + n.w + "," + n.h + ";";
  f += "|";
  for (const e of S.edges) f += e.id + "," + e.from.id + "," + e.from.port + "," + e.to.id + "," + e.to.port + "," + (e.variant || 0) + "," + (e.manual ? JSON.stringify(e.manual) : "") + ";";
  return f;
}
function routeAll() {
  const f = firmaDeRuteo();
  if (f === _firmaRuteo && S.edges.every(e => e.pts !== undefined)) return;
  rutearFlechas(S.nodes, S.edges);
  _firmaRuteo = f;
}
/* Mientras se arrastra: sólo las flechas de lo que se mueve y las que pasan cerca (por donde
   estaba o por donde está ahora). Las demás quedan como estaban. Al soltar, el render()
   completo rutea todo como siempre, así que el resultado final es el mismo. */
function rutearAfectadas(idsMovidos, cajasAntes) {
  const movidos = S.nodes.filter(n => idsMovidos.has(n.id));
  const cajas = (cajasAntes || []).concat(movidos.map(n => agrandar(rectOf(n), 12)));
  const afectadas = new Set(S.edges.filter(e => idsMovidos.has(e.from.id) || idsMovidos.has(e.to.id) ||
    !e.pts || segsOf(e.pts).some(sg => cajas.some(R => segRect(sg, R)))).map(e => e.id));
  rutearFlechas(S.nodes, S.edges, afectadas);
  _firmaRuteo = null;                               // la próxima vez completo
}
// Donde una flecha se desprende del tronco que comparte con su hermana va un punto de unión.
const junctionDots = () => puntosDeUnion(S.edges,
  (a, b) => a.from.id === b.from.id || a.to.id === b.to.id,   // sólo hermanas
  (a, p) => p);
