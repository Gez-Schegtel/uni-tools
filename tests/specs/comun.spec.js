/* Lo que las tres herramientas comparten desde src/comun: tiene que comportarse igual en
   las tres. Cada prueba corre una vez por herramienta. */
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const { abrir } = require("./ayudas");

const HERRAMIENTAS = [
  { archivo: "diagrama-bloque.html", lista: "nodes", uniones: "edges", preparar: "loadExample()" },
  { archivo: "simulador-logico.html", lista: "nodes", uniones: "wires", preparar: "cargarEjemplo('half')" },
  { archivo: "diagrama-señales.html", lista: "nodos", uniones: "ramas", preparar: "cargarEjemplo('dos')" },
  { archivo: "uml-casos-de-uso.html", lista: "nodes", uniones: "edges", preparar: "cargarEjemplo()" },
  { archivo: "uml-clases.html", lista: "nodes", uniones: "edges", preparar: "cargarEjemplo()" },
  { archivo: "uml-secuencia.html", lista: "nodes", uniones: "edges", preparar: "cargarEjemplo()" },
];

/* Un punto del fondo de la hoja, lejos de todo lo dibujado */
const sobreFondo = (page) => page.evaluate(() => {
  const r = document.getElementById("canvas").getBoundingClientRect();
  return { x: r.left + r.width - 60, y: r.top + r.height - 60 };
});

