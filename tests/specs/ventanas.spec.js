/* Con una ventana abierta, los atajos no pueden tocar el diagrama de atrás, y Ctrl+C tiene que
   copiar el texto seleccionado en la ventana (antes lo bloqueaba el copiar/pegar de elementos). */
const { test, expect } = require("@playwright/test");
const { ARMADAS, DIAGRAMAS, abrir } = require("./ayudas");

const CASOS = [
  ["diagrama-bloque.html", "nodes", "ov-help", "#ov-help .modal"],
  ["simulador-logico.html", "nodes", "ov-truth", "#tt-body"],
  ["diagrama-señales.html", "nodos", "ov-mason", "#mason-body"],
  ["uml-casos-de-uso.html", "nodes", "ov-revision", "#ov-revision .modal"],
  ["uml-clases.html", "nodes", "ov-revision", "#ov-revision .modal"],
  ["uml-secuencia.html", "nodes", "ov-revision", "#ov-revision .modal"],
];

for (const [archivo, clave, ventana, contenido] of CASOS) {
  test.describe(archivo, () => {
    test.beforeEach(async ({ page }, info) => {
      info.errores = await abrir(page, archivo);
      await page.evaluate(([k, v]) => {
        if (typeof cargarEjemplo === "function" && k === "nodes") cargarEjemplo("half");
        if (v === "ov-truth") mostrarTabla();
        else if (v === "ov-mason") mostrarMason();
        else if (v === "ov-revision") mostrarRevision();
        else document.getElementById(v).classList.add("show");
      }, [clave, ventana]);
      await expect(page.locator("#" + ventana)).toHaveClass(/show/);
    });
    test.afterEach(async ({}, info) => { expect(info.errores).toEqual([]); });

    test("Ctrl+C copia el texto seleccionado en la ventana", async ({ page }) => {
      await page.evaluate((sel) => {
        window.__copiado = null;
        document.addEventListener("copy", () => { window.__copiado = String(getSelection()); });
        const r = document.createRange(); r.selectNodeContents(document.querySelector(sel));
        getSelection().removeAllRanges(); getSelection().addRange(r);
      }, contenido);
      await page.keyboard.press("Control+c");
      const copiado = await page.evaluate(() => window.__copiado);
      expect(copiado).not.toBeNull();
      expect(copiado.length).toBeGreaterThan(0);
    });

    test("Supr, Ctrl+V, Ctrl+Z, Ctrl+A y las letras no tocan el diagrama de atrás", async ({ page }) => {
      const foto = () => page.evaluate((k) => JSON.stringify([S[k].map((n) => n.id), S.sel]), clave);
      // algo copiado y algo seleccionado, para que cada atajo tuviera de qué agarrarse
      await page.evaluate((k) => { portapapeles = { nodes: [], wires: [], edges: [], nodos: [], ramas: [] }; S.sel = [S[k][0].id]; }, clave);
      const antes = await foto();
      for (const tecla of ["Delete", "Backspace", "Control+v", "Control+z", "Control+a", "Control+d", "b", "s", "n", "1"])
        await page.keyboard.press(tecla);
      expect(await foto()).toBe(antes);
      await expect(page.locator("#" + ventana)).toHaveClass(/show/);
    });

    test("Esc cierra la ventana y después los atajos vuelven a andar", async ({ page }) => {
      await page.keyboard.press("Escape");
      await expect(page.locator("#" + ventana)).not.toHaveClass(/show/);
      await page.evaluate((k) => { S.sel = [S[k][0].id]; render(); }, clave);
      const n = await page.evaluate((k) => S[k].length, clave);
      await page.keyboard.press("Delete");
      expect(await page.evaluate((k) => S[k].length, clave)).toBe(n - 1);
    });
  });
}

