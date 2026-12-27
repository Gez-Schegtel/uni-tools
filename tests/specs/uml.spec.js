/* Los tres diagramas UML (SPEC-57 a 60): lo común, la notación de cada uno contra la norma
   (OMG UML 2.5.1), los gestos y el rendimiento. La sintaxis y las reglas están en unidades/uml.test.js. */
const { test, expect } = require("@playwright/test");
const { abrir, aPantalla, arrastrar } = require("./ayudas");

const CASOS = "uml-casos-de-uso.html", CLASES = "uml-clases.html", SEC = "uml-secuencia.html", ESTADOS = "uml-estados.html";
test.afterEach(async ({}, info) => { if (info.errores) expect(info.errores).toEqual([]); });

/* Carga un diagrama escrito corto: nodos [id, tipo, x, y, nombre, más] y uniones [id, tipo, de, a, más] */
const cargar = (page, nodos, uniones = [], doc = {}) => page.evaluate(([nodos, uniones, doc]) => {
  const x = (v) => typeof v === "string" ? { id: v } : typeof v === "number" ? { x: v } : v;
  cargarDoc(Object.assign({ nodes: nodos.map(([id, type, x, y, label, mas]) => Object.assign({ id, type, x, y }, label === undefined ? {} : { label }, mas)),
    edges: uniones.map(([id, type, a, b, mas]) => Object.assign({ id, type, from: x(a), to: x(b) }, mas)) }, doc));
  S.zoom = 1; S.pan = { x: 260, y: 40 }; commit(); render();
}, [nodos, uniones, doc]);
const abrirCon = async (page, info, archivo, ...datos) => { info.errores = await abrir(page, archivo); if (datos.length) await cargar(page, ...datos); };
/* Lo que se ve de una relación: si es rayada, sus puntas y sus rótulos; en la hoja y en el SVG */
const relacion = (page, id) => page.evaluate((id) => {
  const g = document.querySelector(`#gEdges [data-eid="${id}"]`), l = g.querySelector(".u-rel");
  const e = [...buildExportSVG().svg.querySelectorAll("[data-eid]")].find((x) => x.dataset.eid === id), le = e.querySelector("path");
  const puntas = (r) => [...r.querySelectorAll("[data-punta]")].map((p) => p.dataset.punta), rot = (r) => [...r.querySelectorAll("text:not([data-halo])")].map((t) => t.textContent);
  return { rayada: getComputedStyle(l).strokeDasharray !== "none", rayadaSVG: le.hasAttribute("stroke-dasharray"), puntas: puntas(g), puntasSVG: puntas(e), rotulos: rot(g), rotulosSVG: rot(e) };
}, id);
const igualEnSVG = async (page, id, espera) => {
  const r = await relacion(page, id);
  expect({ rayada: r.rayada, puntas: r.puntas, rotulos: r.rotulos }, id).toEqual(espera);
  expect({ rayada: r.rayadaSVG, puntas: r.puntasSVG, rotulos: r.rotulosSVG }, id + " en el SVG").toEqual(espera);
};
const obs = (page) => page.evaluate(() => UML.revisar(S.nodes, S.edges).map((o) => o.clausula));

/* ======================= lo común ======================= */
for (const [archivo, marco] of [[CASOS, "uc"], [CLASES, "class"], [SEC, "sd"], [ESTADOS, "stm"]]) test.describe(archivo, () => {
  test("el ejemplo no tiene observaciones y usa casi toda la paleta", async ({ page }, info) => {
    await abrirCon(page, info, archivo);
    expect(await obs(page)).toEqual([]);
    await expect(page.locator("#b-rev")).toHaveText("Sin observaciones");
    const falta = await page.evaluate(() => Object.keys(UML.tipos).filter((t) => !S.nodes.some((n) => n.type === t)));
    expect(falta.length).toBeLessThanOrEqual(3);
  });

  test("cada herramienta de la paleta pone su elemento con un clic, y su tecla la elige", async ({ page }, info) => {
    await abrirCon(page, info, archivo, []);
    const tipos = await page.evaluate(() => Object.entries(UML.tipos).map(([k, T]) => [k, T.tecla]));
    for (const [i, [tipo, tecla]] of tipos.entries()) {
      if (i % 2) await page.click(`#palette [data-add="${tipo}"]`); else await page.keyboard.press(tecla.toLowerCase());
      await expect(page.locator(`#palette [data-add="${tipo}"]`)).toHaveClass(/on/);
      const p = await aPantalla(page, 120 + (i % 3) * 230, 160 + Math.floor(i / 3) * 170);
      await page.mouse.click(p.x, p.y);
      expect(await page.evaluate(() => [S.nodes.at(-1).type, S.sel.length, herr])).toEqual([tipo, 1, null]);
    }
    const n = await page.evaluate(() => S.nodes.length);
    expect(n).toBe(tipos.length);
    for (let i = 0; i < n; i++) await page.keyboard.press("Control+z");
    expect(await page.evaluate(() => S.nodes.length)).toBe(0);
  });

  test("el marco lleva el encabezado del anexo A y se puede sacar", async ({ page }, info) => {
    await abrirCon(page, info, archivo);
    await page.evaluate(() => { S.marco = { ver: true, nombre: "Prueba" }; S.sel = []; commit(); render(); });
    const textos = () => page.evaluate(() => [...document.querySelectorAll(".marco-uml text")].map((t) => t.textContent));
    expect(await textos()).toEqual([marco, "Prueba"]);
    // encierra todo lo dibujado
    expect(await page.evaluate(() => { const m = document.querySelector(".marco-uml rect").getBBox(), b = bboxContenido(); return m.x <= b.l && m.y <= b.t && m.x + m.width >= b.r && m.y + m.height >= b.b; })).toBe(true);
    await page.uncheck("#f-marco-ver");
    expect(await textos()).toEqual([]);
    await page.keyboard.press("Control+z");
    expect(await textos()).toEqual([marco, "Prueba"]);
  });

  test("la revisión cuenta, nombra la cláusula y lleva al elemento", async ({ page }, info) => {
    await abrirCon(page, info, archivo);
    const id = await page.evaluate(() => { const n = S.nodes.find((n) => ["caso", "clase", "linea", "estado"].includes(n.type)); n.label = ""; if (n.acts) n.acts = "entry /"; commit(); render(); return n.id; });
    await expect(page.locator("#b-rev")).toHaveClass("mal");
    await page.click("#b-revision");
    const o = page.locator("#rev-cuerpo .obs").first();
    await expect(o).toContainText(/Norma · \d+\.\d+/);
    await o.click();
    await expect(page.locator("#ov-revision")).not.toHaveClass(/show/);
    expect(await page.evaluate(() => S.sel)).toEqual([id]);
    await expect(page.locator("#insp .avisos")).toBeVisible();
  });

  test("lo exportado es del tamaño de lo dibujado: nada queda cortado", async ({ page }, info) => {
    await abrirCon(page, info, archivo);
    const r = await page.evaluate(() => {
      const { svg: s, W, H } = buildExportSVG(), [x, y] = s.getAttribute("viewBox").split(" ").map(Number);
      document.body.appendChild(s); s.style.cssText = "position:absolute;left:0;top:0";
      const fuera = [...s.querySelectorAll("text, path, rect, ellipse, circle")].slice(1).filter((e) => {
        const b = e.getBBox(), m = e.getCTM(), q = [[b.x, b.y], [b.x + b.width, b.y + b.height]].map(([a, c]) => [m.a * a + m.c * c + m.e, m.b * a + m.d * c + m.f]);
        return q.some(([a, c]) => a < 0 || c < 0 || a > W || c > H);
      }).map((e) => e.outerHTML.slice(0, 120));
      s.remove(); void x; void y;
      return fuera;
    });
    expect(r).toEqual([]);
  });

  test("ningún texto se sale de su caja, tampoco con nombres largos", async ({ page }, info) => {
    await abrirCon(page, info, archivo);
    const mal = await page.evaluate(() => {
      for (const n of S.nodes) if (["caso", "clase", "linea", "actor", "nota", "ref", "interfaz", "estado", "compuesto"].includes(n.type)) {
        n.label = "Nombre bastante largo con Palabras y unapalabrainterminablequenoentraenningunlado";
        if (n.type === "caso") n.puntos = "un punto de extensión: con su explicación larga"; if ("attrs" in n) n.attrs = "+unAtributoConNombreLargo: TipoConNombreLargo [0..*] = valorInicial {ordered}";
      }
      commit(); render();
      const out = [];
      for (const g of document.querySelectorAll("#gNodes [data-id], #gAtras [data-id]")) {
        const n = getNode(g.dataset.id); if (["sistema", "paquete", "frag", "inv"].includes(n.type)) continue;
        for (const t of g.querySelectorAll("text")) {
          const b = t.getBBox(), cy = b.y + b.height / 2;
          let medio = n.w / 2;
          if (n.type === "caso") medio = n.w / 2 * Math.sqrt(Math.max(0, 1 - ((Math.abs(cy - n.y) + 4) / (n.h / 2)) ** 2));
          if (b.x < n.x - medio - 1 || b.x + b.width > n.x + medio + 1 || b.y < n.y - n.h / 2 - 1 || b.y + b.height > n.y + n.h / 2 + 2) out.push(n.type + ": " + t.textContent);
        }
      }
      return out;
    });
    expect(mal).toEqual([]);
  });
});

