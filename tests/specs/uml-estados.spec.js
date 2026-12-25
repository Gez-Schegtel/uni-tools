/* La herramienta de máquinas de estados (SPEC-69): dibujar, simular y la tabla. Que la máquina ande
   como dice la norma se prueba en tests/unidades/estados.test.js; acá, lo que ve quien la usa. */
const { test, expect } = require("@playwright/test");
const { abrir, aPantalla, arrastrar } = require("./ayudas");
test.beforeEach(async ({ page }, info) => { info.errores = await abrir(page, "uml-estados.html"); });
test.afterEach(async ({}, info) => { expect(info.errores).toEqual([]); });

const cargar = (page, nodos, trans) => page.evaluate(([nodos, trans]) => {
  abrirTexto(JSON.stringify({ nodes: nodos.map(([id, type, x, y, label, mas]) => ({ id, type, x, y, label: label || "", ...mas })), edges: trans.map(([id, a, b, label, mas]) => ({ id, type: "transicion", label: label || "", from: { id: a }, to: { id: b }, ...mas })) }), "x.json");
  S.zoom = 1; S.pan = { x: 300, y: 60 }; undoStack = []; render();
}, [nodos, trans]);
const panel = (page) => page.locator("#insp");
const opciones = (page) => page.locator("[data-sim] b").allTextContents();

test("se dibuja una máquina desde cero y la revisión queda en cero", async ({ page }) => {
  await cargar(page, [], []);
  const poner = async (tecla, x, y) => { await page.keyboard.press(tecla); const p = await aPantalla(page, x, y); await page.mouse.click(p.x, p.y); };
  await poner("i", 0, 0); await poner("e", 0, 120); await poner("e", 300, 120); await poner("t", 300, 280);
  await page.keyboard.press("Escape");
  const unir = async (a, b) => { await page.keyboard.press("1"); const A = await aPantalla(page, ...a), B = await aPantalla(page, ...b); await arrastrar(page, A, [B.x - A.x, B.y - A.y]); await page.keyboard.press("Escape"); };
  await unir([0, 0], [0, 120]); await unir([0, 120], [300, 120]); await unir([300, 120], [300, 280]);
  expect(await page.evaluate(() => S.edges.map((e) => [getNode(e.from.id).type, getNode(e.to.id).type]))).toEqual([["inicial", "estado"], ["estado", "estado"], ["estado", "final"]]);
  await page.evaluate(() => { S.nodes[1].label = "Abierta"; S.nodes[2].label = "Cerrada"; S.sel = []; S.selEdges = [S.edges[1].id]; commit(); render(); });
  await page.fill("#f-label", "cerrar [sin deuda] / archivar"); await page.keyboard.press("Tab");
  await expect(panel(page)).toContainText("Cuando ocurre cerrar, si sin deuda, hace archivar.");
  await expect(page.locator("#b-rev")).toHaveText("Sin observaciones");
  // del final no sale nada
  await page.evaluate(() => crearRelacion(S.nodes[3].id, S.nodes[1].id, "transicion"));
  await expect(page.locator("#toast")).toContainText("14.5.2.5"); expect(await page.evaluate(() => S.edges.length)).toBe(3);
});

test("simular: se elige en el panel, con el teclado o tocando la flecha, y se puede volver", async ({ page }) => {
  await page.click("#b-simular");
  await expect(panel(page).locator(".sdonde")).toHaveText("Esperando");
  await expect(page.locator(".sim-aca")).toHaveCount(1);
  await expect(panel(page)).toContainText("entry mostrar bienvenida");
  expect(await opciones(page)).toEqual(["poner tarjeta", "apagar"]);
  await page.click('[data-sim="0"]');
  await expect(panel(page).locator(".sdonde")).toHaveText("Atendiendo › Pidiendo clave");
  await expect(page.locator(".sim-aca")).toHaveCount(2);                                 // el subestado y el que lo contiene
  await page.keyboard.press("1");
  await expect(panel(page)).toContainText("¿Qué se cumple?"); expect(await opciones(page)).toEqual(["[correcta]", "[else]"]);
  const m = await page.evaluate(() => { const p = mitadDe(getEdge("e6").pts); return [p.x, p.y]; }), P = await aPantalla(page, ...m);
  await page.mouse.click(P.x, P.y);
  await expect(panel(page).locator(".sdonde")).toHaveText("Atendiendo › Eligiendo operación");
  await expect(panel(page)).toContainText("Si acá ocurre poner tarjeta"); await expect(panel(page)).not.toContainText("encender,");
  // se corta la luz y vuelve: la historia
  await page.click('.sop:has-text("cortarse la luz")'); await expect(panel(page)).toContainText("exit devolver tarjeta");
  await page.click('.sop:has-text("volver la luz")'); await expect(panel(page).locator(".sdonde")).toHaveText("Atendiendo › Eligiendo operación");
  await page.click("#sim-atras"); await expect(panel(page).locator(".sdonde")).toHaveText("Sin energía");
  await page.click("#sim-otra"); await expect(panel(page).locator(".sdonde")).toHaveText("Esperando");
  await page.keyboard.press("2"); await expect(panel(page)).toContainText("Llegó al estado final"); expect(await opciones(page)).toEqual([]);
  await page.keyboard.press("Escape"); await expect(page.locator(".sim-aca")).toHaveCount(0); await expect(page.locator("#b-simular")).toHaveText("Simular");
});

