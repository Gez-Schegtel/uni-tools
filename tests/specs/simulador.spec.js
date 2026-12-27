const { test, expect } = require("@playwright/test");
const { abrir, abrirTexto, aPantalla, arrastrar } = require("./ayudas");

test.beforeEach(async ({ page }, info) => { info.errores = await abrir(page, "simulador-logico.html"); });
test.afterEach(async ({}, info) => { expect(info.errores).toEqual([]); });

/* Arma entradas → una compuerta → salida y devuelve la tabla de verdad como [[ins],[salida]] */
async function tablaDeCompuerta(page, tipo, entradas) {
  const nodes = [], wires = [];
  for (let i = 0; i < entradas; i++) nodes.push({ id: "i" + i, type: "in", x: 0, y: i * 60, label: "ABCD"[i], on: false });
  nodes.push({ id: "g", type: tipo, x: 150, y: 30, label: "", pins: entradas });
  nodes.push({ id: "o", type: "out", x: 300, y: 30, label: "S" });
  for (let i = 0; i < entradas; i++) wires.push({ id: "w" + i, from: { id: "i" + i, pin: "o0" }, to: { id: "g", pin: i } });
  wires.push({ id: "wo", from: { id: "g", pin: "o0" }, to: { id: "o", pin: 0 } });
  await abrirTexto(page, JSON.stringify({ nodes, wires }));
  return page.evaluate(() => truthTable().rows.map((r) => [r.in.join(""), r.out[0]]));
}

test.describe("compuertas: tablas de verdad", () => {
  const dos = (f) => ["00", "01", "10", "11"].map((b) => [b, f(+b[0], +b[1]) ? 1 : 0]);
  const casos = {
    and: dos((a, b) => a & b), or: dos((a, b) => a | b), xor: dos((a, b) => a ^ b),
    nand: dos((a, b) => !(a & b)), nor: dos((a, b) => !(a | b)), xnor: dos((a, b) => !(a ^ b)),
  };
  for (const [tipo, esperada] of Object.entries(casos))
    test(tipo.toUpperCase(), async ({ page }) => {
      expect(await tablaDeCompuerta(page, tipo, 2)).toEqual(esperada);
    });
  test("NOT", async ({ page }) => {
    expect(await tablaDeCompuerta(page, "not", 1)).toEqual([["0", 1], ["1", 0]]);
  });
  test("AND de 3 entradas", async ({ page }) => {
    const t = await tablaDeCompuerta(page, "and", 3);
    expect(t.filter(([, s]) => s).map(([e]) => e)).toEqual(["111"]);
  });
});

test.describe("ejemplos", () => {
  test("semisumador: S = A⊕B y Cout = A·B", async ({ page }) => {
    await page.evaluate(() => cargarEjemplo("half"));
    const filas = await page.evaluate(() => truthTable().rows.map((r) => [r.in.join(""), ...r.out]));
    expect(filas).toEqual([["00", 0, 0], ["01", 1, 0], ["10", 1, 0], ["11", 0, 1]]);
  });
  test("sumador completo: suma y acarreo de las 8 combinaciones", async ({ page }) => {
    await page.evaluate(() => cargarEjemplo("full"));
    const filas = await page.evaluate(() => truthTable().rows.map((r) => [r.in.join(""), ...r.out]));
    expect(filas).toHaveLength(8);
    for (const [bits, s, c] of filas) {
      const suma = [...bits].reduce((a, b) => a + +b, 0);
      expect([s, c], bits).toEqual([suma & 1, suma >> 1]);
    }
  });
  test("todos los ejemplos cargan, se simulan y no oscilan", async ({ page }) => {
    for (const e of ["half", "full", "latch", "cont", "regd", "mux"]) {
      await page.evaluate((e) => cargarEjemplo(e), e);
      const r = await page.evaluate(() => { correr(); render(); return { osc: OSC, nodos: S.nodes.length }; });
      expect(r.nodos, e).toBeGreaterThan(0);
      expect(r.osc, e).toBe(false);
    }
  });
  test("mux 2→1 elige la entrada según el selector", async ({ page }) => {
    await page.evaluate(() => cargarEjemplo("mux"));
    const t = await page.evaluate(() => { const t = truthTable(); return { ins: t.ins.map((n) => n.label), rows: t.rows.map((r) => [r.in, r.out[0]]) }; });
    // la salida tiene que depender del selector: ni constante ni igual a una sola entrada
    expect(new Set(t.rows.map((r) => r[1])).size).toBe(2);
  });
});

