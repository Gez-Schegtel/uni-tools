/* ======================= los elementos y las transiciones =======================
   Notación de UML 2.5.1, 14.2.4. La lógica está en maquina.js y las reglas en reglas.js. */
const RENGLON = 16, ANCHO_ROTULO = 210;
const RADIO = { inicial: 8, final: 10, historia: 12, decision: 15 };

/* Las filas de un estado: el nombre y, abajo de una raya, lo que hace adentro (14.2.4.4) */
function medirEstado(n) {
  if (RADIO[n.type]) { n.w = n.h = RADIO[n.type] * 2; return; }
  const compuesto = n.type === "compuesto";
  n._filas = renglones(n.label.trim(), compuesto ? Math.max(120, n.w - 30) : 200, 13.5);
  n._acts = renglonesDe(n.acts).map(t => t.trim());
  let y = 9 + n._filas.length * RENGLON + 9;
  n._raya = n._acts.length ? y : 0;
  if (n._acts.length) y += n._acts.length * RENGLON + 12;
  n._cabeza = y;                                   // en un compuesto, dónde empieza lo que tiene adentro
  if (compuesto) return;
  const ancho = Math.max(...n._filas.map(t => anchoTexto(t, 13.5)), ...n._acts.map(t => anchoTexto(t, 12)));
  const h = Math.max(40, y % 2 ? y + 1 : y);
  if (n._alto && n._alto !== h) n.y += (h - n._alto) / 2;                 // crece para abajo
  n._alto = n.h = h; n.w = Math.ceil(Math.max(90, ancho + 26) / 20) * 20;
}
function dibujarEstado(g, n) {
  const R = rectOf(n), r = RADIO[n.type];
  if (r) {
    if (n.type === "decision") { el("path", { class: "u-caja", d: `M${R.l} ${n.y}L${n.x} ${R.t}L${R.r} ${n.y}L${n.x} ${R.b}Z` }, g); return; }
    el("circle", { class: "u-hit lleno", cx: n.x, cy: n.y, r: r + 6 }, g);
    el("circle", { class: n.type === "inicial" ? "u-llena" : n.type === "final" ? "u-hueca" : "u-caja", cx: n.x, cy: n.y, r }, g);
    if (n.type === "final") el("circle", { class: "u-llena", cx: n.x, cy: n.y, r: 5 }, g);
    if (n.type === "historia") escribir(g, n.honda ? "H*" : "H", n.x, n.y, { tam: 12.5 });
    return;
  }
  const compuesto = n.type === "compuesto";
  el("rect", { class: "u-caja" + (compuesto ? " sin-agarre" : ""), x: R.l, y: R.t, width: n.w, height: n.h, rx: 12 }, g);
  if (compuesto) {
    el("rect", { class: "u-hit", x: R.l, y: R.t, width: n.w, height: n.h, rx: 12 }, g);
    el("rect", { class: "u-hit lleno", x: R.l, y: R.t, width: n.w, height: Math.min(n.h, n._cabeza) }, g);
    el("path", { class: "u-raya", d: `M${R.l} ${R.t + n._cabeza}H${R.r}` }, g);
  }
  const y0 = compuesto || n._raya ? R.t + 9 : n.y - n._filas.length * RENGLON / 2;
  n._filas.forEach((t, i) => escribir(g, t, n.x, y0 + (i + .5) * RENGLON, { tam: 13.5 }));
  if (n._raya) el("path", { class: "u-raya", d: `M${R.l} ${R.t + n._raya}H${R.r}` }, g);
  n._acts.forEach((t, i) => escribir(g, t, R.l + 11, R.t + n._raya + 6 + (i + .5) * RENGLON, { tam: 12, ancla: "start" }));
}

/* ---------- el texto de las transiciones ----------
   Es largo y hay mucho: se prueba a los costados de cada tramo y se queda con el lugar que menos tapa.
   Se calcula una vez por dibujo (e._rot) porque también hace falta para encuadrar y exportar. */