test("simular no cambia el documento ni sale en lo exportado, y si el diagrama cambia vuelve a empezar", async ({ page }) => {
  const antes = await page.evaluate(() => [JSON.stringify(docDatos()), undoStack.length, new XMLSerializer().serializeToString(buildExportSVG().svg)]);
  await page.click("#b-simular"); await page.keyboard.press("1");
  // ni arrastrando, ni con doble clic, ni con las teclas de la paleta se edita
  const p = await aPantalla(page, 40, 240); await arrastrar(page, p, [60, 40]); await page.mouse.dblclick(p.x + 60, p.y + 40); await page.keyboard.press("e"); await page.keyboard.press("Delete");
  expect(await page.evaluate(() => [JSON.stringify(docDatos()), undoStack.length, new XMLSerializer().serializeToString(buildExportSVG().svg)])).toEqual(antes);
  await expect(page.locator(".editor-hoja")).toHaveCount(0); expect(await page.evaluate(() => herr)).toBe(null);
  await page.evaluate(() => { getNode("n2").label = "En espera"; commit(); render(); });
  await expect(page.locator("#toast")).toContainText("vuelve a empezar"); await expect(panel(page).locator(".sdonde")).toHaveText("En espera");
  await page.evaluate(() => { S.nodes = S.nodes.filter((n) => n.id !== "n1"); S.edges = S.edges.filter((e) => e.from.id !== "n1"); commit(); render(); });
  await expect(page.locator("#b-simular")).toHaveText("Simular");
  await page.click("#b-simular"); await expect(page.locator("#toast")).toContainText("Falta el inicial");
});

test("la tabla: una fila por estado, una columna por evento, y se copia", async ({ page }) => {
  await page.evaluate(() => { window.copiado = {}; Object.defineProperty(navigator, "clipboard", { configurable: true, value: { write: async ([i]) => { for (const t of i.types) copiado[t] = await (await i.getType(t)).text(); } } }); });
  await page.click("#b-tabla");
  const filas = await page.locator(".testados tbody tr").evaluateAll((l) => l.map((f) => [...f.children].map((c) => c.textContent.trim())));
  const cab = await page.locator(".testados thead th").allTextContents();
  expect(filas.map((f) => f[0])).toEqual(["Atendiendo", "Pidiendo clave", "Eligiendo operación", "Entregando dinero", "Esperando", "Sin energía"]);
  expect(cab).not.toContain("encender"); expect(cab.at(-1)).toBe("al terminar");
  const celda = (e, c) => filas.find((f) => f[0] === e)[cab.indexOf(c)].replace(/\u00a0/g, " ");
  expect(celda("Pidiendo clave", "ingresar clave")).toBe("[correcta] → Eligiendo operación[else] / avisar → Pidiendo clave");
  expect(celda("Eligiendo operación", "consultar")).toBe("/ mostrar saldo (sin salir)"); expect(celda("Esperando", "cancelar")).toBe("");
  await page.click("#mas-pie .btn.on"); await expect(page.locator("#toast")).toContainText("Tabla copiada");
  const c = await page.evaluate(() => copiado); expect(c["text/html"]).toContain("<table"); expect(c["text/plain"].split("\n")).toHaveLength(7);
});

test("doble clic edita el renglón de adentro; una transición de varios renglones, en el panel", async ({ page }) => {
  await cargar(page, [["a", "estado", 0, 100, "A", { acts: "entry / uno\nexit / dos" }], ["b", "estado", 400, 100, "B"]], [["t", "a", "b", "ir\nvolar [alto]"]]);
  const renglon = async (i) => { const [x, y] = await page.evaluate((i) => { const n = getNode("a"); return [n.x, n.y - n.h / 2 + n._raya + 6 + (i + .5) * 16]; }, i), p = await aPantalla(page, x, y); await page.mouse.dblclick(p.x, p.y); };
  await renglon(1); await page.keyboard.press("Control+a"); await page.keyboard.type("exit / otro"); await page.keyboard.press("Enter");
  expect(await page.evaluate(() => getNode("a").acts)).toBe("entry / uno\nexit / otro");
  const p = await aPantalla(page, ...await page.evaluate(() => { const m = mitadDe(getEdge("t").pts); return [m.x, m.y]; }));
  await page.mouse.dblclick(p.x, p.y);
  await expect(page.locator("#f-label")).toBeFocused(); expect(await page.evaluate(() => S.selEdges)).toEqual(["t"]);
  expect(await page.evaluate(() => getEdge("t").label)).toBe("ir\nvolar [alto]");
});

