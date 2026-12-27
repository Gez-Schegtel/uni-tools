/* ======================= exportar ======================= */
/* Lo que dice estilos.css de cada clase del dibujo, para dejarlo escrito en el elemento: el SVG se
   ve igual en cualquier programa. "@clave" es el color que le toca a ese elemento. */
const LETRA_EXPORT = { "font-family": "Arial,Helvetica,sans-serif", fill: "@texto", "text-anchor": "middle", "dominant-baseline": "central" };
const ESTILO_EXPORT = {
  "n-shape": { fill: "@relleno", stroke: "@borde", "stroke-width": 1.6 },
  "n-label": LETRA_EXPORT, "n-sign": LETRA_EXPORT, "e-label": Object.assign({}, LETRA_EXPORT, { "font-size": 11 }),
  "n-math": Object.assign({}, LETRA_EXPORT, { "text-anchor": "start" }),
  "n-bar": { stroke: "@texto", "stroke-width": 1.4, fill: "none" },
  "n-paren": { stroke: "@texto", "stroke-width": 1.25, fill: "none", "stroke-linecap": "round" },
  "n-cross": { stroke: "@borde", "stroke-width": 1.4, fill: "none" },
  "m-shape": { fill: "none", stroke: "@borde", "stroke-linejoin": "round" },
  "solido": { fill: "@relleno" }, "suave": { fill: "@borde", "fill-opacity": .1 },
  "m-label": Object.assign({}, LETRA_EXPORT, { fill: "@borde", "text-anchor": "start" }),
  "n-dot": { fill: "@flecha" },
  "edge": { stroke: "@flecha", "stroke-width": 1.6, fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round" },
  "dashed": { "stroke-dasharray": "6 4" }, "e-label-bg": { fill: "@fondo" },
};
function inlinarEstilos(raiz) {
  raiz.querySelectorAll("[class]").forEach(e => {
    const at = {};
    for (const c of e.getAttribute("class").split(/\s+/)) if (Object.prototype.hasOwnProperty.call(ESTILO_EXPORT, c)) Object.assign(at, ESTILO_EXPORT[c]);
    for (const [k, v] of Object.entries(at)) e.setAttribute(k, typeof v === "string" && v[0] === "@" ? varLocal(e, v.slice(1)) : v);
    e.removeAttribute("class");
  });
  resolverVariables(raiz);
}
function buildExportSVG() {
  render("lienzo");
  // con área de impresión se exporta exactamente ese rectángulo, sin márgenes
  const hj = hojaActiva();
  const b = hj ? cajaHoja(hj) : bboxAll(), m = hj ? 0 : 30;
  const W = hj ? hj.w : Math.max(60, b.r - b.l) + m * 2;
  const H = hj ? hj.h : Math.max(60, b.b - b.t) + m * 2;
  const s = svgExportado(b, m, W, H);
  // una punta de flecha por cada color que se esté usando, igual que en la hoja
  const colores = Array.from(new Set(S.edges.map(e => colorEfectivo(e, "flecha"))));
  const defs = document.createElementNS(NS, "defs");
  defs.innerHTML = colores.map(c =>
    `<marker id="${idMarcador(c)}" viewBox="0 0 10 10" refX="9.2" refY="5" markerWidth="7" markerHeight="7"
      orient="auto-start-reverse" markerUnits="strokeWidth"><path d="M0.5 1.2 L9.5 5 L0.5 8.8 z" fill="${c}"/></marker>`).join("");
  s.appendChild(defs);
  fondoExportado(s, b, m, W, H, temaDe("fondo"));
  const [ga, ge, gn] = capasSinSeleccion([gAtras, gEdges, gNodes]);
  ge.querySelectorAll(".edge-hit").forEach(x => x.remove());
  ga.querySelectorAll(".m-hit").forEach(x => x.remove());
  gn.querySelectorAll(".m-hit").forEach(x => x.remove());
  for (const g of [ga, ge, gn]) { inlinarEstilos(g); s.appendChild(g); }
  return { svg: s, W, H };
}
