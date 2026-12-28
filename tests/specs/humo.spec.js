/* Pruebas de humo: cada página abre sin errores y no pide nada fuera del repo. */
const { test, expect } = require("@playwright/test");
const { ARMADAS } = require("./ayudas");

const PAGINAS = ["index.html", ...ARMADAS];
/* goto() ya esperó a que cargue todo; esto le da tiempo a lo que se pida después. No se usa «networkidle»:
   en Firefox a veces no llega nunca, aunque todos los pedidos hayan vuelto (el logo se pide dos veces y
   la segunda sale de la caché) */
const QUIETA = 600;

for (const archivo of PAGINAS) {
  test(`${archivo} abre sin errores ni pedidos externos`, async ({ page }) => {
    const errores = [], externos = [];
    page.on("pageerror", (e) => errores.push(e.message));
    page.on("console", (m) => { if (["error", "warning"].includes(m.type())) errores.push(m.text()); });
    page.on("requestfailed", (r) => errores.push("falló: " + r.url()));
    page.on("request", (r) => { if (!r.url().startsWith("http://localhost")) externos.push(r.url()); });
    await page.goto("/" + encodeURI(archivo));
    await page.waitForTimeout(QUIETA);
    expect(errores).toEqual([]);
    expect(externos, "la regla es: nada de CDN ni recursos externos").toEqual([]);
    expect(await page.title()).not.toBe("");
  });
}

test("la portada enlaza a todas las herramientas y los enlaces andan", async ({ page, request }) => {
  await page.goto("/index.html");
  const hrefs = await page.$$eval("a.boton", (as) => as.map((a) => a.getAttribute("href")));
  expect(hrefs.sort()).toEqual([...ARMADAS].sort());
  for (const h of hrefs) {
    const r = await request.get("/" + encodeURI(h));
    expect(r.ok(), h).toBeTruthy();
  }
});

/* SPEC-48: cada página tiene la política de seguridad del contenido y nada de lo que hace la
   herramienta la viola (abrir, dibujar, exportar PNG); con doble clic (file://) el logo se ve. */
for (const archivo of PAGINAS) {
  test(`${archivo}: tiene la CSP y usarla no la viola`, async ({ page }) => {
    await page.addInitScript(() => {
      window.__violaciones = [];
      document.addEventListener("securitypolicyviolation", (e) => window.__violaciones.push(e.violatedDirective + " " + e.blockedURI));
    });
    await page.goto("/" + encodeURI(archivo));
    await page.waitForTimeout(QUIETA);
    expect(await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content")).toContain("connect-src 'none'");
    // exportar PNG pasa por una imagen data: y un canvas: tiene que poder
    // (en los diagramas el botón está en un menú plegado: se lo aprieta desde la página)
    if (archivo !== "index.html") {
      const [descarga] = await Promise.all([page.waitForEvent("download"),
        page.evaluate(() => (document.getElementById("e-png") || document.getElementById("b-png")).click())]);
      expect(descarga.suggestedFilename()).toMatch(/\.png$/);
    }
    // SPEC-75: sólo corre el script de la página: ni un manejador metido en el HTML ni otro <script>
    const ajeno = await page.evaluate(async () => {
      const antes = window.__violaciones.length, d = document.body.appendChild(document.createElement("div"));
      d.innerHTML = '<img src="data:," onerror="window.__ajeno = 1"><button onclick="window.__ajeno = 2"></button>'; d.querySelector("button").click();
      const s = document.createElement("script"); s.textContent = "window.__ajeno = 3"; d.appendChild(s);
      await new Promise((r) => setTimeout(r, 150)); d.remove();
      const suyas = window.__violaciones.splice(antes);
      return { corrio: window.__ajeno || 0, frenadas: suyas.length > 0 && suyas.every((x) => x.startsWith("script-src")) };
    });
    expect(ajeno).toEqual({ corrio: 0, frenadas: true });
    // una imagen de afuera queda bloqueada (y eso sí es una violación, la única esperada)
    await page.evaluate(() => { const i = new Image(); i.src = "https://ejemplo.invalid/x.png"; });
    await page.waitForTimeout(200);
    const v = await page.evaluate(() => window.__violaciones);
    expect(v.filter((x) => !x.includes("ejemplo.invalid"))).toEqual([]);
    expect(v.some((x) => x.includes("ejemplo.invalid"))).toBe(true);
  });
}

/* Con todos los grupos abiertos y en un celular, la barra baja de renglón y no se sale de la pantalla */
for (const archivo of ARMADAS) test(`${archivo}: la barra entra en una pantalla angosta`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/" + encodeURI(archivo));
  const r = await page.evaluate(() => {
    document.querySelectorAll(".group.collapsed").forEach((g) => g.classList.remove("collapsed"));
    return [...document.querySelectorAll("header .btn, header select")].filter((b) => b.offsetWidth && b.getBoundingClientRect().right > innerWidth + 1).map((b) => b.id || b.textContent);
  });
  expect(r).toEqual([]);
});

test("con doble clic (file://) la CSP deja ver el logo de la portada", async ({ page }) => {
  const ruta = require("path").resolve(__dirname, "..", "..", "index.html");
  await page.goto("file://" + ruta);
  await expect.poll(() => page.evaluate(() => document.querySelector("img").naturalWidth)).toBeGreaterThan(0);
});

test("los botones Cerrar de las ventanas andan sin onclick escrito en el HTML", async ({ page }) => {
  for (const archivo of ARMADAS) {
    await page.goto("/" + encodeURI(archivo));
    expect(await page.locator("[onclick]").count()).toBe(0);
    await page.evaluate(() => document.getElementById("ov-help").classList.add("show"));
    await page.click('#ov-help [data-cerrar="ov-help"]');
    await expect(page.locator("#ov-help")).not.toHaveClass(/show/);
  }
});