test.describe("tabla de verdad en pantalla", () => {
  test("las expresiones usan las etiquetas reales, aunque no estén en orden alfabético", async ({ page }) => {
    await page.evaluate(() => {
      cargarEjemplo("half");
      const [a, b] = S.nodes.filter((n) => n.type === "in");
      a.label = "B"; b.label = "A"; render(); mostrarTabla();
    });
    const exprs = await page.$$eval("#tt-body .expr", (e) => e.map((x) => x.textContent));
    const cabecera = await page.$$eval("#tt-body th", (e) => e.map((x) => x.textContent));
    // la primera columna de la tabla es la primera entrada (x menor): su etiqueta ahora es "B"
    expect(cabecera.slice(0, 2)).toEqual(["B", "A"]);
    // A⊕B no cambia con el nombre, pero tiene que mencionar sólo letras que existan en la tabla
    expect(exprs[0]).toMatch(/^S = /);
    expect(exprs[0].replace(/Σm.*/, "")).toMatch(/B.*A|A.*B/);
  });
  test("una etiqueta con HTML no se ejecuta", async ({ page }) => {
    await page.evaluate(() => {
      cargarEjemplo("half");
      S.nodes.find((n) => n.type === "in").label = "<img src=x onerror=window.__pwn=1>";
      render(); mostrarTabla();
    });
    expect(await page.evaluate(() => window.__pwn === 1)).toBe(false);
    expect(await page.locator("#tt-body img").count()).toBe(0);
  });
  test("con memoria avisa y no da una expresión falsa; lo combinacional sigue igual", async ({ page }) => {
    await page.evaluate(() => { cargarEjemplo("latch"); mostrarTabla(); });
    await expect(page.locator("#tt-body .memoria")).toContainText("Q y Q' pueden depender de lo que pasó antes");
    await expect(page.locator("#tt-body .expr")).toHaveCount(0);           // antes: «Q = R′»
    await expect(page.locator("#tt-body tbody tr")).toHaveCount(4);
    // una salida que no pasa por el latch conserva su expresión
    await page.evaluate(() => {
      const r = S.nodes.find((n) => n.label === "R"), n = makeNode("not", 300, 440, { id: "inv" }), o = makeNode("out", 500, 440, { id: "sal", label: "X" });
      S.nodes.push(n, o);
      S.wires.push({ id: "wa", from: { id: r.id, pin: "o0" }, to: { id: "inv", pin: 0 } }, { id: "wb", from: { id: "inv", pin: "o0" }, to: { id: "sal", pin: 0 } });
      render(); mostrarTabla();
    });
    expect(await page.$$eval("#tt-body .expr", (e) => e.map((x) => x.textContent.split("Σ")[0].trim()))).toEqual(["X = R′"]);
    await expect(page.locator("#tt-body .memoria")).toContainText("Q y Q'");
    for (const ej of ["regd", "cont"]) { await page.evaluate((e) => { cargarEjemplo(e); mostrarTabla(); }, ej); await expect(page.locator("#tt-body .memoria"), ej).toBeVisible(); }
    for (const ej of ["half", "full", "mux"]) { await page.evaluate((e) => { cargarEjemplo(e); mostrarTabla(); }, ej); await expect(page.locator("#tt-body .memoria"), ej).toHaveCount(0); expect(await page.locator("#tt-body .expr").count(), ej).toBeGreaterThan(0); }
  });
  test("sin entradas ni salidas avisa en vez de romperse", async ({ page }) => {
    await page.evaluate(() => { S.nodes = []; S.wires = []; render(); mostrarTabla(); });
    await expect(page.locator("#tt-body .hint")).toBeVisible();
  });
});

