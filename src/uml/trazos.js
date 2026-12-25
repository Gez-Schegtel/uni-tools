/* ======================= texto medido, puntas, notas y marco =======================
   Las piezas de dibujo que comparten los tres diagramas. */
/* Medir es lo más caro de dibujar una caja: cada texto se mide una vez y se recuerda, con tope */
const _regla = document.createElement("canvas").getContext("2d"), _medidos = new Map();
function anchoTexto(t, tam, estilo) {
  const k = (estilo || "") + tam + "|" + t;
  let v = _medidos.get(k);
  if (v === undefined) {
    if (_medidos.size > 5000) _medidos.clear();
    _regla.font = `${estilo && estilo.includes("i") ? "italic " : ""}${estilo && estilo.includes("b") ? "bold " : ""}${tam}px ${LETRA}`;
    _medidos.set(k, v = _regla.measureText(t).width);
  }
  return v;
}
/* t en renglones de hasta ese ancho: respeta los saltos y corta por palabras (una muy larga, por letras) */
function renglones(t, ancho, tam, estilo) {
  const out = [], entra = (s) => anchoTexto(s, tam, estilo) <= ancho;
  for (const parrafo of String(t).split("\n")) {
    let r = "";
    for (let p of parrafo.split(/\s+/).filter(Boolean)) {
      if (r && entra(r + " " + p)) { r += " " + p; continue; }
      if (r) out.push(r);
      while (p.length > 1 && !entra(p)) {
        let k = p.length - 1;
        while (k > 1 && !entra(p.slice(0, k))) k--;
        out.push(p.slice(0, k)); p = p.slice(k);
      }
      r = p;
    }
    out.push(r);
  }
  return out;
}
/* Un renglón. o: tam, estilo ("b", "i", "bi"), ancla, clase, subrayado. La y es el centro del renglón */
function escribir(g, t, x, y, o = {}) {
  const at = { class: o.clase || "u-texto", x, y: y + (o.tam || 13) * .35, "font-size": o.tam || 13, "text-anchor": o.ancla || "middle" };
  if (o.estilo && o.estilo.includes("b")) at["font-weight"] = "bold";
  if (o.estilo && o.estilo.includes("i")) at["font-style"] = "italic";
  if (o.subrayado) at["text-decoration"] = "underline";
  const e = el("text", at, g);
  e.textContent = t;
  return e;
}
const comillas = (t) => "\u00ab" + t + "\u00bb";          // «palabra clave», como pide la norma

/* ---------- puntas ----------
   Dibujadas con la punta en (0, 0) mirando hacia +x y giradas a su lugar. Son trazos y no
   <marker>: así toman el color de su línea y salen iguales en cualquier visor. */
const PUNTAS = {
  abierta:   ["u-abierta", "M-11 -5.5L0 0L-11 5.5"],              // navegable, dependencia, include, extend, asincrónico
  triangulo: ["u-hueca", "M0 0L-15 -8.5L-15 8.5Z"],              // generalización y realización
  rombo:     ["u-hueca", "M0 0L-10 -6L-20 0L-10 6Z"],            // agregación (del lado del todo)
  romboLleno:["u-llena", "M0 0L-10 -6L-20 0L-10 6Z"],            // composición
  llena:     ["u-llena", "M0 0L-11 -5L-11 5Z"],                   // sincrónico
  equis:     ["u-abierta", "M-18 -5L-8 5M-18 5L-8 -5"],          // extremo no navegable
};
const r1 = (v) => Math.round(v * 10) / 10;
/* Una punta en P, en la dirección que trae la línea desde el punto Q */
function dibujarPunta(g, tipo, P, Q) {
  const [clase, d] = PUNTAS[tipo], a = Math.atan2(P.y - Q.y, P.x - Q.x) * 180 / Math.PI;
  el("path", { class: clase, d, transform: `translate(${r1(P.x)} ${r1(P.y)}) rotate(${r1(a)})`, "data-punta": tipo }, g);
}
const LARGO_PUNTA = { abierta: 11, triangulo: 15, rombo: 20, romboLleno: 20, llena: 11, equis: 18 };

/* ---------- por dónde sale una línea de una figura ----------
   El punto del borde al salir desde P (adentro) en la dirección u */