function colocarRotulos(arrastrando) {
  const cajas = S.nodes.filter(n => !esContenedor(n)).map(n => agrandar(rectOf(n), 3)), puestos = new Map();
  const bordes = S.nodes.filter(esContenedor).flatMap(n => { const R = rectOf(n), P = (x, y) => ({ x, y }); return [[R.l, R.t, R.r, R.t], [R.l, R.t + n._cabeza, R.r, R.t + n._cabeza], [R.l, R.b, R.r, R.b], [R.l, R.t, R.l, R.b], [R.r, R.t, R.r, R.b]].map(v => [P(v[0], v[1]), P(v[2], v[3])]); });
  const tramos = S.edges.filter(e => e.pts).flatMap(e => segsOf(e.pts).map(s => ({ s, e, R: cajaDe(s) })));
  const tapa = (a, b) => { const x = Math.min(a.r, b.r) - Math.max(a.l, b.l), y = Math.min(a.b, b.b) - Math.max(a.t, b.t); return x > 0 && y > 0 ? x * y : 0; };
  const tocan = (a, b) => a.l <= b.r && a.r >= b.l && a.t <= b.b && a.b >= b.t;
  const lista = [];
  for (const e of S.edges) if (e.pts && e.type === "transicion") {
    const filas = renglonesDe(e.label).length ? transicionesDe(e.label).flatMap(t => renglones(t, ANCHO_ROTULO, 12)) : [];
    if (!filas.length) { delete e._rot; continue; }
    const segs = segsOf(e.pts), largos = segs.map(([a, b]) => Math.hypot(b.x - a.x, b.y - a.y));
    lista.push({ e, filas, segs, largos, mayor: Math.max(...largos), w: Math.max(...filas.map(t => anchoTexto(t, 12))), h: filas.length * 14 });
  }
  lista.sort((p, q) => p.mayor - q.mayor || (p.e.id < q.e.id ? -1 : 1));                  // primero las que tienen menos lugar
  for (const o of lista) {                         // los lugares posibles, con lo que tapan de lo que no se mueve
    o.lugares = o.segs.flatMap(([a, b], i) => {
      const zona = agrandar(cajaDe([a, b]), Math.max(o.w, o.h) + 20), cs = cajas.filter(q => tocan(q, zona)), ts = tramos.filter(t => tocan(t.R, zona)), bs = bordes.filter(t => tocan(cajaDe(t), zona));
      const acostada = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y), k = Math.min(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) > 2 ? 14 : 6;
      return [.5, .3, .7].flatMap(f => [-1, 1].map(s => {
        const x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f;
        const c = acostada ? { x, y: y + s * (o.h / 2 + k - 1), ancla: "middle" } : { x: x - s * k, y, ancla: s < 0 ? "start" : "end" };
        const l = c.ancla === "middle" ? c.x - o.w / 2 : c.ancla === "start" ? c.x : c.x - o.w, C = { l, r: l + o.w, t: c.y - o.h / 2, b: c.y + o.h / 2 };
        let p = (o.mayor - o.largos[i]) * .25 + (f === .5 ? 0 : 12) + (s > 0 ? 8 : 0);
        for (const q of cs) p += tapa(C, q) * 2;
        for (const t of ts) if (tocan(t.R, C) && tocaCaja(t.s, C)) p += t.e === o.e ? 220 : 160;
        for (const t of bs) if (tocaCaja(t, C)) p += 90;
        return { p, c, C };
      }));
    });
  }
  // cada texto se acomoda a los demás; en la segunda vuelta puede correrse uno que le tapaba el lugar a otro
  for (let v = 0; v < (arrastrando ? 1 : 3); v++) for (const o of lista) {
    puestos.delete(o.e.id);
    let mejor = null;
    for (const q of o.lugares) { let p = q.p; for (const r of puestos.values()) p += tapa(q.C, r) * 4; if (!mejor || p < mejor.p - .01) mejor = { p, q }; }
    o.va = mejor.q; puestos.set(o.e.id, agrandar(mejor.q.C, 2));
  }
  for (const { e, filas, va, h } of lista) e._rot = filas.map((t, i) => ({ t, x: r1(va.c.x), y: r1(va.c.y - h / 2 + 7 + i * 14), ancla: va.c.ancla }));
}
function cajaDe(pts) {
  const R = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity };
  for (const p of pts) { if (p.x < R.l) R.l = p.x; if (p.x > R.r) R.r = p.x; if (p.y < R.t) R.t = p.y; if (p.y > R.b) R.b = p.y; }
  return R;
}

