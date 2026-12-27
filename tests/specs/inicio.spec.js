/* Botón «Inicio», aviso antes de salir y autoguardado por herramienta. */
const { test, expect } = require("@playwright/test");
const fs = require("fs"), os = require("os"), path = require("path");
const { ARMADAS, DIAGRAMAS, abrir } = require("./ayudas");

const HERRAMIENTAS = [
  { archivo: "diagrama-bloque.html", lista: "nodes", clave: "bloque",
    agregar: () => { S.nodes.push(makeNode("block", 900, 600, { label: "Nuevo" })); commit(); render(); } },
  { archivo: "simulador-logico.html", lista: "nodes", clave: "simulador",
    agregar: () => { S.nodes.push(makeNode("and", 900, 600, { label: "Nuevo" })); commit(); render(); } },
  { archivo: "diagrama-señales.html", lista: "nodos", clave: "senales",
    agregar: () => { S.nodos.push(nuevoNodo(900, 600, { nombre: "Nuevo" })); commit(); render(); } },
  { archivo: "uml-casos-de-uso.html", lista: "nodes", clave: "casos",
    agregar: () => { S.nodes.push(nuevoNodo("nota", 900, 600, { label: "Nuevo" })); commit(); render(); } },
  { archivo: "uml-clases.html", lista: "nodes", clave: "clases",
    agregar: () => { S.nodes.push(nuevoNodo("nota", 900, 600, { label: "Nuevo" })); commit(); render(); } },
  { archivo: "uml-secuencia.html", lista: "nodes", clave: "secuencia",
    agregar: () => { S.nodes.push(nuevoNodo("nota", 900, 600, { label: "Nuevo" })); commit(); render(); } },
];
const etiquetas = (page) => page.evaluate(() => nodosDe().map(etiquetaDe));

for (const h of HERRAMIENTAS) {
  test.describe(h.archivo, () => {
    test("tiene un botón Inicio visible que lleva a la portada", async ({ page }) => {
      const errores = await abrir(page, h.archivo);
      const b = page.locator("#b-inicio");
      await expect(b).toBeVisible();
      expect(await b.getAttribute("href")).toBe("index.html");
      expect(errores).toEqual([]);
    });

    test("sin nada guardado arranca con el ejemplo de siempre", async ({ page }) => {
      await abrir(page, h.archivo);
      expect(await page.evaluate((k) => S[k].length, h.lista)).toBeGreaterThan(0);
      expect(await page.evaluate(() => undoStack.length)).toBe(0);
    });

    test("avisa antes de ir al inicio; si se cancela, se queda", async ({ page }) => {
      await abrir(page, h.archivo);
      let mensaje = null;
      page.once("dialog", (d) => { mensaje = d.message(); d.dismiss(); });
      await page.click("#b-inicio");
      expect(mensaje).toMatch(/Volver al inicio/);
      expect(mensaje).toMatch(/queda guardado/);
      expect(page.url()).toContain(encodeURI(h.archivo));
    });

    test("al aceptar va al inicio, y al volver recupera el diagrama tal como quedó", async ({ page }) => {
      await abrir(page, h.archivo);
      await page.evaluate(h.agregar);
      const antes = await etiquetas(page);
      page.once("dialog", (d) => d.accept());
      await page.click("#b-inicio");
      await page.waitForURL(/index\.html$/);
      // la portada avisa que hay algo guardado en esa herramienta
      await expect(page.locator(`[data-auto="${h.clave}"] .guardado`)).toBeVisible();
      await page.click(`[data-auto="${h.clave}"]`);
      await page.waitForFunction(() => typeof S !== "undefined" && typeof autoActivo !== "undefined" && autoActivo);
      expect(await etiquetas(page)).toEqual(antes);
      await expect(page.locator("#toast")).toContainText("Se recuperó");
    });

    test("con la hoja vacía va directo, sin preguntar", async ({ page }) => {
      await abrir(page, h.archivo);
      await page.evaluate(() => { nodosDe().length = 0; conexionesDe().length = 0; commit(); render(); });
      let pregunto = false;
      page.on("dialog", (d) => { pregunto = true; d.accept(); });
      await page.click("#b-inicio");
      await page.waitForURL(/index\.html$/);
      expect(pregunto).toBe(false);
    });

    test("se guarda solo, también lo deshecho, y sobrevive a recargar la página", async ({ page }) => {
      await abrir(page, h.archivo);
      await page.evaluate(h.agregar);
      await page.evaluate(h.agregar);
      await page.evaluate(() => guardarAhora());
      await page.evaluate(() => undo());                 // queda un solo "Nuevo"
      const antes = await etiquetas(page);
      await expect.poll(() => page.evaluate(({ c, k }) => {
        const g = JSON.parse(localStorage.getItem("uni-tools-autoguardado-" + c) || "{}");
        return ((g.doc && g.doc[HERRAMIENTA.nodos]) || []).filter((n) => etiquetaDe(n) === "Nuevo").length;
      }, { c: h.clave, k: h.lista })).toBe(1);
      await page.reload();
      await page.waitForFunction(() => typeof autoActivo !== "undefined" && autoActivo);
      expect(await etiquetas(page)).toEqual(antes);
      expect((await etiquetas(page)).filter((e) => e === "Nuevo")).toHaveLength(1);
    });

    test("un autoguardado roto no rompe nada: arranca con el ejemplo", async ({ page }) => {
      await page.goto("/index.html");
      await page.evaluate((c) => localStorage.setItem("uni-tools-autoguardado-" + c, "{roto"), h.clave);
      const errores = await abrir(page, h.archivo);
      expect(await page.evaluate((k) => S[k].length, h.lista)).toBeGreaterThan(0);
      expect(errores).toEqual([]);
    });
  });
}

