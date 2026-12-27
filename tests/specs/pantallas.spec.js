/* Informes y pantallas (SPEC-70): dibujar, escribir el Warnier-Orr y exportar. Lo que se lee y lo que
   se revisa se prueba en tests/unidades/pantallas.test.js; acá, lo que ve quien la usa. */
const { test, expect } = require("@playwright/test");
const { abrir, aPantalla, arrastrar } = require("./ayudas");
test.beforeEach(async ({ page }, info) => { info.errores = await abrir(page, "informes-y-pantallas.html"); });
test.afterEach(async ({}, info) => { expect(info.errores).toEqual([]); });

const cargar = (page, nodos, uniones = [], zoom = 1) => page.evaluate(([nodos, uniones, zoom]) => {
  abrirTexto(JSON.stringify({ herramienta: "pantallas", nodes: nodos.map(([id, type, x, y, label, mas]) => ({ id, type, x, y, label, ...mas })), edges: uniones.map(([id, a, b]) => ({ id, type: "ancla", from: { id: a }, to: { id: b } })) }), "x.json");
  S.zoom = zoom; S.pan = { x: 320, y: 120 }; undoStack = []; render();
}, [nodos, uniones, zoom]);
const nodo = (page, id) => page.evaluate((id) => { const n = getNode(id); return n && JSON.parse(JSON.stringify(n)); }, id);
const HOJA = ["h", "hoja", 280, 210, "Ventas", { clase: "informe", w: 560, h: 420 }];

test("el ejemplo no tiene observaciones y ninguna pieza se sale de su caja", async ({ page }) => {
  await expect(page.locator("#b-rev")).toHaveText("Sin observaciones");
  const mal = await page.evaluate(() => [...document.querySelectorAll("#gNodes [data-id], #gAtras [data-id]")].flatMap((g) => {
    const n = getNode(g.dataset.id); if (n.type === "hoja") return [];
    // el número de una decisión unida va afuera a propósito
    return [...g.querySelectorAll("text:not(.u-inverso)")].filter((t) => { const b = t.getBBox(); return b.width && (b.x < n.x - n.w / 2 - 1 || b.x + b.width > n.x + n.w / 2 + 1 || b.y < n.y - n.h / 2 - 2 || b.y + b.height > n.y + n.h / 2 + 3); }).map((t) => n.type + ": " + t.textContent);
  }));
  expect(mal).toEqual([]);
});

test("un informe desde cero con la paleta, y su Warnier-Orr se compara solo", async ({ page }) => {
  await cargar(page, [], [], .5);
  const p = await aPantalla(page, 0, 0);
  await page.keyboard.press("h"); await arrastrar(page, p, [280, 190]);
  expect(await page.evaluate(() => S.nodes.map((n) => [n.type, n.w, n.h]))).toEqual([["hoja", 560, 380]]);
  const poner = async (t, x, y, nombre) => { await page.keyboard.press(t); const q = await aPantalla(page, x, y); await page.mouse.click(q.x, q.y); if (nombre) { await page.fill("#f-label", nombre); await page.keyboard.press("Tab"); } await page.evaluate(() => document.activeElement.blur()); };
  await poner("t", 200, 40, "Ventas del mes"); await page.check("#f-negrita");
  await poner("d", 460, 40, "Número de página"); await poner("d", 460, 80, "Fecha de emisión");
  await poner("k", 280, 180, "Producto | Importe"); await poner("d", 460, 340, "Total general");
  await expect(page.locator("#b-rev")).toHaveText("1 sugerencia");                       // falta decir en qué papel va
  await page.evaluate(() => { S.sel = [S.nodes[0].id]; render(); }); await page.selectOption("#f-papel", "a4-h");
  await expect(page.locator("#b-rev")).toHaveText("Sin observaciones");
  await poner("w", 800, 200);
  await page.click("#b-revision");
  await expect(page.locator("#rev-cuerpo")).toContainText("Están en el layout y no en el Warnier-Orr: «Producto», «Importe»");
  await expect(page.locator("#rev-cuerpo")).toContainText("Está en el Warnier-Orr y no en el layout: «Dato»");
  await page.keyboard.press("Escape");
  const v = await page.inputValue("#f-label");
  await page.fill("#f-label", v.replace(/^ +Dato$/m, "          Producto\n          Importe")); await page.keyboard.press("Escape");
  await expect(page.locator("#b-rev")).toHaveText("Sin observaciones");
});