/* ======================= casos de uso ======================= */
const UC = [["s", "sistema", 420, 260, "Sistema", { w: 460, h: 440 }], ["a", "actor", 60, 160, "Ana"], ["b", "actor", 60, 380, "Beto"],
  ["u", "caso", 330, 130, "Uno"], ["v", "caso", 330, 280, "Dos", { puntos: "pago: al cobrar" }], ["w", "caso", 540, 280, "Tres"], ["z", "caso", 540, 420, "Cuatro"], ["n", "nota", 540, 120, "Ojo"]];

test("casos: cada relación con su trazo, su punta y su palabra clave (18.1.4)", async ({ page }, info) => {
  await abrirCon(page, info, CASOS, UC, [["1", "asociacion", { id: "a", mult: "1" }, { id: "u", mult: "0..*" }, { label: "pide" }], ["2", "include", "u", "v"],
    ["3", "extend", "w", "v", { cond: "hay deuda", puntos: ["pago"] }], ["4", "generalizacion", "b", "a"], ["5", "ancla", "n", "u"]]);
  await igualEnSVG(page, "1", { rayada: false, puntas: [], rotulos: ["pide", "1", "0..*"] });
  await igualEnSVG(page, "2", { rayada: true, puntas: ["abierta"], rotulos: ["«include»"] });
  await igualEnSVG(page, "3", { rayada: true, puntas: ["abierta"], rotulos: ["condition: {hay deuda}", "extension points: pago", "«extend»"] });
  await igualEnSVG(page, "4", { rayada: false, puntas: ["triangulo"], rotulos: [] });
  await igualEnSVG(page, "5", { rayada: true, puntas: [], rotulos: [] });
  expect(await obs(page)).toEqual([]);
});

test("casos: las líneas terminan justo en el borde de la elipse y de la figura del actor", async ({ page }, info) => {
  await abrirCon(page, info, CASOS, UC, [["1", "asociacion", "a", "v"], ["2", "include", "u", "v"], ["3", "extend", "z", "v"], ["4", "asociacion", "a", "u"]]);
  const r = await page.evaluate(() => S.edges.map((e) => [e.from, e.to].map((x, i) => {
    const n = getNode(x.id), p = e.pts[i ? e.pts.length - 1 : 0];
    return n.type === "caso" ? Math.abs(((p.x - n.x) / (n.w / 2)) ** 2 + ((p.y - n.y) / (n.h / 2)) ** 2 - 1) < .02 : Math.abs(Math.abs(p.x - n.x) - 24) < .2;
  })));
  expect(r.flat().every(Boolean)).toBe(true);
});

