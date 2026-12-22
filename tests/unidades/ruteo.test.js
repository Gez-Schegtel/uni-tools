/* El ruteo de flechas de un diagrama de bloques (comun/ruteo-bloques.js), sin navegador. Lo usan
   el editor de bloques y la vista previa del equivalente en bloques del diagrama de señales.
   Uso desde la raíz del repo: node --test "tests/unidades/*.test.js" */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { cargar, clonar } = require("./cargar");

const ruteo = () => cargar("src/comun/puertos.js", "src/comun/ortogonal.js", "src/comun/ruteo-bloques.js");
const bloque = (id, x, y) => ({ id, type: "block", x, y, w: 60, h: 40 });
const ortogonal = (pts) => pts.every((p, i) => i === 0 || p.x === pts[i - 1].x || p.y === pts[i - 1].y);

test("una flecha sale y llega por sus puertos, en ángulo recto", () => {
  const m = ruteo();
  const nodes = [bloque("a", 0, 0), bloque("b", 300, 120)];
  const edges = [{ id: "e", from: { id: "a", port: "r" }, to: { id: "b", port: "l" } }];
  m.rutearFlechas(nodes, edges);
  const pts = edges[0].pts;
  assert.deepEqual([pts[0].x, pts[0].y], [30, 0]);                       // borde derecho de a
  assert.deepEqual([pts.at(-1).x, pts.at(-1).y], [270, 120]);            // borde izquierdo de b
  assert.ok(ortogonal(pts));
});

test("una flecha esquiva el bloque que tiene en el medio", () => {
  const m = ruteo();
  const nodes = [bloque("a", 0, 0), bloque("x", 200, 0), bloque("b", 400, 0)];
  const edges = [{ id: "e", from: { id: "a", port: "r" }, to: { id: "b", port: "l" } }];
  m.rutearFlechas(nodes, edges);
  const R = { l: 171, r: 229, t: -19, b: 19 };                            // el interior de x
  assert.ok(!m.segsOf(edges[0].pts).some(s => m.segRect(s, R)), "la flecha atraviesa el bloque del medio");
  assert.ok(ortogonal(edges[0].pts));
});

test("rutearFlechas no lee S: rutea los elementos que recibe", () => {
  const m = ruteo();
  m.S = { nodes: [], edges: [] };                                          // otro diagrama en S
  const nodes = [bloque("a", 0, 0), bloque("b", 0, 200)];
  const edges = [{ id: "e", from: { id: "a", port: "b" }, to: { id: "b", port: "t" } }];
  m.rutearFlechas(nodes, edges);
  assert.ok(edges[0].pts.length >= 2);
  assert.equal(m.S.edges.length, 0);
});

test("rutear sólo algunas flechas deja las demás como estaban y las usa como ya puestas", () => {
  const m = ruteo();
  const nodes = [bloque("a", 0, 0), bloque("b", 300, 0), bloque("c", 0, 200), bloque("d", 300, 200)];
  const edges = [{ id: "e1", from: { id: "a", port: "r" }, to: { id: "b", port: "l" } },
                 { id: "e2", from: { id: "c", port: "r" }, to: { id: "d", port: "l" } }];
  m.rutearFlechas(nodes, edges);
  const antes = JSON.stringify(edges[0].pts);
  nodes[3].y = 260;                                          // se mueve d: sólo e2 cambia
  m.rutearFlechas(nodes, edges, new Set(["e2"]));
  assert.equal(JSON.stringify(edges[0].pts), antes);
  assert.equal(edges[1].pts.at(-1).y, 260);
});

