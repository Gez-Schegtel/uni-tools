/* Usar las herramientas con el teclado y con un lector de pantalla (SPEC-72). */
const { test, expect } = require("@playwright/test");
const { DIAGRAMAS, ARMADAS, abrir } = require("./ayudas");

for (const archivo of DIAGRAMAS) {
  test(`${archivo}: Ctrl+S guarda, Ctrl+O abre y Tab llega a la barra`, async ({ page }) => {
    const errores = await abrir(page, archivo);
    const grupo = page.locator(".glab", { hasText: "Archivo" });
    await expect(grupo).toHaveAttribute("aria-expanded", "false");
    await grupo.click(); await expect(grupo).toHaveAttribute("aria-expanded", "true");
    // también con el foco en un campo, y sin abrir la ventana del navegador
    await page.focus("#b-nombre");
    const [d] = await Promise.all([page.waitForEvent("download", { timeout: 8000 }), page.keyboard.press("Control+s")]);
    expect(d.suggestedFilename()).toMatch(/\.json$/);
    await page.keyboard.press("Control+o"); await expect(page.locator("#ov-io")).toHaveClass(/show/);
    await page.keyboard.press("Escape"); await expect(page.locator("#ov-io")).not.toHaveClass(/show/);

    // el nombre de un grupo es un botón: Tab llega y la barra espaciadora lo aprieta
    await page.keyboard.press("Tab"); await grupo.focus(); await page.keyboard.press("Space");
    await expect(grupo).toHaveAttribute("aria-expanded", "false"); await expect(page.locator("#b-save")).toBeHidden();
    await page.keyboard.press("Enter"); await expect(page.locator("#b-save")).toBeVisible();

    // con el mouse, la barra sigue moviendo la hoja y no aprieta el último botón
    await grupo.click(); await expect(page.locator("#b-save")).toBeHidden();
    await page.keyboard.down("Space"); expect(await page.evaluate(() => spaceDown)).toBe(true);
    await page.evaluate(() => window.dispatchEvent(new Event("blur"))); expect(await page.evaluate(() => spaceDown)).toBe(false);
    await page.keyboard.up("Space"); await expect(page.locator("#b-save")).toBeHidden();
    expect(errores).toEqual([]);
  });

  test(`${archivo}: con el panel plegado, Tab no entra; lo exportado lleva su nombre`, async ({ page }) => {
    const errores = await abrir(page, archivo);
    const enPanel = () => page.evaluate(() => { const c = document.querySelector("#inspector select, #inspector input, #inspector button"); c.focus(); const r = document.activeElement === c; if (r) c.blur(); return r; });
    expect(await enPanel()).toBe(true);
    await page.click("#b-toggle-panel"); expect(await enPanel()).toBe(false);
    await page.click("#b-toggle-panel"); expect(await enPanel()).toBe(true);
    expect(await page.evaluate(() => { S.nombre = "Mi <caso>"; return buildExportSVG().svg.firstElementChild.outerHTML; })).toBe("<title>Mi -caso-</title>");
    expect(errores).toEqual([]);
  });
}

for (const archivo of ARMADAS) test(`${archivo}: cada control tiene un nombre y los avisos se anuncian`, async ({ page }) => {
  await page.goto("/" + encodeURI(archivo)); await page.waitForLoadState("load");
  const sin = await page.evaluate(() => {
    document.querySelectorAll(".group").forEach((g) => g.classList.remove("collapsed"));
    const nombre = (e) => (e.getAttribute("aria-label") || e.title || e.placeholder || (e.labels && [...e.labels].map((l) => l.textContent).join(" ")) || (/^(BUTTON|A)$/.test(e.tagName) ? e.textContent || (e.querySelector("img") || {}).alt : "") || "").trim();
    return [...document.querySelectorAll("button, a[href], select, textarea, input:not([type=hidden]):not([hidden]), [role=switch], [role=button]")]
      .filter((e) => e.getClientRects().length && !nombre(e)).map((e) => e.outerHTML.slice(0, 120));
  });
  expect(sin).toEqual([]);
  await expect(page.locator("#toast")).toHaveAttribute("role", "status");
});

test("doble clic en una nota con el panel plegado lo abre para escribir", async ({ page }) => {
  const errores = await abrir(page, "uml-clases.html");
  await page.evaluate(() => { nodosDe().length = 0; conexionesDe().length = 0; S.nodes.push(nuevoNodo("nota", 0, 0, { label: "Hola" })); commit(); render(); fit(); });
  await page.click("#b-toggle-panel"); await page.waitForTimeout(300);
  await page.locator("[data-id]").first().dblclick();
  await expect(page.locator("#f-label")).toBeFocused(); await page.keyboard.type("Otra cosa"); await page.waitForTimeout(300);
  await expect(page.locator("#f-label")).toBeFocused(); expect(await page.evaluate(() => S.nodes[0].label)).toBe("Otra cosa");
  expect(errores).toEqual([]);
});

test("Ctrl+S a mitad de un texto lo guarda entero y deja seguir escribiendo", async ({ page }) => {
  const errores = await abrir(page, "uml-clases.html");
  const guardado = async () => { const [d] = await Promise.all([page.waitForEvent("download", { timeout: 8000 }), page.keyboard.press("Control+s")]); return JSON.parse(require("fs").readFileSync(await d.path(), "utf8")); };
  await page.evaluate(() => { S.sel = [S.nodes[0].id]; S.selEdges = []; render(); });
  await page.fill("#f-label", "Pers"); expect((await guardado()).nodes[0].label).toBe("Pers");
  await page.keyboard.type("ona"); await expect(page.locator("#f-label")).toHaveValue("Persona");
  // y en el editor que se abre sobre la hoja
  await page.evaluate(() => { document.activeElement.blur(); editarEnLaHoja(0, 0, "", 150, (v) => S.nodes[0].label = v); });
  await page.keyboard.type("Alumno"); expect((await guardado()).nodes[0].label).toBe("Alumno");
  expect(errores).toEqual([]);
});
