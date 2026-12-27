/* Las ventanas propias de cada diagrama UML: la descripción del caso de uso, las tarjetas CRC, el
   código de las clases y los patrones. Los cálculos se prueban en tests/unidades/. */
const { test, expect } = require("@playwright/test");
const { abrir } = require("./ayudas");
const CASOS = "uml-casos-de-uso.html", CLASES = "uml-clases.html";
test.afterEach(async ({}, info) => { if (info.errores) expect(info.errores).toEqual([]); });
const entrar = async (page, info, archivo, nodes, edges = []) => {
  info.errores = await abrir(page, archivo);
  await page.evaluate(([nodes, edges]) => { abrirTexto(JSON.stringify({ nodes, edges }), "x.json"); undoStack = []; }, [nodes, edges]);
};
const portapapeles = (page) => page.evaluate(() => { window.copiado = {}; Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
  write: async ([i]) => { for (const t of i.types) copiado[t] = await (await i.getType(t)).text(); }, writeText: async (t) => { copiado["text/plain"] = t; } } }); });
const CASO = [{ id: "a", type: "actor", x: 0, y: 0, label: "Socia" }, { id: "c", type: "caso", x: 300, y: 0, label: "Reservar" }, { id: "d", type: "caso", x: 300, y: 200, label: "Pagar" }], UNION = [{ id: "e", type: "asociacion", from: { id: "a" }, to: { id: "c" } }];

test("descripción: se escribe con el teclado, los números se corrigen solos y queda en el documento", async ({ page }, info) => {
  await entrar(page, info, CASOS, CASO, UNION);
  await page.evaluate(() => { S.sel = ["c"]; render(); });
  await page.click("#f-describir");
  await page.click('[data-d="paso-0"]');
  await page.keyboard.type("Elige el día"); await page.keyboard.press("Enter"); await page.keyboard.type("Confirma");
  await page.click('[data-al="alt-1"]'); await page.keyboard.type("Ese día está lleno");
  await page.fill('[data-d="ap-0-0"]', "Muestra otros días"); await page.selectOption('[data-d="fin-0"]', { index: 1 });
  await page.click('[data-d="paso-0"]'); await page.keyboard.press("End"); await page.keyboard.press("Enter"); await page.keyboard.type("Elige la hora"); await page.keyboard.press("Tab");
  await expect(page.locator(".dcab .dnum")).toHaveText("3.a");
  const d = await page.evaluate(() => getNode("c").desc);
  expect(d.pasos.map((p) => p.t)).toEqual(["Elige el día", "Elige la hora", "Confirma"]); expect(d.alts).toEqual([{ paso: "p2", cond: "Ese día está lleno", pasos: ["Muestra otros días"], fin: "p1" }]);
  // Backspace en un paso vacío lo borra; pegar varios renglones los parte
  await page.click('[data-d="paso-2"]'); await page.keyboard.press("End"); await page.keyboard.press("Enter"); expect(await page.locator('[data-d^="paso-"]').count()).toBe(4);
  await page.keyboard.press("Backspace"); expect(await page.locator('[data-d^="paso-"]').count()).toBe(3);
  await page.evaluate(() => { const t = document.querySelector('[data-d="paso-2"]'), ev = new Event("paste", { bubbles: true, cancelable: true }); ev.clipboardData = { getData: () => "4. Avisa\n5. Termina" }; t.dispatchEvent(ev); });
  expect(await page.evaluate(() => getNode("c").desc.pasos.map((p) => p.t))).toEqual(["Elige el día", "Elige la hora", "Confirma", "Avisa", "Termina"]);
  await portapapeles(page); await page.click("#mas-pie .btn.on"); await expect(page.locator("#toast")).toContainText("copiada");
  const c = await page.evaluate(() => copiado); expect(c["text/plain"]).toContain("Actor: Socia"); expect(c["text/plain"]).toContain("3.a.2. Ir a 1"); expect(c["text/html"]).toContain("<table");
  const guardado = await page.evaluate(() => { cerrarVentana(); const t = JSON.stringify(docDatos()); abrirTexto(t, "x.json"); return [t, JSON.stringify(docDatos())]; }); expect(guardado[1]).toBe(guardado[0]);
});
test("descripción: abrirla y cerrarla sin escribir no cambia nada, y cambiar de caso guarda lo escrito", async ({ page }, info) => {
  await entrar(page, info, CASOS, CASO, UNION);
  const antes = await page.evaluate(() => JSON.stringify(docDatos()));
  await page.click("#b-describir"); await page.click("#mas-pie button:last-child");
  expect(await page.evaluate(() => [JSON.stringify(docDatos()), undoStack.length])).toEqual([antes, 0]);
  await page.click("#b-describir"); await page.fill('[data-d="pre"]', "Tiene la cuota al día"); await page.selectOption("#desc-caso", "d");
  await expect(page.locator('[data-d="pre"]')).toHaveValue(""); await page.selectOption("#desc-caso", "c"); await expect(page.locator('[data-d="pre"]')).toHaveValue("Tiene la cuota al día");
  await page.click("#mas-pie button:last-child"); await page.evaluate(() => { while (undoStack.length) undo(); });
  expect(await page.evaluate(() => JSON.stringify(docDatos()))).toBe(antes);
  // la revisión dice lo que falta, como sugerencia
  await page.evaluate(() => { getNode("c").desc = Object.assign(descVacia(), { pre: "x" }); render(); }); await expect(page.locator("#b-rev")).toHaveText("1 sugerencia");
});
test("imprimir una descripción saca sólo el texto", async ({ page }, info) => {
  await entrar(page, info, CASOS, CASO, UNION);
  await page.evaluate(() => { window.print = () => { dispatchEvent(new Event("beforeprint")); window.salio = document.querySelector("#papel table") ? document.querySelector("#papel").textContent : "el dibujo"; dispatchEvent(new Event("afterprint")); }; });
  await page.click("#b-describir"); await page.fill('[data-d="pre"]', "Tiene la cuota al día"); await page.click("#mas-pie >> text=Imprimir");
  expect(await page.evaluate(() => salio)).toContain("Tiene la cuota al día");
  await page.evaluate(() => { cerrarVentana(); print(); }); expect(await page.evaluate(() => salio)).toBe("el dibujo");      // la próxima vez, el dibujo
});

