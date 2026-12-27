/* ======================= cajas: encuadre y alineación =======================
   Para las herramientas de elementos rectangulares (bloques y compuertas): rectOf(n)
   de cada una da la caja que ocupa un elemento, y con eso salen el encuadre y la
   alineación. El ruteo en ángulo recto está en ortogonal.js. */
function bboxNodos() {
  const lista = S[HERRAMIENTA.nodos];
  if (!lista.length) return { l: 0, t: 0, r: 400, b: 300 };
  let l = 1e9, t = 1e9, r = -1e9, b = -1e9;
  for (const n of lista) { const R = rectOf(n); l = Math.min(l, R.l); t = Math.min(t, R.t); r = Math.max(r, R.r); b = Math.max(b, R.b); }
  return { l, t, r, b };
}
/* Lo que ocupan los textos, medido en la hoja: el nombre de una salida o la etiqueta de una flecha
   pueden ser mucho más anchos que lo que acompañan, y al exportar se cortaban. Lo dibujado tiene que
   estar al día: quien llame a bboxAll() antes dibuja. */
function cajasDeTextos() {
  const aHoja = viewport.getCTM().inverse(), r = [];
  for (const t of viewport.querySelectorAll(":scope > g:not(#gOverlay) text")) {
    const c = t.getBBox(); if (!c.width) continue;
    const m = aHoja.multiply(t.getCTM()), q = [[c.x, c.y], [c.x + c.width, c.y], [c.x, c.y + c.height], [c.x + c.width, c.y + c.height]]
      .map(([x, y]) => ({ x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f }));
    r.push({ l: Math.min(...q.map(p => p.x)), t: Math.min(...q.map(p => p.y)), r: Math.max(...q.map(p => p.x)), b: Math.max(...q.map(p => p.y)) });
  }
  return r;
}
function bboxAll() {
  const lista = S[HERRAMIENTA.nodos];
  if (!lista.length) return { l: 0, t: 0, r: 400, b: 300 };
  let { l, t, r, b } = bboxNodos();
  for (const c of (S[HERRAMIENTA.conexiones] || [])) {
    if (!c.pts) continue;
    const pad = c.label ? 18 : 0;
    for (const p of c.pts) {
      l = Math.min(l, p.x - pad); t = Math.min(t, p.y - pad);
      r = Math.max(r, p.x + pad); b = Math.max(b, p.y + pad);
    }
  }
  for (const c of cajasDeTextos()) { l = Math.min(l, c.l); t = Math.min(t, c.t); r = Math.max(r, c.r); b = Math.max(b, c.b); }
  return { l, t, r, b };
}
/* Alinea o reparte la selección; después las conexiones vuelven a su ruta automática */
function alinear(kind) {
  const ns = S.sel.map(buscarNodo).filter(Boolean);
  if ((kind === "dh" || kind === "dv") && ns.length < 3) {
    toast("Elegí al menos 3 elementos para distribuir");
    return;
  }
  if (ns.length < 2) { toast("Elegí al menos dos elementos"); return; }
  const rs = ns.map(rectOf), antes = ns.map(n => [n.x, n.y]);
  // con elementos de distinto tamaño (UML) va a la grilla el borde común; si no, el centro de cada uno
  const exacto = HERRAMIENTA.bordesExactos, borde = (v) => exacto ? snapV(v) : v, centro = (v) => exacto ? v : snapV(v);
  if (kind === "left") { const v = borde(Math.min(...rs.map(r => r.l))); ns.forEach((n, i) => n.x = centro(n.x + v - rs[i].l)); }
  if (kind === "right") { const v = borde(Math.max(...rs.map(r => r.r))); ns.forEach((n, i) => n.x = centro(n.x + v - rs[i].r)); }
  if (kind === "top") { const v = borde(Math.min(...rs.map(r => r.t))); ns.forEach((n, i) => n.y = centro(n.y + v - rs[i].t)); }
  if (kind === "bottom") { const v = borde(Math.max(...rs.map(r => r.b))); ns.forEach((n, i) => n.y = centro(n.y + v - rs[i].b)); }
  if (kind === "cx") { const v = ns.reduce((a, n) => a + n.x, 0) / ns.length; ns.forEach(n => n.x = snapV(v)); }
  if (kind === "cy") { const v = ns.reduce((a, n) => a + n.y, 0) / ns.length; ns.forEach(n => n.y = snapV(v)); }
  if (kind === "dh") {
    const s = ns.slice().sort((a, b) => a.x - b.x);
    const step = (s[s.length - 1].x - s[0].x) / (s.length - 1);
    s.forEach((n, i) => n.x = snapV(s[0].x + step * i));
  }
  if (kind === "dv") {
    const s = ns.slice().sort((a, b) => a.y - b.y);
    const step = (s[s.length - 1].y - s[0].y) / (s.length - 1);
    s.forEach((n, i) => n.y = snapV(s[0].y + step * i));
  }
  const movidos = new Set(ns.map(n => n.id));
  ns.forEach((n, i) => {                            // un contenedor se lleva lo que tiene adentro
    const dx = n.x - antes[i][0], dy = n.y - antes[i][1], suyos = juntosCon([n.id]).filter(id => !movidos.has(id));
    if (HERRAMIENTA.alCorrer) HERRAMIENTA.alCorrer([n.id], dx, dy);
    suyos.map(buscarNodo).forEach(m => { m.x += dx; m.y += dy; });
  });
  S[HERRAMIENTA.conexiones].forEach(c => { if (movidos.has(c.from.id) || movidos.has(c.to.id)) rutaAuto(c); });
  commit(); render();
}
