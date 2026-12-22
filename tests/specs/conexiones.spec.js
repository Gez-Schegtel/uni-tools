/* Lo que se le puede hacer a una conexión en las tres herramientas de diagramas: trazo, grosor,
   correr tramos a mano (bloques y simulador), partir una rama (señales), y los atajos del pie. */
const { test, expect } = require("@playwright/test");
const { abrir, aPantalla, arrastrar, abrirTexto } = require("./ayudas");

const DOC = {
  "diagrama-bloque.html": { nodes: [
    { id: "a", type: "block", x: 200, y: 200, w: 72, h: 42, label: "G" },
    { id: "b", type: "block", x: 500, y: 320, w: 72, h: 42, label: "H" }],
  edges: [{ id: "c1", from: { id: "a", port: "r" }, to: { id: "b", port: "l" }, variant: 0 }] },
  "simulador-logico.html": { nodes: [
    { id: "a", type: "and", x: 200, y: 200, label: "", pins: 2 },
    { id: "b", type: "and", x: 500, y: 320, label: "", pins: 2 }],
  wires: [{ id: "c1", from: { id: "a", pin: "o0" }, to: { id: "b", pin: 0 }, variant: 0 }] },
};
const puntos = (page) => page.evaluate(() => { render(); return conexionesDe()[0].pts.map((p) => [p.x, p.y]); });
const elegir = (page) => page.evaluate(() => { S.sel = []; S[HERRAMIENTA.selConexiones] = ["c1"]; render(); });
/* corre el tramo vertical 40 px a la izquierda, con el mouse (a la derecha puede no haber lugar:
   el simulador dobla pegado al destino) */
async function correrTramo(page) {
  await elegir(page);
  const r = await page.locator(".seg-handle-wrap.v").first().boundingBox();
  await arrastrar(page, { x: r.x + r.width / 2, y: r.y + r.height / 2 }, [-40, 0]);
}
const ortogonal = (pts) => pts.every((p, i) => i === 0 || p[0] === pts[i - 1][0] || p[1] === pts[i - 1][1]);

for (const [archivo, doc] of Object.entries(DOC)) {
  test.describe(archivo + ": tramos corridos a mano", () => {
    test.beforeEach(async ({ page }, info) => {
      info.errores = await abrir(page, archivo);
      await abrirTexto(page, JSON.stringify(doc));
      await page.evaluate(() => { S.zoom = 1; S.pan = { x: 60, y: 40 }; render(); });
    });
    test.afterEach(async ({}, info) => { expect(info.errores).toEqual([]); });

    test("tirar de un tramo lo corre en ángulo recto, un Ctrl+Z lo deshace y «Ruta automática» lo suelta", async ({ page }) => {
      const auto = await puntos(page);
      await correrTramo(page);
      const mano = await puntos(page);
      expect(mano).not.toEqual(auto);
      expect(ortogonal(mano)).toBe(true);
      expect([mano[0], mano.at(-1)]).toEqual([auto[0], auto.at(-1)]);          // sigue atada a los mismos puertos
      await page.keyboard.press("Control+z");
      expect(await puntos(page)).toEqual(auto);
      await page.keyboard.press("Control+y");
      expect(await puntos(page)).toEqual(mano);
      await page.evaluate(() => { conexionesDe().forEach(rutaAuto); render(); });
      expect(await puntos(page)).toEqual(auto);
    });

    test("al mover los dos extremos juntos, la ruta a mano va con ellos (arrastrando y con las flechas)", async ({ page }) => {
      await correrTramo(page);
      const antes = await puntos(page);
      await page.evaluate(() => { S.sel = ["a", "b"]; S[HERRAMIENTA.selConexiones] = []; render(); });
      const p = await aPantalla(page, 200, 200);
      await arrastrar(page, p, [80, 60]);
      expect(await puntos(page)).toEqual(antes.map(([x, y]) => [x + 80, y + 60]));
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowUp");
      expect(await puntos(page)).toEqual(antes.map(([x, y]) => [x + 100, y + 40]));
    });

    test("Esc y un puntero cancelado devuelven la conexión y los elementos a como estaban", async ({ page }) => {
      await correrTramo(page);
      const antes = await page.evaluate(() => JSON.stringify(docDatos()));
      await elegir(page);
      const r = await page.locator(".seg-handle-wrap.v").first().boundingBox();
      await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
      await page.mouse.down();
      await page.mouse.move(r.x - 90, r.y + 10, { steps: 4 });
      expect(await page.evaluate(() => JSON.stringify(docDatos()))).not.toBe(antes);
      await page.keyboard.press("Escape");
      await page.mouse.up();
      expect(await page.evaluate(() => JSON.stringify(docDatos()))).toBe(antes);

      await page.evaluate(() => { S.sel = ["a", "b"]; render(); });
      const p = await aPantalla(page, 200, 200);
      await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x + 100, p.y + 60, { steps: 4 });
      await page.evaluate(() => svg.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 1, bubbles: true })));
      await page.mouse.up();
      expect(await page.evaluate(() => JSON.stringify(docDatos()))).toBe(antes);
    });

    test("la ruta a mano se guarda, se reabre igual y se pega corrida con sus elementos", async ({ page }) => {
      await correrTramo(page);
      const antes = await puntos(page);
      const guardado = await page.evaluate(() => JSON.stringify(docDatos()));
      expect(JSON.parse(guardado)[Object.keys(doc)[1]][0].pts).toBeUndefined();   // los puntos no viajan: se rehacen
      await abrirTexto(page, guardado);
      expect(await puntos(page)).toEqual(antes);
      await page.evaluate(() => { S.sel = ["a", "b"]; duplicar(); });
      const copia = await page.evaluate(() => conexionesDe()[1].pts.map((p) => [p.x, p.y]));
      expect(copia).toEqual(antes.map(([x, y]) => [x + 40, y + 40]));
    });

    test("una ruta a mano mal escrita en el archivo se descarta", async ({ page }) => {
      const auto = await puntos(page);
      for (const manual of [{ c: ["<b>"] }, { c: [] }, { c: [null] }, 7, { c: [1e999] }, { c: [100, 200] }]) {
        const d = JSON.parse(JSON.stringify(doc)); d[Object.keys(doc)[1]][0].manual = manual;
        expect(await abrirTexto(page, JSON.stringify(d))).toBeNull();
        expect(await puntos(page), JSON.stringify(manual)).toEqual(auto);
      }
    });
  });
}

