/* ======================= diagrama de clases =======================
   Lo que el código común (src/comun y src/uml) necesita saber de esta herramienta. */
const HERRAMIENTA = {
  nombre: "Clases",
  titulo: "Diagrama de clases",
  clave: "clases",                                 // autoguardado: uni-tools-autoguardado-clases
  nodos: "nodes", conexiones: "edges", selConexiones: "selEdges", etiqueta: "label", tipo: "type",
  extremos: (e) => [e.from.id, e.to.id],
  // hacia dónde sale cada extremo; una línea recta no tiene tramos para correr
  direcciones: (e) => esRecta(e) || !e.from.port ? null : { dA: dirOf(e.from.port), dB: dirOf(e.to.port) },
  fondoPNG: () => temaDe("fondo"),
  cancelarArrastre: (d) => cancelarArrastrePropio(d),
  textos: {
    elementos: "elementos", vacio: "El diagrama está vacío", guardado: "Diagrama guardado", cargado: "Diagrama cargado",
    noEsDoc: "Ese archivo no es un diagrama de clases",
    svgSinDatos: "Ese SVG no trae los datos del diagrama adentro",
    doc: "diagrama", dibujo: "diagrama", losElementos: "las clases",
    despegar: "Para que una clase se despegue del resto, elegila y cambiale el color ahí.",
  },
};
let S = { nodes: [], edges: [], sel: [], selEdges: [], snap: true, grid: 10, showGrid: true, zoom: 1, pan: { x: 80, y: 60 },
  tema: null, hoja: null, marco: { ver: false, nombre: "" }, nombre: "clases" };
const NOMBRE_DEF = "clases";
