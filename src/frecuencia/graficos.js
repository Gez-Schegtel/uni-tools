/* ======================= gráficos =======================
   Bode (magnitud y fase) y polar, en canvas. Los colores salen de las variables CSS, así que
   siguen al modo oscuro; el PNG se dibuja aparte, siempre en claro. */
const estado = { tf: null, curvas: null, mar: null, cursor: null, cursorP: null, geomB: null, geomP: null };
const ALTO_BODE = 230, FUENTE = "12px Arial, Helvetica, sans-serif";
const CLAROS = { texto: "#12181f", suave: "#5b6875", grilla: "#e3e8ee", curva: "#0d5bd6", curva2: "#b45309", mal: "#c2410c", fondo: "#ffffff" };
function colores() {
  const cs = getComputedStyle(document.documentElement), v = (n) => cs.getPropertyValue(n).trim();
  return { texto: v("--ink"), suave: v("--muted"), grilla: v("--grilla"), curva: v("--curva"), curva2: v("--curva-2"), mal: v("--warn"), fondo: v("--paper") };
}

/* ---------- ejes ---------- */
function pasoLindo(rango, n) {
  const crudo = rango / n, p = Math.pow(10, Math.floor(Math.log10(crudo))), f = crudo / p;
  return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p;
}
function marcas(a, b, n, paso = pasoLindo(b - a, n)) {
  const out = [];
  for (let v = Math.ceil(a / paso - 1e-9) * paso; v <= b + 1e-9 * paso; v += paso) out.push(Number(v.toPrecision(10)) || 0);
  return out;
}
function rangoLindo(mn, mx, paso) {
  if (mx - mn < 1e-6) { mn -= 1; mx += 1; }
  const s = paso || pasoLindo(mx - mn, 5);
  return [Math.floor(mn / s + 1e-9) * s, Math.ceil(mx / s - 1e-9) * s];
}
/* La fase se lee mejor en múltiplos de 45° o 90° */
const pasoFase = (rango) => rango <= 180 ? 45 : rango <= 540 ? 90 : 180;
const masCercano = (ws, w) => {
  let lo = 0, hi = ws.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ws[m] <= w) lo = m; else hi = m; }
  return Math.abs(Math.log(ws[lo] / w)) < Math.abs(Math.log(ws[hi] / w)) ? lo : hi;
};
const linea = (c, x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
/* Un rótulo que no se sale del gráfico (x0…x1) ni pisa a otro ya puesto: si choca, baja un renglón */
function rotulo(c, texto, x, y, x0, x1, puestos, alto = 14) {
  const an = c.measureText(texto).width;
  let l = x + 5 + an > x1 ? x - 5 - an : x + 5;
  l = Math.max(x0 + 2, l);
  let t = y;
  for (let k = 0; k < 8 && puestos.some(p => l < p.r && l + an > p.l && t < p.b && t + alto > p.t); k++) t += alto;
  puestos.push({ l: l - 3, r: l + an + 3, t, b: t + alto });
  c.textAlign = "left"; c.textBaseline = "top";
  c.fillText(texto, l, t);
}

/* ---------- Bode ---------- */
/* Un panel: eje x logarítmico (lx = log₁₀ ω), en la caja (0, 0, w, h) */
function panelBode(c, w, h, T, o) {
  const x0 = 62, x1 = w - 14, yT = 10, yB = h - (o.ultimo ? 40 : 12);
  const { lx, datos, ya, yb } = o, xa = lx[0], xb = lx[lx.length - 1];
  const X = (v) => x0 + (v - xa) / (xb - xa) * (x1 - x0), Y = (v) => yB - (v - ya) / (yb - ya) * (yB - yT);
  c.font = FUENTE; c.lineWidth = 1; c.strokeStyle = T.grilla;
  const cada = Math.max(1, Math.ceil((xb - xa) / ((x1 - x0) / 46)));      // que los «10⁻³» no se pisen
  c.globalAlpha = 0.5;
  if (cada === 1) for (let k = Math.floor(xa); k <= xb; k++) for (let j = 2; j <= 9; j++) {
    const v = k + Math.log10(j);
    if (v > xa && v < xb) linea(c, X(v), yT, X(v), yB);
  }
  c.globalAlpha = 1;
  c.textAlign = "center"; c.textBaseline = "top";
  for (let k = Math.ceil(xa - 1e-9); k <= xb + 1e-9; k++) {
    linea(c, X(k), yT, X(k), yB);
    if (o.ultimo && k % cada === 0) { c.fillStyle = T.suave; c.fillText("10" + superindice(k), X(k), yB + 5); }
  }
  if (o.ultimo) { c.fillStyle = T.suave; c.fillText("ω (rad/s)", (x0 + x1) / 2, yB + 21); }
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of marcas(ya, yb, 5, o.paso)) {
    linea(c, x0, Y(v), x1, Y(v));
    c.fillStyle = T.suave; c.fillText(fmt(v, 4), x0 - 6, Y(v));
  }
  c.strokeStyle = T.suave; c.strokeRect(x0, yT, x1 - x0, yB - yT);
  c.save(); c.translate(14, (yT + yB) / 2); c.rotate(-PI / 2);
  c.textAlign = "center"; c.fillStyle = T.texto; c.fillText(o.etiqueta, 0, 0); c.restore();

  c.save(); c.beginPath(); c.rect(x0, yT, x1 - x0, yB - yT); c.clip();
  c.setLineDash([5, 4]);
  for (const v of o.horizontales) if (v >= ya && v <= yb) linea(c, x0, Y(v), x1, Y(v));
  for (const v of o.verticales) { c.strokeStyle = v.color; linea(c, X(v.x), yT, X(v.x), yB); }
  c.setLineDash([]);
  c.strokeStyle = T.curva; c.lineWidth = 2; c.lineJoin = "round"; c.beginPath();
  datos.forEach((v, i) => i ? c.lineTo(X(lx[i]), Y(v)) : c.moveTo(X(lx[i]), Y(v)));
  c.stroke(); c.lineWidth = 1;
  if (o.cursor != null) {
    c.strokeStyle = T.texto; c.globalAlpha = 0.6; linea(c, X(lx[o.cursor]), yT, X(lx[o.cursor]), yB); c.globalAlpha = 1;
    c.fillStyle = T.texto; c.beginPath(); c.arc(X(lx[o.cursor]), Y(datos[o.cursor]), 3.5, 0, 2 * PI); c.fill();
  }
  c.restore();
  const puestos = [];
  for (const v of o.verticales) { c.fillStyle = v.color; rotulo(c, v.texto, X(v.x), yT + 3, x0, x1, puestos); }
  for (const p of o.puntos) {
    c.fillStyle = p.color; c.beginPath(); c.arc(X(p.x), Y(p.y), 4, 0, 2 * PI); c.fill();
    rotulo(c, p.texto, X(p.x), Math.min(Y(p.y) + 4, yB - 15), x0, x1, puestos);
  }
  return { x0, x1, xa, xb };
}
const superindice = (n) => String(n).replace(/[-\d]/g, d => d === "-" ? "⁻" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]);
/* Los dos paneles, cada uno con su contexto (en pantalla son dos canvas; en el PNG, uno solo) */
function pintarBode(cMag, cFase, w, T, cursor) {
  const R = estado.curvas, M = estado.mar, lx = R.ws.map(Math.log10);
  const dB = R.dB.map(v => Math.max(v, -150));
  const [ma, mb] = rangoLindo(Math.min(...dB, 0), Math.max(...dB, 0));      // el 0 dB siempre a la vista
  const fMin = Math.min(...R.fase), fMax = Math.max(...R.fase), paso = pasoFase(fMax - fMin);
  const [fa, fb] = rangoLindo(fMin, fMax, paso);
  const verticales = M.cg.map(p => ({ x: Math.log10(p.w), texto: "ωcg = " + fmt(p.w), color: T.curva }))
    .concat(M.cf.map(p => ({ x: Math.log10(p.w), texto: "ωcf = " + fmt(p.w), color: T.curva2 })));
  const enFase = (w0) => R.fase[masCercano(R.ws, w0)];
  const comun = { lx, verticales, cursor };
  const g = panelBode(cMag, w, ALTO_BODE, T, { ...comun, datos: dB, ya: ma, yb: mb, etiqueta: "Magnitud (dB)", horizontales: [0],
    puntos: M.cf.map(p => ({ x: Math.log10(p.w), y: Math.max(-p.mg, -150), texto: "MG = " + fmt(p.mg) + " dB", color: T.curva2 })) });
  const menos180 = [];
  for (let v = Math.ceil((fa + 180) / 360) * 360 - 180; v <= fb; v += 360) menos180.push(v);
  panelBode(cFase, w, ALTO_BODE + 28, T, { ...comun, datos: R.fase, ya: fa, yb: fb, paso, etiqueta: "Fase (°)", ultimo: true, horizontales: menos180,
    puntos: M.cg.map(p => ({ x: Math.log10(p.w), y: enFase(p.w), texto: "MF = " + fmt(p.mf) + "°", color: T.curva })) });
  return g;
}

