/* «Mis diagramas» (SPEC-71): varios guardados con nombre en el navegador. Lo que se cuida es que nada
   se pierda ni se pise: ni al abrir otro, ni al vaciar, ni con un ejemplo, un archivo o deshacer. */
const { test, expect } = require("@playwright/test");
const { DIAGRAMAS, abrir } = require("./ayudas");
test.afterEach(async ({}, info) => { expect(info.errores || []).toEqual([]); });

const abrirLista = async (page) => { await page.evaluate(() => { document.activeElement.blur(); document.querySelector("#b-mios").click(); }); await expect(page.locator("#ov-mios")).toHaveClass(/show/); };
const lista = (page) => page.evaluate(() => listaDeMios().map((g) => [g.doc.nombre, g.doc[HERRAMIENTA.nodos].length]).sort());
const enHoja = (page) => page.evaluate(() => [S.nombre, nodosDe().length]);
/* Deja sólo n elementos sueltos, con ese nombre */
const dejar = (page, nombre, n) => page.evaluate(([nombre, n]) => { nodosDe().length = Math.min(n, nodosDe().length); conexionesDe().length = 0; S.sel = []; S.nombre = nombre; commit(); render(); guardarAhora(); }, [nombre, n]);

for (const archivo of DIAGRAMAS) test(`${archivo}: guardar, empezar otro y volver a abrir`, async ({ page }, info) => {
  info.errores = await abrir(page, archivo);
  await dejar(page, "Caso uno", 2);
  const uno = await page.evaluate(() => JSON.stringify(docDatos()));
  await abrirLista(page); await page.click("#mio-sumar"); await expect(page.locator(".mio .cual:disabled")).toContainText("Caso uno");
  await page.click("#mios-otro"); await expect(page.locator("#ov-mios")).not.toHaveClass(/show/);
  expect((await enHoja(page))[1]).toBe(0); expect(await page.evaluate(() => undoStack.length)).toBe(0);
  // lo que se dibuja sin guardar también queda, al abrir el otro
  await page.evaluate((d) => { cargarDoc(JSON.parse(d)); nodosDe().length = 1; S.nombre = "Caso dos"; commit(); render(); }, uno);
  await abrirLista(page); await page.locator("[data-mio]", { hasText: "Caso uno" }).click();
  await expect(page.locator("#toast")).toContainText("«Caso dos» quedó en la lista");
  const sinGiros = (t) => t.replace(/,"rot":0/g, "");         // el simulador completa los giros de 0° al abrir
  expect(sinGiros(await page.evaluate(() => JSON.stringify(docDatos())))).toBe(sinGiros(uno)); expect(await lista(page)).toEqual([["Caso dos", 1], ["Caso uno", 2]]);
  // y al recargar sigue siendo ése
  await page.reload(); await page.waitForFunction(() => autoActivo); await abrirLista(page); await expect(page.locator(".mio .cual:disabled")).toContainText("Caso uno");
});

for (const archivo of DIAGRAMAS) test(`${archivo}: el ejemplo sin tocar no se suma a la lista, tampoco al volver otro día`, async ({ page }, info) => {
  info.errores = await abrir(page, archivo); await page.waitForFunction(() => autoActivo);
  expect((await enHoja(page))[1]).toBeGreaterThan(0);
  await page.reload(); await page.waitForFunction(() => autoActivo); await page.reload(); await page.waitForFunction(() => autoActivo);
  await page.evaluate(() => empezarOtro()); expect(await lista(page)).toEqual([]); expect((await enHoja(page))[1]).toBe(0);
});
test("el ejemplo cambiado sí se conserva, aunque se vuelva otro día", async ({ page }, info) => {
  info.errores = await abrir(page, "uml-clases.html"); await page.waitForFunction(() => autoActivo); await page.reload(); await page.waitForFunction(() => autoActivo);
  await page.evaluate(() => { nodosDe().length = 1; conexionesDe().length = 0; commit(); render(); }); await page.reload(); await page.waitForFunction(() => autoActivo);
  await page.evaluate(() => empezarOtro()); expect((await lista(page)).map((x) => x[1])).toEqual([1]);
});