test("cada herramienta guarda lo suyo: no se pisan entre sí", async ({ page }) => {
  await abrir(page, "diagrama-bloque.html");
  await page.evaluate(() => { S.nodes = [makeNode("block", 100, 100, { label: "SoloBloques" })]; S.edges = []; commit(); render(); });
  await page.evaluate(() => guardarAhora());
  await abrir(page, "simulador-logico.html");
  expect(await page.evaluate(() => S.nodes.some((n) => n.label === "SoloBloques"))).toBe(false);
  await abrir(page, "diagrama-bloque.html");
  expect(await page.evaluate(() => S.nodes.map((n) => n.label))).toEqual(["SoloBloques"]);
});

/* SPEC-74: la herramienta suelta, como se manda por mail o se lleva en un pendrive */
const RAIZ = path.resolve(__dirname, "..", "..");
const SITIO = "https://gez-schegtel.github.io/uni-tools/";
for (const archivo of ARMADAS) test(`${archivo} sola en una carpeta: se ve el logo e «Inicio» lleva al sitio`, async ({ page }) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "suelta-"));
  try {
    const abrirAhi = async () => { await page.goto("file://" + encodeURI(path.join(dir, archivo))); await page.waitForFunction(() => typeof sinPortada !== "undefined"); };
    const enlaces = () => page.$$eval("#b-inicio, a:has(> .marca-navbar)", (as) => as.map((a) => a.getAttribute("href")));
    fs.copyFileSync(path.join(RAIZ, archivo), path.join(dir, archivo));
    await abrirAhi();
    expect(await page.$eval(".marca-navbar", async (i) => { await i.decode(); return i.naturalWidth; })).toBeGreaterThanOrEqual(52);
    await expect.poll(enlaces).toEqual((await enlaces()).map(() => SITIO));
    if (DIAGRAMAS.includes(archivo)) {                                    // avisa a dónde va antes de salir
      let mensaje = ""; page.once("dialog", (d) => { mensaje = d.message(); d.dismiss(); });
      await page.click("#b-inicio");
      expect(mensaje).toMatch(/sin la portada al lado: «Inicio» abre uni-tools en internet[^]*queda guardado en esta copia/);
    }
    // con la carpeta completa, como siempre
    for (const f of ["index.html", "uni-tools-marca.png", "uni-tools-logo.png"]) fs.copyFileSync(path.join(RAIZ, f), path.join(dir, f));
    await abrirAhi(); await page.waitForTimeout(300);
    expect(new Set(await enlaces())).toEqual(new Set(["index.html"]));
    page.once("dialog", (d) => d.accept());
    await page.click("#b-inicio"); await page.waitForURL(/index\.html$/); expect(page.url()).toMatch(/^file:/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

/* SPEC-74: una computadora compartida */
test("la portada borra lo guardado de todas las herramientas, y sólo eso", async ({ page }) => {
  await page.goto("/index.html"); await expect(page.locator("#guardados")).toBeHidden();
  await page.evaluate(() => { localStorage.setItem("otra-pagina", "x"); localStorage.setItem("uni-tools-tema", "oscuro"); localStorage.setItem("uni-tools-paleta", '["#112233"]'); });
  // algo de verdad en dos herramientas, y uno con nombre
  await abrir(page, "uml-clases.html");
  await page.evaluate(() => { S.nodes.push(nuevoNodo("nota", 900, 600, { label: "Nuevo" })); commit(); render(); sumarActual(); });
  await page.goto("/simulador-lgr.html"); await page.fill("#i-N", "7"); await page.press("#i-N", "Enter");
  await page.click("#b-inicio"); await page.waitForURL(/index\.html$/);
  await expect(page.locator(".guardado")).toHaveCount(2); await expect(page.locator("#guardados")).toBeVisible();
  const claves = () => page.evaluate(() => Object.keys(localStorage).sort());
  const antes = await claves(); expect(antes.some((k) => k.startsWith("uni-tools-mios-clases-"))).toBe(true);

  // cancelar no toca nada
  let mensaje = ""; page.once("dialog", (d) => { mensaje = d.message(); d.dismiss(); });
  await page.click("#b-olvidar"); expect(mensaje).toMatch(/el diagrama guardado con nombre[^]*No se puede deshacer/); expect(await claves()).toEqual(antes);

  page.once("dialog", (d) => d.accept()); await page.click("#b-olvidar");
  expect(await claves()).toEqual(["otra-pagina", "uni-tools-tema"]);
  await expect(page.locator(".guardado")).toHaveCount(0); await expect(page.locator("#guardados")).toContainText("ya no queda nada guardado"); await expect(page.locator("#b-olvidar")).toBeHidden();
  await page.reload(); await expect(page.locator("#guardados")).toBeHidden();
  await abrir(page, "uml-clases.html"); expect(await page.evaluate(() => [S.nodes.some((n) => n.label === "Nuevo"), listaDeMios().length])).toEqual([false, 0]);
});

for (const archivo of ["uml-clases.html", "simulador-lgr.html", "respuesta-frecuencia.html"]) test(`${archivo}: volver con «Atrás» después de borrar lo guardado no muestra lo de antes`, async ({ page }) => {
  // el navegador de las pruebas no guarda la página al salir: se simula con los mismos eventos
  const volver = () => page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
  const salir = () => page.evaluate(() => { window.__sigue = true; window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })); });
  await page.goto("/" + archivo); await page.waitForLoadState("load");
  await salir(); await volver(); await page.waitForTimeout(200);
  expect(await page.evaluate(() => window.__sigue)).toBe(true);           // no había nada guardado: no se recarga
  await page.evaluate(() => { if (typeof S !== "undefined" && S.nodes) { S.nodes.push(nuevoNodo("nota", 900, 600, { label: "Nuevo" })); commit(); } else { const c = document.querySelector("#i-N, #num"); c.value = "7"; c.dispatchEvent(new Event("input", { bubbles: true })); c.dispatchEvent(new Event("change", { bubbles: true })); } });
  await page.waitForTimeout(700); await salir();
  expect(await page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith("uni-tools-autoguardado-")))).toBe(true);
  await volver(); await page.waitForTimeout(200); expect(await page.evaluate(() => window.__sigue)).toBe(true);
  await page.evaluate(() => localStorage.clear());
  await volver(); await page.waitForFunction(() => !window.__sigue); await page.waitForLoadState("load");
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("uni-tools-autoguardado-")))).toEqual([]);
});
