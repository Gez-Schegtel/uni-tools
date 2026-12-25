/* ======================= colores y estilos del dibujo =======================
   Los tres diagramas UML usan los mismos. ESTILO_UML es la única tabla: de acá salen la hoja de
   estilos de la página y los atributos del SVG exportado, así que no pueden quedar distintos.
   Un valor "@clave" es un color del diagrama (o el propio del elemento). */
const TEMA_DEF = { relleno: "#ffffff", borde: "#101418", texto: "#101418", linea: "#101418", fondo: "#ffffff" };
const NOMBRE_COLOR = { relleno: "Relleno", borde: "Contorno", texto: "Letras", linea: "Líneas", fondo: "Fondo" };
const LETRA = "Arial, Helvetica, sans-serif";
const ESTILO_UML = {
  "u-caja":   { fill: "@relleno", stroke: "@borde", "stroke-width": 1.4, "stroke-linejoin": "round" },
  "u-raya":   { fill: "none", stroke: "@borde", "stroke-width": 1.2, "stroke-linecap": "round", "stroke-linejoin": "round" },
  "u-grueso": { fill: "none", stroke: "@borde", "stroke-width": 1.7, "stroke-linecap": "round", "stroke-linejoin": "round" },
  "u-vida":   { fill: "none", stroke: "@borde", "stroke-width": 1.1, "stroke-dasharray": "7 5" },
  "u-corte":  { fill: "none", stroke: "@borde", "stroke-width": 1.1, "stroke-dasharray": "6 4" },
  "u-marco":  { fill: "none", stroke: "@borde", "stroke-width": 1.2, "stroke-linejoin": "round" },
  "u-ceja":   { fill: "@fondo", stroke: "@borde", "stroke-width": 1.2, "stroke-linejoin": "round" },
  "u-texto":  { "font-family": LETRA, fill: "@texto", stroke: "none" },
  "u-inverso":{ "font-family": LETRA, fill: "@fondo", stroke: "none" },              // sobre algo pintado con el color de las líneas
  "u-rel":    { fill: "none", stroke: "@linea", "stroke-width": 1.4, "stroke-linejoin": "round" },
  "u-rayada": { "stroke-dasharray": "7 4.5" },
  "u-abierta":{ fill: "none", stroke: "@linea", "stroke-width": 1.4, "stroke-linecap": "round", "stroke-linejoin": "round" },
  "u-hueca":  { fill: "@fondo", stroke: "@linea", "stroke-width": 1.4, "stroke-linejoin": "round" },
  "u-llena":  { fill: "@linea", stroke: "@linea", "stroke-width": 1.4, "stroke-linejoin": "round" },
  // los rótulos de las líneas llevan un halo del color del fondo, para leerse aunque pase otra por atrás
  "u-rotulo": { "font-family": LETRA, fill: "@texto", stroke: "@fondo", "stroke-width": 4, "stroke-linejoin": "round", "paint-order": "stroke" },
  // al exportar, el halo es otro texto atrás: LibreOffice no conoce paint-order y pintaba el borde encima de la letra
  "u-halo":   { "font-family": LETRA, fill: "@fondo", stroke: "@fondo", "stroke-width": 4, "stroke-linejoin": "round" },
};
(function ponerEstilos() {
  const s = document.createElement("style");
  s.textContent = Object.entries(ESTILO_UML).map(([c, at]) => `.${c}{` + Object.entries(at).map(([k, v]) =>
    `${k}:${typeof v === "string" && v[0] === "@" ? `var(--c-${v.slice(1)})` : v}`).join(";") + "}").join("\n");
  // antes que los demás: lo de la selección (uml/estilos.css) tiene que poder pisarlos
  document.head.insertBefore(s, document.head.querySelector("style"));
})();
function aplicarTema() {
  for (const k in TEMA_DEF) svg.style.setProperty("--c-" + k, temaDe(k));
  $("#stage").style.background = temaDe("fondo");
}
/* En el SVG exportado no hay hoja de estilos: cada clase pasa a atributos, con los colores resueltos */
function inlinarEstilos(raiz) {
  raiz.querySelectorAll(".u-rotulo").forEach(t => {
    const h = t.cloneNode(true);
    h.setAttribute("class", "u-halo"); h.setAttribute("data-halo", ""); t.setAttribute("class", "u-texto");
    t.before(h);
  });
  raiz.querySelectorAll("[class]").forEach(e => {
    for (const c of e.getAttribute("class").split(/\s+/)) for (const [k, v] of Object.entries(ESTILO_UML[c] || {}))
      if (!e.hasAttribute(k)) e.setAttribute(k, typeof v === "string" && v[0] === "@" ? varLocal(e, v.slice(1)) : v);
    e.removeAttribute("class");
  });
  resolverVariables(raiz);
}