test("cuando todos los candidatos fijos chocan, el rodeo esquiva: sale por la izquierda sin volver por encima del bloque", () => {
  // el destino queda arriba a la derecha y hay otro bloque arriba a la izquierda: el menú fijo
  // sólo ofrecía volver por encima del bloque de origen; el rodeo (A*) da la vuelta por afuera
  const m = ruteo();
  const nodes = [bloque("a", 240, 320), bloque("b", 400, 240), bloque("c", 160, 240)];
  const edges = [{ id: "e", from: { id: "a", port: "l" }, to: { id: "b", port: "t" } }];
  m.rutearFlechas(nodes, edges);
  const pts = edges[0].pts, segs = m.segsOf(pts);
  for (const n of nodes) {
    const R = m.rectOf(n);
    assert.ok(!segs.some(s => m.entraEn(s, n.id === "c" ? { l: R.l + 1, r: R.r - 1, t: R.t + 1, b: R.b - 1 } : R)), "la flecha pasa por encima de " + n.id);
  }
  assert.ok(ortogonal(pts));
  assert.deepEqual([pts[0].x, pts[0].y], [210, 320]);                    // sale por el puerto izquierdo
  assert.ok(pts[1].x < 210);                                             // hacia la izquierda, no hacia atrás
  assert.deepEqual([pts.at(-1).x, pts.at(-1).y], [400, 220]);            // llega al puerto de arriba
  assert.ok(pts.at(-2).x === 400 && pts.at(-2).y < 220);                 // y desde arriba
});

test("vista previa: con el cursor detrás del puerto rodea el elemento de origen por el lado más cercano", () => {
  const m = ruteo();
  const R = { l: 270, r: 330, t: 180, b: 220 };                         // bloque en (300, 200), puerto derecho en (330, 200)
  const A = { x: 330, y: 200 }, d = { x: 1, y: 0 };
  for (const [B, ladoY] of [[{ x: 200, y: 195 }, 168], [{ x: 200, y: 215 }, 232]]) {
    const pts = m.ptsPrevia(A, d, B, R);
    assert.ok(!m.segsOf(pts).some(s => m.entraEn(s, R)), "vuelve por encima del bloque");
    assert.ok(ortogonal(pts));
    assert.deepEqual([pts[1].x, pts[1].y], [350, 200]);                 // sale de frente
    assert.ok(pts.some(p => p.y === ladoY));                            // por arriba o por abajo, según el cursor
    assert.deepEqual([pts.at(-1).x, pts.at(-1).y], [B.x, B.y]);         // y termina en el cursor
  }
  // vertical: puerto de abajo, cursor arriba del bloque y a su ancho
  const pv = m.ptsPrevia({ x: 300, y: 220 }, { x: 0, y: 1 }, { x: 310, y: 120 }, R);
  assert.ok(!m.segsOf(pv).some(s => m.entraEn(s, R)));
});

test("vista previa: hacia adelante, o detrás pero fuera de la altura del elemento, el recorrido es el de siempre", () => {
  const m = ruteo();
  const R = { l: 270, r: 330, t: 180, b: 220 }, A = { x: 330, y: 200 }, d = { x: 1, y: 0 };
  const plano = (pts) => clonar(pts.map(p => [p.x, p.y]));
  assert.deepEqual(plano(m.ptsPrevia(A, d, { x: 500, y: 260 }, R)), [[330, 200], [415, 200], [415, 260], [500, 260]]);
  assert.deepEqual(plano(m.ptsPrevia(A, d, { x: 200, y: 300 }, R)), [[330, 200], [350, 200], [350, 300], [200, 300]]);
  assert.deepEqual(plano(m.ptsPrevia(A, d, { x: 200, y: 195 })), [[330, 200], [350, 200], [350, 195], [200, 195]]);   // sin caja, como antes
});

test("ruta a mano: respeta las líneas, sale recta de los puertos y se descarta si no cierra", () => {
  const m = ruteo(), A = { x: 0, y: 0 }, B = { x: 200, y: 100 }, der = { x: 1, y: 0 }, izq = { x: -1, y: 0 }, abajo = { x: 0, y: 1 };
  assert.deepEqual(clonar(m.rutaPorLineas([80], A, B, der, izq)), [{ x: 0, y: 0 }, { x: 80, y: 0 }, { x: 80, y: 100 }, { x: 200, y: 100 }]);
  assert.deepEqual(clonar(m.rutaPorLineas([40, 50, 160], A, B, der, izq)).map(p => [p.x, p.y]),
    [[0, 0], [40, 0], [40, 50], [160, 50], [160, 100], [200, 100]]);
  // una línea detrás del puerto se corre hasta dejar salir la punta (12 px)
  assert.equal(m.rutaPorLineas([-300, 50, 160], A, B, der, izq)[1].x, 12);
  // no cierra: la cantidad de líneas no llega al puerto con la orientación que tiene
  assert.equal(m.rutaPorLineas([80, 50], A, B, der, izq), null);
  assert.equal(m.rutaPorLineas([80], A, B, der, abajo), null);
  for (const malo of [null, undefined, [], ["80"], [NaN], [Infinity], {}]) assert.equal(m.rutaPorLineas(malo, A, B, der, izq), null);
});