test.describe("simulador: cables y atajos del pie", () => {
  test.beforeEach(async ({ page }, info) => {
    info.errores = await abrir(page, "simulador-logico.html");
    await abrirTexto(page, JSON.stringify(DOC["simulador-logico.html"]));
  });
  test.afterEach(async ({}, info) => { expect(info.errores).toEqual([]); });

  test("trazo y grosor se eligen en el panel, se guardan y salen en el SVG exportado", async ({ page }) => {
    await elegir(page);
    await page.selectOption("#w-trazo", "dashed");
    await page.fill("#w-grosor", "4"); await page.press("#w-grosor", "Tab");
    const r = await page.evaluate(() => {
      const w = buildExportSVG().svg.querySelector("[data-wid] path");
      return { doc: docDatos().wires[0], grosor: parseFloat(w.style.strokeWidth), guiones: w.style.strokeDasharray };
    });
    expect([r.doc.trazo, r.doc.grosor]).toEqual(["dashed", 4]);
    expect(r.grosor).toBe(4);             // Firefox lo escribe «4px»
    expect(r.guiones.replace(/[\s,px]+/g, " ").trim()).toBe("20 14.4");
    await page.selectOption("#w-trazo", "solid");
    expect(await page.evaluate(() => "trazo" in S.wires[0])).toBe(false);
  });
  test("un trazo o un grosor inválidos del archivo se corrigen", async ({ page }) => {
    const d = JSON.parse(JSON.stringify(DOC["simulador-logico.html"]));
    Object.assign(d.wires[0], { trazo: "constructor", grosor: 900 });
    expect(await abrirTexto(page, JSON.stringify(d))).toBeNull();
    expect(await page.evaluate(() => [S.wires[0].trazo, S.wires[0].grosor])).toEqual([undefined, 6]);
  });
  test("girar una compuerta suelta la ruta a mano; moverla la conserva", async ({ page }) => {
    await correrTramo(page);
    await page.evaluate(() => { S.sel = ["b"]; S.selW = []; render(); });
    const p = await aPantalla(page, 500, 320);
    await arrastrar(page, p, [0, 40]);
    expect(await page.evaluate(() => !!S.wires[0].manual)).toBe(true);
    await page.evaluate(() => rotar(90));
    expect(await page.evaluate(() => !!S.wires[0].manual)).toBe(false);
  });
  test("los atajos del pie ponen piezas y ejecutan las acciones", async ({ page }) => {
    await page.click('#atajos [data-add="or"]');
    await expect(page.locator('#atajos [data-add="or"]')).toHaveClass(/act/);
    await expect(page.locator("#st-hint")).toContainText("Hacé clic en la hoja");
    const p = await aPantalla(page, 350, 60);
    await page.mouse.click(p.x, p.y);
    expect(await page.evaluate(() => S.nodes.filter((n) => n.type === "or").length)).toBe(1);
    await expect(page.locator('#atajos [data-add="or"]')).not.toHaveClass(/act/);
    await page.click('#atajos [data-accion="rot"]');
    expect(await page.evaluate(() => S.nodes.at(-1).rot)).toBe(90);
    await page.click('#atajos [data-accion="dup"]');
    expect(await page.evaluate(() => S.nodes.length)).toBe(4);
    await page.click('#atajos [data-accion="del"]');
    expect(await page.evaluate(() => S.nodes.length)).toBe(3);
    await page.click('#atajos [data-accion="ayuda"]');
    await expect(page.locator("#ov-help")).toHaveClass(/show/);
  });
});