function salida(n, P, u) {
  const forma = (UML.tipos[n.type] || {}).forma;   // un punto suelto no es de ningún tipo
  if (forma === "elipse") {
    const a = n.w / 2, b = n.h / 2, px = P.x - n.x, py = P.y - n.y;
    const A = (u.x / a) ** 2 + (u.y / b) ** 2, B = 2 * (px * u.x / a ** 2 + py * u.y / b ** 2), C = (px / a) ** 2 + (py / b) ** 2 - 1;
    const t = (-B + Math.sqrt(Math.max(0, B * B - 4 * A * C))) / (2 * A);
    return { x: P.x + u.x * t, y: P.y + u.y * t };
  }
  if (forma === "rombo") {
    const a = n.w / 2, b = n.h / 2, t = 1 / ((Math.abs(u.x) / a + Math.abs(u.y) / b) || 1);
    return { x: n.x + u.x * t, y: n.y + u.y * t };
  }
  let R = rectOf(n);
  if (n.centro && n.type === "actor") {             // el monigote: por los costados y arriba, la figura; por abajo, el nombre
    const F = { l: n.x - 24, r: n.x + 24, t: R.t, b: R.t + 62 }, hasta = (F.b - P.y) / u.y;
    if (!(u.y > 0 && Math.abs(P.x + u.x * hasta - n.x) <= 24)) R = F;
  }
  const tx = u.x > 0 ? (R.r - P.x) / u.x : u.x < 0 ? (R.l - P.x) / u.x : Infinity, ty = u.y > 0 ? (R.b - P.y) / u.y : u.y < 0 ? (R.t - P.y) / u.y : Infinity;
  const t = Math.max(0, Math.min(tx, ty));
  return { x: P.x + u.x * t, y: P.y + u.y * t };
}
/* Una recta entre dos figuras, de borde a borde; corre la aparta para que dos paralelas no se tapen */
function rectaEntre(a, b, corre = 0) {
  const ca = a.centro || a, cb = b.centro || b, d = Math.hypot(cb.x - ca.x, cb.y - ca.y) || 1, u = { x: (cb.x - ca.x) / d, y: (cb.y - ca.y) / d };
  const k = { x: -u.y * corre, y: u.x * corre };
  const A = salida(a, { x: ca.x + k.x, y: ca.y + k.y }, u), B = salida(b, { x: cb.x + k.x, y: cb.y + k.y }, { x: -u.x, y: -u.y });
  return [{ x: r1(A.x), y: r1(A.y) }, { x: r1(B.x), y: r1(B.y) }];
}
/* La mitad del recorrido, con la dirección que lleva ahí */
function mitadDe(pts) {
  const l = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y));
  let falta = l.reduce((a, b) => a + b, 0) / 2;
  for (let i = 0; i < l.length; i++) {
    if (falta <= l[i] || i === l.length - 1) { const t = l[i] ? falta / l[i] : 0, a = pts[i], b = pts[i + 1];
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: b.x - a.x, dy: b.y - a.y }; }
    falta -= l[i];
  }
  return { x: pts[0].x, y: pts[0].y, dx: 1, dy: 0 };
}

/* ---------- nota (7.2.4): esquina superior derecha doblada ---------- */
const TAM_NOTA = 12.5, PASO_NOTA = 16;
function dibujarNota(g, x, y, w, h, texto) {
  const l = x - w / 2, t = y - h / 2, r = l + w, b = t + h, k = 12;
  el("path", { class: "u-caja", d: `M${l} ${t}H${r - k}L${r} ${t + k}V${b}H${l}Z` }, g);
  el("path", { class: "u-raya", d: `M${r - k} ${t}V${t + k}H${r}` }, g);
  texto.forEach((s, i) => escribir(g, s, l + 10, t + 17 + i * PASO_NOTA, { tam: TAM_NOTA, ancla: "start" }));
}
/* La nota crece para que entre lo escrito; más grande la puede hacer el usuario */
function medirNota(n) {
  n._renglones = renglones(n.label, n.w - 24, TAM_NOTA);
  n.h = Math.max(n.alto || 0, n._renglones.length * PASO_NOTA + 18, 34);
}

/* ---------- marco y encabezado (anexo A) y las cejas de los fragmentos ---------- */
/* La etiqueta con la esquina cortada, desde (x, y): devuelve su ancho */
function dibujarCeja(g, x, y, tipo, resto) {
  const w1 = anchoTexto(tipo, 12.5, "b"), w = w1 + (resto ? 6 + anchoTexto(resto, 12.5) : 0) + 22, h = 21;
  el("path", { class: "u-ceja", d: `M${x} ${y}H${x + w}V${y + h - 8}L${x + w - 8} ${y + h}H${x}Z` }, g);
  escribir(g, tipo, x + 8, y + h / 2, { tam: 12.5, estilo: "b", ancla: "start" });
  if (resto) escribir(g, resto, x + 14 + w1, y + h / 2, { tam: 12.5, ancla: "start" });
  return w;
}
const anchoCeja = (tipo, resto) => anchoTexto(tipo, 12.5, "b") + (resto ? 6 + anchoTexto(resto, 12.5) : 0) + 22;
/* La caja del marco alrededor de lo dibujado (b), con lugar arriba para el encabezado */
const MARGEN_MARCO = 22;
function cajaMarco(b) {
  const m = MARGEN_MARCO, ancho = anchoCeja(UML.marco, S.marco.nombre) + 24;
  return { l: b.l - m, t: b.t - m - 22, r: Math.max(b.r + m, b.l - m + ancho), b: b.b + m };
}
function dibujarMarcoUML(capa, b) {
  const g = el("g", { class: "marco-uml" }, capa), M = cajaMarco(b);
  el("rect", { class: "u-marco", x: M.l, y: M.t, width: M.r - M.l, height: M.b - M.t }, g);
  dibujarCeja(g, M.l, M.t, UML.marco, S.marco.nombre);
}