test("al escribir el Warnier-Orr, Enter mantiene la sangría y Tab la cambia", async ({ page }) => {
  await cargar(page, [["w", "warnier", 200, 100, "Informe"]]);
  await page.evaluate(() => { S.sel = ["w"]; render(); });
  await page.click("#f-label"); await page.keyboard.press("End");
  for (const t of ["Enter", "Tab"]) await page.keyboard.press(t);
  await page.keyboard.type("Cuerpo"); await page.keyboard.press("Enter"); await page.keyboard.press("Tab"); await page.keyboard.type("Línea (n veces)");
  await page.keyboard.press("Enter"); await page.keyboard.press("Tab"); await page.keyboard.type("Código");
  await page.keyboard.press("Enter"); await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Shift+Tab"); await page.keyboard.type("Pie");
  expect(await page.inputValue("#f-label")).toBe("Informe\n  Cuerpo\n    Línea (n veces)\n      Código\n  Pie");
  // varios renglones a la vez, ida y vuelta
  await page.evaluate(() => document.querySelector("#f-label").setSelectionRange(12, 30));
  await page.keyboard.press("Tab"); expect(await page.inputValue("#f-label")).toBe("Informe\n    Cuerpo\n      Línea (n veces)\n      Código\n  Pie");
  await page.keyboard.press("Shift+Tab"); expect(await page.inputValue("#f-label")).toBe("Informe\n  Cuerpo\n    Línea (n veces)\n      Código\n  Pie");
  await page.keyboard.press("Escape"); expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  expect((await nodo(page, "w")).label.split("\n")).toHaveLength(5);
  // se deshace de un paso y vuelve a rehacerse igual
  await page.keyboard.press("Control+z"); expect((await nodo(page, "w")).label).toBe("Informe"); await page.keyboard.press("Control+y"); expect((await nodo(page, "w")).label).toContain("Pie");
});

test("las llaves abrazan lo que tienen adentro y nada se encima", async ({ page }) => {
  await cargar(page, [["w", "warnier", 300, 200, "Resumen de cuenta del cliente por sucursal\n  Cabecera\n    Cliente\n  Cuerpo\n    Página (p veces)\n      Movimiento (m veces)\n        Fecha\n        Monto\n          Debe\n          o\n          Haber\n  Pie\n    Saldo"]]);
  const r = await page.evaluate(() => {
    const n = getNode("w"), textos = [...document.querySelectorAll('[data-id="w"] text')].map((t) => { const b = t.getBBox(); return { t: t.textContent, l: b.x, r: b.x + b.width, a: b.y + 3, b: b.y + b.height - 3 }; });
    const pisan = []; textos.forEach((a, i) => textos.slice(i + 1).forEach((b) => { if (a.l < b.r && a.r > b.l && a.a < b.b && a.b > b.a) pisan.push(a.t + " / " + b.t); }));
    return { pisan, textos: textos.map((t) => t.t), llaves: n._w.llaves.map(([x, a, b, m]) => a < m && m < b) };
  });
  expect(r.pisan).toEqual([]); expect(r.llaves).toHaveLength(7); expect(r.llaves).not.toContain(false);
  expect(r.textos).toEqual(expect.arrayContaining(["Debe (0,1 vez)", "⊕", "Haber (0,1 vez)", "(p veces)", "Saldo (1 vez)"]));
});

test("lo que crece deja quieto el borde de arriba y el de su lado", async ({ page }) => {
  await cargar(page, [HOJA, ["a", "texto", 100, 60, "Uno"], ["b", "texto", 400, 60, "Uno", { lado: "derecha" }], ["w", "warnier", 800, 100, "Uno\n  Dos"]]);
  const bordes = () => page.evaluate(() => ["a", "b", "w"].map((i) => { const R = rectOf(getNode(i)); return i === "b" ? [R.r, R.t] : [R.l, R.t]; })), antes = await bordes();
  await page.evaluate(() => { getNode("a").label = "Un texto bastante más largo\ncon dos renglones"; getNode("b").label = "Otro texto más largo"; getNode("w").label = "Uno\n  Dos\n    Tres\n    Cuatro\n    Cinco\n  Seis"; commit(); render(); });
  expect(await bordes()).toEqual(antes);
  // deshacer y rehacer tampoco los corre
  await page.evaluate(() => undo()); expect(await bordes()).toEqual(antes); await page.evaluate(() => redo()); expect(await bordes()).toEqual(antes);
});