test.describe("señales: ramas y atajos del pie", () => {
  test.beforeEach(async ({ page }, info) => {
    info.errores = await abrir(page, "diagrama-señales.html");
    await page.evaluate(() => cargarEjemplo("simple"));
  });
  test.afterEach(async ({}, info) => { expect(info.errores).toEqual([]); });

  test("trazo, punta y grosor se guardan, sobreviven deshacer y salen en el SVG", async ({ page }) => {
    await page.evaluate(() => { S.selR = [S.ramas[0].id]; S.sel = []; render(); });
    await page.selectOption("#r-trazo", "dashed");
    await page.selectOption("#r-punta", "no");
    await page.fill("#r-grosor", "3"); await page.press("#r-grosor", "Tab");
    const leer = () => page.evaluate(() => {
      const g = buildExportSVG().svg.querySelector(`[data-rid="${S.ramas[0].id}"]`), l = g.querySelector(".r-linea");
      return { r: [S.ramas[0].dashed, S.ramas[0].arrow, S.ramas[0].width], punteada: l.classList.contains("r-punteada"),
               grosor: parseFloat(l.style.strokeWidth), puntas: g.querySelectorAll(".r-punta").length };
    });
    const esperado = { r: [true, false, 3], punteada: true, grosor: 3, puntas: 0 };
    expect(await leer()).toEqual(esperado);
    await page.evaluate(() => { undo(); redo(); });
    expect(await leer()).toEqual(esperado);
  });
  test("insertar una bifurcación no cambia la transferencia, y a un autolazo no se le puede", async ({ page }) => {
    const T = () => page.evaluate(() => {
      const A = analizar(); conValores(A.P); conValores(A.L);
      return A.P.reduce((s, p, i) => s + p.valor * valorDelta(A.cof[i].libres, A.cof[i].det), 0) / valorDelta(A.L, A.det);
    });
    await page.evaluate(() => { S.ramas.forEach((r, i) => (r.g = String(i + 2))); render(); });
    const antes = await T(), n = await page.evaluate(() => [S.nodos.length, S.ramas.length]);
    await page.evaluate(() => { S.selR = S.ramas.map((r) => r.id); S.sel = []; render(); });
    await page.click("#r-split");
    expect(await page.evaluate(() => [S.nodos.length, S.ramas.length])).toEqual([n[0] + n[1], n[1] * 2]);
    expect(await T()).toBeCloseTo(antes, 9);
    await page.evaluate(() => { S.ramas.push(nuevaRama(S.nodos[0].id, S.nodos[0].id)); S.selR = [S.ramas.at(-1).id]; S.sel = []; render(); });
    const antesAuto = await page.evaluate(() => S.nodos.length);
    await page.click("#r-split");
    await expect(page.locator("#toast")).toContainText("autolazo");
    expect(await page.evaluate(() => S.nodos.length)).toBe(antesAuto);
  });
  test("los atajos del pie cambian de modo, marcan el activo y elegir un modo suelta el nodo por poner", async ({ page }) => {
    await page.click('#atajos [data-modo="multi"]');
    await expect(page.locator('#atajos [data-modo="multi"]')).toHaveClass(/act/);
    await page.click('#atajos [data-modo="multi"]');                              // de nuevo: vuelve a selección
    await expect(page.locator('#atajos [data-modo="select"]')).toHaveClass(/act/);
    await page.click('#atajos [data-add="nodo"]');
    await expect(page.locator('#atajos [data-add="nodo"]')).toHaveClass(/act/);
    await expect(page.locator('#atajos [data-modo="select"]')).not.toHaveClass(/act/);
    await page.click('#atajos [data-modo="connect"]');
    expect(await page.evaluate(() => [modo, pendiente])).toEqual(["connect", null]);
    await expect(page.locator(".ptool.on")).toHaveCount(0);
  });
  test("un puntero cancelado devuelve los nodos y la curva a como estaban", async ({ page }) => {
    const antes = await page.evaluate(() => JSON.stringify(docDatos()));
    const n = await page.evaluate(() => ({ x: S.nodos[1].x, y: S.nodos[1].y }));
    const cancelar = () => page.evaluate(() => svg.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 1, bubbles: true })));
    let p = await aPantalla(page, n.x, n.y);
    await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x + 60, p.y + 60, { steps: 4 });
    await cancelar(); await page.mouse.up();
    expect(await page.evaluate(() => JSON.stringify(docDatos()))).toBe(antes);
    const c = await page.evaluate(() => { const k = curvaDe(S.ramas[0]); return { x: k.px, y: k.py }; });
    p = await aPantalla(page, c.x, c.y);
    await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x, p.y + 70, { steps: 4 });
    await cancelar(); await page.mouse.up();
    expect(await page.evaluate(() => JSON.stringify(docDatos()))).toBe(antes);
  });
});
