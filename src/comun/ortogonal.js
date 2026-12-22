/* ======================= ruteo ortogonal =======================
   Conexiones en ángulo recto que esquivan a los demás elementos. No lee S: recibe las
   cajas y los candidatos, así que lo usan el editor de bloques, el simulador y la vista
   previa del equivalente en bloques del diagrama de señales. */
/* ---- ruteo ----
   Cada herramienta arma sus recorridos candidatos; acá se les pone puntaje (quiebres,
   largo, pasar por encima de un elemento, montarse sobre otra conexión) y se elige. */
function cleanPts(pts) {
  const out = [];
  for (const p of pts) {
    const q = { x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 };
    if (out.length && Math.abs(out[out.length - 1].x - q.x) < .3 && Math.abs(out[out.length - 1].y - q.y) < .3) continue;
    out.push(q);
  }
  const res = [];
  for (let i = 0; i < out.length; i++) {
    if (i > 0 && i < out.length - 1) {
      const a = out[i - 1], b = out[i], c = out[i + 1];
      const col = (Math.abs(a.x - b.x) < .3 && Math.abs(b.x - c.x) < .3) ||
                  (Math.abs(a.y - b.y) < .3 && Math.abs(b.y - c.y) < .3);
      if (col) continue;
    }
    res.push(out[i]);
  }
  return res;
}
function segsOf(pts) {
  const s = [];
  for (let i = 0; i < pts.length - 1; i++) s.push([pts[i], pts[i + 1]]);
  return s;
}
function segRect(seg, R) {
  const x1 = Math.min(seg[0].x, seg[1].x), x2 = Math.max(seg[0].x, seg[1].x);
  const y1 = Math.min(seg[0].y, seg[1].y), y2 = Math.max(seg[0].y, seg[1].y);
  return !(x2 < R.l || x1 > R.r || y2 < R.t || y1 > R.b);
}
function overlapInfo(seg, other) {
  const horiz = Math.abs(seg[0].y - seg[1].y) < .5, horiz2 = Math.abs(other[0].y - other[1].y) < .5;
  const vert = Math.abs(seg[0].x - seg[1].x) < .5, vert2 = Math.abs(other[0].x - other[1].x) < .5;
  if (horiz && horiz2 && Math.abs(seg[0].y - other[0].y) < 7) {
    const a1 = Math.min(seg[0].x, seg[1].x), a2 = Math.max(seg[0].x, seg[1].x);
    const b1 = Math.min(other[0].x, other[1].x), b2 = Math.max(other[0].x, other[1].x);
    const ov = Math.min(a2, b2) - Math.max(a1, b1);
    if (ov > 6) return { kind: "col", ov, exact: Math.abs(seg[0].y - other[0].y) < .6 };
  }
  if (vert && vert2 && Math.abs(seg[0].x - other[0].x) < 7) {
    const a1 = Math.min(seg[0].y, seg[1].y), a2 = Math.max(seg[0].y, seg[1].y);
    const b1 = Math.min(other[0].y, other[1].y), b2 = Math.max(other[0].y, other[1].y);
    const ov = Math.min(a2, b2) - Math.max(a1, b1);
    if (ov > 6) return { kind: "col", ov, exact: Math.abs(seg[0].x - other[0].x) < .6 };
  }
  if ((horiz && vert2) || (vert && horiz2)) return { kind: "cross" };
  return null;
}
/* ¿El tramo se mete adentro del rectángulo? Tocar el borde (donde están los puertos) no cuenta. */
function entraEn(seg, R) {
  const x1 = Math.min(seg[0].x, seg[1].x), x2 = Math.max(seg[0].x, seg[1].x);
  const y1 = Math.min(seg[0].y, seg[1].y), y2 = Math.max(seg[0].y, seg[1].y);
  return x2 > R.l + 1 && x1 < R.r - 1 && y2 > R.t + 1 && y1 < R.b - 1;
}
/* Lo ya ruteado (placed, que sólo crece), agrupado para no comparar cada tramo con todos los demás:
   los horizontales por franja de altura, los verticales por franja de ancho, y cuántos hay de cada
   uno. Dos paralelos sólo se estorban si están a menos de 7 (overlapInfo), así que alcanza con mirar
   la franja propia y las dos vecinas. */