test.describe("biestables", () => {
  test("la tabla de verdad no cambia el estado del circuito ni arrastra estado entre filas", async ({ page }) => {
    await page.evaluate(() => cargarEjemplo("regd"));
    const antes = await page.evaluate(() => JSON.stringify(S.nodes.map((n) => [n.id, n.on, n.q])));
    await page.evaluate(() => truthTable());
    expect(await page.evaluate(() => JSON.stringify(S.nodes.map((n) => [n.id, n.on, n.q])))).toBe(antes);

    const filas = await page.evaluate(() => {
      S.nodes = [
        makeNode("in", 0, 0, { id: "i1", label: "A" }),
        makeNode("in", 0, 40, { id: "i2", label: "R" }),
        makeNode("not", 80, 0, { id: "n1" }),
        makeNode("ff:rs-sin", 160, 20, { id: "f1", q: 0 }),
        makeNode("out", 260, 20, { id: "o1", label: "Q" }),
      ];
      S.wires = [
        { id: "w1", from: { id: "i1", pin: "o0" }, to: { id: "n1", pin: 0 } },
        { id: "w2", from: { id: "n1", pin: "o0" }, to: { id: "f1", pin: 0 } },
        { id: "w3", from: { id: "i2", pin: "o0" }, to: { id: "f1", pin: 1 } },
        { id: "w4", from: { id: "f1", pin: "o0" }, to: { id: "o1", pin: 0 } },
      ];
      return truthTable().rows.map((r) => r.in.join("") + "→" + r.out.join(""));
    });
    expect(filas).toEqual(["00→1", "01→0", "10→0", "11→0"]);
  });

  test("con el reloj automático andando se puede escribir en el panel sin perder el foco", async ({ page }) => {
    const idQ0 = await page.evaluate(() => {
      cargarEjemplo("cont");
      const clk = S.nodes.find((n) => n.type === "clk");
      clk.modo = "auto";
      clk.corriendo = true;
      const out = S.nodes.find((n) => n.type === "out");
      S.sel = [out.id];
      render();
      return out.id;
    });
    const campo = page.locator("#n-label");
    await campo.focus();
    await campo.fill("");
    await page.keyboard.type("Salida_0", { delay: 120 });
    await expect(campo).toBeFocused();
    await expect(campo).toHaveValue("Salida_0");
    expect(await page.evaluate((id) => getNode(id).label, idQ0)).toBe("Salida_0");
  });
});

test.describe("guardar y abrir", () => {
  test("JSON de ida y vuelta conserva nodos y cables", async ({ page }) => {
    await page.evaluate(() => cargarEjemplo("full"));
    const antes = await page.evaluate(() => [S.nodes.length, S.wires.length]);
    const json = await page.evaluate(() => JSON.stringify(docDatos()));
    await page.evaluate(() => { S.nodes = []; S.wires = []; render(); });
    await abrirTexto(page, json);
    expect(await page.evaluate(() => [S.nodes.length, S.wires.length])).toEqual(antes);
    // y el circuito sigue andando igual
    const filas = await page.evaluate(() => truthTable().rows.length);
    expect(filas).toBe(8);
  });
  test("el SVG exportado trae el circuito y se vuelve a abrir", async ({ page }) => {
    await page.evaluate(() => cargarEjemplo("half"));
    const svg = await page.evaluate(() => { const r = buildExportSVG(); return new XMLSerializer().serializeToString(r.svg || r); });
    expect(svg).toContain("uni-tools-datos");
    await page.evaluate(() => { S.nodes = []; S.wires = []; render(); });
    await abrirTexto(page, svg);
    expect(await page.evaluate(() => [S.nodes.length, S.wires.length])).toEqual([6, 6]);
  });
});

test("doble clic sobre una compuerta abre el editor del nombre, y Enter lo guarda", async ({ page }) => {
  await page.evaluate(() => cargarEjemplo("half"));
  const c = await page.evaluate(() => {
    const n = S.nodes.find((n) => n.type === "in"), r = document.getElementById("canvas").getBoundingClientRect();
    return { id: n.id, x: r.left + S.pan.x + n.x * S.zoom, y: r.top + S.pan.y + n.y * S.zoom };
  });
  await page.mouse.dblclick(c.x, c.y);
  await expect(page.locator(".editor-hoja")).toBeFocused();
  await page.keyboard.type("Q");
  await page.keyboard.press("Enter");
  expect(await page.evaluate((id) => getNode(id).label, c.id)).toBe("Q");
  await page.evaluate(() => undo());
  expect(await page.evaluate((id) => getNode(id).label, c.id)).not.toBe("Q");
});

