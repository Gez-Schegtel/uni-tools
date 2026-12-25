/* ======================= las llaves del Warnier-Orr =======================
   Acomoda el árbol que lee warnier.js: cada conjunto, a la izquierda y centrado en su llave, y lo que
   tiene adentro, a la derecha y de arriba abajo. Deja en n._w lo que hay que dibujar, desde (0, 0). */
const FILA_W = 19, TAM_W = 12.5;
function medirWarnier(n) {
  const textos = [], llaves = [], { raiz } = leerWarnier(n.label);
  const nombre = (x) => x.nombre || "sin nombre", veces = (x) => x.veces ? `(${x.veces})` : "";
  const alto = (x) => {
    if (!x.hijos.length) return x._h = FILA_W;
    x._filas = renglones(nombre(x), 130, TAM_W, "b");
    return x._h = Math.max(x._filas.length * 15 + (x.veces ? 15 : 0) + 6, x.hijos.reduce((s, h) => s + alto(h) + (h.sep ? 14 : 0), 0));
  };
  let ancho = 0;
  const poner = (x, izq, arriba) => {
    const cy = arriba + x._h / 2;
    if (!x.hijos.length) {
      const t = [nombre(x), veces(x)].filter(Boolean).join(" ");
      textos.push({ t, x: izq, y: cy }); ancho = Math.max(ancho, izq + anchoTexto(t, TAM_W)); return;
    }
    const filas = x._filas.map(t => ({ t, estilo: "b" })).concat(x.veces ? [{ t: veces(x) }] : []);
    const w = Math.max(...filas.map(f => anchoTexto(f.t, TAM_W, f.estilo))), k = izq + w + 9;
    filas.forEach((f, i) => textos.push({ t: f.t, estilo: f.estilo, x: izq, y: cy + (i - (filas.length - 1) / 2) * 15 }));
    llaves.push([k, arriba + 2, arriba + x._h - 2, cy]);
    let y = arriba + (x._h - x.hijos.reduce((s, h) => s + h._h + (h.sep ? 14 : 0), 0)) / 2;
    for (const h of x.hijos) {
      if (h.sep) { textos.push({ t: h.sep, x: k + 24, y: y + 7 }); y += 14; }
      poner(h, k + 16, y); y += h._h;
    }
  };
  alto(raiz); poner(raiz, 0, 0);
  n._w = { textos, llaves };
  aMedida(n, ancho + 8, raiz._h, "izquierda");
}
function dibujarWarnier(g, n) {
  const R = rectOf(n);
  el("rect", { class: "u-hit lleno", x: R.l, y: R.t, width: n.w, height: n.h }, g);
  for (const [x, a, b, m] of n._w.llaves) {
    const X = R.l + x, A = R.t + a, B = R.t + b, M = R.t + m, r = Math.min(6, (B - A) / 4);
    el("path", { class: "u-raya", d: `M${r1(X + 9)} ${r1(A)}Q${r1(X + 4)} ${r1(A)} ${r1(X + 4)} ${r1(A + r)}V${r1(M - r)}Q${r1(X + 4)} ${r1(M)} ${r1(X - 1)} ${r1(M)}Q${r1(X + 4)} ${r1(M)} ${r1(X + 4)} ${r1(M + r)}V${r1(B - r)}Q${r1(X + 4)} ${r1(B)} ${r1(X + 9)} ${r1(B)}` }, g);
  }
  for (const t of n._w.textos) escribir(g, t.t, r1(R.l + t.x), r1(R.t + t.y), { tam: TAM_W, estilo: t.estilo, ancla: "start" });
}