const FRANJA = 7, _indices = new WeakMap();
function indiceDe(placed) {
  let x = _indices.get(placed);
  if (!x || x.n > placed.length) _indices.set(placed, x = { n: 0, h: new Map(), v: new Map(), cuantosH: 0, cuantosV: 0, puntos: 0 });
  for (; x.n < placed.length; x.n++) {
    const o = placed[x.n], [a, b] = o.seg, pon = (m, c) => { const k = Math.floor(c / FRANJA), l = m.get(k); if (l) l.push(o); else m.set(k, [o]); };
    const h = Math.abs(a.y - b.y) < .5, v = Math.abs(a.x - b.x) < .5;
    if (h) { x.cuantosH++; pon(x.h, a.y); }
    if (v) { x.cuantosV++; pon(x.v, a.x); }
    if (h && v) x.puntos++;                         // un tramo de largo cero está en los dos
  }
  return x;
}
/* Llama a ver(o, r) con cada tramo ya puesto que corre pegado a seg (r es lo que dice overlapInfo) */
function paralelosCerca(seg, x, ver) {
  const h = Math.abs(seg[0].y - seg[1].y) < .5, m = h ? x.h : x.v, k = Math.floor((h ? seg[0].y : seg[0].x) / FRANJA);
  for (let i = k - 1; i <= k + 1; i++) for (const o of m.get(i) || []) {
    const r = overlapInfo(seg, o.seg);
    if (r && r.kind === "col") ver(o, r);
  }
}
/* Dos conexiones hermanas (sonHermanas() de la herramienta: las que comparten tronco)
   se premian por viajar juntas en vez de abrirse en canales paralelos. Los propios son
   el origen y el destino de la conexión: puede salir de su borde, pero no pasarles por
   encima (un cable que sale de una compuerta y vuelve cruzándola se lee mal). */
function scorePath(pts, obstacles, placed, keys, propios) {
  let s = 0;
  const segs = segsOf(pts), x = indiceDe(placed);
  s += (segs.length - 1) * 16;
  for (const seg of segs) {
    s += (Math.abs(seg[0].x - seg[1].x) + Math.abs(seg[0].y - seg[1].y)) * 0.012;
    for (const R of obstacles) if (segRect(seg, R)) s += 500;
    for (const R of propios) if (entraEn(seg, R)) s += 500;
    // cruzar otra cuesta poco (se cuentan las perpendiculares); correr pegado a ella, mucho
    const h = Math.abs(seg[0].y - seg[1].y) < .5, v = Math.abs(seg[0].x - seg[1].x) < .5;
    s += 3 * (h && v ? x.cuantosH + x.cuantosV - x.puntos : h ? x.cuantosV : x.cuantosH);
    paralelosCerca(seg, x, (o, r) => {
      if (sonHermanas(keys, o.keys)) s -= r.exact ? Math.min(r.ov, 260) * 0.7 : 0;
      else s += 140 + r.ov * 0.6;
    });
  }
  return Math.round(s * 1e6) / 1e6;                 // sin el ruido de la coma flotante: dos iguales tienen que empatar
}
/* Los candidatos ordenados por puntaje, sin repetidos y a lo sumo cuantos+1. El orden es
   estable: ante igual puntaje gana el que vino primero. La variante elegida a mano
   ("Ruta alternativa") recorre esta lista. */