/* Qué tapan los textos y las líneas: cajas de estados, otros textos y, los textos, las líneas ajenas */
const choques = (page) => page.evaluate(() => {
  const out = [], rot = S.edges.flatMap((e) => (e._rot || []).map((r) => ({ e: e.id, t: r.t, R: agrandar(cajaRotulo(r), -2) })));
  const pisa = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t, simples = S.nodes.filter((n) => !esContenedor(n));
  for (const r of rot) { for (const n of simples) if (pisa(r.R, rectOf(n))) out.push(`«${r.t}» sobre ${n.label || n.type}`); for (const q of rot) if (q.e > r.e && pisa(r.R, q.R)) out.push(`«${r.t}» y «${q.t}»`); }
  for (const e of S.edges) for (const n of simples) if (e.pts && n.id !== e.from.id && n.id !== e.to.id && segsOf(e.pts).some((s) => tocaCaja(s, rectOf(n)))) out.push(`${e.id} sobre ${n.label || n.type}`);
  return out;
});
test("ningún texto ni línea pisa un estado, en el ejemplo y en uno más cargado", async ({ page }) => {
  expect(await choques(page)).toEqual([]);
  await cargar(page, [["i", "inicial", 80, 60], ["a", "estado", 80, 180, "Pendiente", { acts: "entry / registrar fecha\nmodificar datos / guardar" }], ["b", "estado", 460, 180, "Confirmado"], ["c", "estado", 820, 180, "En preparación", { acts: "do / preparar" }],
    ["d", "estado", 820, 420, "Enviado"], ["e", "estado", 460, 420, "Entregado"], ["x", "estado", 80, 420, "Cancelado"], ["f", "final", 80, 560], ["g", "final", 460, 560], ["q", "decision", 640, 300]],
  [["1", "i", "a", "registrar pedido"], ["2", "a", "b", "registrar pago [total >= mínimo] / emitir factura"], ["3", "b", "c", "comenzar"], ["4", "c", "d", "enviar / asignar repartidor"], ["5", "d", "e", "confirmar entrega"],
    ["6", "a", "x", "cancelar\nafter 10 min [sin pago] / liberar productos"], ["7", "b", "x", "cancelar / devolver pago"], ["8", "x", "f", "archivar"], ["9", "e", "g", "after 30 días"], ["91", "a", "a", "agregar producto / recalcular total"],
    ["92", "d", "q", "volver sin entregar / contar intento"], ["93", "q", "c", "[intentos < 3]"], ["94", "q", "x", "[else] / devolver pago"]]);
  expect(await choques(page)).toEqual([]); await expect(page.locator("#b-rev")).toHaveText("Sin observaciones");
  // las puntas que llegan a un mismo costado quedan separadas
  expect(await page.evaluate(() => { const v = S.edges.filter((e) => e.to.id === "x").map((e) => e.pts.at(-1)); return Math.min(...v.flatMap((a, i) => v.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y)))); })).toBeGreaterThan(10);
});

test("mover un compuesto se lleva lo de adentro, y arrastrar termina igual que haberlo dibujado ahí", async ({ page }) => {
  const antes = await page.evaluate(() => S.nodes.map((n) => [n.id, n.x, n.y])), p = await page.evaluate(() => { const n = getNode("n4"), r = svg.getBoundingClientRect(); return { x: r.left + S.pan.x + n.x * S.zoom, y: r.top + S.pan.y + (n.y - n.h / 2 + 14) * S.zoom }; });
  await arrastrar(page, p, [40, 30]);
  const d = await page.evaluate((antes) => antes.filter(([id, x, y]) => getNode(id).x !== x || getNode(id).y !== y).map(([id]) => id), antes);
  expect(d.sort()).toEqual(["n10", "n11", "n4", "n5", "n6", "n7", "n8", "n9"]);
  expect(await page.evaluate(() => { const v = () => JSON.stringify(S.edges.map((e) => [e.pts, e._rot])), a = v(); _firmaRutas = null; render(); return v() === a; })).toBe(true);
});

test("con 60 estados y 120 transiciones, arrastrar sigue siendo fluido", async ({ page }) => {
  const r = await page.evaluate(() => {
    const nodes = [], edges = [];
    for (let i = 0; i < 60; i++) nodes.push({ id: "n" + i, type: "estado", x: (i % 10) * 220, y: Math.floor(i / 10) * 160, label: "Estado " + i });
    for (let i = 0; i < 120; i++) edges.push({ id: "t" + i, type: "transicion", label: "evento" + i + " [algo] / hacer", from: { id: "n" + (i % 60) }, to: { id: "n" + (i * 7 + 3) % 60 } });
    abrirTexto(JSON.stringify({ nodes, edges }), "x");
    const v = [];
    drag = { kind: "move" };
    for (let i = 0; i < 9; i++) { getNode("n25").x += 10; const t = performance.now(); render("lienzo"); v.push(performance.now() - t); }
    drag = null; render();
    return Math.min(...v);                          // el mejor: lo que tarda el código, no lo ocupada que esté la máquina
  });
  console.log(`estados: paso ${r.toFixed(1)} ms`); expect(r).toBeLessThan(120);
});
