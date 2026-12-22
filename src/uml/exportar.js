/* ======================= exportar ======================= */
function fit() {
  render();
  const hj = hojaActiva();
  if (!S.nodes.length && !hj) { S.zoom = 1; S.pan = { x: 80, y: 60 }; return render(); }
  encuadrar(hj ? cajaHoja(hj) : bboxAll(), 50, 1.4);
}
function buildExportSVG() {
  render();
  const hj = hojaActiva(), b = hj ? cajaHoja(hj) : bboxAll(), m = hj ? 0 : 24;
  const W = hj ? hj.w : Math.ceil(Math.max(60, b.r - b.l)) + m * 2, H = hj ? hj.h : Math.ceil(Math.max(60, b.b - b.t)) + m * 2;
  const s = svgExportado(b, m, W, H);
  fondoExportado(s, b, m, W, H, temaDe("fondo"));
  for (const g of capasSinSeleccion([gAtras, gEdges, gNodes])) {
    g.querySelectorAll(".u-hit").forEach(x => x.remove());         // lo invisible, que es para agarrar
    inlinarEstilos(g); g.removeAttribute("id");
    s.appendChild(g);
  }
  return { svg: s, W, H };
}
