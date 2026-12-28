/* SPEC-75: lo que en el celular se hace con el dedo. Toques de verdad (page.touchscreen) y, para
   arrastrar, eventos del puntero con pointerType "touch". */
const { test, expect } = require("@playwright/test");
const { abrir, aPantalla, ARMADAS } = require("./ayudas");

const CON_VARIOS = ["uml-casos-de-uso.html", "uml-clases.html", "uml-secuencia.html", "uml-estados.html", "informes-y-pantallas.html"];
test.use({ hasTouch: true, viewport: { width: 800, height: 900 } });

const dedo = (page, desde, hasta) => page.evaluate(([a, b]) => {
  const ev = (tipo, p) => document.getElementById("canvas").dispatchEvent(new PointerEvent(tipo, { pointerId: 1, pointerType: "touch", isPrimary: true,
    clientX: p.x, clientY: p.y, button: 0, buttons: tipo === "pointerup" ? 0 : 1, bubbles: true, cancelable: true }));
  // el toque empieza sobre lo que haya ahí
  const t = document.elementFromPoint(a.x, a.y);
  t.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1, pointerType: "touch", isPrimary: true, clientX: a.x, clientY: a.y, button: 0, buttons: 1, bubbles: true, cancelable: true }));
  for (let i = 1; i <= 5; i++) ev("pointermove", { x: a.x + (b.x - a.x) * i / 5, y: a.y + (b.y - a.y) * i / 5 });
  ev("pointerup", b);
}, [desde, hasta]);
const elegidos = (page) => page.evaluate(() => [...S.sel].sort());

for (const archivo of CON_VARIOS) {
  test.describe(archivo, () => {
    /* Dos notas (o, donde no hay, dos elementos cualesquiera) solas en la hoja */
    test.beforeEach(async ({ page }, info) => {
      info.errores = await abrir(page, archivo);
      await page.evaluate(() => {
        const tipo = UML.tipos.nota ? "nota" : Object.keys(UML.tipos).find((k) => !UML.tipos[k].recuadro);
        S.nodes = []; S.edges = []; S.sel = []; S.selEdges = [];
        S.nodes.push(nuevoNodo(tipo, 300, 200, { label: "uno" }), nuevoNodo(tipo, 300, 420, { label: "dos" }));
        S.pan = { x: 200, y: 60 }; S.zoom = 1; commit(); render();
      });
      info.p = await page.evaluate(() => S.nodes.map((n) => ({ x: n.x, y: n.y, id: n.id })));
      info.q = []; for (const n of info.p) info.q.push(await aPantalla(page, n.x, n.y));
    });
    test.afterEach(async ({}, info) => { expect(info.errores).toEqual([]); });

    test("sin elegir nada, tocar otro elemento suelta el primero; con «Elegir varios» se suman", async ({ page }, info) => {
      const [a, b] = info.q, ids = info.p.map((n) => n.id).sort();
      await page.touchscreen.tap(a.x, a.y); await page.touchscreen.tap(b.x, b.y);
      expect(await elegidos(page)).toEqual([info.p[1].id]);
      await page.evaluate(() => { S.sel = []; render(); });
      await page.tap("#palette [data-multi]");
      await expect(page.locator("#palette [data-multi]")).toHaveAttribute("aria-pressed", "true");
      await page.touchscreen.tap(a.x, a.y); await page.waitForTimeout(450); await page.touchscreen.tap(b.x, b.y);
      expect(await elegidos(page)).toEqual(ids);
      await page.waitForTimeout(450); await page.touchscreen.tap(a.x, a.y);                       // de nuevo: se saca
      expect(await elegidos(page)).toEqual([info.p[1].id]);
      await page.tap("#palette [data-multi]");                                                 // se sale, y queda lo elegido
      expect(await elegidos(page)).toEqual([info.p[1].id]);
      expect(await page.evaluate(() => herr)).toBe(null);
    });

    test("arrastrar uno de los elegidos los mueve a todos, en un solo paso de deshacer", async ({ page }, info) => {
      await page.evaluate(() => { setHerr({ multi: true }); S.sel = S.nodes.map((n) => n.id); render(); });
      const pasos = await page.evaluate(() => undoStack.length);
      await dedo(page, info.q[0], { x: info.q[0].x + 60, y: info.q[0].y + 40 });
      const d = await page.evaluate((p) => S.nodes.map((n, i) => [n.x - p[i].x, n.y - p[i].y]), info.p);
      expect(d[0][0]).toBeGreaterThan(30); expect(d[1][0]).toBe(d[0][0]);
      expect(await elegidos(page)).toHaveLength(2);
      expect(await page.evaluate(() => undoStack.length)).toBe(pasos + 1);
    });

    test("un dedo en el fondo encierra con «Elegir varios» y, sin eso, mueve la hoja", async ({ page }, info) => {
      const de = await aPantalla(page, 100, 60), a = await aPantalla(page, 520, 560), pan = () => page.evaluate(() => ({ ...S.pan }));
      const antes = await pan();
      await page.keyboard.press("x");
      await dedo(page, de, a);
      expect(await elegidos(page)).toHaveLength(2); expect(await pan()).toEqual(antes);
      await page.keyboard.press("Escape");
      expect(await elegidos(page)).toHaveLength(2);                                            // Esc sale del modo sin soltar
      await dedo(page, de, { x: de.x + 50, y: de.y + 30 });
      expect((await pan()).x - antes.x).toBeCloseTo(50, 0);
    });
  });
}