const ICONO_FLECHA = (d) => `<path${d ? ' class="d"' : ""} d="M3 11H31"/>${d ? "" : '<path d="M25 7l6 4-6 4"/>'}`;
const UML = {
  marco: "stm", conMarco: false, suelto: false, tramos: true, descongestionar: true,
  acciones: [{ id: "b-simular", texto: "Simular", titulo: "Hacer andar la máquina: en qué estado está y qué pasa con cada evento", al: () => simular() },
    { id: "b-tabla", texto: "Tabla", titulo: "La tabla de estados y eventos, para ver qué falta", al: () => verTabla() }],
  ayuda: [["<code>evento [condición] / acción</code>", "Lo que se escribe en una transición (14.2.4.8). Varios eventos van separados por comas y varias transiciones, una por renglón"],
    ["<code>after 10 min</code>, <code>when saldo = 0</code>, <code>at 23:59</code>", "Eventos de tiempo y de cambio (13.3.4)"],
    ["<code>entry /</code> <code>do /</code> <code>exit /</code>", "Lo que un estado hace al entrar, mientras está y al salir (14.2.4.4)"],
    ["Navegación entre pantallas", "Cada pantalla es un estado, y cada botón, el evento de una transición"]],
  tipos: {
    estado: { nombre: "Estado", tecla: "E", nuevo: () => ({ label: "Estado", acts: "" }),
      icono: '<rect class="h" x="3" y="3" width="28" height="16" rx="5"/>', ayuda: "Una situación en la que algo se queda hasta que pasa un evento" },
    compuesto: { nombre: "Estado compuesto", corto: "Compuesto", tecla: "C", atras: true, contiene: true, redim: true, recuadro: true, calcula: [], nuevo: () => ({ label: "Estado compuesto", acts: "", w: 340, h: 240 }),
      icono: '<rect class="h" x="3" y="2" width="28" height="18" rx="5"/><path d="M3 7.5h28"/><rect x="8" y="11" width="8" height="5" rx="2"/><rect x="19" y="11" width="8" height="5" rx="2"/>', ayuda: "Tiene otros estados adentro: se mueven con él" },
    inicial: { nombre: "Inicial", tecla: "I", forma: "elipse", nuevo: () => ({}), icono: '<circle class="l" cx="17" cy="11" r="5.5"/>', ayuda: "De dónde arranca la máquina, o lo de adentro de un compuesto" },
    final: { nombre: "Final", tecla: "T", forma: "elipse", nuevo: () => ({}), icono: '<circle class="h" cx="17" cy="11" r="7"/><circle class="l" cx="17" cy="11" r="3.4"/>', ayuda: "Dónde termina. Puede haber varios" },
    decision: { nombre: "Decisión", tecla: "D", forma: "rombo", nuevo: () => ({}), icono: '<path class="h" d="M17 2l10 9-10 9-10-9z"/>', ayuda: "Se elige un camino según la guarda: [condición] o [else]" },
    historia: { nombre: "Historia", tecla: "H", forma: "elipse", nuevo: () => ({ honda: false }), icono: '<circle class="h" cx="17" cy="11" r="8"/><text x="17" y="13.8">H</text>', ayuda: "Adentro de un compuesto: vuelve al subestado en que estaba" },
    nota: { nombre: "Nota", tecla: "N", redim: true, calcula: ["h"], nuevo: () => ({ label: "Nota", w: 150, h: 50, alto: 0 }),
      icono: '<path class="h" d="M4 3h21l5 5v11H4z"/><path d="M25 3v5h5"/>', ayuda: "Un comentario, suelto o unido a un elemento" },
  },
  extremo: { lado: ["", "l", "r", "t", "b"] },
  relaciones: { transicion: { conNombre: true, campos: { recta: false } }, ancla: {} },
  menu: [
    { clave: "transicion", tipo: "transicion", nombre: "Transición", tecla: "1", icono: ICONO_FLECHA(0), pista: "De un estado a otro, o a sí mismo" },
    { clave: "ancla", tipo: "ancla", nombre: "Unir nota", tecla: "2", icono: ICONO_FLECHA(1), pista: "De una nota a lo que comenta" },
  ],
  relPorDefecto: (n) => n.type === "nota" ? "ancla" : "transicion",
  sirve: (e, a, b) => { const p = relacionPosible(e.type, a, b); return !p.error && p.tipo === e.type; },
  alCargar: () => { _firmaRutas = null; },
  medir: medirEstado,
  trazar: (arrastrando) => { trazarRutas(arrastrando); colocarRotulos(arrastrando); },
  dibujarNodo: dibujarEstado,
  camino: (e) => pathD(e.pts, 6),
  rayada: (e) => e.type === "ancla",
  puntas: (e) => [null, e.type === "transicion" ? "abierta" : null],
  rotulos: (e) => e._rot || [],
  dondeNombre: (n) => ({ x: n.x, y: n.type === "compuesto" || n._raya ? n.y - n.h / 2 + 17 : n.y }),
  alDobleClic: editarRenglon,
  revisar: (nodes, edges) => revisarEstados(nodes, edges, contenedorDe),
  panel: panelEstados,
};
/* Doble clic: en lo de adentro de un estado, ese renglón (o uno nuevo, más abajo del último); en una
   transición de varios renglones, el panel */