const K = (id, x, label, mas) => ({ id, type: "clase", x, y: 0, label, ...mas });
test("CRC: se escribe, propone los colaboradores de la secuencia guardada y se copia como tabla", async ({ page }, info) => {
  await entrar(page, info, CLASES, [K("a", 0, "Caja"), K("b", 300, "Billete")]);
  await page.evaluate(() => guardarEnOtra("secuencia", { herramienta: "secuencia", nodes: [{ id: "1", type: "linea", label: "c : Caja" }, { id: "2", type: "linea", label: "b : Billete" }], edges: [{ id: "3", type: "sinc", y: 1, label: "valor()", from: { id: "1" }, to: { id: "2" } }] }));
  await page.click("#b-crc"); await page.selectOption("#crc-nueva", "a");
  await page.keyboard.type("Cobrar y dar el vuelto"); await page.keyboard.press("Enter"); await page.keyboard.type("Saber cuánta plata hay"); await page.keyboard.press("Tab");
  await page.click('[data-crc-al="col|a|Billete"]');
  expect(await page.evaluate(() => getNode("a").crc)).toEqual({ prop: "Cobrar y dar el vuelto", filas: [{ r: "Saber cuánta plata hay", c: "Billete" }] });
  await expect(page.locator(".cobs")).toHaveCount(0); await expect(page.locator('[data-crc-al^="col"]')).toHaveCount(0);
  await portapapeles(page); await page.click("#mas-pie .btn.on"); await expect(page.locator("#toast")).toContainText("copiadas"); expect((await page.evaluate(() => copiado))["text/html"]).toContain("Saber cuánta plata hay");
  // se guarda con el diagrama y se copia con la clase
  const g = await page.evaluate(() => { cerrarVentana(); abrirTexto(JSON.stringify(docDatos()), "x"); S.sel = ["a"]; duplicar(); return S.nodes.filter((n) => n.crc).map((n) => n.crc.prop); }); expect(g.length).toBe(2);
});
test("código: sigue al diagrama, dice de dónde sale cada renglón y un clic lleva a la relación", async ({ page }, info) => {
  await entrar(page, info, CLASES, [K("a", 0, "Socio"), K("b", 400, "Pago")], [{ id: "r", type: "asociacion", from: { id: "a" }, to: { id: "b", mult: "0..*", nav: "si" } }]);
  await page.click("#b-codigo"); await expect(page.locator(".cr.rel")).toContainText("private List<Pago> pagos"); await expect(page.locator(".cr.rel")).toContainText("flecha hacia Pago, 0..*");
  await portapapeles(page); await page.selectOption("#codigo-estilo", "java"); await page.click("#mas-pie .btn.on"); await expect(page.locator("#toast")).toContainText("copiado"); expect((await page.evaluate(() => copiado))["text/plain"]).toContain("import java.util.List;");
  await page.click(".cr.rel"); expect(await page.evaluate(() => [S.selEdges, $("#ov-mas").classList.contains("show")])).toEqual([["r"], false]);
});
test("dos asociaciones excluyentes: la línea rayada {xor} se elige en el panel, sale en lo exportado, se copia y se va con la otra", async ({ page }, info) => {
  const A = (id, a, b, mas) => ({ id, type: "asociacion", label: "es de", from: { id: a, mult: "0..*" }, to: { id: b, mult: "0..1" }, ...mas });
  await entrar(page, info, CLASES, [K("c", 0, "Cuenta"), { ...K("p", 400, "Persona"), y: -120 }, { ...K("e", 400, "Empresa"), y: 120 }, { ...K("z", 0, "Otra"), y: 400 }, { ...K("w", 400, "Mas"), y: 400 }], [A("x1", "c", "p"), A("x2", "c", "e"), A("x3", "z", "w")]);
  await page.evaluate(() => { S.selEdges = ["x1"]; render(); });
  expect(await page.locator("#f-xor option").allTextContents()).toEqual(["Ninguna", "Cuenta – Empresa: es de"]);      // sólo las que comparten una clase
  await page.selectOption("#f-xor", "x2"); await expect(page.locator("[data-xor]")).toHaveCount(1); await expect(page.locator("#b-rev")).toHaveText("Sin observaciones");
  // une las dos líneas: cada punta cae sobre una
  const d = await page.evaluate(() => { const p = document.querySelector("[data-xor]").getAttribute("d").match(/-?[\d.]+/g).map(Number), en = (x, y, e) => segsOf(e.pts).some(([a, b]) => Math.hypot(b.x - a.x, b.y - a.y) + .5 > Math.hypot(x - a.x, y - a.y) + Math.hypot(b.x - x, b.y - y));
    return [en(p[0], p[1], getEdge("x1")), en(p[2], p[3], getEdge("x2"))]; }); expect(d).toEqual([true, true]);
  // desde la otra se ve igual y se puede cambiar: queda una sola
  await page.evaluate(() => { S.selEdges = ["x2"]; render(); }); await expect(page.locator("#f-xor")).toHaveValue("x1");
  await page.selectOption("#f-xor", ""); await expect(page.locator("[data-xor]")).toHaveCount(0); await page.selectOption("#f-xor", "x1"); await expect(page.locator("[data-xor]")).toHaveCount(1);
  // mover una clase la lleva; exportar la incluye; guardar y abrir la conserva
  const antes = await page.locator("[data-xor]").getAttribute("d"); await page.evaluate(() => { getNode("p").y -= 80; commit(); render(); }); expect(await page.locator("[data-xor]").getAttribute("d")).not.toBe(antes);
  const r = await page.evaluate(() => { const t = JSON.stringify(docDatos()), s = new XMLSerializer().serializeToString(buildExportSVG().svg); abrirTexto(s, "x.svg"); return [s.includes("{xor}"), JSON.stringify(docDatos()) === t, document.querySelectorAll("[data-xor]").length]; }); expect(r).toEqual([true, true, 1]);
  // copiar las tres clases copia la restricción, entre las copias
  const c = await page.evaluate(() => { S.sel = ["c", "p", "e"]; S.selEdges = []; copiarSel(); pegarSel(); const n = S.edges.find((e) => e.xor && !["x1", "x2"].includes(e.id)); return [document.querySelectorAll("[data-xor]").length, !["x1", "x2"].includes(n.xor), S.sel.includes(getEdge(n.xor).from.id)]; }); expect(c).toEqual([2, true, true]);
  // sin la otra asociación no hay restricción, y un archivo que nombra una que no está se limpia
  await page.evaluate(() => { S.sel = []; S.selEdges = ["x1"]; borrar(); render(); }); await expect(page.locator("[data-xor]")).toHaveCount(1);
  expect(await page.evaluate(() => { const d = docDatos(); d.edges[0].xor = "nada"; abrirTexto(JSON.stringify(d), "x.json"); return S.edges[0].xor; })).toBe("");
});
test("la descripción se escribe en el orden de la plantilla: actor, pre y poscondición, y después los caminos", async ({ page }, info) => {
  await entrar(page, info, CASOS, CASO, UNION); await page.evaluate(() => describir("c"));
  expect(await page.evaluate(() => [...document.querySelectorAll(".desc .dfila > span, .desc > h3")].map((x) => x.textContent))).toEqual(["Caso de uso", "Actor", "Precondición", "Poscondición", "Camino estándar", "Caminos alternativos"]);
});
test("patrones: cada uno se inserta al costado, sin observaciones ni líneas sobre las clases, y se deshace de una", async ({ page }, info) => {
  await entrar(page, info, CLASES, [K("a", 0, "Mia")]);
  const r = await page.evaluate(() => PATRONES.map((p) => {
    const antes = snapshot(), B = agrandar(rectOf(getNode("a")), 40); insertarPatron(p);
    const R = S.nodes.map(rectOf), pisa = R.some((x, i) => R.some((y, j) => i < j && x.l < y.r && x.r > y.l && x.t < y.b && x.b > y.t)) || S.nodes.some((n) => n.id !== "a" && rectOf(n).l < B.r);
    const cruza = S.edges.filter((e) => S.nodes.some((n) => n.id !== e.from.id && n.id !== e.to.id && segsOf(e.pts).some((s) => segRect(s, rectOf(n))))).length;
    const o = [p.id, S.nodes.length - 1 - p.clases.length, S.edges.length - p.relaciones.length, observaciones.length, pisa, cruza, S.sel.length === p.clases.length]; undo(); o.push(snapshot() === antes); return o;
  }));
  expect(r.map((x) => x.slice(1))).toEqual(r.map(() => [0, 0, 0, false, 0, true, true])); expect(r.length).toBe(11);
  await page.click("#b-patrones"); await page.click('[data-patron="observer"]'); await expect(page.locator(".pficha")).toContainText("Los interesados se suscriben"); await page.click("text=Insertar en el diagrama");
  expect(await page.evaluate(() => S.nodes.map((n) => n.label))).toContain("Observador");
});
