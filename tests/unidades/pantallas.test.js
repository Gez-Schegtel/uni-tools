/* Informes y pantallas (SPEC-70): lo que se escribe del Warnier-Orr, lo que se revisa y la
   comparación con el layout. Sin navegador. */
const test = require("node:test"), assert = require("node:assert/strict");
const { cargar, clonar } = require("./cargar");
const P = cargar("src/pantallas/warnier.js", "src/pantallas/reglas.js");
const igual = (a, b) => assert.deepStrictEqual(clonar(a), b);
const forma = (n) => [n.sep + n.nombre + (n.veces ? ` (${n.veces})` : ""), ...n.hijos.map(forma)];

const VENTAS = `Ventas del mes
  Cabecera
    Mes
    Fecha de emisión
  Cuerpo
    Página (p veces)
      Cabecera
        Número de página
        Total de páginas
      Cuerpo
        Sucursal (s veces)
          Cabecera
            Sucursal
          Cuerpo
            Venta (v veces)
              Producto
              Importe (ARS)
          Pie
            Subtotal
  Pie
    Total general`;

test("la sangría dice qué va adentro de qué y lo que no dice cuántas es una vez", () => {
  igual(forma(P.leerWarnier("Informe\n  Cabecera\n    Fecha\n  Cuerpo\n    Línea (n veces)\n      Código\n  Pie").raiz),
    ["Informe", ["Cabecera (1 vez)", ["Fecha (1 vez)"]], ["Cuerpo (1 vez)", ["Línea (n veces)", ["Código (1 vez)"]]], ["Pie (1 vez)"]]);
  // con tabuladores, con viñetas, con renglones vacíos y con sangrías desparejas
  igual(forma(P.leerWarnier("Informe\n\n\t- Cuerpo\n\t\t\tLínea (L)\n\t\t- Otra\n\tPie").raiz), ["Informe", ["Cuerpo (1 vez)", ["Línea (L veces)"], ["Otra (1 vez)"]], ["Pie (1 vez)"]]);
});

test("cuántas veces: con palabras, abreviado, y sin confundirlo con una unidad", () => {
  const v = (t) => { const r = P.leerVeces(t); return [r.nombre, r.veces]; };
  igual(["Página (p veces)", "Línea (n)", "Fecha (1 vez)", "Debe (0, 1)", "Línea ( 12 veces )", "Ítem (1..n veces)", "Importe (ARS)", "Fecha (dd/mm)", "Peso (kg)"].map(v),
    [["Página", "p veces"], ["Línea", "n veces"], ["Fecha", "1 vez"], ["Debe", "0,1 vez"], ["Línea", "12 veces"], ["Ítem", "1..n veces"], ["Importe (ARS)", ""], ["Fecha (dd/mm)", ""], ["Peso (kg)", ""]]);
});

test("alternancia y concurrencia", () => {
  igual(forma(P.leerWarnier("Monto\n  Debe\n  o\n  Haber\n  Saldo").raiz), ["Monto", ["Debe (0,1 vez)"], ["⊕Haber (0,1 vez)"], ["Saldo (1 vez)"]]);
  igual(forma(P.leerWarnier("Aviso\n  Correo\n  +\n  Mensaje").raiz), ["Aviso", ["Correo (1 vez)"], ["+Mensaje (1 vez)"]]);
  assert.match(P.leerWarnier("A\n  o\n  B").errores[0], /Renglón 2/); assert.match(P.leerWarnier("A\n  B\n  o").errores[0], /falta el otro/);
});

test("un informe completo no tiene observaciones; a uno al que le falta algo se le dice qué", () => {
  igual(P.revisarWarnier(VENTAS), []);
  const dice = (t) => P.revisarWarnier(t).map((o) => o.texto).join("\n"), sin = (re) => VENTAS.split("\n").filter((l) => !re.test(l)).join("\n");
  assert.match(dice(""), /primer renglón/);
  assert.match(dice("Informe\n  Cuerpo\n    Línea (n veces)\n      Código"), /falta la cabecera y el pie[\s\S]*nivel de página/);
  assert.match(dice("Informe\n  Cabecera\n    Fecha\n  Cuerpo\n    Código\n  Pie\n    Total"), /Nada se repite/);
  assert.match(dice(VENTAS.replace("(p veces)", "")), /«Página» se repite/);
  assert.match(dice(VENTAS.replace("  Cuerpo\n    P", "  Cuerpo (2 veces)\n    P")), /«Cuerpo» de «Ventas del mes» va 1 vez/);
  assert.match(dice(sin(/^ {10}Pie|Subtotal/)), /«Sucursal» es un corte de control: le falta el pie \(el subtotal\)/);
  assert.match(dice(sin(/Total general/)), /«Pie» de «Ventas del mes» es una sección/);
  assert.match(dice(VENTAS + "\n    Debe (1 vez)\n    o\n    Haber"), /«Debe» es una alternativa/);
});

test("contra el layout: lo que falta, lo que sobra y lo que es fijo", () => {
  const datos = ["Mes", "Fecha de emision", "Nro. de página", "Total de páginas", "SUCURSAL", "Producto", "Importe (ARS)", "Subtotal", "Total general"];
  igual(P.compararConLayout(VENTAS, { datos, fijos: ["Sucursal"] }), []);
  const r = P.compararConLayout(VENTAS + "\n    Ventas\n    Vendedor", { datos: datos.concat("Cantidad"), fijos: ["Ventas"] });
  assert.equal(r.length, 3); assert.match(r[0], /Está en el layout y no en el Warnier-Orr: «Cantidad»/); assert.match(r[1], /texto fijo del layout: «Ventas»/); assert.match(r[2], /no en el layout: «Vendedor»/);
});

