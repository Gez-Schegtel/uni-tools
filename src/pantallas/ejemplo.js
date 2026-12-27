/* ======================= ejemplo =======================
   Un alquiler de bicicletas: el informe con su Warnier-Orr y una pantalla con sus decisiones. Usa toda
   la paleta y no tiene observaciones. Los elementos se dan por su esquina de arriba a la izquierda. */
function cargarEjemplo() {
  const nodes = [], edges = [];
  const n = (id, type, x, y, label, mas) => { const o = nuevoNodo(type, 0, 0, Object.assign({ label }, mas)); o.id = id; o.x = x + o.w / 2; o.y = y + o.h / 2; nodes.push(guardable(o)); };
  const une = (id, d, a) => edges.push({ id, type: "ancla", from: { id: d }, to: { id: a } });
  n("i0", "hoja", 0, 0, "Alquileres por estación", { clase: "informe", papel: "a4-h", w: 560, h: 400 });
  n("i1", "imagen", 20, 20, "Logo", { w: 60, h: 40 });
  n("i2", "texto", 100, 20, "Alquileres por estación", { tam: "16", negrita: true });
  n("i3", "texto", 100, 50, "Mes"); n("i4", "dato", 140, 50, "Mes", { w: 100, medida: "X(10)" });
  n("i5", "texto", 360, 20, "Página", { lado: "izquierda" }); n("i6", "dato", 440, 20, "Número de página / Total de páginas", { w: 100, partes: "pagina", medida: "9(3)" });
  n("i7", "texto", 360, 50, "Emitido el"); n("i8", "dato", 440, 50, "Fecha de emisión", { w: 100, partes: "fecha" });
  n("i9", "raya", 20, 80, "", { w: 520, trazo: "gruesa" });
  n("i10", "texto", 20, 100, "Estación", { negrita: true }); n("i11", "dato", 100, 100, "Estación", { w: 200, medida: "X(25)" });
  n("i12", "detalle", 20, 130, "Bicicleta | Fecha de retiro | Horas | Importe\n9(4) | 99/99/9999 | 9(2) | 9(6),99", { w: 520 });
  n("i13", "texto", 340, 230, "Total de la estación"); n("i14", "dato", 480, 230, "Subtotal", { w: 60, ver: false, medida: "9(7),99" });
  n("i15", "raya", 20, 260, "", { w: 520, trazo: "punteada" });
  n("i16", "texto", 260, 275, "⋮");
  n("i17", "raya", 20, 310, "", { w: 520, trazo: "gruesa" });
  n("i18", "texto", 340, 330, "Total general", { negrita: true }); n("i19", "dato", 460, 330, "Total general", { w: 80, ver: false, medida: "9(8),99" });
  n("w1", "warnier", 620, 20, `Alquileres por estación
  Cabecera
    Mes
    Fecha de emisión
  Cuerpo
    Página (p veces)
      Cabecera
        Número de página
        Total de páginas
      Cuerpo
        Corte por estación (e veces)
          Cabecera
            Estación
          Cuerpo
            Alquiler (a veces)
              Bicicleta
              Fecha de retiro
              Horas
              Importe
          Pie
            Subtotal
  Pie
    Total general`);
  n("p0", "hoja", 0, 460, "Alquilar una bicicleta", { clase: "pantalla", w: 560, h: 460 });
  n("p1", "imagen", 20, 500, "Logo", { w: 60, h: 40 });
  n("p2", "texto", 100, 510, "Alquilar una bicicleta", { tam: "20", negrita: true }); n("p3", "texto", 500, 510, "Salir", { enlace: true });
  n("p4", "grupo", 20, 560, "Cuándo y dónde", { w: 520, h: 120 });
  n("p5", "campo", 40, 600, "Estación de retiro", { clase: "lista", valor: "Costanera", w: 220, obligatorio: true });
  n("p7", "opciones", 280, 600, "Horas", { items: "* 2\n4", fila: true });
  n("p6", "campo", 400, 600, "Día", { clase: "fecha", valor: "14/11/2027", w: 120, obligatorio: true });
  n("p8", "tabla", 20, 700, "Elegir | Bicicleta | Rodado | Por hora\n(x) | Urbana | 28 | $ 1.500\n( ) | De montaña | 29 | $ 2.200", { w: 520 });
  n("p9", "texto", 20, 800, "* Obligatorio", { tam: "11" });
  n("p10", "boton", 20, 860, "Volver"); n("p11", "boton", 360, 860, "Confirmar por $ 3.000", { principal: true });
  n("d1", "decision", 620, 520, "La fecha se elige de un calendario que sólo ofrece los días con bicicletas: evita el error en vez de avisarlo.", { w: 280 });
  n("d2", "decision", 620, 640, "Una tabla permite comparar las bicicletas sin abrir cada una.", { w: 280 });
  n("d3", "decision", 620, 760, "Un solo botón principal, que dice lo que hace y cuánto se va a pagar.", { w: 280 });
  une("a1", "d1", "p6"); une("a2", "d2", "p8"); une("a3", "d3", "p11");
  cargarDoc({ nodes, edges }, S.nombre);
}