/* ---------- polar ---------- */
/* Hasta dónde se ve. Si la curva es chica entra entera; si se va lejos (un polo en el origen) lo
   que importa es la zona del −1 y de los cruces con el eje real, y la cola queda afuera. */
function radioPolar(mods, enCruces) {
  const m = Math.max(...mods.filter(isFinite), 0);
  return m <= 12 ? Math.max(1.3, m * 1.1) : Math.min(m * 1.1, Math.max(2.5, 1.3 * Math.max(0, ...enCruces)));
}
function pintarPolar(c, w, h, T, cursor, espejo) {
  const R = estado.curvas, radio = radioPolar(R.G.map(cAbs), estado.mar.cf.map(p => Math.pow(10, -p.mg / 20)));
  const cx = w / 2, cy = h / 2, k = (Math.min(w, h) / 2 - 22) / radio;
  const X = (re) => cx + re * k, Y = (im) => cy - im * k;
  c.font = FUENTE; c.lineWidth = 1; c.strokeStyle = T.grilla; c.fillStyle = T.suave;
  c.textAlign = "left"; c.textBaseline = "bottom";
  for (const r of marcas(0, radio, 4)) if (r > 0) {
    c.beginPath(); c.arc(cx, cy, r * k, 0, 2 * PI); c.stroke();
    c.fillText(fmt(r, 3), cx + r * k + 2, cy - 1);
  }
  c.strokeStyle = T.suave;
  linea(c, 0, cy, w, cy); linea(c, cx, 0, cx, h);
  c.textBaseline = "top"; c.fillText("Re", w - 20, cy + 4); c.fillText("Im", cx + 5, 3);
  c.setLineDash([4, 4]); c.beginPath(); c.arc(cx, cy, k, 0, 2 * PI); c.stroke(); c.setLineDash([]);
  // la curva puede irse muy lejos (integradores): se recorta en coordenadas razonables para el canvas
  const lejos = 20 * Math.max(w, h), acotar = (v) => Math.max(-lejos, Math.min(lejos, v));
  const trazar = (signo, color, alfa) => {
    c.globalAlpha = alfa; c.strokeStyle = color; c.lineWidth = 2; c.lineJoin = "round"; c.beginPath();
    let pluma = false;
    for (const g of R.G) {
      if (!isFinite(g.re) || !isFinite(g.im)) { pluma = false; continue; }
      const x = acotar(X(g.re)), y = acotar(Y(signo * g.im));
      if (pluma) c.lineTo(x, y); else { c.moveTo(x, y); pluma = true; }
    }
    c.stroke(); c.globalAlpha = 1;
  };
  if (espejo) trazar(-1, T.curva2, 0.6);
  trazar(1, T.curva, 1);
  flechaPolar(c, R.G, X, Y, w, h, T.curva);
  c.strokeStyle = T.mal; c.lineWidth = 2;
  linea(c, X(-1) - 6, cy - 6, X(-1) + 6, cy + 6); linea(c, X(-1) - 6, cy + 6, X(-1) + 6, cy - 6);
  c.lineWidth = 1; c.fillStyle = T.mal; c.textAlign = "center"; c.textBaseline = "bottom"; c.fillText("−1", X(-1), cy - 8);
  const puestos = [{ l: X(-1) - 9, r: X(-1) + 9, t: cy - 22, b: cy + 7 }];
  const punto = (w0, texto, color) => {
    const g = respuesta(estado.tf, w0), x = X(g.re), y = Y(g.im);
    if (x < 0 || x > w || y < 0 || y > h) return;
    c.fillStyle = color; c.beginPath(); c.arc(x, y, 4, 0, 2 * PI); c.fill();
    rotulo(c, texto, x, y + 4, 0, w, puestos);
  };
  for (const p of estado.mar.cg) punto(p.w, "ωcg = " + fmt(p.w), T.curva);
  for (const p of estado.mar.cf) punto(p.w, "ωcf = " + fmt(p.w), T.curva2);
  if (cursor != null) {
    const g = R.G[cursor];
    c.strokeStyle = T.texto; c.beginPath(); c.arc(X(g.re), Y(g.im), 6, 0, 2 * PI); c.stroke();
  }
  return { cx, cy, k };
}
/* Una punta en el medio del tramo visible: hacia dónde se recorre la curva cuando ω crece */
function flechaPolar(c, G, X, Y, w, h, color) {
  const pts = G.map(g => [X(g.re), Y(g.im)]).filter(([x, y]) => x > 8 && x < w - 8 && y > 8 && y < h - 8);
  let largo = 0;
  const acum = pts.map((p, i) => largo += i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0);
  if (largo < 40) return;
  const i = Math.max(1, acum.findIndex(v => v >= largo / 2)), [x, y] = pts[i];
  let j = i - 1;
  while (j > 0 && Math.hypot(x - pts[j][0], y - pts[j][1]) < 3) j--;
  const a = Math.atan2(y - pts[j][1], x - pts[j][0]);
  c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = color;
  c.beginPath(); c.moveTo(6, 0); c.lineTo(-5, -5); c.lineTo(-5, 5); c.closePath(); c.fill(); c.restore();
}

