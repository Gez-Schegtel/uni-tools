/* Utilidades compartidas por los specs. */
const { expect } = require("@playwright/test");

/* Todas las páginas que arma src/construir.js. Una herramienta nueva entra sola en las pruebas que
   valen para todas (humo, CSP, modo oscuro, armado): no hay que acordarse de agregarla. */
const ARMADAS = Object.keys(require("../../src/construir.js").PAGINAS);
/* Las que no son un diagrama sobre una hoja (sin S.sel, historial ni autoguardado común) */
const SIN_HOJA = ["simulador-lgr.html", "respuesta-frecuencia.html"];
const DIAGRAMAS = ARMADAS.filter((p) => !SIN_HOJA.includes(p));

/* Abre una herramienta y junta todo error de página/consola. Los errores se
   devuelven en `errores`: cada test decide si exige que esté vacío. */
async function abrir(page, archivo) {
  const errores = [];
  page.on("pageerror", (e) => errores.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errores.push("console: " + m.text()); });
  await page.goto("/" + encodeURI(archivo));
  await page.waitForFunction(() => typeof S !== "undefined" && typeof render === "function");
  return errores;
}

/* Coordenadas de pantalla de un punto del lienzo (x, y del modelo). */
const aPantalla = (page, x, y) => page.evaluate(([x, y]) => {
  const r = document.getElementById("canvas").getBoundingClientRect();
  return { x: r.left + S.pan.x + x * S.zoom, y: r.top + S.pan.y + y * S.zoom };
}, [x, y]);

async function arrastrar(page, desde, delta, pasos = 8) {
  await page.mouse.move(desde.x, desde.y);
  await page.mouse.down();
  await page.mouse.move(desde.x + delta[0], desde.y + delta[1], { steps: pasos });
  await page.mouse.up();
}

/* Intenta abrir un texto como si lo hubiera pegado el usuario; devuelve si algo se rompió. */
const abrirTexto = (page, txt) => page.evaluate((t) => {
  try { abrirTexto(t, "x"); render(); return null; } catch (e) { return String(e); }
}, txt);

module.exports = { ARMADAS, DIAGRAMAS, abrir, aPantalla, arrastrar, abrirTexto, expect };
