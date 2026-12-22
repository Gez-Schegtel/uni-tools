/* Respuesta en frecuencia: formulario, diagramas, márgenes, K, ejercicios y lo que se recuerda.
   Las cuentas se prueban sin navegador en tests/unidades/frecuencia.test.js. */
const { test, expect } = require("@playwright/test");

async function abrir(page) {
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
  await page.goto("/respuesta-frecuencia.html");
  return errores;
}
/* Cuántos píxeles de un color (aprox.) hay en un canvas */
const pixeles = (page, id, rgb) => page.evaluate(([id, [r, g, b]]) => {
  const c = document.getElementById(id), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
  let n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && Math.abs(d[i] - r) < 24 && Math.abs(d[i + 1] - g) < 24 && Math.abs(d[i + 2] - b) < 24) n++;
  return n;
}, [id, rgb]);

test("arranca con el ejemplo del apunte calculado y dibujado", async ({ page }) => {
  const errores = await abrir(page);
  await expect(page.locator("#tf-texto")).toHaveText("G(s) = s + 2,7s2");
  await expect(page.locator("#resultados")).toContainText("33,71°");
  await expect(page.locator("#resultados")).toContainText("estable");
  expect(await pixeles(page, "c-mag", [13, 91, 214])).toBeGreaterThan(300);
  expect(await pixeles(page, "c-fase", [13, 91, 214])).toBeGreaterThan(300);
  await page.click("#btn-k");
  await expect(page.locator("#resultado-k")).toContainText("0,674");         // ω²/√(ω² + 2,7²), con ω = 2,7·tan 28°
  await page.click('[data-vista="polar"]');
  await expect(page.locator("#c-mag")).toBeHidden();
  expect(await pixeles(page, "c-polar", [13, 91, 214])).toBeGreaterThan(100);
  expect(errores).toEqual([]);
});

test("con un polo en el origen, el polar muestra la zona del −1 y no una línea hasta el infinito", async ({ page }) => {
  await abrir(page);
  await page.fill("#num", "20 20"); await page.fill("#den", "1 7 20 50 0"); await page.click("#btn-calc");
  await page.click('[data-vista="polar"]');
  const g = await page.evaluate(() => estado.geomP);
  expect(g.k).toBeGreaterThan(40);                       // píxeles por unidad: el −1 se distingue del origen
});

test("ceros y polos complejos de a pares; un error se explica como texto, no como HTML", async ({ page }) => {
  await abrir(page);
  await page.selectOption("#modo", "cp");
  await page.fill("#ceros", ""); await page.fill("#polos", "-1 + 3j; -1 - 3j"); await page.press("#polos", "Enter");
  await expect(page.locator("#tf-texto")).toContainText("s2 + 2s + 10");
  await page.fill("#polos", "-1+3j"); await page.click("#btn-calc");
  await expect(page.locator("#err")).toContainText("pares conjugados");
  await page.fill("#polos", '<img src=x onerror="window.colado=1">'); await page.click("#btn-calc"); await page.click("#btn-k");
  await expect(page.locator("#err")).toContainText("<img");
  await expect(page.locator("#resultado-k")).toContainText("<img");
  expect(await page.locator("#err img, #resultado-k img").count()).toBe(0);
  await page.fill("#polos", "-1"); await page.fill("#mf-obj", '<b id="colado">'); await page.click("#btn-calc"); await page.click("#btn-k");
  expect(await page.locator("#colado").count()).toBe(0);
  await expect(page.locator("#err")).toBeHidden();        // al arreglarlo, el error se va
});

test("leer valores con el puntero, y en oscuro los gráficos cambian de color solos", async ({ page }) => {
  await abrir(page);
  await page.hover("#c-mag", { position: { x: 300, y: 100 } });
  await expect(page.locator("#lectura")).toContainText(/ω = .* rad\/s · \|G\| = .* dB · ∠G = .*°/);
  await page.mouse.move(5, 5);
  await expect(page.locator("#lectura")).toContainText("Pasá el mouse");
  await page.click("#b-tema");
  await expect.poll(() => pixeles(page, "c-mag", [110, 168, 255])).toBeGreaterThan(300);
});

test("ejercitar: verificar, ver la solución y llevarlo a la herramienta", async ({ page }) => {
  await abrir(page);
  await page.click('[data-tab="ejercitar"]');
  await page.selectOption("#ej-sel", "ej-pdf");
  await page.fill("#ej-wcg", "1,44"); await page.fill("#ej-K", "0.674"); await page.fill("#ej-wcf", "no hay"); await page.fill("#ej-mg", "3");
  await page.click("#ej-ver");
  await expect(page.locator("#ej-res")).toContainText("3 de 4 correctas");
  await expect(page.locator("#ej-r-mg")).toContainText("✗ ∞");
  await page.selectOption("#ej-sel", "22-3"); await page.click("#ej-ver");
  await expect(page.locator("#ej-r-K")).toContainText("sin solución");
  await page.selectOption("#ej-sel", "32-4"); await page.click("#ej-sol");
  await expect(page.locator("#ej-res")).toContainText("Lazo cerrado");
  await page.click("#ej-abrir");
  await expect(page.locator("#herramienta")).toBeVisible();
  await expect(page.locator("#ceros")).toHaveValue("0; 2");
});

test("todos los ejercicios se abren en la herramienta sin errores y dibujan algo", async ({ page }) => {
  const errores = await abrir(page);
  const r = await page.evaluate(() => EJERCICIOS.map((e) => {
    pasarAlFormulario(e); const ok = calcular(); activarVista("polar"); activarVista("bode");
    return [e.id, ok, estado.curvas.dB.every(isFinite), estado.curvas.fase.every(isFinite)];
  }));
  expect(r.filter((x) => x.slice(1).includes(false))).toEqual([]);
  expect(errores).toEqual([]);
});

test("se recuerda lo escrito, la portada avisa, y un recuerdo dañado no rompe nada", async ({ page }) => {
  await abrir(page);
  await page.click('[data-tab="aprender"]'); await page.click('[data-tab="herramienta"]');
  await page.fill("#num", "7"); await page.fill("#den", "1 3 2 0"); await page.click("#btn-calc"); await page.click('[data-vista="polar"]');
  await page.click("#b-inicio");
  await expect(page.locator('[data-auto="frecuencia"] .guardado')).toContainText("ejercicio guardado");
  await page.click('[data-auto="frecuencia"]');
  await expect(page.locator("#num")).toHaveValue("7");
  await expect(page.locator("#vista-polar")).toBeVisible();
  await expect(page.locator("#resultados")).toContainText("inestable");
  for (const malo of ["{", "null", '{"doc":[]}', '{"doc":{"herramienta":"frecuencia","modo":"x","num":{"a":1},"vista":9,"seccion":"<b>","ejercicio":[]}}']) {
    await page.goto("/index.html");
    await page.evaluate((m) => localStorage.setItem("uni-tools-autoguardado-frecuencia", m), malo);
    const errores = await abrir(page);
    await expect(page.locator("#resultados")).toContainText("Margen de fase");
    expect(errores).toEqual([]);
  }
});

test("en una pantalla angosta nada se sale para el costado", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 });
  await abrir(page);
  for (const t of ["herramienta", "aprender", "ejercitar"]) {
    await page.click(`[data-tab="${t}"]`);
    expect(await page.evaluate(() => { const m = document.querySelector("main"); return m.scrollWidth - m.clientWidth; }), t).toBeLessThanOrEqual(0);
  }
});