test("con «Elegir varios» también se suman relaciones y mensajes, y no se arrastran por error", async ({ page }) => {
  for (const f of ["uml-clases.html", "uml-secuencia.html"]) {
    await abrir(page, f);
    const r = await page.evaluate(() => {
      cargarEjemplo(); fit(); setHerr({ multi: true }); const antes = JSON.stringify(docDatos()), dos = S.edges.filter((e) => e.type !== "ancla").slice(0, 2).map((e) => e.id);
      for (const id of dos) for (const tipo of ["pointerdown", "pointerup"]) (document.querySelector(`[data-eid="${id}"] .u-hit`) || svg).dispatchEvent(new PointerEvent(tipo, { pointerId: 1, pointerType: "touch", button: 0, bubbles: true, clientX: 400, clientY: 400 }));
      return { bien: S.selEdges.join() === dos.join(), igual: JSON.stringify(docDatos()) === antes, tiradores: document.querySelectorAll("#gOverlay .tira-rel,#gOverlay .seg-handle-wrap").length };
    });
    expect(r, f).toEqual({ bien: true, igual: true, tiradores: 0 });
  }
});

for (const archivo of ["index.html", ...ARMADAS]) {
  test(`${archivo}: con el dedo, ningún control mide menos de 24 px`, async ({ page }) => {
    await page.goto("/" + encodeURI(archivo));
    await page.addStyleTag({ content: "*{transition:none!important}" });
    expect(await page.evaluate(() => matchMedia("(pointer:coarse)").matches)).toBe(true);
    const chicos = await page.evaluate(() => {
      const mal = new Set();
      const mirar = () => {
        for (const e of document.querySelectorAll("a[href],button,input,select,textarea,summary,[role=switch]")) {
          if (e.closest("svg#canvas") || !e.checkVisibility()) continue;
          const q = (e.matches("[type=checkbox],[type=radio]") && e.closest("label") || e).getBoundingClientRect();
          if (q.width && (q.width < 23.9 || q.height < 23.9)) mal.add(`${e.id || e.className || e.outerHTML.slice(0, 50)} ${q.width.toFixed(0)}×${q.height.toFixed(0)}`);
        }
      };
      document.querySelectorAll(".group,aside").forEach((g) => { g.classList.remove("collapsed"); g.inert = false; });
      mirar();
      if (typeof HERRAMIENTA !== "undefined" && HERRAMIENTA.nodos) {
        S.sel = [S[HERRAMIENTA.nodos][0].id]; render(); mirar();
        const c = S[HERRAMIENTA.conexiones][0]; if (c) { S.sel = []; S[HERRAMIENTA.selConexiones] = [c.id]; render(); mirar(); }
      }
      document.querySelectorAll(".overlay").forEach((o) => { o.classList.add("show"); mirar(); o.classList.remove("show"); });
      return [...mal];
    });
    expect(chicos).toEqual([]);
  });
}