for (const h of HERRAMIENTAS) {
  test.describe(h.archivo, () => {
    test.beforeEach(async ({ page }, info) => { info.errores = await abrir(page, h.archivo); await page.evaluate(h.preparar); });
    test.afterEach(async ({}, info) => { expect(info.errores).toEqual([]); });

    test("Ctrl+D sin nada seleccionado avisa y no toca el diagrama ni el historial", async ({ page }) => {
      const antes = await page.evaluate(([l, u]) => { S.sel = []; render(); return [JSON.stringify(docDatos()), undoStack.length, S[l].length, S[u].length]; }, [h.lista, h.uniones]);
      await page.keyboard.press("Control+d");
      await expect(page.locator("#toast")).toHaveText("Elegí algo para duplicar");
      const despues = await page.evaluate(([l, u]) => [JSON.stringify(docDatos()), undoStack.length, S[l].length, S[u].length], [h.lista, h.uniones]);
      expect(despues).toEqual(antes);
    });

    test("el aviso se queda el tiempo suficiente para leerlo y la cruz lo cierra", async ({ page }) => {
      const d = await page.evaluate(() => {
        let msGuardado = 0, fnGuardada = null;
        const orig = window.setTimeout;
        window.setTimeout = (fn, ms) => { fnGuardada = fn; msGuardado = ms; return 1; };
        try {
          S.sel = []; render();
          duplicar();
        } finally {
          window.setTimeout = orig;
        }
        const t = document.getElementById("toast");
        const visibleAntes = t.classList.contains("show");
        if (fnGuardada) fnGuardada();
        return { ms: msGuardado, visibleAntes, visibleDespues: t.classList.contains("show") };
      });
      expect(d.visibleAntes).toBe(true);
      expect(d.ms).toBeGreaterThanOrEqual(2600);        // el mensaje corto ya dura ~3 s (antes: 1900 ms)
      expect(d.visibleDespues).toBe(false);
      // la cruz: con el aviso a la vista se puede apretar y lo cierra; oculta, no se come clics
      const cruz = await page.evaluate(() => {
        const t = document.getElementById("toast");
        toast("Un aviso de prueba", 60000);
        const x = t.querySelector(".x");
        const visible = getComputedStyle(x).pointerEvents;
        x.click();
        return [visible, getComputedStyle(x).pointerEvents, t.classList.contains("show")];
      });
      expect(cruz).toEqual(["auto", "none", false]);
    });

    test("duplicar deja un solo paso en el historial: un Ctrl+Z lo deshace entero", async ({ page }) => {
      const [n0, deshacer0] = await page.evaluate((l) => { S.sel = [S[l][0].id, S[l][1].id]; render(); return [S[l].length, undoStack.length]; }, h.lista);
      await expect(page.locator("#n-dup")).toHaveCount(0);
      await page.keyboard.press("Control+d");
      expect(await page.evaluate(([l, d]) => [S[l].length, undoStack.length - d], [h.lista, deshacer0])).toEqual([n0 + 2, 1]);
      await page.keyboard.press("Control+z");
      expect(await page.evaluate((l) => S[l].length, h.lista)).toBe(n0);
    });

    test("? abre la ayuda y Esc la cierra", async ({ page }) => {
      await page.mouse.click(...Object.values(await sobreFondo(page)));
      await page.keyboard.press("Shift+?");
      await expect(page.locator("#ov-help")).toHaveClass(/show/);
      await page.keyboard.press("Escape");
      await expect(page.locator("#ov-help")).not.toHaveClass(/show/);
    });

    test("Shift + rueda mueve la hoja a lo ancho; Ctrl + rueda hace zoom sin correr el punto del puntero", async ({ page }) => {
      const p = await sobreFondo(page);
      await page.mouse.move(p.x, p.y);
      const antes = await page.evaluate(() => [S.pan.x, S.pan.y]);
      await page.keyboard.down("Shift"); await page.mouse.wheel(0, 100); await page.keyboard.up("Shift");
      await expect.poll(() => page.evaluate(() => S.pan.x)).toBeLessThan(antes[0]);
      expect(await page.evaluate(() => S.pan.y)).toBe(antes[1]);
      // el punto de la hoja que está debajo del puntero no se mueve al hacer zoom
      const enHoja = () => page.evaluate(([x, y]) => {
        const r = document.getElementById("canvas").getBoundingClientRect();
        return [(x - r.left - S.pan.x) / S.zoom, (y - r.top - S.pan.y) / S.zoom];
      }, [p.x, p.y]);
      const w0 = await enHoja(), z0 = await page.evaluate(() => S.zoom);
      await page.keyboard.down("Control"); await page.mouse.wheel(0, -200); await page.keyboard.up("Control");
      await expect.poll(() => page.evaluate(() => S.zoom)).toBeGreaterThan(z0);
      const w1 = await enHoja();
      expect(w1[0]).toBeCloseTo(w0[0], 6);
      expect(w1[1]).toBeCloseTo(w0[1], 6);
    });

    test("el nombre del archivo saca los caracteres que no admite ningún sistema operativo", async ({ page }) => {
      const nombres = await page.evaluate(() => [limpiarNombre('a\\b/c:d*e?f"g<h>i|j'), limpiarNombre("  hola   mundo  "), limpiarNombre(""), limpiarNombre("x".repeat(80)).length]);
      expect(nombres[0]).toBe("a-b-c-d-e-f-g-h-i-j");
      expect(nombres[1]).toBe("hola mundo");
      expect(nombres[2]).toBe(await page.evaluate(() => NOMBRE_DEF));
      expect(nombres[3]).toBe(60);
    });

    for (const ancho of [1400, 420]) test(`al encuadrar, la paleta flotante no tapa nada de lo dibujado (${ancho} px)`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 850 });
      // si la paleta ocupa buena parte de una pantalla angosta, se usa la hoja entera a propósito
      test.skip(ancho < 500 && await page.evaluate(() => document.getElementById("palette").offsetWidth > 90), "paleta ancha");
      const tapados = await page.evaluate((h) => {
        const ejemplos = h.archivo.startsWith("simulador") ? ["half", "full", "latch", "mux", "cont", "regd"]
          : h.archivo.startsWith("uml") ? [""] : h.archivo.startsWith("diagrama-se") ? ["simple", "dos", "disjuntos", "dostray"] : [null];
        const malos = [];
        for (const ej of ejemplos) {
          if (ej !== null) cargarEjemplo(ej); else loadExample();
          fit();
          const p = document.getElementById("palette").getBoundingClientRect();
          document.querySelectorAll("#viewport [data-id]").forEach((g) => {
            const b = g.getBoundingClientRect();
            if (b.left < p.right && b.right > p.left && b.top < p.bottom && b.bottom > p.top) malos.push((ej || "ejemplo") + ": " + g.dataset.id);
          });
        }
        return malos;
      }, h);
      expect(tapados).toEqual([]);
    });

    test("la ventana Abrir explica que el SVG exportado se puede volver a abrir", async ({ page }) => {
      await page.evaluate(() => document.getElementById("b-open").click());
      await expect(page.locator("#ov-io")).toHaveClass(/show/);
      await expect(page.locator("#ov-io .sub")).toContainText("así que se puede volver a abrir y editar");
      await page.locator("#io-cancel").click();
      await expect(page.locator("#ov-io")).not.toHaveClass(/show/);
    });

    test("el PNG se descarga y es un PNG del triple del recorte exportado", async ({ page }) => {
      const { W, H } = await page.evaluate(() => { const r = buildExportSVG(); return { W: r.W, H: r.H }; });
      const [descarga] = await Promise.all([
        page.waitForEvent("download"),
        page.evaluate(() => document.getElementById("b-png").click()),
      ]);
      expect(await descarga.failure()).toBeNull();
      expect(descarga.suggestedFilename()).toMatch(".png");
      const bytes = fs.readFileSync(await descarga.path());
      expect(bytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");   // firma del PNG
      const ancho = bytes.readUInt32BE(16), alto = bytes.readUInt32BE(20);
      expect(Math.abs(ancho - W * 3)).toBeLessThanOrEqual(1);                 // se dibuja al triple
      expect(ancho / alto).toBeCloseTo(W / H, 2);
    });

    test("el documento guardado lleva la versión del formato, también adentro del SVG", async ({ page }) => {
      const v = await page.evaluate(() => [docDatos().version, VERSION_DOC]);
      expect(Number.isInteger(v[0]) && v[0] >= 1).toBe(true);
      expect(v[0]).toBe(v[1]);
      const enSVG = await page.evaluate(() =>
        JSON.parse(buildExportSVG().svg.querySelector("metadata").textContent).version);
      expect(enSVG).toBe(v[0]);
    });

    if (!h.archivo.startsWith("diagrama-se")) {
      test("con hoja, la exportación es exactamente ese recorte", async ({ page }) => {
        const r = await page.evaluate(() => {
          const sin = buildExportSVG();
          ponerHoja("a4-h");
          const con = buildExportSVG();
          const hj = hojaActiva();
          return { sin: [sin.W, sin.H], con: [con.W, con.H],
                   viewBox: con.svg.getAttribute("viewBox"), caja: [hj.x, hj.y, hj.w, hj.h] };
        });
        expect(r.con).toEqual([1123, 794]);
        expect(r.viewBox).toBe(r.caja.join(" "));
        expect(r.sin[0]).not.toBe(r.con[0]);
      });
    }

    test("gestos táctiles: un dedo en el fondo mueve la hoja y dos dedos hacen zoom", async ({ page }) => {
      const puntero = (tipo, id, x, y) => page.evaluate(([tipo, id, x, y]) => {
        document.getElementById("canvas").dispatchEvent(new PointerEvent(tipo, {
          pointerId: id, pointerType: "touch", isPrimary: id === 1,
          clientX: x, clientY: y, bubbles: true, cancelable: true }));
      }, [tipo, id, x, y]);
      const p = await sobreFondo(page);
      // un dedo en el fondo: la hoja se corre con el dedo
      const pan0 = await page.evaluate(() => ({ x: S.pan.x, y: S.pan.y }));
      await puntero("pointerdown", 1, p.x, p.y);
      await puntero("pointermove", 1, p.x + 60, p.y + 30);
      await puntero("pointerup", 1, p.x + 60, p.y + 30);
      const pan1 = await page.evaluate(() => ({ x: S.pan.x, y: S.pan.y }));
      expect(pan1.x - pan0.x).toBeCloseTo(60, 0);
      expect(pan1.y - pan0.y).toBeCloseTo(30, 0);
      // dos dedos que se separan al doble: el zoom se duplica sobre el mismo punto de la hoja
      await page.evaluate(() => { S.zoom = 1; render(); });
      const enHoja = (x, y) => page.evaluate(([x, y]) => {
        const r = document.getElementById("canvas").getBoundingClientRect();
        return [(x - r.left - S.pan.x) / S.zoom, (y - r.top - S.pan.y) / S.zoom];
      }, [x, y]);
      const w0 = await enHoja(p.x, p.y);
      await puntero("pointerdown", 1, p.x - 50, p.y);
      await puntero("pointerdown", 2, p.x + 50, p.y);
      await puntero("pointermove", 1, p.x - 100, p.y);
      await puntero("pointermove", 2, p.x + 100, p.y);
      await puntero("pointerup", 1, p.x - 100, p.y);
      await puntero("pointerup", 2, p.x + 100, p.y);
      expect(await page.evaluate(() => S.zoom)).toBeCloseTo(2, 2);
      const w1 = await enHoja(p.x, p.y);
      expect(w1[0]).toBeCloseTo(w0[0], 3);
      expect(w1[1]).toBeCloseTo(w0[1], 3);
    });
  });
}