function rutasPorPuntaje(cands, obstacles, placed, keys, cuantos, propios) {
  const scored = cands.map(p => ({ p, s: scorePath(p, obstacles, placed, keys, propios) })).sort((x, y) => x.s - y.s);
  const uniq = [];
  for (const c of scored) {
    const key = c.p.map(q => q.x + "," + q.y).join("|");
    if (!uniq.some(u => u.key === key)) uniq.push({ key, p: c.p });
    if (uniq.length > cuantos) break;
  }
  return uniq.map(u => u.p);
}
const variante = (lista, v) => lista[((v || 0) % lista.length + lista.length) % lista.length];
const agrandar = (R, k) => ({ l: R.l - k, r: R.r + k, t: R.t - k, b: R.b + k });
/* El trazo de una ruta, con las esquinas redondeadas con radio r */
function pathD(pts, r) {
  if (!pts || pts.length < 2) return "";
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], a = pts[i - 1], b = pts[i + 1];
    const d1 = Math.hypot(p.x - a.x, p.y - a.y), d2 = Math.hypot(b.x - p.x, b.y - p.y);
    const k = Math.min(r, d1 / 2, d2 / 2);
    const u1 = { x: (a.x - p.x) / (d1 || 1), y: (a.y - p.y) / (d1 || 1) };
    const u2 = { x: (b.x - p.x) / (d2 || 1), y: (b.y - p.y) / (d2 || 1) };
    d += ` L ${p.x + u1.x * k} ${p.y + u1.y * k} Q ${p.x} ${p.y} ${p.x + u2.x * k} ${p.y + u2.y * k}`;
  }
  const e = pts[pts.length - 1];
  d += ` L ${e.x} ${e.y}`;
  return d;
}
/* Recorrido en ángulo recto para la línea de vista previa mientras se tira una conexión:
   sale de frente por el puerto A (dirección dA) y termina en el cursor B. R, si viene, es la
   caja del elemento de origen: con el cursor detrás del puerto y a la altura del elemento, la
   línea lo rodea por el lado más cercano en vez de volver por encima (parecía salir de atrás). */
function ptsPrevia(A, dA, B, R) {
  const stub = 20, m = 12;
  const h = dA.x !== 0;
  const avanza = h ? (B.x - A.x) * dA.x >= stub : (B.y - A.y) * dA.y >= stub;
  if (avanza) {
    if (h) {
      const mx = Math.round((A.x + B.x) / 2);
      return cleanPts([A, { x: mx, y: A.y }, { x: mx, y: B.y }, B]);
    }
    const my = Math.round((A.y + B.y) / 2);
    return cleanPts([A, { x: A.x, y: my }, { x: B.x, y: my }, B]);
  }
  const a1 = { x: A.x + dA.x * stub, y: A.y + dA.y * stub };
  const detras = h ? (B.x - A.x) * dA.x < 0 : (B.y - A.y) * dA.y < 0;
  if (R && detras && h && B.y > R.t - m && B.y < R.b + m) {
    const y = B.y < (R.t + R.b) / 2 ? R.t - m : R.b + m;
    return cleanPts([A, a1, { x: a1.x, y }, { x: B.x, y }, B]);
  }
  if (R && detras && !h && B.x > R.l - m && B.x < R.r + m) {
    const x = B.x < (R.l + R.r) / 2 ? R.l - m : R.r + m;
    return cleanPts([A, a1, { x, y: a1.y }, { x, y: B.y }, B]);
  }
  return h
    ? cleanPts([A, a1, { x: a1.x, y: B.y }, B])
    : cleanPts([A, a1, { x: B.x, y: a1.y }, B]);
}
/* ---- ruta a mano ----
   Una ruta ortogonal es una sucesión de tramos que alternan horizontal y vertical. Cada tramo
   vive sobre una "línea": la y de uno horizontal, la x de uno vertical. La primera línea la fija
   el puerto de salida, la última el de llegada, y las del medio se pueden elegir a mano.
   Una conexión corrida a mano guarda sólo esas líneas del medio en manual.c (coordenadas
   absolutas, de afuera hacia adentro); el resto sale de dónde estén los puertos. Así la ruta
   sigue siendo válida aunque se muevan los elementos. dA y dB son hacia dónde salen los puertos. */
