/* ======================= recorridos de las relaciones =======================
   Los usan clases y estados; en los otros dos las líneas van derecho.
   Se elige por qué lado sale cada extremo, se reparten los de un mismo lado y el recorrido lo
   busca rutearFlechas() (comun/ruteo-bloques.js), el mismo de los diagramas de bloques. */
const esRecta = (e) => e.type === "ancla" || (!!e.recta && e.from.id !== e.to.id);
const HACIA = { l: "r", r: "l", t: "b", b: "t" };
const calificadorDe = (x) => (x.cal || "").trim();
const esRombo = (n) => tipoUML(n).forma === "rombo";
const deHerencia = (e) => e.type === "generalizacion" || e.type === "realizacion";

/* Qué relaciones van en un árbol, con una sola punta: las que heredan de la misma clase, y las
   agregaciones o composiciones del mismo todo si coinciden en lo que se escribe del lado del rombo,
   porque lo que está en el tramo común vale para todas (11.5.4). Devuelve la clave del árbol si el
   extremo i (0, de; 1, a) es el de la raíz, o "". */
function arbolDe(e, i) {
  if (e.manual) return "";
  if (deHerencia(e)) return i === 1 ? e.type : "";
  const f = e.from;
  return i === 0 && e.type === "asociacion" && e.agr && !calificadorDe(f) ? ["agr", e.agr, f.mult.trim(), f.rol.trim(), f.nav].join("|") : "";
}
/* Los lados según dónde está el otro: por donde hay más lugar. La herencia, si puede, va para arriba */
function ladosDe(e, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, gx = Math.abs(dx) - (a.w + b.w) / 2, gy = Math.abs(dy) - (a.h + b.h) / 2;
  const alto = deHerencia(e) ? gy >= 30 || gy >= gx : gy > gx;
  const s = alto ? (dy > 0 ? "b" : "t") : dx > 0 ? "r" : "l";
  return [s, HACIA[s]];
}
const anchoCalificador = (x) => calificadorDe(x) ? Math.ceil(Math.max(...x.cal.split(",").map(t => anchoTexto(t.trim(), 11.5)))) + 14 : 0;
const altoCalificador = (x) => calificadorDe(x).split(",").length * 14 + 6;

