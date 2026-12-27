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

    test("cada texto se exporta del tamaño con el que se ve en la hoja", async ({ page }) => {
      const r = await page.evaluate(() => {
        // en bloques, lo que el ejemplo no trae: etiquetas en las flechas y un sumador agrandado
        if (HERRAMIENTA.clave === "bloque") { S.edges.forEach((e, i) => { e.label = "flecha " + i; }); Object.assign(S.nodes.find((n) => n.type === "sum"), { w: 90, h: 90 }); }
        S.sel = []; S[HERRAMIENTA.selConexiones] = []; render();
        const enHoja = new Map(), tam = (w, t) => parseFloat(w.getComputedStyle(t).fontSize).toFixed(2);
        for (const t of document.querySelectorAll("#viewport > g:not(#gOverlay) text")) { const k = t.textContent; if (!enHoja.has(k)) enHoja.set(k, new Set()); enHoja.get(k).add(tam(window, t)); }
        // en un documento aparte: acá las hojas de estilo de la página no lo alcanzan
        const f = document.createElement("iframe"); document.body.appendChild(f);
        f.contentDocument.body.appendChild(f.contentDocument.adoptNode(new DOMParser().parseFromString(new XMLSerializer().serializeToString(buildExportSVG().svg), "image/svg+xml").documentElement));
        const textos = [...f.contentDocument.querySelectorAll("svg text")].filter((t) => t.textContent), distintos = textos.filter((t) => enHoja.has(t.textContent) && !enHoja.get(t.textContent).has(tam(f.contentWindow, t))).map((t) => `${t.textContent}: ${[...enHoja.get(t.textContent)]} en la hoja, ${tam(f.contentWindow, t)} exportado`);
        const comparados = textos.filter((t) => enHoja.has(t.textContent)).length; f.remove();
        return { distintos, comparados };
      });
      expect(r.distintos).toEqual([]); expect(r.comparados).toBeGreaterThan(4);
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
      for (const clave of ["bloque", "simulador", "senales", "lgr", "casos", "clases", "secuencia", "estados", "pantallas"].filter((c) => c !== propia)) {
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

    test("en el panel, cada color tiene su nombre al lado", async ({ page }) => {
      const r = await page.evaluate(() => {
        S.sel = []; S[HERRAMIENTA.selConexiones] = []; render();
        const filas = [...document.querySelectorAll("#insp .paleta")].map((p) => [p.previousElementSibling, p]).filter(([l]) => l && l.tagName === "LABEL").map(([l, p]) => [l.getBoundingClientRect(), p.getBoundingClientRect()]);
        return filas.every(([l, p]) => l.x === filas[0][0].x && p.x === filas[0][1].x && l.right <= p.x && l.top < p.bottom && l.bottom > p.top && p.height < 40);
      });
      expect(r).toBe(true);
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

    /* Lo que está en localStorage, sin la hora */
    const guardado = (page) => page.evaluate(() => { const g = JSON.parse(localStorage.getItem(CLAVE_AUTO) || "null"); return g && JSON.stringify(g.doc); });

    test("una pestaña que no cambió nada no pisa lo que se hizo en otra, y avisa", async ({ page, context }) => {
      const otra = await context.newPage();
      const errores = await abrir(otra, archivo);
      await otra.evaluate(() => { nodosDe()[0].x += 40; commit(); render(); guardarAhora(); });
      const hecho = await guardado(otra);
      await expect(page.locator("#toast")).toContainText("otra pestaña");
      await otra.close();
      await page.reload();                                   // recargar la de antes: ni al salir ni al volver se pierde
      await page.waitForFunction(() => autoActivo);
      expect(await guardado(page)).toBe(hecho);
      const sinGiros = (t) => t.replace(/,"rot":0/g, "");     // el simulador completa los giros de 0° al abrir
      expect(sinGiros(await page.evaluate(() => JSON.stringify(docDatos())))).toBe(sinGiros(hecho));
      expect(errores).toEqual([]);
    });

    test("entrar y salir no guarda nada; cambiar algo, sí", async ({ page }) => {
      await page.evaluate(() => guardarAhora());
      expect(await guardado(page)).toBeNull();
      await page.evaluate(() => { nodosDe()[0].x += 20; commit(); guardarAhora(); });
      expect(await guardado(page)).toBe(await page.evaluate(() => JSON.stringify(docDatos())));
    });

    test("lo escrito en el panel entra al historial aunque se siga con un clic en la hoja", async ({ page }) => {
      // el primero que tenga algo para escribir (el inicial de una máquina de estados no tiene nombre)
      await page.evaluate(() => { for (const n of nodosDe()) { S.sel = [n.id]; render(); if (document.querySelector("#insp input[type=text], #insp textarea")) { n.x += 20; break; } } commit(); render(); });
      const antes = await page.evaluate(() => [JSON.stringify(docDatos()), undoStack.length]);
      const campo = page.locator("#insp input[type=text]:visible, #insp textarea:visible").first();
      await campo.click(); await page.keyboard.press("End"); await page.keyboard.type("Z");
      const p = await page.evaluate(() => { const r = svg.getBoundingClientRect(); for (let x = r.right - 30; x > r.left; x -= 40) for (let y = r.bottom - 30; y > r.top; y -= 40) if (["gridbg", "canvas"].includes(document.elementFromPoint(x, y).id)) return { x, y }; });
      await page.mouse.click(p.x, p.y);
      expect(await page.evaluate(() => undoStack.length)).toBe(antes[1] + 1);
      await page.keyboard.press("Control+z");
      expect(await page.evaluate(() => [JSON.stringify(docDatos()), undoStack.length])).toEqual(antes);
    });

    test("mover con las flechas y deshacer enseguida deshace sólo eso", async ({ page }) => {
      await page.evaluate(() => { S.sel = nodosDe().map((n) => n.id); nodosDe()[0].x += 20; commit(); render(); document.activeElement.blur(); });
      const antes = await page.evaluate(() => [JSON.stringify(docDatos()), undoStack.length]);
      await page.keyboard.press("ArrowRight"); await page.keyboard.press("ArrowRight");
      expect(await page.evaluate(() => JSON.stringify(docDatos()))).not.toBe(antes[0]);
      await page.keyboard.press("Control+z");
      expect(await page.evaluate(() => [JSON.stringify(docDatos()), undoStack.length])).toEqual(antes);
    });

    test("un archivo de una versión más nueva, o con cosas que no se conocen, avisa qué quedó afuera", async ({ page }) => {
      const abrirCon = (version, sobra) => page.evaluate(([version, sobra]) => {
        const d = JSON.parse(JSON.stringify(docDatos())); d.version = version;
        for (let i = 0; i < sobra; i++) d[HERRAMIENTA.nodos].push(null);
        abrirTexto(JSON.stringify(d), "x.json");
      }, [version, sobra]);
      await abrirCon(99, 0); await expect(page.locator("#toast")).toContainText("versión más nueva");
      await abrirCon(1, 2); await expect(page.locator("#toast")).toContainText("quedaron afuera 2 elementos");
      await abrirCon(1, 0); await expect(page.locator("#toast")).toHaveText(await page.evaluate(() => HERRAMIENTA.textos.cargado));
    });

    test("«Copiar» manda al portapapeles la misma imagen del PNG", async ({ page }) => {
      const r = await page.evaluate(async () => {
        const visto = [];                              // el portapapeles de verdad pide permiso y es de toda la máquina
        Object.defineProperty(navigator, "clipboard", { configurable: true, value: { write: async ([i]) => { visto.push(await i.getType("image/png")); } } });
        await $("#b-copiar").onclick();
        const img = await createImageBitmap(visto[0]), { W, H } = buildExportSVG();
        return { tipo: visto[0].type, escala: [img.width / W, img.height / H].map(Math.round), aviso: document.querySelector("#toast").textContent };
      });
      expect(r.tipo).toBe("image/png"); expect(r.escala[0]).toBeGreaterThanOrEqual(2); expect(r.escala[1]).toBe(r.escala[0]);
      expect(r.aviso).toContain("copiada");
      await page.evaluate(async () => { navigator.clipboard.write = () => Promise.reject(new Error("no")); await $("#b-copiar").onclick(); });
      await expect(page.locator("#toast")).toContainText("PNG");
    });

    test("al imprimir sale sólo el dibujo, entero y en una hoja", async ({ page }) => {
      // el navegador avisa antes de pasar a impresión: lo que va al papel se arma con la hoja a la vista
      const [W, H, w, h] = await page.evaluate(() => { const { W, H } = buildExportSVG(); dispatchEvent(new Event("beforeprint")); const s = document.querySelector("#papel svg"); return [W, H, +s.getAttribute("width"), +s.getAttribute("height")]; });
      expect([w, h]).toEqual([W, H]);
      await page.emulateMedia({ media: "print" });
      const r = await page.evaluate(([W, H]) => {
        const s = document.querySelector("#papel svg").getBoundingClientRect();
        return { visibles: [...document.body.children].filter((e) => getComputedStyle(e).display !== "none").map((e) => e.id), entra: s.left >= -1 && s.top >= -1 && s.right <= innerWidth + 1 && s.bottom <= innerHeight + 1,
          noCrece: s.width <= W + 1 && s.height <= H + 1, hoja: document.documentElement.scrollHeight <= innerHeight + 1 };
      }, [W, H]);
      expect(r).toEqual({ visibles: ["papel"], entra: true, noCrece: true, hoja: true });
      await page.emulateMedia({ media: "screen" });
      await page.evaluate(() => dispatchEvent(new Event("afterprint")));
      expect(await page.locator("#papel, #papel-orientacion").count()).toBe(0);
      await expect(page.locator("#canvas")).toBeVisible();
    });

    test("un PNG enorme se achica en vez de fallar callado", async ({ page }) => {
      const r = await page.evaluate(async () => {
        const s = document.createElementNS(NS, "svg"); s.setAttribute("width", 9000); s.setAttribute("height", 7000);
        const { blob, escala } = await armarPNG(s, 9000, 7000, "#fff");
        return { hay: blob.size > 0, escala, chico: escalaPNG(800, 600) };
      });
      expect(r.hay).toBe(true); expect(r.escala).toBeLessThan(1.5); expect(r.chico).toBe(3);
    });

    test("nada de lo exportado depende de paint-order, que LibreOffice no conoce", async ({ page }) => {
      expect(await page.evaluate(() => new XMLSerializer().serializeToString(buildExportSVG().svg).includes("paint-order"))).toBe(false);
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