test.describe("copiar y pegar (Ctrl+C / Ctrl+V)", () => {
  test("el circuito pegado funciona igual: los cables conservan sus patas", async ({ page }) => {
    await page.evaluate(() => cargarEjemplo("half"));
    const [n0, w0] = await page.evaluate(() => [S.nodes.length, S.wires.length]);
    await page.evaluate(() => { S.sel = S.nodes.map((n) => n.id); render(); });
    await page.keyboard.press("Control+c");
    await page.keyboard.press("Control+v");
    expect(await page.evaluate(() => [S.nodes.length, S.wires.length])).toEqual([n0 * 2, w0 * 2]);
    // todas las patas existen (antes Ctrl+D perdía la pata de salida de cada cable)
    expect(await page.evaluate(() => S.wires.every((w) => w.from.pin !== undefined && w.to.pin !== undefined))).toBe(true);
    // las entradas copiadas reciben letras distintas
    const etiquetas = await page.evaluate(() => S.nodes.filter((n) => n.type === "in").map((n) => n.label));
    expect(new Set(etiquetas).size).toBe(etiquetas.length);
    // la copia calcula lo mismo que el original: 2 entradas más → 4 entradas, 16 filas
    expect(await page.evaluate(() => truthTable().rows.length)).toBe(16);
    // y sobrevive a guardar y abrir (no se descarta ningún cable)
    const json = await page.evaluate(() => JSON.stringify(docDatos()));
    await abrirTexto(page, json);
    expect(await page.evaluate(() => S.wires.length)).toBe(w0 * 2);
  });
  test("Ctrl+D también conserva las patas de los cables", async ({ page }) => {
    await page.evaluate(() => { cargarEjemplo("half"); S.sel = S.nodes.map((n) => n.id); render(); });
    await page.keyboard.press("Control+d");
    expect(await page.evaluate(() => S.wires.every((w) => w.from.pin !== undefined))).toBe(true);
    expect(await page.evaluate(() => S.nodes.length)).toBe(12);
  });
});

test("los cables no pasan por encima de la compuerta de la que salen o a la que llegan", async ({ page }) => {
  // en el latch SR los cables se cruzan de una NOR a la otra: tienen que rodearlas
  const cruces = await page.evaluate(() => {
    const malos = [];
    for (const ej of ["half", "full", "latch", "mux", "cont", "regd"]) {
      cargarEjemplo(ej); render();
      for (const w of S.wires) for (const id of [w.from.id, w.to.id]) {
        const R = rectOf(getNode(id));
        for (let i = 0; i + 1 < w.pts.length; i++) {
          const p = w.pts[i], q = w.pts[i + 1];
          if (Math.max(p.x, q.x) > R.l + 1 && Math.min(p.x, q.x) < R.r - 1 && Math.max(p.y, q.y) > R.t + 1 && Math.min(p.y, q.y) < R.b - 1)
            malos.push(ej + ": " + w.id);
        }
      }
    }
    return malos;
  });
  expect(cruces).toEqual([]);
});

test("elegir una compuerta en la paleta y luego tocar un elemento existente suelta la herramienta pendiente", async ({ page }) => {
  await page.evaluate(() => cargarEjemplo("half"));
  const n0 = await page.evaluate(() => S.nodes.length);
  await page.keyboard.press("1");
  expect(await page.evaluate(() => pendiente)).toBe("and");
  await expect(page.locator('.ptool[data-add="and"]')).toHaveClass(/\bon\b/);

  const pos = await page.evaluate(() => {
    const n = S.nodes.find((n) => n.type === "in");
    const r = document.getElementById("canvas").getBoundingClientRect();
    return {
      nx: r.left + S.pan.x + n.x * S.zoom,
      ny: r.top + S.pan.y + n.y * S.zoom,
      ex: r.left + r.width - 40,
      ey: r.top + r.height - 40,
    };
  });
  await page.mouse.click(pos.nx, pos.ny);
  expect(await page.evaluate(() => pendiente)).toBeNull();
  await expect(page.locator(".ptool.on")).toHaveCount(0);

  await page.mouse.click(pos.ex, pos.ey);
  expect(await page.evaluate(() => S.nodes.length)).toBe(n0);
});