test("estirar una cubeta o un campo cambia sólo el ancho, de los dos lados", async ({ page }) => {
  await cargar(page, [HOJA, ["d", "dato", 200, 100, "Mes", { w: 100 }], ["c", "campo", 200, 200, "Nombre", { w: 200 }]]);
  for (const [id, dir] of [["d", "se"], ["d", "nw"], ["c", "se"], ["c", "sw"]]) {
    await page.evaluate((id) => { S.sel = [id]; render(); }, id);
    const a = await nodo(page, id), q = await page.locator(`.m-handle-wrap[data-handle="${dir}"][data-nid="${id}"]`).boundingBox();
    await arrastrar(page, { x: q.x + q.width / 2, y: q.y + q.height / 2 }, [dir.includes("w") ? -40 : 40, 30]);
    const b = await nodo(page, id), izq = dir.includes("w");
    expect(b.w).toBeGreaterThan(a.w + 20); expect([b.h, b.y - b.h / 2]).toEqual([a.h, a.y - a.h / 2]);
    expect(izq ? b.x + b.w / 2 : b.x - b.w / 2).toBe(izq ? a.x + a.w / 2 : a.x - a.w / 2);
  }
});

test("mover la hoja se lleva lo de adentro, y las decisiones se numeran solas y marcan lo que justifican", async ({ page }) => {
  await cargar(page, [["h", "hoja", 280, 210, "Entrar", { clase: "pantalla", w: 560, h: 420 }], ["b", "boton", 200, 200, "Entrar a la cuenta", { principal: true }], ["c", "campo", 200, 120, "Usuario"],
    ["d", "decision", 760, 60, "Uno"], ["e", "decision", 760, 160, "Dos"]], [["x", "e", "b"]], .5);
  const marcas = () => page.evaluate(() => [...document.querySelectorAll('[data-id="b"] text')].map((t) => t.textContent));
  expect(await marcas()).toEqual(["Entrar a la cuenta", "2"]);
  await page.evaluate(() => { S.nodes = S.nodes.filter((n) => n.id !== "d"); commit(); render(); }); expect(await marcas()).toEqual(["Entrar a la cuenta", "1"]);
  const antes = await nodo(page, "c"), p = await aPantalla(page, 280, 12);
  await arrastrar(page, p, [0, 25]); expect((await nodo(page, "c")).y).toBe(antes.y + 50); expect((await nodo(page, "e")).y).toBe(160);
  // se une arrastrando desde la decisión, y dos decisiones no se unen
  await page.evaluate(() => { S.edges = []; S.sel = ["e"]; render(); });
  const t = await page.locator('[data-con="e"]').boundingBox(), c = await aPantalla(page, 200, 170);
  await arrastrar(page, { x: t.x + t.width / 2, y: t.y + t.height / 2 }, [c.x - t.x - t.width / 2, c.y - t.y - t.height / 2]);
  expect(await page.evaluate(() => S.edges.map((e) => [e.from.id, e.to.id]))).toEqual([["e", "c"]]);
});

test("cambiar de informe a celular cambia el tamaño de siempre, pero no uno elegido", async ({ page }) => {
  await cargar(page, [HOJA]); await page.evaluate(() => { S.sel = ["h"]; render(); });
  await page.selectOption("#f-clase", "celular"); let n = await nodo(page, "h"); expect([n.w, n.h, n.x - n.w / 2, n.y - n.h / 2]).toEqual([300, 540, 0, 0]);
  await page.evaluate(() => { getNode("h").w = 340; commit(); render(); }); await page.selectOption("#f-clase", "informe"); n = await nodo(page, "h"); expect([n.w, n.h]).toEqual([340, 540]);
});