test("casos: ningún rótulo pisa una línea ni una elipse, vaya para donde vaya la línea", async ({ page }, info) => {
  await abrirCon(page, info, CASOS);
  const mal = await page.evaluate(() => {
    const out = [], toca = (R, [a, b]) => { for (let i = 0; i <= 200; i++) { const x = a.x + (b.x - a.x) * i / 200, y = a.y + (b.y - a.y) * i / 200; if (x > R.l && x < R.r && y > R.t && y < R.b) return true; } return false; };
    for (let g = 0; g < 360; g += 15) for (const type of ["include", "extend", "asociacion"]) {
      const x = Math.round(320 * Math.cos(g * Math.PI / 180)), y = Math.round(320 * Math.sin(g * Math.PI / 180));
      cargarDoc({ nodes: [{ id: "a", type: type === "asociacion" ? "actor" : "caso", x: 0, y: 0, label: "Uno" }, { id: "b", type: "caso", x, y, label: "Dos", puntos: "p" }],
        edges: [{ id: "e", type, from: { id: "a", mult: "0..*" }, to: { id: "b", mult: "1" }, cond: "algo", label: "usa" }] });
      render(); const e = S.edges[0];
      for (const r of UML.rotulos(e)) { const w = anchoTexto(r.t, 12) / 2, R = { l: r.x - w, r: r.x + w, t: r.y - 6, b: r.y + 6 }; if (toca(R, e.pts)) out.push(g + "° " + r.t);
        for (const n of S.nodes) if (n.type === "caso" && [[R.l, R.t], [R.r, R.t], [R.l, R.b], [R.r, R.b]].some(([p, q]) => ((p - n.x) / (n.w / 2)) ** 2 + ((q - n.y) / (n.h / 2)) ** 2 < 1)) out.push(g + "° " + r.t + " sobre " + n.label); }
    }
    return out;
  });
  expect(mal).toEqual([]);
});

test("casos: lo que la norma no permite no se crea, y ofrece lo que corresponde", async ({ page }, info) => {
  await abrirCon(page, info, CASOS, UC);
  const unir = async (tecla, de, a) => {
    await page.keyboard.press("Escape"); await page.keyboard.press(tecla);
    const [p, q] = await page.evaluate(([de, a]) => [de, a].map((i) => { const n = getNode(i), c = n.centro || n; return [c.x, c.y]; }), [de, a]);
    const P = await aPantalla(page, ...p), Q = await aPantalla(page, ...q);
    await arrastrar(page, P, [Q.x - P.x, Q.y - P.y]);
    return page.evaluate(() => [S.edges.length, S.edges.at(-1) && S.edges.at(-1).type]);
  };
  expect(await unir("1", "a", "b")).toEqual([0, undefined]);
  await expect(page.locator("#toast")).toContainText("generalización");
  expect(await unir("1", "u", "v")).toEqual([0, undefined]);
  await expect(page.locator("#toast")).toContainText("18.2.5");
  expect(await unir("2", "a", "u")).toEqual([1, "asociacion"]);       // entre un actor y un caso sólo cabe una asociación
  expect(await unir("4", "b", "a")).toEqual([2, "generalizacion"]);
  expect(await unir("3", "w", "v")).toEqual([3, "extend"]);
  expect(await unir("3", "w", "v")).toEqual([3, "extend"]);           // repetida: no
  // también con dos clics
  await page.keyboard.press("Escape"); await page.keyboard.press("2");
  for (const id of ["u", "w"]) { const c = await page.evaluate((i) => [getNode(i).x, getNode(i).y], id), P = await aPantalla(page, ...c); await page.mouse.click(P.x, P.y); }
  expect(await page.evaluate(() => [S.edges.at(-1).type, S.edges.at(-1).from.id, S.edges.at(-1).to.id])).toEqual(["include", "u", "w"]);
});

test("casos: mover el sistema se lleva los casos de adentro y deja afuera a los actores", async ({ page }, info) => {
  await abrirCon(page, info, CASOS, UC);
  const p = await aPantalla(page, 420 - 230 + 30, 260 - 220 + 16);           // el nombre, arriba a la izquierda
  await arrastrar(page, p, [50, 30]);
  expect(await page.evaluate(() => ["s", "u", "v", "a", "b"].map((i) => [getNode(i).x, Math.round(getNode(i).y)]))).toEqual([[470, 290], [380, 160], [380, 310], [60, 160], [60, 380]]);
  await page.keyboard.press("Control+z");
  expect(await page.evaluate(() => [getNode("s").x, getNode("u").x])).toEqual([420, 330]);
});

test("casos: el actor se puede dibujar como rectángulo «actor» y la nota del extend se corre", async ({ page }, info) => {
  await abrirCon(page, info, CASOS, UC, [["3", "extend", "w", "v", { cond: "x > 1" }]]);
  await page.evaluate(() => { S.sel = ["a"]; render(); });
  await page.selectOption("#f-forma", "rectangulo");
  expect(await page.evaluate(() => [...document.querySelectorAll('[data-id="a"] text')].map((t) => t.textContent))).toEqual(["«actor»", "Ana"]);
  const m = await page.evaluate(() => { const n = notaExtend(getEdge("3")); return [n.x, n.y]; }), p = await aPantalla(page, ...m);
  await arrastrar(page, p, [40, -30]);
  expect(await page.evaluate(() => [getEdge("3").ndx, getEdge("3").ndy])).toEqual([40, -100]);
  await page.fill("#f-cond", "x > 2");
  expect(await page.evaluate(() => getEdge("3").cond)).toBe("x > 2");
});

/* ======================= clases ======================= */
const A = { attrs: "+x: int\nstatic -y: T", ops: "+f(a: int): T" };
const DOS = [["a", "clase", 100, 150, "Uno", A], ["b", "clase", 480, 150, "Dos", A], ["i", "interfaz", 100, 400, "Cosa"], ["c", "clase", 480, 400, "Tres"]];