/* SPEC-74: el foco entra en la ventana, no sale a lo de atrás y vuelve al cerrarla */
for (const archivo of ARMADAS) test(`${archivo}: la ayuda recibe el foco, Tab no sale de la ventana y Esc lo devuelve`, async ({ page }) => {
  await page.goto("/" + encodeURI(archivo)); await page.waitForLoadState("load");
  const errores = []; page.on("pageerror", (e) => errores.push(e.message));
  await page.evaluate(() => document.querySelectorAll(".group").forEach((g) => g.classList.remove("collapsed")));
  const boton = page.locator("#b-help, #b-ayuda");
  await boton.focus(); await page.keyboard.press("Enter");
  await expect(page.locator("#ov-help")).toHaveClass(/show/); await expect(page.locator("#ov-help .modal")).toBeFocused();
  await expect(page.locator("#ov-help .modal")).toHaveAttribute("role", "dialog");
  expect(await page.evaluate(() => { const m = document.querySelector("#ov-help .modal"); return document.getElementById(m.getAttribute("aria-labelledby")).textContent.trim().length > 0; })).toBe(true);
  // lo que se puede alcanzar está adentro (o es el navegador, que en la prueba se ve como body)
  for (const t of ["Tab", "Tab", "Tab", "Shift+Tab", "Shift+Tab", "Shift+Tab", "Shift+Tab"]) {
    await page.keyboard.press(t);
    expect(await page.evaluate(() => { const a = document.activeElement; return a === document.body || a === document.documentElement || !!a.closest("#ov-help"); }), t).toBe(true);
  }
  // el aviso queda afuera: se tiene que poder leer
  expect(await page.evaluate(() => !document.getElementById("toast").closest("[inert]"))).toBe(true);
  await page.keyboard.press("Escape"); await expect(page.locator("#ov-help")).not.toHaveClass(/show/);
  await expect(boton).toBeFocused();
  expect(await page.evaluate(() => [...document.querySelectorAll("[inert]")].filter((e) => !e.matches("#inspector.collapsed")).length)).toBe(0);
  // con el mouse, clic afuera cierra y todo vuelve a andar
  await boton.click(); await expect(page.locator("#ov-help .modal")).toBeFocused(); await page.mouse.click(5, 5);
  await expect(page.locator("#ov-help")).not.toHaveClass(/show/);
  expect(await page.evaluate(() => document.querySelectorAll("header[inert]").length)).toBe(0);
  expect(errores).toEqual([]);
});

for (const archivo of DIAGRAMAS) test(`${archivo}: en «Abrir», Esc cierra también con el cursor en el cuadro de texto`, async ({ page }) => {
  const errores = await abrir(page, archivo);
  await page.keyboard.press("Control+o"); await expect(page.locator("#ov-io")).toHaveClass(/show/);
  await page.click("#ov-io summary"); await page.click("#io-text"); await page.keyboard.type("{ algo a medias");
  await page.keyboard.press("Escape"); await expect(page.locator("#ov-io")).not.toHaveClass(/show/);
  // los atajos vuelven a ser del diagrama: el foco no quedó en un campo que ya no se ve
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  await page.keyboard.press("Control+a"); expect(await page.evaluate(() => S.sel.length === nodosDe().length && S.sel.length > 0)).toBe(true);
  expect(errores).toEqual([]);
});

test("Esc en la descripción de un caso no pierde lo que se estaba escribiendo", async ({ page }) => {
  const errores = await abrir(page, "uml-casos-de-uso.html");
  const id = await page.evaluate(() => { const n = S.nodes.find((x) => x.type === "caso"); describir(n.id); return n.id; });
  await expect(page.locator("#ov-mas")).toHaveClass(/show/);
  const campo = page.locator('#mas-cuerpo [data-d="pre"]'); await campo.click(); await campo.fill("El turno está abierto");
  await page.keyboard.press("Escape"); await expect(page.locator("#ov-mas")).not.toHaveClass(/show/);
  expect(await page.evaluate((i) => JSON.stringify(getNode(i)), id)).toContain("El turno está abierto");
  await page.keyboard.press("Control+z"); expect(await page.evaluate((i) => JSON.stringify(getNode(i)), id)).not.toContain("El turno está abierto");
  expect(errores).toEqual([]);
});