/* ---------- en pantalla ---------- */
function lienzoDe(id, alto) {
  const cv = $("#" + id), w = Math.max(260, Math.min(cv.parentElement.clientWidth, 680)), h = alto || Math.min(w, 520);
  const dpr = window.devicePixelRatio || 1, W = Math.round(w * dpr), H = Math.round(h * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv.style.width = w + "px"; cv.style.height = h + "px"; }
  const c = cv.getContext("2d");
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  return { c, w, h };
}
const vistaPolar = () => !$("#vista-polar").hidden;
function dibujar() {
  if (!estado.curvas || $("#herramienta").hidden) return;
  const T = colores();
  if (vistaPolar()) {
    const { c, w, h } = lienzoDe("c-polar");
    estado.geomP = pintarPolar(c, w, h, T, estado.cursorP, $("#espejo").checked);
  } else {
    const m = lienzoDe("c-mag", ALTO_BODE), f = lienzoDe("c-fase", ALTO_BODE + 28);
    estado.geomB = pintarBode(m.c, f.c, m.w, T, estado.cursor);
  }
}
/* Como mucho un dibujado por cuadro, por más que el puntero mande más movimientos */
let dibujoPedido = false;
function pedirDibujo() {
  if (dibujoPedido) return;
  dibujoPedido = true;
  requestAnimationFrame(() => { dibujoPedido = false; dibujar(); });
}

