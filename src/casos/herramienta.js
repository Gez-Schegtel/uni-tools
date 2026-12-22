/* ======================= diagrama de casos de uso =======================
   Lo que el código común (src/comun y src/uml) necesita saber de esta herramienta. */
const HERRAMIENTA = {
  nombre: "Casos de uso",
  titulo: "Diagrama de casos de uso",
  clave: "casos",                                  // autoguardado: uni-tools-autoguardado-casos
  nodos: "nodes", conexiones: "edges", selConexiones: "selEdges", etiqueta: "label", tipo: "type",
  extremos: (e) => [e.from.id, e.to.id],
  fondoPNG: () => temaDe("fondo"),
  cancelarArrastre: (d) => cancelarArrastrePropio(d),
  textos: {
    elementos: "elementos", vacio: "El diagrama está vacío", guardado: "Diagrama guardado", cargado: "Diagrama cargado",
    noEsDoc: "Ese archivo no es un diagrama de casos de uso",
    svgSinDatos: "Ese SVG no trae los datos del diagrama adentro",
    doc: "diagrama", dibujo: "diagrama", losElementos: "los elementos",
    despegar: "Para que un elemento se despegue del resto, elegilo y cambiale el color ahí.",
  },
};
let S = { nodes: [], edges: [], sel: [], selEdges: [], snap: true, grid: 10, showGrid: true, zoom: 1, pan: { x: 80, y: 60 },
  tema: null, hoja: null, marco: { ver: false, nombre: "" }, nombre: "casos-de-uso" };
const NOMBRE_DEF = "casos-de-uso";
