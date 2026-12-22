/* El contrato de cualquier herramienta con hoja: lo que un usuario da por hecho en todas. Recorre las
   páginas que arma src/construir.js, así que una nueva queda obligada a cumplirlo sin tocar este
   archivo. No mira cómo está hecho cada dibujo, sólo lo que no se puede perder. */
const { test, expect } = require("@playwright/test");
const { DIAGRAMAS, abrir } = require("./ayudas");

const CLAVES = { "diagrama-bloque.html": "bloque", "simulador-logico.html": "simulador", "diagrama-señales.html": "senales" };

for (const archivo of DIAGRAMAS) {
  test.describe(archivo, () => {
    test.beforeEach(async ({ page }, info) => { info.errores = await abrir(page, archivo); });
    test.afterEach(async ({}, info) => { expect(info.errores).toEqual([]); });

    /* El documento sin lo que cambia porque sí al abrirlo como archivo (el nombre es el del archivo) */
    const doc = (page) => page.evaluate(() => { const d = JSON.parse(JSON.stringify(docDatos())); delete d.nombre; return d; });

    test("lo guardado en JSON y lo exportado en SVG se vuelven a abrir idénticos", async ({ page }) => {
      // la primera vuelta completa los campos que los ejemplos no escriben; desde ahí no puede cambiar nada
      await page.evaluate(() => abrirTexto(JSON.stringify(docDatos()), "x.json"));
      const antes = await doc(page);
      expect(antes[await page.evaluate(() => HERRAMIENTA.nodos)].length).toBeGreaterThan(2);
      const dibujo = () => page.evaluate(() => new XMLSerializer().serializeToString(buildExportSVG().svg).replace(/<metadata[\s\S]*?<\/metadata>/, ""));
      const svg = await dibujo(), completo = await page.evaluate(() => new XMLSerializer().serializeToString(buildExportSVG().svg));
      const json = await page.evaluate(() => JSON.stringify(docDatos()));
      for (const texto of [json, completo]) {
        await page.evaluate((t) => { nodosDe().length = 0; conexionesDe().length = 0; S.sel = []; commit(); render(); abrirTexto(t, "x.json"); }, texto);
        expect(await doc(page)).toEqual(antes);
        expect(await dibujo()).toBe(svg);
      }
    });

    test("el SVG exportado se sostiene solo: sin estilos, sin nada de afuera y sin marcas de la pantalla", async ({ page }) => {
      const r = await page.evaluate(() => {
        S.sel = nodosDe().map((n) => n.id); render();
        const t = new XMLSerializer().serializeToString(buildExportSVG().svg).replace(/<metadata[\s\S]*?<\/metadata>/, "");
        const d = new DOMParser().parseFromString(t, "image/svg+xml");
        return { mal: !!d.querySelector("parsererror"), afuera: /(href|src)="(https?:|\/\/)|url\(["']?http|<script|@import/i.test(t), variables: /var\(--/.test(t),
          sueltos: ["sel-box", "m-handle", "band", "ghostline"].filter((c) => t.includes('"' + c)), nada: d.querySelectorAll("text, path, rect, ellipse, circle").length, malos: /NaN|undefined|Infinity/.test(t) };
      });
      expect(r).toMatchObject({ mal: false, afuera: false, variables: false, sueltos: [], malos: false });
      expect(r.nada).toBeGreaterThan(5);
    });

    test("deshacer todo vuelve al principio y rehacer todo vuelve al final", async ({ page }) => {
      const r = await page.evaluate(() => {
        const fotos = [JSON.stringify(docDatos())], paso = (f) => { f(); commit(); render(); fotos.push(JSON.stringify(docDatos())); };
        paso(() => { S.sel = [nodosDe()[1].id]; duplicar(); });
        paso(() => { nodosDe()[0].x += 30; });
        paso(() => { S.sel = [nodosDe()[0].id]; borrar(); });
        paso(() => { S.sel = nodosDe().map((n) => n.id); borrar(); });
        const n = fotos.length, igual = [];
        while (undoStack.length) undo();
        igual.push(JSON.stringify(docDatos()) === fotos[0]);
        while (redoStack.length) redo();
        igual.push(JSON.stringify(docDatos()) === fotos[n - 1]);
        return { igual, vacia: nodosDe().length + conexionesDe().length };
      });
      expect(r).toEqual({ igual: [true, true], vacia: 0 });
    });

    test("borrar un elemento se lleva sus conexiones y no deja ninguna colgada", async ({ page }) => {
      const r = await page.evaluate(() => {
        const colgadas = () => { const ids = new Set(nodosDe().map((n) => n.id)); return conexionesDe().filter((c) => !HERRAMIENTA.extremos(c).every((i) => ids.has(i))).length; };
        const out = [];
        while (nodosDe().length) { S.sel = [nodosDe()[0].id]; S[HERRAMIENTA.selConexiones] = []; borrar(); commit(); render(); out.push(colgadas()); }
        return { max: Math.max(...out), quedan: conexionesDe().length };
      });
      expect(r).toEqual({ max: 0, quedan: 0 });
    });

    test("duplicar todo no repite ids y cada conexión nueva une elementos nuevos", async ({ page }) => {
      const r = await page.evaluate(() => {
        const antes = new Set(nodosDe().concat(conexionesDe()).map((o) => o.id)), n = nodosDe().length, c = conexionesDe().length;
        S.sel = nodosDe().map((x) => x.id); duplicar();
        const todos = nodosDe().concat(conexionesDe()).map((o) => o.id), nuevas = conexionesDe().filter((x) => !antes.has(x.id));
        return { repetidos: todos.length - new Set(todos).size, doble: [nodosDe().length === n * 2, conexionesDe().length === c * 2], viejos: nuevas.filter((x) => HERRAMIENTA.extremos(x).some((i) => antes.has(i))).length };
      });
      expect(r).toEqual({ repetidos: 0, doble: [true, true], viejos: 0 });
    });

    test("un documento de otra herramienta se rechaza sin tocar el que está abierto", async ({ page }) => {
      const antes = await page.evaluate(() => [JSON.stringify(docDatos()), undoStack.length]);
      const [propia, noEs] = await page.evaluate(() => [HERRAMIENTA.clave, HERRAMIENTA.textos.noEsDoc]);
      for (const clave of ["bloque", "simulador", "senales", "lgr", "casos", "clases", "secuencia"].filter((c) => c !== propia)) {
        await page.evaluate(([c, d]) => abrirTexto(JSON.stringify(Object.assign(JSON.parse(d), { herramienta: c })), "x"), [clave, antes[0]]);
        await expect(page.locator("#toast")).toContainText(noEs);
        expect(await page.evaluate(() => [JSON.stringify(docDatos()), undoStack.length])).toEqual(antes);
      }
      if (CLAVES[archivo]) expect(propia).toBe(CLAVES[archivo]);          // la clave del autoguardado no puede cambiar: se perdería lo guardado
    });

    test("Esc en la mitad de un arrastre deja todo como estaba", async ({ page }) => {
      const p = await page.evaluate(() => {
        const g = [...document.querySelectorAll("#viewport [data-id]")].flatMap((e) => [e.querySelector("text"), e]).filter(Boolean).map((e) => e.getBoundingClientRect()).find((b) => b.width && document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.closest("[data-id]"));
        return { x: g.x + g.width / 2, y: g.y + g.height / 2 };
      });
      const antes = await page.evaluate(() => [JSON.stringify(docDatos()), undoStack.length]);
      await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x + 90, p.y + 60, { steps: 5 });
      expect(await page.evaluate(() => JSON.stringify(docDatos()))).not.toBe(antes[0]);
      await page.keyboard.press("Escape");
      expect(await page.evaluate(() => [JSON.stringify(docDatos()), undoStack.length])).toEqual(antes);
      await page.mouse.up();
      expect(await page.evaluate(() => [JSON.stringify(docDatos()), undoStack.length, drag])).toEqual([...antes, null]);
    });

    test("nada de lo que se escribe se ejecuta ni rompe la página", async ({ page }) => {
      const malo = `"><img src=x onerror="window.__mal=1"><script>window.__mal=1</script>&amp;'`;
      const r = await page.evaluate((m) => {
        window.__mal = 0;
        for (const n of nodosDe()) n[HERRAMIENTA.etiqueta] = m;
        S.nombre = m; commit(); render();
        for (const n of nodosDe()) { S.sel = [n.id]; S[HERRAMIENTA.selConexiones] = []; render(); }
        for (const c of conexionesDe()) { S.sel = []; S[HERRAMIENTA.selConexiones] = [c.id]; render(); }
        const t = new XMLSerializer().serializeToString(buildExportSVG().svg);
        return { mal: window.__mal, img: document.querySelectorAll("#insp img, #viewport img").length, svg: !!new DOMParser().parseFromString(t, "image/svg+xml").querySelector("parsererror, img, script") };
      }, malo);
      expect(r).toEqual({ mal: 0, img: 0, svg: false });
    });

    /* Un «mono» con semilla fija: gestos, teclas y controles del panel al azar. No busca un resultado:
       busca errores, coordenadas NaN, arrastres colgados y documentos que no sobreviven guardar y abrir. */
    test("usarla al azar no la rompe", async ({ page }) => {
      test.setTimeout(60000);
      let s = 20261222; const az = (n) => (s = (s * 1103515245 + 12345) % 2147483648) % n;
      const teclas = "Delete Escape Control+z Control+y Control+c Control+v Control+x Control+d Control+a ArrowUp ArrowRight Enter 1 2 3 4 5 a c e f i l m n r s t v x".split(" ");
      const hecho = [];
      for (let i = 1; i <= 60; i++) {
        const k = az(10), x = 260 + az(700), y = 90 + az(620);
        if (k < 4) {
          hecho.push(`arrastrar ${x},${y}`);
          await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + az(400) - 200, y + az(300) - 150, { steps: 2 });
          if (!az(5)) await page.keyboard.press("Escape");
          await page.mouse.up();
        } else if (k < 7) { const t = teclas[az(teclas.length)]; hecho.push(t); await page.keyboard.press(t); }
        else if (k === 7) { hecho.push(`doble ${x},${y}`); await page.mouse.dblclick(x, y); await page.keyboard.press("Escape"); }
        else hecho.push("panel " + await page.evaluate(([a, b]) => {
          const l = [...document.querySelectorAll("#insp button, #insp select, #insp input[type=text], #insp input[type=number], #insp textarea, #palette button")].filter((e) => e.offsetParent && !e.disabled), e = l[a % (l.length || 1)];
          if (!e) return "";
          if (e.tagName === "BUTTON") e.click();
          else {
            if (e.tagName === "SELECT") e.selectedIndex = b % e.options.length; else e.value = ["", "x", "-1", "99999", "<b>&\""][b % 5];
            for (const t of ["input", "change"]) e.dispatchEvent(new Event(t, { bubbles: true }));
          }
          return e.id || e.dataset.add || e.textContent.slice(0, 20);
        }, [az(1000), az(1000)]));
        if (i % 10) continue;
        const mal = await page.evaluate(() => {
          if (drag) return "arrastre colgado: " + drag.kind;
          const roto = [...svg.querySelectorAll("*")].find((e) => [...e.attributes].some((a) => /NaN|undefined|Infinity/.test(a.value)));
          if (roto) return roto.outerHTML.slice(0, 200);
          // con las claves en orden y sin los giros de 0°, que el simulador completa al abrir
          const orden = (v) => Array.isArray(v) ? v.map(orden) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().filter((c) => !(c === "rot" && v[c] === 0)).map((c) => [c, orden(v[c])])) : v;
          const doc = () => JSON.stringify(orden(JSON.parse(JSON.stringify(docDatos())))), antes = doc(), copia = JSON.stringify(docDatos());
          buildExportSVG(); cargarDoc(JSON.parse(copia), S.nombre); render();
          const luego = doc(); let i = 0; while (i < antes.length && antes[i] === luego[i]) i++;
          return luego === antes ? "" : "guardar y abrir cambia el documento: " + antes.slice(Math.max(0, i - 120), i + 60) + " → " + luego.slice(Math.max(0, i - 20), i + 60);
        });
        expect(mal, hecho.slice(-10).join(" > ")).toBe("");
      }
    });
  });
}
