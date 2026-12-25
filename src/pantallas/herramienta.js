/* ======================= informes y pantallas =======================
   Lo que el código común (src/comun y src/uml) necesita saber de esta herramienta. */
const HERRAMIENTA = {
  nombre: "Informes y pantallas",
  titulo: "Informes y pantallas",
  clave: "pantallas",                              // autoguardado: uni-tools-autoguardado-pantallas
  nodos: "nodes", conexiones: "edges", selConexiones: "selEdges", etiqueta: "label", tipo: "type",
  extremos: (e) => [e.from.id, e.to.id],
  fondoPNG: () => temaDe("fondo"),
  cancelarArrastre: (d) => cancelarArrastrePropio(d),
  textos: {
    elementos: "elementos", vacio: "No hay nada dibujado", guardado: "Diseño guardado", cargado: "Diseño cargado",
    noEsDoc: "Ese archivo no es un diseño de informes y pantallas",
    svgSinDatos: "Ese SVG no trae los datos del diseño adentro",
    doc: "diseño", dibujo: "diseño", losElementos: "los elementos",
    despegar: "Para que un elemento se despegue del resto, elegilo y cambiale el color ahí.",
  },
};
let S = { nodes: [], edges: [], sel: [], selEdges: [], snap: true, grid: 10, showGrid: true, zoom: 1, pan: { x: 80, y: 60 },
  tema: null, hoja: null, marco: { ver: false, nombre: "" }, nombre: "informes-y-pantallas" };
const NOMBRE_DEF = "informes-y-pantallas";