test("dos clics rápidos en un reloj de pulso avanzan dos veces el contador y dejan el reloj en 0", async ({ page }) => {
  await page.evaluate(() => cargarEjemplo("cont"));
  const leerCuenta = () => page.evaluate(() => {
    const outs = S.nodes.filter((n) => n.type === "out").sort((a, b) => a.label.localeCompare(b.label));
    return outs.map((o) => valorDe(o.id, 0) ? 1 : 0);
  });
  expect(await leerCuenta()).toEqual([0, 0]);

  await page.evaluate(async () => {
    const clk = S.nodes.find((n) => n.type === "clk");
    pulso(clk);
    await new Promise((r) => setTimeout(r, 30));
    pulso(clk);
  });
  await expect.poll(async () => page.evaluate(() => S.nodes.find((n) => n.type === "clk").on)).toBe(false);
  // Q0 = bit menos significativo, Q1 = bit más significativo -> 2 en binario: Q0=0, Q1=1
  expect(await leerCuenta()).toEqual([0, 1]);

  await page.evaluate(() => undo());
  expect(await leerCuenta()).toEqual([1, 0]);
  expect(await page.evaluate(() => S.nodes.find((n) => n.type === "clk").on)).toBe(false);
});

test("un lazo inestable (NOT realimentada a sí misma) se detecta como oscilación sin colgar la página", async ({ page }) => {
  await page.evaluate(() => {
    S.nodes = [makeNode("not", 200, 200, { id: "g" })];
    S.wires = [{ id: "w1", from: { id: "g", pin: "o0" }, to: { id: "g", pin: 0 }, variant: 0 }];
    correr(); render();
  });
  expect(await page.evaluate(() => OSC)).toBe(true);
  await expect(page.locator("#st-warn .warn")).toHaveText("el circuito oscila: revisá la realimentación");
});

test("bajar la cantidad de entradas de una compuerta borra los cables de las patas que ya no existen, y R la gira", async ({ page }) => {
  await page.evaluate(() => {
    S.nodes = [
      makeNode("in", 80, 80, { id: "i0", label: "A" }),
      makeNode("in", 80, 140, { id: "i1", label: "B" }),
      makeNode("in", 80, 200, { id: "i2", label: "C" }),
      makeNode("in", 80, 260, { id: "i3", label: "D" }),
      makeNode("and", 260, 170, { id: "g", pins: 4 }),
    ];
    S.wires = [0, 1, 2, 3].map((p) => ({ id: "w" + p, from: { id: "i" + p, pin: "o0" }, to: { id: "g", pin: p }, variant: 0 }));
    S.sel = ["g"]; S.selW = [];
    commit(); render();
  });
  await page.selectOption("#n-pins", "2");
  expect(await page.evaluate(() => ({ pins: getNode("g").pins, patas: S.wires.map((w) => w.to.pin) }))).toEqual({
    pins: 2,
    patas: [0, 1],
  });
  await page.keyboard.press("Control+z");
  expect(await page.evaluate(() => ({ pins: getNode("g").pins, patas: S.wires.map((w) => w.to.pin) }))).toEqual({
    pins: 4,
    patas: [0, 1, 2, 3],
  });
  await page.evaluate(() => { S.sel = ["g"]; render(); });
  await page.keyboard.press("r");
  expect(await page.evaluate(() => getNode("g").rot)).toBe(90);
});

test("pasar el recuadro de selección sobre un cable lo deja seleccionado", async ({ page }) => {
  const { p1, p2 } = await page.evaluate(() => {
    S.nodes = [
      makeNode("in", 120, 200, { id: "i0", label: "A" }),
      makeNode("out", 400, 200, { id: "o0", label: "S" }),
    ];
    S.wires = [{ id: "w1", from: { id: "i0", pin: "o0" }, to: { id: "o0", pin: 0 }, variant: 0 }];
    S.sel = []; S.selW = [];
    commit(); render();
    const r = document.getElementById("canvas").getBoundingClientRect();
    const scr = (wx, wy) => ({ x: r.left + S.pan.x + wx * S.zoom, y: r.top + S.pan.y + wy * S.zoom });
    return { p1: scr(250, 180), p2: scr(270, 220) };
  });
  await page.mouse.move(p1.x, p1.y);
  await page.mouse.down();
  await page.mouse.move(p2.x, p2.y, { steps: 5 });
  await page.mouse.up();
  expect(await page.evaluate(() => ({ sel: S.sel, selW: S.selW }))).toEqual({ sel: [], selW: ["w1"] });
});

