/* ======================= diagrama de secuencia =======================
   Lo que el código común (src/comun y src/uml) necesita saber de esta herramienta. */
const HERRAMIENTA = {
  nombre: "Secuencia",
  titulo: "Diagrama de secuencia",
  clave: "secuencia",                              // autoguardado: uni-tools-autoguardado-secuencia
  nodos: "nodes", conexiones: "edges", selConexiones: "selEdges", etiqueta: "label", tipo: "type",
  // un mensaje perdido o encontrado tiene un solo extremo
  extremos: (e) => [e.from.id, e.to.id].filter(Boolean),
  fondoPNG: () => temaDe("fondo"),
  cancelarArrastre: (d) => cancelarArrastrePropio(d),
  actualizarDerivados: () => acomodar(),
  textos: {
    elementos: "elementos", vacio: "El diagrama está vacío", guardado: "Diagrama guardado", cargado: "Diagrama cargado",
    noEsDoc: "Ese archivo no es un diagrama de secuencia",
    svgSinDatos: "Ese SVG no trae los datos del diagrama adentro",
    doc: "diagrama", dibujo: "diagrama", losElementos: "las líneas de vida",
    despegar: "Para que un elemento se despegue del resto, elegilo y cambiale el color ahí.",
  },
};
let S = { nodes: [], edges: [], sel: [], selEdges: [], snap: true, grid: 10, showGrid: true, zoom: 1, pan: { x: 80, y: 60 },
  tema: null, hoja: null, marco: { ver: true, nombre: "" }, nombre: "secuencia" };
const NOMBRE_DEF = "secuencia";