function repartirPuertos() {
  const lados = new Map(), porId = new Map(S.nodes.map(n => [n.id, n]));
  const enRombo = new Map();                       // los vértices ya ocupados de cada rombo
  for (const e of S.edges) {
    if (esRecta(e)) { delete e.from.port; delete e.to.port; continue; }
    if (e.from.id === e.to.id) continue;            // a sí misma: la arma trazarLazos()
    const a = porId.get(e.from.id), b = porId.get(e.to.id), s = ladosDe(e, a, b);
    // una ruta corrida a mano vale para los lados que tenía: quedan fijos hasta que se la saque
    [[e.from, a, b], [e.to, b, a]].forEach(([x, n, otro], i) => {
      if (!e.manual) x.lado = ""; else if (!x.lado) x.lado = x.port ? x.port[0] : s[i];
      let l = x.lado || s[i];
      if (esRombo(n) && !x.lado) {          // cada línea, por un vértice distinto mientras haya
        const usados = enRombo.get(n.id) || new Set(), dx = otro.x - n.x, dy = otro.y - n.y;
        const orden = Math.abs(dx) > Math.abs(dy) ? [dx > 0 ? "r" : "l", dy > 0 ? "b" : "t"] : [dy > 0 ? "b" : "t", dx > 0 ? "r" : "l"];
        l = orden.concat(orden.map(o => HACIA[o])).find(o => !usados.has(o)) || l;
        usados.add(l); enRombo.set(n.id, usados);
      }
      const k = n.id + l;
      if (!lados.has(k)) lados.set(k, []);
      const grupo = arbolDe(e, i) || e.id + i;
      lados.get(k).push({ x, n, otro, l, grupo, e, i });
    });
  }
  if (UML.descongestionar) descongestionar(lados);
  const punta = new Map();                         // extremo -> { fija, coord } en el eje del lado
  const lado = new Map([...lados.values()].flat().map(p => [p.x, p.l]));
  // hasta dónde va: el medio del otro o, si es un rombo, el vértice que le tocó
  const meta = (p, eje) => { const o = p.i ? p.e.from : p.e.to; return p.otro[eje] + (esRombo(p.otro) ? DIRS[lado.get(o)][eje] * (eje === "x" ? p.otro.w : p.otro.h) / 2 : 0); };
  for (const lista of lados.values()) {
    const { n, l } = lista[0], alto = l === "l" || l === "r", eje = alto ? "y" : "x", largo = alto ? n.h : n.w;
    const grupos = new Map();
    for (const p of lista) { if (!grupos.has(p.grupo)) grupos.set(p.grupo, []); grupos.get(p.grupo).push(p); }
    const g = [...grupos.values()].map(ps => ({ ps, v: ps.reduce((s, p) => s + meta(p, eje), 0) / ps.length }));
    // en el mismo orden que están del otro lado, para que no se crucen al salir
    g.sort((p, q) => p.v - q.v || (p.ps[0].e.id < q.ps[0].e.id ? -1 : 1));
    const paso = Math.max(0, Math.min(44, (largo - 20) / g.length));
    // si una va derecho a algo que no se puede correr (un rombo, un círculo), queda a esa altura y las demás alrededor
    const j0 = g.length < 2 || esRombo(n) ? -1 : g.findIndex(({ ps: [p, ...mas] }) => !mas.length && lado.get(p.i ? p.e.from : p.e.to) === HACIA[l] && (esRombo(p.otro) || (alto ? p.otro.h : p.otro.w) <= 24) &&
      Math.abs(p.otro[eje] - n[eje]) <= largo / 2 - 12);
    const libre = largo / 2 - 8, k0 = j0 < 0 ? 0 : lista.find(p => p === g[j0].ps[0]).otro[eje] - n[eje];
    const k = (j) => esRombo(n) ? 0 : j0 < 0 ? (j - (g.length - 1) / 2) * paso : k0 + (j - j0) * Math.min(paso, j < j0 ? (k0 + libre) / j0 : j > j0 ? (libre - k0) / (g.length - 1 - j0) : 0);
    g.forEach(({ ps }, j) => ps.forEach(p => punta.set(p.x, { solo: g.length === 1, varias: ps.length > 1, k: Math.round(k(j)), p, paso, largo, eje })));
  }
  // dos clases enfrentadas se unen con una recta si el extremo se puede correr hasta quedar a la misma altura
  for (const e of S.edges) if (!esRecta(e) && e.from.id !== e.to.id) {
    const A = punta.get(e.from), B = punta.get(e.to);
    if (HACIA[A.p.l] !== B.p.l || A.p.n === B.p.n) continue;
    const na = A.p.n, nb = B.p.n, eje = A.eje, ya = na[eje] + A.k, yb = nb[eje] + B.k;
    const cabe = (P, v) => !esRombo(P.p.n) && Math.abs(v - P.p.n[eje]) <= P.largo / 2 - 12;
    const juntas = deHerencia(e) && S.edges.some(o => o !== e && o.to.id === e.to.id && o.type === e.type);     // comparten la punta: no se corre
    const puedeA = A.solo && !A.varias && cabe(A, yb), puedeB = B.solo && cabe(B, ya) && !juntas;
    if (puedeA && (!puedeB || esRombo(nb) || B.largo <= A.largo)) A.k = yb - na[eje];
    else if (puedeB) B.k = ya - nb[eje];
    else if (A.solo && B.solo && !juntas && !A.varias) {                    // ninguno llega al medio del otro: a la mitad de lo que comparten
      const a1 = Math.max(na[eje] - A.largo / 2, nb[eje] - B.largo / 2) + 12, a2 = Math.min(na[eje] + A.largo / 2, nb[eje] + B.largo / 2) - 12;
      if (a2 >= a1) { const v = Math.round((a1 + a2) / 2); A.k = v - na[eje]; B.k = v - nb[eje]; }
    }
  }
  for (const [x, { k, p }] of punta) {
    const c = anchoCalificador(x);
    x.port = p.l + "@" + k + (c ? "+" + (p.l === "l" || p.l === "r" ? c : altoCalificador(x)) : "");
  }
}