const TRAMO_MIN = 12;                           // lo que tiene que sobresalir el tramo pegado a un puerto
const TRAMO_PUNTA = 20;                         // lo que sale un tramo nuevo antes de doblar
// ¿el tramo i de la ruta es horizontal? Se deduce por la paridad y no de los puntos, que pueden coincidir
const tramoHoriz = (dA, i) => (dA.x !== 0) === (i % 2 === 0);
const sonLineas = (c) => Array.isArray(c) && c.length > 0 && c.every(v => typeof v === "number" && isFinite(v));
// las líneas del medio no pueden hacer que el tramo pegado a un puerto salga para atrás
function acotarLinea(v, j, k, A, B, dA, dB) {
  const eje = tramoHoriz(dA, j + 1) ? "y" : "x";  // la línea j+1 de la ruta (la 0 es la del puerto)
  const lado = (P, d) => {
    if (!d[eje]) return;
    const min = P[eje] + d[eje] * TRAMO_MIN;
    v = d[eje] > 0 ? Math.max(v, min) : Math.min(v, min);
  };
  if (j === 0) lado(A, dA);
  if (j === k - 1) lado(B, dB);
  return v;
}
function rutaPorLineas(c, A, B, dA, dB) {
  // tiene que terminar con el tramo del puerto de llegada en la orientación que corresponde
  if (!sonLineas(c) || tramoHoriz(dA, c.length + 1) !== (dB.x !== 0)) return null;
  const k = c.length;
  const lineas = c.map((v, j) => acotarLinea(v, j, k, A, B, dA, dB));
  if (k === 1) {                                  // un solo tramo del medio: tiene que servir a los dos puertos
    const eje = tramoHoriz(dA, 1) ? "y" : "x";
    const ok = (P, d) => (lineas[0] - P[eje]) * d[eje] >= TRAMO_MIN - .01;
    if (!ok(A, dA) || !ok(B, dB)) return null;
  }
  const todas = [dA.x !== 0 ? A.y : A.x].concat(lineas, [tramoHoriz(dA, k + 1) ? B.y : B.x]);
  const pts = [{ x: A.x, y: A.y }];
  for (let j = 1; j < todas.length; j++) {        // el punto j es donde se cruzan las líneas j-1 y j
    pts.push(tramoHoriz(dA, j) ? { x: todas[j - 1], y: todas[j] }    // la j horizontal aporta la y
                               : { x: todas[j], y: todas[j - 1] });
  }
  pts.push({ x: B.x, y: B.y });
  return pts;                                     // sin cleanPts: la cuenta de tramos tiene que quedar fija
}
// las mismas líneas con todo corrido (dx, dy): las horizontales se corren en y, las verticales en x
function correrLineas(c, dx, dy, dA) { return c.map((v, j) => v + (tramoHoriz(dA, j + 1) ? dy : dx)); }
/* Donde una conexión se desprende del tronco que comparte con su hermana va un punto de
   unión. hermanas(a, b) dice qué pares cuentan; dato(a, p) es lo que se devuelve por punto. */
function puntosDeUnion(conexiones, hermanas, dato) {
  const inSeg = (p, sg) => {
    const h = Math.abs(sg[0].y - sg[1].y) < .6, v = Math.abs(sg[0].x - sg[1].x) < .6;
    if (h && Math.abs(p.y - sg[0].y) < .6) {
      const a = Math.min(sg[0].x, sg[1].x), b = Math.max(sg[0].x, sg[1].x);
      return p.x > a + 2 && p.x < b - 2;
    }
    if (v && Math.abs(p.x - sg[0].x) < .6) {
      const a = Math.min(sg[0].y, sg[1].y), b = Math.max(sg[0].y, sg[1].y);
      return p.y > a + 2 && p.y < b - 2;
    }
    return false;
  };
  const dots = new Map();
  for (const a of conexiones) {
    if (!a.pts) continue;
    for (let i = 1; i < a.pts.length - 1; i++) {
      const p = a.pts[i];
      for (const b of conexiones) {
        if (b === a || !b.pts) continue;
        if (!hermanas(a, b)) continue;
        if (segsOf(b.pts).some(sg => inSeg(p, sg))) {
          dots.set(Math.round(p.x) + "," + Math.round(p.y), dato(a, p));
          break;
        }
      }
    }
  }
  return Array.from(dots.values());
}