/* ---------- leer valores con el puntero ---------- */
const LECTURA = "Pasá el mouse por el gráfico para leer valores.";
const lectura = (t) => { $("#lectura").textContent = t || LECTURA; };
function leerBode(ev) {
  const R = estado.curvas, g = estado.geomB;
  if (!R || !g) return;
  const x = ev.clientX - ev.currentTarget.getBoundingClientRect().left;
  if (x < g.x0 || x > g.x1) return soltarLectura();
  const i = estado.cursor = masCercano(R.ws, Math.pow(10, g.xa + (x - g.x0) / (g.x1 - g.x0) * (g.xb - g.xa)));
  lectura(`ω = ${fmt(R.ws[i])} rad/s · |G| = ${fmt(R.dB[i])} dB · ∠G = ${fmt(R.fase[i])}°`);
  pedirDibujo();
}
function leerPolar(ev) {
  const R = estado.curvas, g = estado.geomP;
  if (!R || !g) return;
  const r = ev.currentTarget.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
  let mejor = -1, md = 400;                       // hasta 20 px de la curva
  R.G.forEach((q, i) => { const d = (g.cx + q.re * g.k - px) ** 2 + (g.cy - q.im * g.k - py) ** 2; if (d < md) { md = d; mejor = i; } });
  if (mejor < 0) return soltarLectura();
  estado.cursorP = mejor;
  lectura(`ω = ${fmt(R.ws[mejor])} rad/s · G(jω) = ${fmtComplejo(R.G[mejor])} · |G| = ${fmt(cAbs(R.G[mejor]))}`);
  pedirDibujo();
}
function soltarLectura() {
  estado.cursor = estado.cursorP = null; lectura(); pedirDibujo();
}

/* ---------- PNG: lo que se está viendo, al triple y siempre en claro ---------- */
function descargarPNG() {
  if (!estado.curvas) return toast("Primero calculá una función de transferencia");
  const polar = vistaPolar(), W = polar ? 560 : 680, H = polar ? 520 : ALTO_BODE * 2 + 28, k = 3;
  const cv = document.createElement("canvas"); cv.width = W * k; cv.height = H * k;
  const c = cv.getContext("2d"); c.scale(k, k);
  c.fillStyle = CLAROS.fondo; c.fillRect(0, 0, W, H);
  if (polar) pintarPolar(c, W, H, CLAROS, null, $("#espejo").checked);
  else {
    // el panel de abajo se dibuja corrido; los dos comparten el mismo contexto
    const abajo = document.createElement("canvas"); abajo.width = W * k; abajo.height = (ALTO_BODE + 28) * k;
    const c2 = abajo.getContext("2d"); c2.scale(k, k);
    pintarBode(c, c2, W, CLAROS, null);
    c.drawImage(abajo, 0, ALTO_BODE, W, ALTO_BODE + 28);
  }
  cv.toBlob(b => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b); a.download = polar ? "diagrama-polar.png" : "diagrama-de-bode.png";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    toast("PNG descargado (3×)");
  }, "image/png");
}