/* Un estado es chico: si por un costado salen más líneas de las que entran sin amontonarse, las de los
   que están más arriba o más abajo pasan al lado de arriba o al de abajo. lados: "id" + lado -> [{ x, n, otro, l, e }] */
function descongestionar(lados) {
  const caben = (n, l) => Math.max(1, Math.floor((l === "l" || l === "r" ? n.h - 16 : n.w - 24) / 13));
  for (const k of [...lados.keys()]) {
    const lista = lados.get(k), { n, l } = lista[0];
    if (l !== "l" && l !== "r" || n.h <= 24 || esRombo(n)) continue;
    const mover = lista.filter(p => !p.e.manual && Math.abs(p.otro.y - n.y) > (p.otro.h + n.h) / 2 + 24).sort((a, b) => Math.abs(b.otro.y - n.y) - Math.abs(a.otro.y - n.y) || (a.e.id < b.e.id ? -1 : 1));
    while (lista.length > caben(n, l) && mover.length) {
      const p = mover.shift(), a = p.otro.y < n.y ? "t" : "b", otra = lados.get(n.id + a) || [];
      if (otra.length >= caben(n, a)) continue;
      lista.splice(lista.indexOf(p), 1); p.l = a; otra.push(p); lados.set(n.id + a, otra);
    }
    if (!lista.length) lados.delete(k);
  }
}

/* Una asociación de una clase consigo misma: sale por la derecha y entra por arriba, dando la vuelta
   a la esquina; si hay varias, cada una más afuera */
function trazarLazos() {
  const cuantos = new Map();
  for (const e of S.edges) if (e.from.id === e.to.id) {
    const n = getNode(e.from.id), i = cuantos.get(n.id) || 0, R = rectOf(n), lejos = 40 + i * 24;
    cuantos.set(n.id, i + 1);
    const cal = (x, k) => calificadorDe(x) ? "+" + k : "";
    e.from.port = "r@" + (Math.min(20 + i * 12, n.h / 2) - n.h / 2) + cal(e.from, anchoCalificador(e.from));
    e.to.port = "t@" + (n.w / 2 - Math.min(28 + i * 14, n.w / 2)) + cal(e.to, altoCalificador(e.to));
    const A = portPoint(n, e.from.port), B = portPoint(n, e.to.port);
    e.pts = (e.manual && rutaPorLineas(e.manual.c, A, B, DIRS.r, DIRS.t)) || rutaPorLineas([Math.max(R.r + lejos, A.x + 20), Math.min(R.t - lejos + 8, B.y - 20)], A, B, DIRS.r, DIRS.t);
  }
}
/* Las de un árbol comparten también la línea del medio, si ninguna choca al correrla: sin esto, dos
   hijas a distinta altura dejaban dos líneas a unos píxeles una de la otra */