test("clases: cada relación con su trazo y sus puntas (9.2.4, 11.5.4, 7.7.4)", async ({ page }, info) => {
  await abrirCon(page, info, CLASES, DOS, [["1", "asociacion", { id: "a", mult: "1", rol: "-jefe", nav: "no" }, { id: "b", mult: "0..*", nav: "si" }, { label: "manda", lectura: "ida" }],
    ["2", "asociacion", "a", "b", { agr: "compartida" }], ["3", "asociacion", "a", "b", { agr: "compuesta" }], ["4", "generalizacion", "c", "b"], ["5", "realizacion", "c", "i"], ["6", "dependencia", "a", "i", { clave: "use" }]]);
  await igualEnSVG(page, "1", { rayada: false, puntas: ["equis", "abierta", "lectura"], rotulos: ["manda", "1", "-jefe", "0..*"] });
  await igualEnSVG(page, "2", { rayada: false, puntas: ["rombo"], rotulos: [] });
  await igualEnSVG(page, "3", { rayada: false, puntas: ["romboLleno"], rotulos: [] });
  await igualEnSVG(page, "4", { rayada: false, puntas: ["triangulo"], rotulos: [] });
  await igualEnSVG(page, "5", { rayada: true, puntas: ["triangulo"], rotulos: [] });
  await igualEnSVG(page, "6", { rayada: true, puntas: ["abierta"], rotulos: ["«use»"] });
  // el rombo está del lado del todo, y el triángulo en la general
  expect(await page.evaluate(() => [["2", "a"], ["3", "a"], ["4", "b"], ["5", "i"]].map(([e, n]) => {
    const m = /translate\(([-\d.]+) ([-\d.]+)/.exec(document.querySelector(`[data-eid="${e}"] [data-punta]`).getAttribute("transform")), R = agrandar(rectOf(getNode(n)), 1);
    return +m[1] >= R.l && +m[1] <= R.r && +m[2] >= R.t && +m[2] <= R.b;
  }))).toEqual([true, true, true, true]);
});

test("clases: las composiciones del mismo todo salen de un solo rombo si dicen lo mismo de ese lado (11.5.4)", async ({ page }, info) => {
  const e = (id, a, m, mult = "1") => [id, "asociacion", { id: a, mult }, { id: m, mult: "1..*" }, { agr: "compuesta" }];
  await abrirCon(page, info, CLASES, [["t", "clase", 0, 0, "Todo"], ["a", "clase", 340, -160, "A"], ["b", "clase", 380, 0, "B"], ["c", "clase", 340, 160, "C"]], [e("1", "t", "a"), e("2", "t", "b"), e("3", "t", "c")]);
  const ver = () => page.evaluate(() => ({ salen: new Set(S.edges.map((e) => e.pts[0].x + "," + e.pts[0].y)).size, troncos: new Set(S.edges.filter((e) => e.pts.length === 4).map((e) => e.pts[1].x)).size,
    unos: [...document.querySelectorAll("[data-eid] text:not([data-halo])")].filter((t) => t.textContent === "1").length }));
  expect(await ver()).toEqual({ salen: 1, troncos: 1, unos: 1 });       // el 1 del tronco vale para las tres
  await page.evaluate(() => { S.edges[2].from.mult = "0..1"; render(); });   // dice otra cosa: sale aparte
  expect(await ver()).toMatchObject({ salen: 2, unos: 1 });
  await page.evaluate(() => { S.edges[2].agr = "compartida"; S.edges[2].from.mult = "1"; render(); });
  expect(await ver()).toMatchObject({ salen: 2, unos: 2 });
});
test("clases: negrita, cursiva si es abstracta, subrayado si es estático, y palabras clave (9.2.4, 9.4.4, 10.2.4)", async ({ page }, info) => {
  await abrirCon(page, info, CLASES, [["a", "clase", 100, 150, "Uno", { ...A, abstracta: true, activa: true }], ["i", "interfaz", 320, 150, "Cosa"], ["e", "enum", 520, 150, "Color", { lits: "ROJO\nAZUL" }], ["d", "dato", 100, 350, "Fecha"], ["p", "dato", 320, 350, "Real", { primitivo: true }]]);
  const t = (id) => page.evaluate((id) => [...document.querySelectorAll(`[data-id="${id}"] text`)].map((t) => [t.textContent, t.getAttribute("font-weight"), t.getAttribute("font-style"), t.getAttribute("text-decoration")].filter(Boolean).join("|")), id);
  expect(await t("a")).toEqual(["Uno|bold|italic", "+x: int", "-y: T|underline", "+f(a: int): T"]);
  expect((await t("i"))[0]).toBe("«interface»");
  expect(await t("e")).toEqual(["«enumeration»", "Color|bold", "ROJO", "AZUL"]);
  expect([(await t("d"))[0], (await t("p"))[0]]).toEqual(["«dataType»", "«primitive»"]);
});

test("clases: en el ejemplo ninguna línea pasa por encima de una clase, y tampoco al mover una al medio", async ({ page }, info) => {
  await abrirCon(page, info, CLASES);
  const choques = () => page.evaluate(() => S.edges.filter((e) => e.type !== "ancla").flatMap((e) => S.nodes.filter((n) => n.type !== "paquete" && segsOf(e.pts).some((s) => entraEn(s, rectOf(n)))).map((n) => e.id + " sobre " + n.id)));
  expect(await choques()).toEqual([]);
  await page.evaluate(() => { S.nodes.push(nuevoNodo("clase", 860, 240, { label: "EnElMedio" })); commit(); render(); });
  expect(await choques()).toEqual([]);
});

test("clases: lo que se arrastra termina igual que si se hubiera dibujado ahí de entrada", async ({ page }, info) => {
  await abrirCon(page, info, CLASES);
  const c = await page.evaluate(() => { const n = getNode("n2"); return [n.x, n.y - n.h / 2 + 12]; }), p = await aPantalla(page, ...c);
  await arrastrar(page, p, [60, 70], 12);
  const r = await page.evaluate(() => { const rutas = () => JSON.stringify(S.edges.map((e) => e.pts)), a = rutas(); _firmaRutas = null; render(); return a === rutas(); });
  expect(r).toBe(true);
});

test("clases: el nombre del paquete pasa a la pestaña cuando tiene algo adentro, y lo de adentro se mueve con él (12.2.4)", async ({ page }, info) => {
  await abrirCon(page, info, CLASES, [["p", "paquete", 250, 220, "ventas", { w: 360, h: 260 }], ["a", "clase", 250, 240, "Pedido"], ["q", "paquete", 660, 220, "vacio", { w: 200, h: 120 }]]);
  const y = (id) => page.evaluate((id) => { const n = getNode(id), t = document.querySelector(`[data-id="${id}"] text`); return +t.getAttribute("y") < n.y - n.h / 2 + 20; }, id);
  expect([await y("p"), await y("q")]).toEqual([true, false]);
  const m = await aPantalla(page, 250 - 180 + 20, 220 - 130 + 10);
  await arrastrar(page, m, [40, 20]);
  expect(await page.evaluate(() => [getNode("p").x, getNode("a").x, getNode("q").x])).toEqual([290, 290, 660]);
});

test("clases: doble clic en un renglón lo edita, abajo del último agrega y vacío lo borra", async ({ page }, info) => {
  await abrirCon(page, info, CLASES, DOS);
  const doble = async (dy) => { const n = await page.evaluate(() => { const n = getNode("a"); return [n.x, n.y - n.h / 2, n._comps[0].dy]; }), p = await aPantalla(page, n[0], n[1] + n[2] + dy); await page.mouse.dblclick(p.x, p.y); await expect(page.locator(".editor-hoja")).toBeVisible(); };
  const escribir = async (t) => { await page.fill(".editor-hoja", t); await page.keyboard.press("Enter"); await expect(page.locator(".editor-hoja")).toHaveCount(0); };
  await doble(12); await expect(page.locator(".editor-hoja")).toHaveValue("+x: int"); await escribir("+x: Real");
  expect(await page.evaluate(() => getNode("a").attrs)).toBe("+x: Real\nstatic -y: T");
  await doble(40); await expect(page.locator(".editor-hoja")).toHaveValue(""); await escribir("#z: int");
  expect(await page.evaluate(() => getNode("a").attrs)).toBe("+x: Real\nstatic -y: T\n#z: int");
  await doble(12); await escribir("");
  expect(await page.evaluate(() => getNode("a").attrs)).toBe("static -y: T\n#z: int");
});

test("clases: doble clic en el medio de una relación edita su nombre, aunque ahí tenga el tirador del tramo", async ({ page }, info) => {
  await abrirCon(page, info, CLASES, [["a", "clase", 100, 100, "Uno"], ["b", "clase", 500, 100, "Dos"]], [["r", "asociacion", "a", "b"]]);
  const p = await aPantalla(page, 300, 100);
  await page.mouse.dblclick(p.x, p.y);
  await expect(page.locator(".editor-hoja")).toBeFocused();
  await page.keyboard.type("tiene"); await page.keyboard.press("Enter");
  expect(await page.evaluate(() => getEdge("r").label)).toBe("tiene");
});

test("clases: al agregar un atributo la clase crece para abajo, y deshacer la deja donde estaba", async ({ page }, info) => {
  await abrirCon(page, info, CLASES, DOS);
  const arriba = () => page.evaluate(() => { const n = getNode("a"); return [n.y - n.h / 2, n.h]; }), antes = await arriba();
  await page.evaluate(() => { S.sel = ["a"]; render(); });
  await page.fill("#f-attrs", "a: int\nb: int\nc: int\nd: int"); await page.locator("#f-attrs").blur();
  const d = await arriba();
  expect(d[0]).toBe(antes[0]); expect(d[1]).toBe(antes[1] + 32);
  await page.evaluate(() => undo()); expect(await arriba()).toEqual(antes);
  await page.evaluate(() => redo()); expect(await arriba()).toEqual(d);
});

test("clases: clase asociación, calificador, n-aria y asociación consigo misma (11.5.4)", async ({ page }, info) => {
  await abrirCon(page, info, CLASES, DOS.concat([["r", "naria", 290, 560]]), [["1", "asociacion", { id: "a", cal: "nro: int", mult: "1" }, { id: "b", mult: "0..1" }, { clase: "c" }], ["2", "asociacion", { id: "b", mult: "0..1" }, { id: "b", mult: "*" }, { label: "jefe de" }],
    ["3", "asociacion", "r", "i"], ["4", "asociacion", "r", "c"], ["5", "asociacion", "r", "a"]]);
  const r = await page.evaluate(() => {
    const q = document.querySelector("[data-calificador]").getBBox(), a = rectOf(getNode("a")), l = getEdge("1").pts, m = getEdge("2").pts;
    return { pegado: Math.abs(q.x - a.r) < 1 || Math.abs(q.x + q.width - a.l) < 1, sale: Math.abs(l[0].x - (q.x + q.width)) < 1, rayada: document.querySelectorAll('[data-eid="1"] [data-clase-asociacion]').length, lazo: m.length,
      afuera: !segsOf(m).some((s) => entraEn(s, rectOf(getNode("b")))), vertices: new Set(["3", "4", "5"].map((i) => getEdge(i).from.port[0])).size };
  });
  expect(r).toEqual({ pegado: true, sale: true, rayada: 1, lazo: 5, afuera: true, vertices: 3 });
  expect(await obs(page)).toEqual([]);
  await page.evaluate(() => { S.sel = ["c"]; borrar(); commit(); render(); });          // sin la clase, queda la asociación sola
  expect(await page.evaluate(() => [!!getEdge("1"), document.querySelectorAll("[data-clase-asociacion]").length])).toEqual([true, 0]);
});

test("clases: un tramo se corre a mano, la ruta sigue a la clase, y se puede volver a la automática", async ({ page }, info) => {
  await abrirCon(page, info, CLASES, [["a", "clase", 100, 150, "Uno"], ["b", "clase", 480, 330, "Dos"]], [["1", "asociacion", "a", "b"]]);
  const m = await page.evaluate(() => { const p = getEdge("1").pts; return [(p[1].x + p[2].x) / 2, (p[1].y + p[2].y) / 2]; }), p = await aPantalla(page, ...m);
  await arrastrar(page, p, [50, 0]);
  expect(await page.evaluate(() => [getEdge("1").pts[1].x, getEdge("1").manual.c.length])).toEqual([m[0] + 50, 1]);
  await page.evaluate(() => { getNode("b").y += 40; commit(); render(); });
  expect(await page.evaluate(() => getEdge("1").pts[1].x)).toBe(m[0] + 50);
  await page.click("#f-ruta");
  expect(await page.evaluate(() => [getEdge("1").manual, getEdge("1").pts[1].x])).toEqual([undefined, m[0]]);
});

/* ======================= secuencia ======================= */
const L3 = [["a", "actor", 60, 0, "Ana"], ["b", "linea", 260, 0, "b : B"], ["c", "linea", 480, 0, "c : C"]];
const barras = (page, id) => page.evaluate((id) => [...document.querySelectorAll(`[data-id="${id}"] [data-ejecucion]`)].map((r) => [+r.getAttribute("y"), +r.getAttribute("y") + +r.getAttribute("height")]), id);

test("secuencia: cada mensaje con su trazo y su punta (17.4.4)", async ({ page }, info) => {
  await abrirCon(page, info, SEC, L3, [["1", "sinc", "a", "b", { y: 120, label: "m()" }], ["2", "asinc", "b", 400, { y: 150, label: "n()" }], ["3", "asinc", 160, "b", { y: 180, label: "s()" }], ["4", "crear", "b", "c", { y: 220 }],
    ["5", "destruir", "b", "c", { y: 280 }], ["6", "resp", "b", "a", { y: 320, label: "x = m: 3" }]]);
  await igualEnSVG(page, "1", { rayada: false, puntas: ["llena"], rotulos: ["m()"] });
  await igualEnSVG(page, "2", { rayada: false, puntas: ["abierta", "perdido"], rotulos: ["n()"] });
  await igualEnSVG(page, "3", { rayada: false, puntas: ["abierta", "encontrado"], rotulos: ["s()"] });
  await igualEnSVG(page, "4", { rayada: true, puntas: ["abierta"], rotulos: [] });
  await igualEnSVG(page, "5", { rayada: false, puntas: ["abierta"], rotulos: [] });
  await igualEnSVG(page, "6", { rayada: true, puntas: ["abierta"], rotulos: ["x = m: 3"] });
  // la cabeza de la línea creada está a la altura del mensaje, y la × corta la línea
  expect(await page.evaluate(() => { const c = getNode("c"); return [c.y, getEdge("4").pts[1].x === c.x - c.w / 2, hastaDe(c), document.querySelectorAll('[data-id="c"] [data-destruccion]').length]; })).toEqual([220, true, 280, 1]);
  expect(await barras(page, "b")).toEqual([[120, 320]]);
  expect(await obs(page)).toEqual([]);
});

test("secuencia: arrastrar un mensaje cambia el orden y las barras se rehacen; deshacer lo devuelve", async ({ page }, info) => {
  await abrirCon(page, info, SEC, L3, [["1", "sinc", "a", "b", { y: 120, label: "m()" }], ["2", "sinc", "b", "c", { y: 160, label: "n()" }], ["3", "resp", "c", "b", { y: 200 }], ["4", "resp", "b", "a", { y: 240 }]]);
  expect([await barras(page, "b"), await barras(page, "c")]).toEqual([[[120, 240]], [[160, 200]]]);
  const p = await aPantalla(page, 160, 240);
  await arrastrar(page, p, [0, 60]);
  expect(await barras(page, "b")).toEqual([[120, 300]]);
  const q = await aPantalla(page, 370, 160);
  await arrastrar(page, q, [0, -130]);                              // para arriba, a lo sumo hasta las cabezas
  expect(await page.evaluate(() => getEdge("2").y)).toBe(100);
  await page.keyboard.press("Control+z"); await page.keyboard.press("Control+z");
  expect([await barras(page, "b"), await barras(page, "c")]).toEqual([[[120, 240]], [[160, 200]]]);
  await page.evaluate(() => { S.sel = []; S.selEdges = ["3"]; render(); });
  await page.keyboard.press("ArrowDown");
  expect(await page.evaluate(() => getEdge("3").y)).toBe(210);
});

test("secuencia: un mensaje se tira de una línea a otra; afuera queda perdido, y se le cambia el extremo", async ({ page }, info) => {
  await abrirCon(page, info, SEC, L3);
  const tirar = async (tecla, x1, x2, y) => { await page.keyboard.press("Escape"); await page.keyboard.press(tecla); const p = await aPantalla(page, x1, y), q = await aPantalla(page, x2, y); await arrastrar(page, p, [q.x - p.x, 9]); };
  await tirar("1", 60, 262, 140);
  expect(await page.evaluate(() => { const e = S.edges[0]; return [e.type, e.from.id, e.to.id, e.y]; })).toEqual(["sinc", "a", "b", 140]);
  await tirar("2", 260, 370, 180);
  expect(await page.evaluate(() => S.edges[1].to)).toEqual({ x: 370 });
  await tirar("5", 260, 370, 220);                                  // una destrucción perdida no tiene sentido
  expect(await page.evaluate(() => S.edges.length)).toBe(2);
  await tirar("1", 480, 480, 260);                                  // a sí misma
  expect(await page.evaluate(() => [S.edges[2].from.id, S.edges[2].to.id, S.edges[2].pts.length])).toEqual(["c", "c", 4]);
  // el extremo perdido, a la línea c
  await page.keyboard.press("Escape"); await page.evaluate(() => { S.sel = []; S.selEdges = [S.edges[1].id]; render(); });
  const p = await aPantalla(page, 370, 180);
  await arrastrar(page, p, [110, 0]);
  expect(await page.evaluate(() => S.edges[1].to)).toEqual({ id: "c" });
});

test("secuencia: fragmentos con sus operandos, encabezado y guardas (17.6.4)", async ({ page }, info) => {
  await abrirCon(page, info, SEC, L3.concat([["f", "frag", 270, 260, "", { op: "opt", w: 520, h: 200, guardas: ["hay"] }]]), [["1", "sinc", "a", "b", { y: 220, label: "m()" }], ["2", "sinc", "a", "b", { y: 420, label: "despues()" }]]);
  const t = () => page.evaluate(() => [...document.querySelectorAll('[data-id="f"] text')].map((t) => t.textContent));
  expect(await t()).toEqual(["opt", "[hay]"]);
  await page.evaluate(() => { S.sel = ["f"]; render(); });
  await expect(page.locator("#f-operando")).toHaveCount(0);        // opt tiene un solo operando
  await page.selectOption("#f-op", "alt");
  expect(await t()).toEqual(["alt", "[hay]", "[else]"]);
  expect(await page.evaluate(() => [getNode("f").h, getEdge("1").y, getEdge("2").y])).toEqual([260, 220, 480]);      // creció y lo de abajo bajó
  await page.click("#f-operando");
  expect(await page.evaluate(() => getNode("f").cortes)).toEqual([200, 260]);
  // el separador se corre, y no pasa al vecino
  const p = await aPantalla(page, 150, 360);
  await arrastrar(page, p, [0, -40]); expect(await page.evaluate(() => getNode("f").cortes)).toEqual([160, 260]);
  await page.selectOption("#f-op", "loop"); await page.fill("#f-param", "1,3");
  expect((await t()).slice(0, 2)).toEqual(["loop(1,3)", "[hay]"]);
  expect(await page.evaluate(() => getNode("f").cortes)).toEqual([]);
});

test("secuencia: agregar la respuesta, hacer lugar y compactar conservan el orden", async ({ page }, info) => {
  await abrirCon(page, info, SEC, L3.concat([["f", "frag", 270, 560, "", { op: "loop", w: 520, h: 300, guardas: ["x"] }]]), [["1", "sinc", "a", "b", { y: 120, label: "m()" }], ["2", "sinc", "b", "c", { y: 500, label: "n()" }], ["3", "asinc", "c", "b", { y: 680, label: "o()" }]]);
  const orden = () => page.evaluate(() => S.edges.slice().sort((p, q) => p.y - q.y).map((e) => e.type).join());
  await page.evaluate(() => { S.sel = []; S.selEdges = ["2"]; render(); });
  await page.click("#f-responder");
  expect(await page.evaluate(() => { const r = S.edges.at(-1); return [r.type, r.from.id, r.to.id, r.y > 500]; })).toEqual(["resp", "c", "b", true]);
  const antes = await orden();
  await page.evaluate(() => { S.sel = []; S.selEdges = []; render(); });
  await page.click("#f-compactar");
  expect(await orden()).toBe(antes);
  const r = await page.evaluate(() => { const y = S.edges.map((e) => e.y).sort((a, b) => a - b), f = rectOf(getNode("f")); return { max: Math.max(...y.slice(1).map((v, i) => v - y[i])), adentro: getEdge("2").y > f.t && getEdge("3").y < f.b, afuera: getEdge("1").y < f.t }; });
  expect(r.max).toBeLessThanOrEqual(80); expect(r).toMatchObject({ adentro: true, afuera: true });
  const y = await page.evaluate(() => { S.selEdges = ["3"]; render(); return getEdge("3").y; });
  await page.click("#f-lugar");
  expect(await page.evaluate(() => getEdge("3").y)).toBe(y + 40);
});

test("secuencia: una línea de vida se mueve sólo a los costados y el invariante va con ella", async ({ page }, info) => {
  await abrirCon(page, info, SEC, L3.concat([["i", "inv", 260, 200, "listo", { linea: "b" }]]));
  const p = await aPantalla(page, 260, await page.evaluate(() => getNode("b").y));
  await arrastrar(page, p, [50, 90]);
  expect(await page.evaluate(() => [getNode("b").x, getNode("b").y + getNode("b").h / 2, getNode("i").x, getNode("i").y])).toEqual([310, 80, 310, 200]);
});

/* La llamada de siempre con un alt y una respuesta en cada operando (17.6.3.7) */
const ALT = [L3.concat([["f", "frag", 270, 260, "", { op: "alt", w: 520, h: 200, guardas: ["bien", "else"], cortes: [100] }]]),
  [["1", "sinc", "a", "b", { y: 120, label: "validar()" }], ["2", "resp", "b", "a", { y: 220, label: "hola" }], ["3", "resp", "b", "a", { y: 320, label: "no" }]]];

test("secuencia: con una respuesta en cada operando de un alt no hay observaciones y la barra llega a la última", async ({ page }, info) => {
  await abrirCon(page, info, SEC, ...ALT);
  expect(await obs(page)).toEqual([]);
  expect(await barras(page, "b")).toEqual([[120, 320]]);
  await page.evaluate(() => { getNode("f").op = "opt"; commit(); render(); });       // si no se excluyen, la segunda sobra
  expect(await obs(page)).toContain("17.4.3");
});

test("secuencia: mover un fragmento se lleva sus mensajes; con Alt se mueve sólo el recuadro", async ({ page }, info) => {
  await abrirCon(page, info, SEC, ...ALT);
  const ys = () => page.evaluate(() => [getNode("f").y].concat(S.edges.map((e) => e.y)));
  const borde = () => aPantalla(page, 270 + 200, 160);
  await arrastrar(page, await borde(), [0, 60]);
  expect(await ys()).toEqual([320, 120, 280, 380]);
  await page.keyboard.press("Control+z");
  expect(await ys()).toEqual([260, 120, 220, 320]);
  await page.keyboard.down("Alt"); await arrastrar(page, await borde(), [0, 60]); await page.keyboard.up("Alt");
  expect(await ys()).toEqual([320, 120, 220, 320]);
  await page.keyboard.press("Control+z"); await page.evaluate(() => { S.sel = ["f"]; render(); });
  await page.keyboard.press("ArrowDown");
  expect(await ys()).toEqual([270, 120, 230, 330]);
  await arrastrar(page, await aPantalla(page, 470, 170), [0, -300]);                  // el primero de adentro no pasa de las cabezas
  expect(await ys()).toEqual([140, 120, 100, 200]);
});

test("secuencia: una línea termina en × sin mensaje, debajo de lo último que le pasa (17.4.4)", async ({ page }, info) => {
  await abrirCon(page, info, SEC, ...ALT);
  await page.evaluate(() => { S.sel = ["b"]; render(); });
  await page.check("#f-fin");
  const r = await page.evaluate(() => ({ hasta: hastaDe(getNode("b")), cruces: document.querySelectorAll('[data-id="b"] [data-destruccion]').length, frag: rectOf(getNode("f")).b, otra: hastaDe(getNode("c")) }));
  expect(r.cruces).toBe(1); expect(r.hasta).toBeGreaterThan(r.frag); expect(r.otra).toBeGreaterThan(r.hasta - 1);
  expect(await obs(page)).toEqual([]);
  // y con un mensaje a sí misma, la × va en la punta de la flecha
  await page.evaluate(() => { getNode("b").fin = false; S.edges.push(completarRelacion({ id: "9", type: "destruir", from: { id: "c" }, to: { id: "c" }, y: 420 })); commit(); render(); });
  expect(await page.evaluate(() => [hastaDe(getNode("c")), getEdge("9").pts.at(-1).y])).toEqual([440, 440]);
});

test("secuencia: un mensaje entra y otro sale por el borde del marco (17.4.4.3)", async ({ page }, info) => {
  await abrirCon(page, info, SEC, L3);
  const tirar = async (tecla, x1, x2, y) => { await page.keyboard.press("Escape"); await page.keyboard.press(tecla); const p = await aPantalla(page, x1, y), q = await aPantalla(page, x2, y); await arrastrar(page, p, [q.x - p.x, 0]); };
  await tirar("1", 640, 480, 140);                                  // desde afuera del marco
  await tirar("3", 480, 640, 200);
  await page.evaluate(() => { S.edges[0].label = "calcularTotalDeLaCompra(): Real"; S.sel = []; S.selEdges = []; commit(); render(); });
  const r = await page.evaluate(() => { const m = document.querySelector(".marco-uml rect").getBBox(); return { der: m.x + m.width, puntas: S.edges.map((e) => e[e.type === "resp" ? "to" : "from"]), xs: [S.edges[0].pts[0].x, S.edges[1].pts[1].x], circulos: document.querySelectorAll('[data-punta="encontrado"], [data-punta="perdido"]').length,
    rotulo: UML.rotulos(S.edges[0]).map(cajaRotulo)[0] }; });
  expect(r.puntas.every((p) => p.puerta)).toBe(true); expect(r.circulos).toBe(0);
  for (const x of r.xs) expect(Math.abs(x - r.der)).toBeLessThan(.5);
  expect(r.rotulo.r).toBeLessThan(r.der); expect(r.rotulo.l).toBeGreaterThan(480);
  expect((await obs(page)).filter((c) => c === "17.4.3")).toEqual([]);
  // guardado y abierto, igual; sin la puerta, es un mensaje encontrado
  await page.evaluate(() => { const d = JSON.stringify(docDatos()); abrirTexto(d, "x"); S.selEdges = [S.edges[0].id]; render(); });
  expect(await page.evaluate(() => S.edges.map((e) => !!(e.from.puerta || e.to.puerta)))).toEqual([true, true]);
  await page.uncheck("#f-puerta");
  expect(await page.evaluate(() => document.querySelectorAll('[data-punta="encontrado"]').length)).toBe(1);
});

test("secuencia: comparar con el diagrama de clases guardado, agregar lo que falta y deshacerlo (17.12.18.7)", async ({ page }, info) => {
  await abrirCon(page, info, SEC, [["a", "linea", 100, 0, "c : Caja"], ["b", "linea", 320, 0, "k : Cuenta"]], [["1", "sinc", "a", "b", { y: 100, label: "debitar(monto)" }]]);
  await page.click("#b-comparar");
  await expect(page.locator("#mas-cuerpo")).toContainText("No hay un diagrama de clases guardado");
  await page.click("#mas-pie button");
  const ops = () => page.evaluate(() => guardadoDe("clases").doc.nodes.map((n) => n.label + ":" + n.ops));
  await page.evaluate(() => guardarEnOtra("clases", { version: 1, herramienta: "clases", nombre: "Banco", nodes: [{ id: "x", type: "clase", x: 0, y: 0, label: "Caja", ops: "" }, { id: "y", type: "clase", x: 200, y: 0, label: "Cuenta", ops: "+saldo()" }], edges: [] }));
  await page.click("#b-comparar");
  await expect(page.locator("#mas-cuerpo .obs")).toHaveCount(1);
  await expect(page.locator("#mas-cuerpo")).toContainText("«Cuenta» no tiene la operación «debitar»");
  await page.click("[data-agregar]");
  await expect(page.locator("#mas-cuerpo")).toContainText("Coinciden");
  expect(await ops()).toEqual(["Caja:", "Cuenta:+saldo()\n+ debitar(monto)"]);
  await page.click("text=Deshacer lo agregado");
  expect(await ops()).toEqual(["Caja:", "Cuenta:+saldo()"]);
  await page.click("[data-cruce]");                 // la observación lleva al mensaje
  expect(await page.evaluate(() => [S.selEdges, $("#ov-mas").classList.contains("show")])).toEqual([["1"], false]);
  // con un archivo, y uno que no es de clases
  const elegir = async (nombre, d) => { await page.evaluate(() => compararClases()); const [f] = await Promise.all([page.waitForEvent("filechooser"), page.click("#otro-archivo")]); await f.setFiles({ name: nombre, mimeType: "application/json", buffer: Buffer.from(JSON.stringify(d)) }); };
  await elegir("otra.json", { herramienta: "casos", nodes: [] }); await expect(page.locator("#toast")).toContainText("no es un diagrama de clases");
  await elegir("mio.json", { herramienta: "clases", nodes: [{ id: "x", type: "clase", label: "Caja" }, { id: "y", type: "clase", label: "Cuenta", ops: "+debitar(m)" }] });
  await expect(page.locator("#mas-cuerpo")).toContainText("Coinciden"); await expect(page.locator(".fuente")).toContainText("mio");
});

test("casos: con las flechas y al alinear, el sistema también se lleva lo de adentro", async ({ page }, info) => {
  await abrirCon(page, info, CASOS, UC);
  const xs = () => page.evaluate(() => ["s", "u", "a"].map((i) => getNode(i).x));
  await page.evaluate(() => { S.sel = ["s"]; render(); });
  await page.keyboard.press("ArrowRight");
  expect(await xs()).toEqual([430, 340, 60]);
  await page.evaluate(() => { S.sel = ["s", "a"]; alinear("left"); });
  const r = await page.evaluate(() => [rectOf(getNode("s")).l - rectOf(getNode("a")).l, getNode("s").x - getNode("u").x]);
  expect(r).toEqual([0, 90]);
});

/* ======================= rendimiento ======================= */
test("clases: con 60 clases y 80 relaciones, arrastrar una es fluido y abrirlo es rápido", async ({ page }, info) => {
  await abrirCon(page, info, CLASES);
  const r = await page.evaluate(() => {
    const nodes = [], edges = [], t = ["asociacion", "generalizacion", "dependencia", "asociacion"];
    for (let i = 0; i < 60; i++) nodes.push({ id: "n" + i, type: "clase", x: (i % 10) * 260, y: Math.floor(i / 10) * 240, label: "Clase" + i, attrs: "+a: int\n-b: String [0..1]", ops: "+f(x: int): Real" });
    for (let i = 0; i < 80; i++) edges.push({ id: "e" + i, type: t[i % 4], from: { id: "n" + (i % 60), mult: i % 4 ? "" : "1" }, to: { id: "n" + ((i * 7 + 11) % 60) } });
    let t0 = performance.now(); abrirTexto(JSON.stringify({ herramienta: "clases", nodes, edges }), "g"); const abrir = performance.now() - t0;
    const n = getNode("n25"), pasos = [];
    S.sel = ["n25"]; drag = { kind: "move", orig: [], moved: true };
    for (let k = 0; k < 40; k++) { n.x += k % 2 ? 10 : 20; n.y += 10; t0 = performance.now(); render("lienzo"); pasos.push(performance.now() - t0); }
    drag = null; pasos.sort((a, b) => a - b);
    return { abrir, mediana: pasos[20] };
  });
  info.annotations.push({ type: "tiempos", description: JSON.stringify(r) });
  console.log(info.project.name, "abrir", Math.round(r.abrir), "ms; paso", r.mediana.toFixed(1), "ms");
  // el objetivo de SPEC-57 es 16 ms y 500 ms; el límite de la prueba deja aire para una máquina cargada
  expect(r.mediana).toBeLessThan(48); expect(r.abrir).toBeLessThan(1500);
});