test("el papel del informe le da su proporción a la hoja, sin dejar nada afuera, y se dibuja al lado del nombre", async ({ page }) => {
  await cargar(page, [HOJA]); await page.evaluate(() => { S.sel = ["h"]; render(); });
  await page.selectOption("#f-papel", "a4-h"); let n = await nodo(page, "h"); expect([n.w, n.h, n.x - n.w / 2, n.y - n.h / 2]).toEqual([560, 400, 0, 0]);
  await expect(page.locator('[data-id="h"]')).toContainText("A4 apaisada (297 × 210 mm)");
  await page.selectOption("#f-papel", "a4"); n = await nodo(page, "h"); expect([n.w, n.h, n.y - n.h / 2]).toEqual([560, 790, 0]);
  await page.evaluate(() => { insertar({ nodes: [{ id: "q", type: "texto", x: 200, y: 700, label: "Pie", tam: "13", lado: "izquierda" }], edges: [] }, 0); S.sel = ["h"]; commit(); render(); });
  await page.selectOption("#f-papel", "a4-h"); const dentro = await page.evaluate(() => contenidos(getNode("h")).length); expect(dentro).toBe(1);
  await page.selectOption("#f-clase", "pantalla"); await expect(page.locator("#f-papel")).toHaveCount(0);
});

test("la dimensión de cada dato se escribe en la cubeta y no es un dato más", async ({ page }) => {
  await cargar(page, [HOJA, ["d", "dato", 100, 60, "Sucursal", { w: 160 }], ["k", "detalle", 280, 160, "Código | Producto\n9(6) | X(30)", { w: 500, titulos: true }], ["p", "dato", 460, 60, "Número de página / Total de páginas", { w: 120, partes: "pagina" }]]);
  await page.evaluate(() => { S.sel = ["d"]; render(); }); await page.fill("#f-medida", "X(20)"); await page.keyboard.press("Tab");
  await expect(page.locator('[data-id="d"] text')).toHaveText("Sucursal X(20)"); await page.uncheck("#f-ver"); await expect(page.locator('[data-id="d"] text')).toHaveText("X(20)");
  expect((await page.locator('[data-id="k"] text').allTextContents()).filter((t) => t !== "⋮")).toEqual(["Código", "9(6)", "9(6)", "Producto", "X(30)", "X(30)"]);
  await page.evaluate(() => { S.sel = ["p"]; render(); }); await page.fill("#f-medida", "9(3)"); await page.keyboard.press("Tab"); expect(await page.locator('[data-id="p"] text').allTextContents()).toEqual(["9(3)", "/", "9(3)"]);
  expect(await page.evaluate(() => datosDelLayout(S.nodes).datos)).toEqual(["Sucursal", "Código", "Producto", "Número de página", "Total de páginas"]);
});

test("doble clic: en un texto lo edita en la hoja; en un Warnier o en opciones, en el panel", async ({ page }) => {
  await cargar(page, [HOJA, ["t", "texto", 200, 60, "Ventas"], ["o", "opciones", 200, 200, "Pago", { items: "* A\nB" }], ["w", "warnier", 760, 100, "Uno\n  Dos"]]);
  const doble = async (x, y) => { const p = await aPantalla(page, x, y); await page.mouse.dblclick(p.x, p.y); };
  await doble(200, 60); await expect(page.locator(".editor-hoja")).toBeFocused(); await page.keyboard.type("Compras"); await page.keyboard.press("Enter"); expect((await nodo(page, "t")).label).toBe("Compras");
  await doble(200, 205); await expect(page.locator("#f-items")).toBeFocused();
  await doble(760, 100); await expect(page.locator("#f-label")).toBeFocused(); await expect(page.locator(".editor-hoja")).toHaveCount(0);
});

test("lo exportado es del tamaño de lo dibujado: nada queda cortado", async ({ page }) => {
  const fuera = await page.evaluate(() => {
    const { svg: s, W, H } = buildExportSVG(); document.body.appendChild(s); s.style.cssText = "position:absolute;left:0;top:0";
    const r = [...s.querySelectorAll("text, path, rect, circle")].slice(1).filter((e) => { const b = e.getBBox(), m = e.getCTM(); return b.width && (b.x + m.e < 0 || b.y + m.f < 0 || b.x + b.width + m.e > W || b.y + b.height + m.f > H) && !e.hasAttribute("transform"); }).map((e) => e.outerHTML.slice(0, 100));
    s.remove(); return r;
  });
  expect(fuera).toEqual([]);
});