/* Elementos puestos en una hoja: adentro es todo lo que no diga «suelto» */
const nodo = (id, type, mas) => ({ id, type, x: 0, y: 0, w: 10, h: 10, label: "", ...mas });
const revisar = (nodes) => P.revisarPantallas(nodes, [], (n) => (n.type === "hoja" || n.suelto ? "" : "h")).map((o) => `${o.id} ${o.nivel === "error" ? "!" : ""}${o.clausula}: ${o.texto}`);
const enFila = (l) => l.map((n, i) => (n.type === "hoja" ? n : { ...n, x: i * 100 }));
const PANTALLA = () => enFila([nodo("h", "hoja", { clase: "pantalla", label: "Reservar" }), nodo("t", "texto", { label: "Reservar un turno", tam: "18", negrita: true }), nodo("c", "campo", { label: "Documento" }),
  nodo("v", "boton", { label: "Volver" }), nodo("b", "boton", { label: "Confirmar el turno", principal: true }), nodo("d", "decision", { label: "Un solo botón principal", suelto: true })]);

test("una pantalla completa no tiene observaciones, y cada falta nombra de dónde sale", () => {
  igual(revisar(PANTALLA()), []);
  const con = (id, mas) => revisar(PANTALLA().map((n) => (n.id === id ? { ...n, ...mas } : n))).join("\n"), sin = (id) => revisar(PANTALLA().filter((n) => n.id !== id)).join("\n");
  assert.match(con("c", { label: " " }), /^c !WCAG 2\.2, 3\.3\.2/); assert.match(con("b", { label: "" }), /^b !WCAG 2\.2, 4\.1\.2/);
  assert.match(con("b", { label: "Aceptar" }), /^b WCAG 2\.2, 2\.4\.6: «Aceptar» no dice/); assert.match(con("v", { principal: true }), /^h Nielsen, 8: .*más de un botón principal/);
  assert.match(sin("v"), /Nielsen, 3: .*volver/); assert.match(sin("t"), /WCAG 2\.2, 2\.4\.2/); assert.match(sin("d"), /^h diseño: /);
  assert.match(con("c", { suelto: true }), /«Documento» no está entero/);
  assert.match(revisar(PANTALLA().concat(nodo("i", "imagen", { x: 900 }))).join(), /^i !WCAG 2\.2, 1\.1\.1/);
});

test("las opciones: marcar, de una sola y de varias", () => {
  igual(P.opcionesDeLista("* Efectivo\n( ) Tarjeta\n(x) Cheque\n\n[ ] Otro\nMixto"), [{ si: true, t: "Efectivo" }, { si: false, t: "Tarjeta" }, { si: true, t: "Cheque" }, { si: false, t: "Otro" }, { si: false, t: "Mixto" }]);
  const con = (items, varias) => revisar(PANTALLA().concat(nodo("o", "opciones", { label: "Pago", items, varias, x: 900 }))).join("\n");
  assert.match(con("* A\n* B"), /^o !Nielsen, 4: .*excluyentes/); assert.equal(con("* A\n* B", true), ""); assert.match(con("A"), /una sola opción/); assert.match(con("abcdefgh".split("").join("\n")), /lista desplegable/);
});

test("un informe: título, página, fecha y los elementos que se pisan", () => {
  const base = [nodo("h", "hoja", { clase: "informe", papel: "a4", label: "Ventas" }), nodo("t", "texto", { label: "Ventas", negrita: true }), nodo("p", "dato", { label: "Número de página / Total de páginas", partes: "pagina" }), nodo("f", "dato", { label: "Emisión", partes: "fecha" }), nodo("l", "detalle", { label: "Código | Importe" })];
  igual(revisar(enFila(base)), []);
  const r = revisar(enFila([base[0], nodo("x", "dato", { label: "Total" })])).join("\n");
  for (const t of [/no se ve el título/, /número de página/, /fecha de emisión/]) assert.match(r, t);
  assert.match(revisar(base.map((n) => (n.id === "l" ? { ...n, x: 500 } : n.id === "f" ? { ...n, x: 300 } : n))).join("\n"), /^p layout: .* se pisa con «Ventas»$/);
  igual(P.datosDelLayout(base).datos, ["Número de página", "Total de páginas", "Emisión", "Código", "Importe"]);
});
test("un informe dice en qué papel va y, si se empezó a poner la dimensión de los datos, dónde falta", () => {
  const con = (papel, detalle, medida) => [nodo("h", "hoja", { clase: "informe", papel, label: "Ventas" }), nodo("t", "texto", { label: "Ventas", negrita: true }), nodo("p", "dato", { label: "Número de página / Total de páginas", partes: "pagina" }),
    nodo("f", "dato", { label: "Emisión", partes: "fecha" }), nodo("s", "dato", { label: "Sucursal", partes: "una", medida }), nodo("l", "detalle", { label: detalle })];
  igual(revisar(enFila(con("", "Código | Importe", ""))), ["h layout: «Ventas»: falta decir el tamaño y la orientación de la hoja"]);
  igual(revisar(enFila(con("a4", "Código | Importe", ""))), []);                              // sin ninguna, no se pide
  igual(revisar(enFila(con("a4", "Código | Importe\n9(6) | 9(8),99", "X(20)"))), []);
  igual(revisar(enFila(con("a4", "Código | Importe\n9(6)", ""))), ["h layout: «Ventas»: falta la dimensión de «Sucursal», «Importe»"]);
  const l = con("a4", "Código | Importe\n9(6) | 9(8),99 | de más", "")[5];
  igual(P.columnasDe(l), ["Código", "Importe"]); igual(P.dimensionesDe(l), ["9(6)", "9(8),99"]); igual(P.datosDelLayout([l]).datos, ["Código", "Importe"]);
});