function editarRenglon(t, w) {
  if (simulando()) return true;
  const e = relacionEn(t);
  if (e) {
    if (!e.label.includes("\n")) return false;
    S.selEdges = [e.id]; S.sel = []; render(); enfocarEnPanel("#f-label");
    return true;
  }
  const g = cerca(t, "[data-id]"), n = g && getNode(g.getAttribute("data-id"));
  if (!n) return false;
  if (RADIO[n.type]) return true;                   // no tienen nombre
  if (!esEstado(n) || !n._raya) return false;
  const dy = w.y - (n.y - n.h / 2) - n._raya;
  if (dy < 0) return false;
  const filas = renglonesDe(n.acts), i = Math.min(filas.length, Math.floor(Math.max(0, dy - 6) / RENGLON));
  S.sel = [n.id]; S.selEdges = []; render();
  editarEnLaHoja(n.x, n.y - n.h / 2 + n._raya + 6 + (i + .5) * RENGLON - (i === filas.length ? 5 : 0), filas[i] || "", Math.max(190, Math.min(320, n.w * S.zoom)), v => {
    if (v.trim()) filas[i] = v; else filas.splice(i, 1);
    n.acts = filas.join("\n");
  });
  return true;
}
/* Una transición dicha con palabras, para comprobar que se escribió lo que se quería. Devuelve HTML */
const enPalabras = (texto) => transicionesDe(texto).map(leerTransicion).map(fraseDe).join("<br>");
function fraseDe(t) {
  if (t.error) return `<b>${esc(t.error)}</b>`;
  const ev = t.disparadores.map(d => /^after\b/i.test(d) ? "pasa " + d.slice(5).trim() : /^when\b/i.test(d) ? "se cumple " + d.slice(4).trim() : /^at\b/i.test(d) ? "llega " + d.slice(2).trim() : "ocurre " + d);
  const p = [ev.length ? "cuando " + ev.join(" o ") : t.guarda ? "" : "apenas termina lo de ese estado", t.guarda === "else" ? "si no se cumple ninguna otra" : t.guarda && "si " + t.guarda, t.efecto && "hace " + t.efecto].filter(Boolean).join(", ");
  return esc(p[0].toUpperCase() + p.slice(1)) + ".";
}
function panelEstados(o) {
  const nombre = { de: o, k: "label", et: "Nombre", tipo: "texto" };
  if (!o.from) {
    if (o.type === "nota") return [{ titulo: "Nota", campos: [{ de: o, k: "label", et: "Texto", tipo: "area", filas: 5 }], pista: "Con «Unir nota» se la une a lo que comenta (7.2.4)." }];
    if (o.type === "inicial") return [{ titulo: "Inicial", campos: [], pista: "Va uno solo por estado compuesto y uno en la máquina. La transición que sale no lleva guarda, y sólo la de la máquina puede llevar el evento que crea el objeto (14.2.4.6)." }];
    if (o.type === "final") return [{ titulo: "Final", campos: [], pista: "Adentro de un compuesto termina sólo lo de adentro: ahí se toma la transición sin evento que sale del borde (14.2.3.8.3)." }];
    if (o.type === "decision") return [{ titulo: "Decisión", campos: [], pista: "Cada transición que sale lleva una guarda entre corchetes. Conviene que una sea <code>[else]</code> (14.2.3.7)." }];
    if (o.type === "historia") return [{ titulo: "Historia", campos: [{ de: o, k: "honda", et: "Profunda (H*)", tipo: "casilla" }], pista: "Vuelve al último subestado en que estuvo. La profunda recuerda también el de más adentro. La transición que sale de acá dice adónde ir la primera vez (14.2.3.4.4)." }];
    return [{ titulo: UML.tipos[o.type].nombre, campos: [nombre], pista: o.type === "compuesto" ? "Lo que está adentro se mueve con él. Se estira de las esquinas y los lados." : "" },
      { titulo: "Lo que hace adentro", campos: [{ de: o, k: "acts", et: "Uno por renglón", tipo: "area", filas: Math.min(12, Math.max(4, o.acts.split("\n").length + 1)) }],
        pista: "<code>entry / al entrar</code><br><code>do / mientras está</code><br><code>exit / al salir</code><br><code>evento [condición] / acción</code>: lo atiende sin salir del estado." }];
  }
  const a = getNode(o.from.id), b = getNode(o.to.id), H = (n) => esEstado(n) ? `<b>${esc(n.label.trim() || "sin nombre")}</b>` : (n.type === "decision" || n.type === "historia" || n.type === "nota" ? "la " : "el ") + NOMBRE_VERTICE[n.type];
  if (o.type === "ancla") return [{ titulo: "Unión de nota", campos: [], pista: `Une ${H(a)} con ${H(b)}.` }];
  const s = [{ titulo: "Transición", campos: [{ de: o, k: "label", et: "evento [condición] / acción", tipo: "area", filas: Math.max(3, o.label.split("\n").length + 1),
    poner: (v) => { o.label = v; $("#en-palabras").innerHTML = enPalabras(v); } }],                // mientras se escribe
    pista: `De ${H(a)} a ${H(b)}.<br><span id="en-palabras">${enPalabras(o.label)}</span>` }];
  if (a.id !== b.id && !relacionPosible("transicion", b, a).error) s[0].campos.push({ tipo: "boton", id: "f-invertir", et: "Invertir el sentido", al: () => { [o.from, o.to] = [o.to, o.from]; delete o.manual; } });
  const forma = { titulo: "Trazado", campos: a.id === b.id ? [] : [{ de: o, k: "recta", et: "Línea recta (sin ángulos)", tipo: "casilla", poner: v => { o.recta = v; delete o.manual; } }], pista: "En ángulo recto, cada tramo se puede correr con el mouse." };
  if (o.manual) forma.campos.push({ tipo: "boton", id: "f-ruta", et: "Volver a la ruta automática", al: () => { rutaAuto(o); delete o.variant; } });
  return s.concat(forma);
}