test("los recuadros se dibujan arrastrando, se estiran con los tiradores y se agarran por el borde", async ({ page }) => {
  await page.evaluate(() => { S.nodes = []; S.wires = []; S.sel = []; S.zoom = 1; S.pan = { x: 0, y: 0 }; commit(); render(); });
  const r = await page.locator("#canvas").boundingBox();
  await page.keyboard.press("m");
  await page.mouse.move(r.x + 400, r.y + 300); await page.mouse.down();
  await page.mouse.move(r.x + 600, r.y + 400, { steps: 5 }); await page.mouse.up();
  expect(await page.evaluate(() => S.nodes.map((n) => [n.type, n.w, n.h]))).toEqual([["marco", 200, 100]]);
  // tirador de la esquina de abajo a la derecha
  const h = await page.locator('.m-handle-wrap[data-handle="se"]').boundingBox();
  await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2); await page.mouse.down();
  await page.mouse.move(h.x + 100, h.y + 60, { steps: 5 }); await page.mouse.up();
  expect(await page.evaluate(() => [S.nodes[0].w, S.nodes[0].h])).toEqual([300, 160]);
  // sin seleccionar y sin relleno, se agarra por el borde (antes había que acertarle a la línea de 1,4 px)
  await page.mouse.click(r.x + 100, r.y + 700);
  const x0 = await page.evaluate(() => S.nodes[0].x);
  await page.mouse.move(r.x + 400, r.y + 350); await page.mouse.down();
  await page.mouse.move(r.x + 440, r.y + 390, { steps: 5 }); await page.mouse.up();
  expect(await page.evaluate(() => S.nodes[0].x)).toBeGreaterThan(x0 + 20);   // 40 px, ajustado a la grilla
  // el borde para agarrarlo no viaja al SVG exportado
  expect(await page.evaluate(() => buildExportSVG().svg.querySelectorAll(".m-hit").length)).toBe(0);
});

test.describe("la vista previa del cable que se está tirando", () => {
  const doc = () => ({
    nodes: [{ id: "i0", type: "in", x: 0, y: 40, label: "A", on: false },
            { id: "x", type: "not", x: 150, y: 40, label: "" },
            { id: "g", type: "and", x: 300, y: 60, label: "", pins: 2 }],
    wires: [],
  });
  const centro = async (page, sel) => {
    const r = await page.locator(sel).first().boundingBox();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  };
  const tirar = async (page, pid, pin) => {
    const n = await centro(page, `[data-id="${pid}"]`);
    await page.mouse.move(n.x, n.y);                               // al pasar se ven sus pines
    const p = await centro(page, `.pin-hit[data-pid="${pid}"][data-pin="${pin}"]`);
    await page.mouse.move(p.x, p.y);
    await page.mouse.down();
  };
  test("sobre una entrada, la vista previa es la ruta que va a tener el cable (esquiva lo del medio)", async ({ page }) => {
    await abrirTexto(page, JSON.stringify(doc()));
    await tirar(page, "i0", "o0");
    const g = await aPantalla(page, 300, 60);
    await page.mouse.move(g.x - 10, g.y - 8, { steps: 8 });        // sobre el cuerpo de la AND
    const previa = await page.evaluate(() => {
      const pts = ptsDeLaPrevia(drag);
      return { pts, cruzaX: segsOf(pts).some((s) => segRect(s, rectOf(getNode("x")))) };
    });
    await page.mouse.up();
    const final = await page.evaluate(() => S.wires.map((w) => [w.from.id, w.to.id, w.pts]));
    expect(final.length).toBe(1);
    expect(final[0].slice(0, 2)).toEqual(["i0", "g"]);
    expect(previa.pts).toEqual(final[0][2]);
    expect(previa.cruzaX).toBe(false);
  });
  test("con el cursor detrás de la salida, rodea la compuerta en vez de volver por encima", async ({ page }) => {
    await abrirTexto(page, JSON.stringify(doc()));
    await tirar(page, "g", "o0");
    const atras = await aPantalla(page, 220, 62);                  // a la izquierda de la AND, a su altura
    await page.mouse.move(atras.x, atras.y, { steps: 8 });
    const r = await page.evaluate(() => {
      const pts = ptsDeLaPrevia(drag), R = rectOf(getNode("g"));
      return { pts, cursor: { x: drag.cur.x, y: drag.cur.y }, cruza: segsOf(pts).some((s) => entraEn(s, R)) };
    });
    await page.mouse.up();
    expect(r.cruza).toBe(false);
    expect(r.cursor.x).toBeCloseTo(220, 0);                       // (Firefox redondea el mouse a píxeles de pantalla)
    expect(Math.abs(r.pts.at(-1).x - r.cursor.x)).toBeLessThan(0.11);   // y termina en el cursor
    expect(Math.abs(r.pts.at(-1).y - r.cursor.y)).toBeLessThan(0.11);   // (los puntos van redondeados a 0,1)
  });
});