test("ruta a mano: correr las líneas equivale a mover los dos puertos", () => {
  const m = ruteo(), der = { x: 1, y: 0 }, izq = { x: -1, y: 0 }, c = [40, 50, 160];
  const a = clonar(m.rutaPorLineas(c, { x: 0, y: 0 }, { x: 200, y: 100 }, der, izq)).map(p => ({ x: p.x + 30, y: p.y - 20 }));
  const b = clonar(m.rutaPorLineas(m.correrLineas(c, 30, -20, der), { x: 30, y: -20 }, { x: 230, y: 80 }, der, izq));
  assert.deepEqual(b, a);
});

/* El puntaje mira sólo los tramos cercanos (indiceDe). Tiene que dar lo mismo que la cuenta directa,
   comparando con todos: si no, cambiarían las rutas de los diagramas ya hechos. */
test("el puntaje con índice da lo mismo que comparar con todos los tramos", () => {
  const m = ruteo();
  let s = 12345; const azar = (n) => (s = (s * 1103515245 + 12345) % 2147483648) % n;
  const tramo = () => { const x = azar(300), y = azar(300), l = azar(5) ? azar(120) : 0; return azar(2) ? [{ x, y }, { x: x + l, y }] : [{ x, y }, { x, y: y + l }]; };
  const directo = (pts, placed, keys) => {
    let t = 0; const segs = m.segsOf(pts); t += (segs.length - 1) * 16;
    for (const g of segs) {
      t += (Math.abs(g[0].x - g[1].x) + Math.abs(g[0].y - g[1].y)) * 0.012;
      for (const o of placed) { const r = m.overlapInfo(g, o.seg); if (!r) continue; if (r.kind === "cross") t += 3; else if (m.sonHermanas(keys, o.keys)) t -= r.exact ? Math.min(r.ov, 260) * 0.7 : 0; else t += 140 + r.ov * 0.6; }
    }
    return t;
  };
  const placed = [];
  for (let i = 0; i < 400; i++) {
    placed.push({ seg: tramo(), keys: { from: "f" + azar(6), to: "t" + azar(6) } });      // crece de a uno, como al rutear
    const a = tramo(), b = tramo(), pts = [a[0], a[1], { x: a[1].x, y: b[0].y }, b[0]], keys = { from: "f" + azar(6), to: "t" + azar(6) };
    assert.ok(Math.abs(m.scorePath(pts, [], placed, keys, []) - directo(pts, placed, keys)) < 1e-5, "vuelta " + i);
  }
});
test("ante igual puntaje gana el primer candidato, aunque la coma flotante diga otra cosa", () => {
  const m = ruteo();
  const c = [0, 20, -20, 40, -40].map(o => [{ x: 150, y: 150 }, { x: 290 + o, y: 150 }, { x: 290 + o, y: 333 }, { x: 430, y: 333 }]);
  assert.equal(m.rutasPorPuntaje(c, [], [], { from: "a", to: "b" }, 5, [])[0][1].x, 290);
});
test("al arrastrar un bloque, la flecha no salta entre dos rutas que empatan", () => {
  const m = ruteo(); let saltos = 0;
  for (let dx = 0; dx <= 100; dx += 20) for (let y = 50, antes = null; y <= 250; y += 5) {
    const edges = [{ id: "e", from: { id: "a", port: "r" }, to: { id: "b", port: "l" } }];
    m.rutearFlechas([bloque("a", 0, 0), bloque("b", 300 + dx, y)], edges);
    const x = edges[0].pts[1].x; if (antes !== null && x !== antes) saltos++; antes = x;
  }
  assert.equal(saltos, 0);
});