/* SPEC-74: lo que se exporta sin área fija incluye los textos, por largos que sean */
for (const [archivo, armar] of [
  ["diagrama-bloque.html", () => {
    S.nodes = [makeNode("block", 200, 200, { label: "G" }), makeNode("block", 500, 200, { label: "H" }), makeNode("node", 200, 400, { label: "\\theta_{salida del sistema completo}" })];
    S.edges = [{ id: "e1", from: { id: S.nodes[0].id, port: "l" }, to: { id: S.nodes[0].id, port: "b" }, variant: 0, label: "una etiqueta bastante larga en el borde del dibujo" }];
  }],
  ["simulador-logico.html", () => {
    S.nodes = [makeNode("in", 100, 100, { label: "Entrada_del_comparador_de_magnitud" }), makeNode("out", 300, 100, { label: "Salida_del_comparador_de_magnitud" }), makeNode("clk", 100, 240, { label: "Reloj" }), makeNode("label", 200, 330, { label: "Un texto suelto que también es bastante largo" })];
    S.wires = [{ id: "w1", from: { id: S.nodes[0].id, pin: "o0" }, to: { id: S.nodes[1].id, pin: 0 }, variant: 0 }];
  }],
]) test(`${archivo}: al exportar y al encuadrar, los textos largos entran enteros`, async ({ page }) => {
  const errores = await abrir(page, archivo);
  await page.evaluate(armar);
  const r = await page.evaluate(() => {
    S.sel = []; commit(); render(); fit();
    // en pantalla: F deja ver todos los textos
    const hoja = svg.getBoundingClientRect();
    const afueraDeLaVista = [...document.querySelectorAll("#gNodes text, #gEdges text, #gWires text")].filter((t) => { const c = t.getBoundingClientRect(); return c.left < hoja.left || c.right > hoja.right || c.top < hoja.top || c.bottom > hoja.bottom; }).map((t) => t.textContent);
    // en el archivo: se mide el SVG exportado, no la hoja
    const { svg: s, W, H } = buildExportSVG(), d = document.createElement("div"); d.style.cssText = "position:fixed;left:0;top:0"; d.appendChild(s); document.body.appendChild(d);
    const m = s.getBoundingClientRect();
    const textos = [...s.querySelectorAll("text")].map((t) => { const c = t.getBoundingClientRect(); return { t: t.textContent, falta: Math.max(m.left + 10 - c.left, c.right - (m.right - 10), m.top + 10 - c.top, c.bottom - (m.bottom - 10)) }; });
    d.remove();
    return { afueraDeLaVista, cortados: textos.filter((t) => t.falta > 0), n: textos.length, W, H };
  });
  expect(r.n).toBeGreaterThan(4); expect(r.afueraDeLaVista).toEqual([]); expect(r.cortados).toEqual([]);
  // elegir algo no cambia lo que se exporta
  expect(await page.evaluate(() => { S.sel = nodosDe().map((n) => n.id); render(); const { W, H } = buildExportSVG(); return [W, H]; })).toEqual([r.W, r.H]);
  expect(errores).toEqual([]);
});