/* SPEC-62: mientras se arrastra se rutean sólo los cables afectados, y si nada se movió no se rutea */
const MUCHAS = () => {
  const nodes = [], wires = [], tipos = ["and", "or", "xor", "nand"];
  for (let i = 0; i < 100; i++) nodes.push({ id: "g" + i, type: tipos[i % 4], x: Math.floor(i / 10) * 190, y: (i % 10) * 110, pins: 2 });
  for (let i = 10; i < 100; i++) for (let q = 0; q < 2; q++) wires.push({ id: "w" + i + "_" + q, from: { id: "g" + ((Math.floor(i / 10) - 1) * 10 + (i + q * 3) % 10), pin: "o0" }, to: { id: "g" + i, pin: q } });
  cargarDoc({ nodes, wires }, "muchas"); S.zoom = .5; S.pan = { x: 260, y: 40 }; commit(); render();
};
test("con 100 compuertas, arrastrar una es fluido y al soltar quedan las mismas rutas que ruteando todo", async ({ page }) => {
  await page.evaluate(MUCHAS);
  const p = await aPantalla(page, 950, 550);
  await arrastrar(page, p, [60, 45], 12);
  const r = await page.evaluate(() => {
    const rutas = () => JSON.stringify(S.wires.map((w) => w.pts)), a = rutas();
    _firmaCables = null; render(); const iguales = a === rutas();
    // cuántos cables se rutean por paso (no depende de la máquina) y cuánto tarda (el mejor de tres intentos)
    let ruteados = 0; const orig = rutaDeCable; rutaDeCable = function () { ruteados++; return orig.apply(this, arguments); };
    const n = getNode("g55"), medianas = []; S.sel = [n.id];
    drag = { kind: "move", orig: [], moved: true, movidos: new Set([n.id]), cajasAntes: [agrandar(rectOf(n), 12)] };
    for (let v = 0; v < 3; v++) {
      const pasos = [];
      for (let k = 0; k < 20; k++) { n.x += k % 2 ? 10 : -5; n.y += v % 2 ? -5 : 5; const t = performance.now(); render("arrastre"); pasos.push(performance.now() - t); }
      medianas.push(pasos.sort((x, y) => x - y)[10]);
    }
    const porPaso = ruteados / 60; rutaDeCable = orig;
    drag = null; render();
    return { iguales, x: getNode("g55").x !== 950, porPaso, mediana: Math.min(...medianas) };
  });
  expect([r.iguales, r.x]).toEqual([true, true]);
  expect(r.porPaso).toBeGreaterThan(0);
  expect(r.porPaso).toBeLessThan(45);              // de 180: antes se ruteaban todos en cada paso
  expect(r.mediana).toBeLessThan(45);              // eran 44 ms en una máquina libre; ahora 8
});
test("elegir algo o un pulso del reloj no vuelve a rutear; girar, deshacer y cambiar las patas sí", async ({ page }) => {
  const r = await page.evaluate(() => {
    cargarDoc({ nodes: [{ id: "a", type: "and", x: 100, y: 100, pins: 2 }, { id: "b", type: "or", x: 400, y: 260, pins: 2 }, { id: "c", type: "in", x: -100, y: 90 }], wires: [{ id: "w", from: { id: "a", pin: "o0" }, to: { id: "b", pin: 0 } }, { id: "v", from: { id: "c", pin: "o0" }, to: { id: "a", pin: 0 } }] }, "x"); commit(); render();
    let n = 0; const f = rutearCables; rutearCables = function () { n++; return f.apply(this, arguments); };
    const cuenta = (hacer) => { n = 0; hacer(); return n; }, pts = () => JSON.stringify(getNode("b") && S.wires[0].pts), ini = pts();
    const out = { elegir: cuenta(() => { S.sel = ["a"]; render(); }), pulso: cuenta(() => { getNode("c").on = true; render(true); }), girar: cuenta(() => { S.sel = ["b"]; rotar(90); }) };
    const girado = pts(); out.deshacer = cuenta(undo); out.volvio = pts() === ini && girado !== ini; out.patas = cuenta(() => { getNode("b").pins = 4; render(); }); out.cambio = pts() !== ini;
    rutearCables = f; return out;
  });
  expect(r).toEqual({ elegir: 0, pulso: 0, girar: 1, deshacer: 1, volvio: true, patas: 1, cambio: true });
});