function unirTroncos() {
  const arboles = new Map();
  for (const e of S.edges) {
    delete e._rama;
    if (esRecta(e) || !e.pts || e.from.id === e.to.id) continue;
    const i = arbolDe(e, 1) ? 1 : arbolDe(e, 0) ? 0 : -1, x = i ? e.to : e.from;
    if (i < 0) continue;
    const k = arbolDe(e, i) + ">" + x.id + x.port;
    if (!arboles.has(k)) arboles.set(k, { raiz: x, lista: [] });
    else if (!i) e._rama = true;                   // lo del lado del rombo ya lo escribió la primera
    arboles.get(k).lista.push(e);
  }
  for (const { raiz, lista: todas } of arboles.values()) {
    const lista = todas.filter(e => e.pts.length === 4);
    if (lista.length < 2) continue;
    const d = dirOf(raiz.port), eje = d.x ? "x" : "y", s = d[eje];
    const v = lista.map(e => e.pts[1][eje]).sort((a, b) => (a - b) * s)[0];      // la más cercana a la raíz
    for (const e of lista) {
      const p = e.pts.map((q, i) => i === 1 || i === 2 ? Object.assign({}, q, { [eje]: v }) : q);
      const choca = S.nodes.some(n => n.id !== e.from.id && n.id !== e.to.id && !esContenedor(n) && segsOf(p).some(sg => segRect(sg, agrandar(rectOf(n), 9))));
      if (!choca) e.pts = p;
    }
  }
}

/* Al ruteo le llegan cajas: un contenedor no es un obstáculo (las relaciones entran y salen de él) */
const paraRutear = () => S.nodes.map(n => esContenedor(n) ? { id: n.id, type: "marco", x: n.x, y: n.y, w: n.w, h: n.h, pestana: n._pestana } : n);
let _firmaRutas = null, _cajas = new Map(), _firmaDe = new Map();
function trazarRutas(arrastrando) {
  repartirPuertos();
  const firma = (e) => [e.from.id, e.from.port, e.to.id, e.to.port, esRecta(e) ? 1 : 0, e.manual ? e.manual.c.join() : ""].join("|");
  const cajas = new Map(S.nodes.map(n => [n.id, [n.type, n.x, n.y, n.w, n.h, n._pestana || 0].join()]));
  const total = [...cajas].join(";") + "#" + S.edges.map(e => e.id + firma(e)).join(";");
  for (const e of S.edges) if (esRecta(e)) e.pts = rectaEntre(getNode(e.from.id), getNode(e.to.id));
  trazarLazos();
  const rutas = S.edges.filter(e => !esRecta(e) && e.from.id !== e.to.id);
  if (total === _firmaRutas && rutas.every(e => e.pts)) return;
  let solo = null;
  /* Mientras se arrastra se rehacen sólo las que cambiaron de puerto, las de lo que se mueve y las
     que ahora le quedan encima. Al soltar se rutea todo, así que el resultado no depende del camino. */
  if (arrastrando && drag && _firmaRutas !== null) {
    const movidos = S.nodes.filter(n => _cajas.get(n.id) !== cajas.get(n.id)), ids = new Set(movidos.map(n => n.id));
    const encima = movidos.filter(n => !esContenedor(n)).map(n => agrandar(rectOf(n), 9));
    solo = new Set(rutas.filter(e => !e.pts || ids.has(e.from.id) || ids.has(e.to.id) || _firmaDe.get(e.id) !== firma(e) ||
      (!e.manual && segsOf(e.pts).some(s => encima.some(R => segRect(s, R))))).map(e => e.id));
  }
  rutearFlechas(paraRutear(), rutas, solo);
  unirTroncos();
  _firmaRutas = total; _cajas = cajas; _firmaDe = new Map(S.edges.map(e => [e.id, firma(e)]));
  if (solo) _firmaRutas = "";                       // la próxima vez que no se arrastre, completo
}
/* El tramo más largo, que es donde mejor se lee un nombre: su punto medio y su dirección */
function tramoMayor(e) {
  let m = null, l = -1;
  const lazo = e.from.id === e.to.id && e.pts.length > 3;       // el nombre de un lazo va al costado
  for (const [a, b] of lazo ? [[e.pts[2], e.pts[1]]] : segsOf(e.pts)) { const d = Math.hypot(b.x - a.x, b.y - a.y); if (d > l + .5) { l = d; m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, dx: b.x - a.x, dy: b.y - a.y, largo: d }; } }
  return m;
}