test.describe("en clases", () => {
  test.beforeEach(async ({ page }, info) => { info.errores = await abrir(page, "uml-clases.html"); await dejar(page, "Mío", 3); await abrirLista(page); await page.click("#mio-sumar"); await page.click("[data-cerrar=ov-mios]"); });

  test("el que está abierto se guarda solo, también con otro nombre", async ({ page }) => {
    await page.evaluate(() => { nodosDe()[0].label = "Cambiada"; S.nombre = "Otro nombre"; commit(); });
    await expect.poll(() => page.evaluate(() => listaDeMios().map((g) => [g.doc.nombre, g.doc.nodes[0].label]))).toEqual([["Otro nombre", "Cambiada"]]);
  });

  test("vaciar la hoja, un ejemplo o un archivo no pisan el guardado", async ({ page }) => {
    page.on("dialog", (d) => d.accept());
    const igual = async () => { await page.evaluate(() => guardarAhora()); expect(await lista(page)).toEqual([["Mío", 3]]); };
    await page.evaluate(() => document.querySelector("#b-clear").click()); await igual();
    await page.keyboard.press("Control+z"); await igual(); expect(await page.evaluate(() => mio !== "")).toBe(true);           // se deshizo: vuelve a ser ése
    await page.keyboard.press("Control+y"); await igual(); expect(await page.evaluate(() => mio)).toBe("");
    await page.keyboard.press("Control+z"); await page.evaluate(() => { guardarAhora(); document.querySelector("#b-example").click(); }); await igual();
    await page.keyboard.press("Control+z"); await page.evaluate(() => { nodosDe().length = 1; commit(); }); await igual();
    await page.evaluate(() => abrirMio(listaDeMios()[0].id)); expect(await lista(page)).toEqual([["Mío (2)", 1], ["Mío", 3]]);  // lo suelto se conservó con otro nombre
    await page.evaluate(() => abrirTexto(JSON.stringify({ herramienta: "clases", nodes: [{ id: "n1", type: "clase", x: 0, y: 0, label: "Del archivo" }], edges: [] }), "ajeno.json"));
    await page.evaluate(() => guardarAhora()); expect(await lista(page)).toEqual([["Mío (2)", 1], ["Mío", 3]]);
  });

  test("abrir otro no suma el ejemplo si no se lo tocó", async ({ page }) => {
    page.on("dialog", (d) => d.accept());
    await page.evaluate(() => { document.querySelector("#b-example").click(); abrirMio(listaDeMios()[0].id); });
    expect(await lista(page)).toEqual([["Mío", 3]]);
  });

  test("borrar pregunta, y si es el que está abierto la hoja queda", async ({ page }) => {
    let si = false; const dichos = []; page.on("dialog", (d) => { dichos.push(d.message()); return si ? d.accept() : d.dismiss(); });
    await abrirLista(page); await page.click("[data-mio-borrar]"); expect(await lista(page)).toHaveLength(1);
    si = true; await page.click("[data-mio-borrar]"); expect(await lista(page)).toEqual([]); expect(dichos[0]).toContain("No se puede deshacer");
    expect((await enHoja(page))[1]).toBe(3); await expect(page.locator("#mio-sumar")).toBeVisible();
  });

  test("descargar todos y volver a traerlos en otro navegador, sin repetir los que ya están", async ({ page }) => {
    await page.evaluate(() => { empezarOtro(); }); await page.evaluate(() => { S.nodes.push(nuevoNodo("clase", 0, 0, { label: "Sola" })); S.nombre = "Segundo"; commit(); render(); });
    await abrirLista(page);
    const [d] = await Promise.all([page.waitForEvent("download"), page.click("#mios-todos")]);
    const texto = require("fs").readFileSync(await d.path(), "utf8"); expect(d.suggestedFilename()).toBe("Mis diagramas.json"); expect(JSON.parse(texto).diagramas).toHaveLength(2);
    await page.evaluate((t) => abrirTexto(t, "x.json"), texto); await expect(page.locator("#toast")).toContainText("No había nada nuevo"); expect(await lista(page)).toHaveLength(2);
    await page.evaluate(() => { for (const g of listaDeMios()) localStorage.removeItem(PREFIJO_MIOS + g.id); });
    await page.evaluate((t) => abrirTexto(t, "x.json"), texto); expect(await lista(page)).toEqual([["Mío", 3], ["Segundo", 1]]);
  });

  test("un guardado roto o de otra herramienta no aparece, y un nombre con HTML no se ejecuta", async ({ page }) => {
    await page.evaluate(() => { localStorage.setItem(PREFIJO_MIOS + "a", "{roto"); localStorage.setItem(PREFIJO_MIOS + "b", '{"doc":{"herramienta":"bloque","nodes":[]}}'); localStorage.setItem(PREFIJO_MIOS + "x y", '{"doc":{"nodes":[]}}');
      localStorage.setItem(PREFIJO_MIOS + "c", JSON.stringify({ guardado: "x", doc: { nodes: [], nombre: '"><img src=x onerror="window.__mal=1">' } })); });
    await abrirLista(page); await expect(page.locator(".mio")).toHaveCount(2); expect(await page.evaluate(() => [window.__mal, document.querySelectorAll("#mios-cuerpo img").length])).toEqual([undefined, 0]);
  });

  test("si el navegador no deja guardar, lo dice y no se pierde lo de la hoja", async ({ page }) => {
    await page.evaluate(() => { soltarMio(); nodosDe()[0].x += 10; commit(); Storage.prototype.setItem = () => { throw new Error("lleno"); }; });
    await abrirLista(page); await page.click("#mios-otro");
    await expect(page.locator("#toast")).toContainText("no deja guardar"); expect((await enHoja(page))[1]).toBe(3);
  });

  test("lo que secuencia agrega a las clases también llega al guardado", async ({ page }) => {
    await page.goto("/uml-secuencia.html"); await page.waitForFunction(() => autoActivo);
    await page.evaluate(() => { const d = guardadoDe("clases").doc; d.nodes[0].label = "Desde secuencia"; guardarEnOtra("clases", d); });
    await page.goto("/uml-clases.html"); await page.waitForFunction(() => autoActivo);
    expect(await page.evaluate(() => [mio !== "", listaDeMios()[0].doc.nodes[0].label])).toEqual([true, "Desde secuencia"]);
  });
});
