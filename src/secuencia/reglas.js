/* ======================= secuencia: ejecuciones y revisión =======================
   UML 2.5.1, cláusula 17. Los mensajes se ordenan por su altura y, y los que están en operandos
   distintos de un «alt» no se cuentan juntos. Sin DOM: lo prueba tests/unidades/uml.test.js. */
const OPERADORES = { alt: "alternativas", opt: "opcional", loop: "ciclo", break: "corte", par: "en paralelo", seq: "secuencia débil",
  strict: "secuencia estricta", critical: "región crítica", neg: "inválido", assert: "aserción", ignore: "ignorar", consider: "considerar" };
const UN_OPERANDO = ["opt", "loop", "break", "assert", "neg"];
const esLinea = (n) => n.type === "linea" || n.type === "actor";
const BAJA = 20;                                   // lo que baja un mensaje a sí mismo

const cajaDe = (n) => ({ l: n.x - n.w / 2, r: n.x + n.w / 2, t: n.y - n.h / 2, b: n.y + n.h / 2 });
const operandosDe = (n) => 1 + (n.cortes || []).length;
const llegada = (m) => m.y + (m.from.id && m.from.id === m.to.id ? BAJA : 0);      // a qué altura termina un mensaje

/* Devuelve excluyen(p, q): si esos dos mensajes nunca pasan en la misma ejecución. Son los de operandos
   distintos de un «alt», del que se elige uno solo (17.6.3.7), y uno de adentro de un «break» con lo que
   sigue en el fragmento que lo contiene, que se deja de ejecutar (17.6.3.9). */
function exclusiones(nodes) {
  const frags = nodes.filter(n => n.type === "frag").map(n => ({ n, R: cajaDe(n) })), xs = new Map(nodes.filter(esLinea).map(n => [n.id, n.x]));
  const utiles = frags.filter(f => f.n.op === "alt" || f.n.op === "break");
  if (!utiles.length) return () => false;
  const adentro = (m, R) => m.y > R.t && m.y < R.b && [m.from, m.to].some(e => { const x = e.id ? xs.get(e.id) : e.x; return x > R.l && x < R.r; });
  const operando = (f, y) => (f.n.cortes || []).filter(c => y >= f.R.t + c).length;
  for (const f of utiles) f.padre = frags.filter(g => g !== f && g.R.l <= f.R.l && g.R.r >= f.R.r && g.R.t <= f.R.t && g.R.b >= f.R.b).sort((a, b) => (a.R.b - a.R.t) - (b.R.b - b.R.t))[0];
  const corta = (f, p, q) => adentro(p, f.R) && q.y > f.R.b && (!f.padre || (adentro(q, f.padre.R) && operando(f.padre, q.y) === operando(f.padre, f.n.y)));
  return (p, q) => utiles.some(f => f.n.op === "alt" ? adentro(p, f.R) && adentro(q, f.R) && operando(f, p.y) !== operando(f, q.y) : corta(f, p, q) || corta(f, q, p));
}
/* Qué respuesta contesta a qué llamada: Map(respuesta -> llamada). Una llamada puede tener varias
   respuestas si se excluyen (la de cada operando de un «alt»). cuales dice qué mensajes esperan respuesta. */
function parejas(mensajes, excluyen, cuales) {
  const out = new Map(), esperan = [];
  for (const m of mensajes.slice().sort((p, q) => p.y - q.y)) {
    if (cuales(m)) esperan.push({ m, resp: [] });
    else if (m.type === "resp") for (let i = esperan.length - 1; i >= 0; i--) {
      const c = esperan[i];
      if (c.m.to.id !== m.from.id || c.m.from.id !== m.to.id || excluyen(c.m, m) || !c.resp.every(r => excluyen(r, m))) continue;
      c.resp.push(m); out.set(m, c.m); break;
    }
  }
  return out;
}

/* Las barras de ejecución, deducidas de los mensajes (17.2.4): una llamada sincrónica (o un
   asincrónico marcado con «activa») abre una en quien la recibe y la respuesta la cierra (la última,
   si tiene varias que se excluyen). Si la respuesta no está dibujada, terminó antes de que quien llamó
   mandara otra cosa, porque mientras tanto estaba esperando; y si no manda nada más, un poco después de
   lo último que pasó adentro. Se anidan: nivel dice cuánto se corre cada una. Devuelve
   [{ linea, y1, y2, nivel }]. */
function ejecuciones(mensajes, excluyen = () => false) {
  const COLA = 14, out = [], pilas = new Map(), abre = (m) => m.type === "sinc" || (m.type === "asinc" && m.activa);
  const ms = mensajes.slice().sort((p, q) => p.y - q.y), contesta = parejas(ms, excluyen, abre), hasta = new Map();
  for (const [r, c] of contesta) hasta.set(c, Math.max(hasta.get(c) || -Infinity, r.y));
  const pila = (id) => { if (!pilas.has(id)) pilas.set(id, []); return pilas.get(id); };
  const cerrar = (x, y) => { const p = pila(x.linea); p.splice(p.indexOf(x), 1); x.y2 = Math.max(y, x.y1 + 10); for (const o of p) o.ultimo = Math.max(o.ultimo, x.y2); };
  for (const m of ms) {
    const de = m.from.id, a = m.to.id, y = m.y, llega = llegada(m);
    if (de) for (const p of [...pilas.values()]) for (const x of p.slice().reverse())
      if (x.sinc && x.quien === de && !hasta.has(x.m)) cerrar(x, Math.min(y, x.ultimo + COLA));
    if (m.type === "resp" && de) {                  // cierra la de la llamada que contesta, y las de adentro
      const p = pila(de), c = contesta.get(m), i = c ? p.findIndex(x => x.m === c) : -1;
      for (const x of p.slice(i >= 0 ? i + 1 : p.length).reverse()) if (!(hasta.get(x.m) > y)) cerrar(x, Math.min(y, x.ultimo + COLA / 2));
      if (i < 0 && p.length) cerrar(p[p.length - 1], y);
      else if (i >= 0 && hasta.get(c) <= y) cerrar(p[i], y);
    }
    if (de) for (const x of pila(de)) x.ultimo = Math.max(x.ultimo, llega);
    if (a) for (const x of pila(a)) x.ultimo = Math.max(x.ultimo, llega);
    if (m.type === "destruir" && a) for (const x of pila(a).slice().reverse()) if (!(hasta.get(x.m) > y)) cerrar(x, llega);
    if (a && abre(m)) {
      const x = { linea: a, y1: llega, y2: llega, nivel: pila(a).length, quien: de || null, ultimo: llega, sinc: m.type === "sinc", m };
      pila(a).push(x); out.push(x);
    }
  }
  for (const p of pilas.values()) for (const x of p.slice().reverse()) cerrar(x, x.ultimo + COLA);
  return out.map(({ linea, y1, y2, nivel }) => ({ linea, y1, y2, nivel }));
}
/* La ejecución más anidada de esa línea a esa altura, o null */
function ejecucionEn(ejs, id, y) {
  let r = null;
  for (const x of ejs) if (x.linea === id && y >= x.y1 - .5 && y <= x.y2 + .5 && (!r || x.nivel >= r.nivel)) r = x;
  return r;
}
/* A qué altura nace y muere cada línea de vida (null si está siempre) y dónde van las ×. Destruida en
   un operando y usada en otro, la línea sigue de largo y sólo queda la × donde se destruye. */
function vidaDe(id, mensajes, excluyen = () => false) {
  const suyos = mensajes.filter(m => m.from.id === id || m.to.id === id), v = { nace: null, muere: null, cruces: [] };
  const c = suyos.filter(m => m.type === "crear" && m.to.id === id).map(m => m.y);
  if (c.length) v.nace = Math.min(...c);
  for (const d of suyos.filter(m => m.type === "destruir" && m.to.id === id).sort((p, q) => p.y - q.y)) {
    v.cruces.push(llegada(d));
    if (suyos.some(m => m.y > d.y && excluyen(d, m))) continue;
    v.muere = llegada(d); break;
  }
  return v;
}
/* La × de una línea de vida que termina sin que nadie la destruya (17.4.4: la destrucción es una × al
   pie de la línea): debajo de lo último que le pasa, y del fragmento o el uso donde le pasa */
function pieDe(n, mensajes, ejs, nodes) {
  let y = n.y + n.h / 2 + 24;
  for (const m of mensajes) if (m.from.id === n.id || m.to.id === n.id) y = Math.max(y, llegada(m) + 24);
  for (const x of ejs) if (x.linea === n.id) y = Math.max(y, x.y2 + 16);
  for (const o of nodes) if (o.type === "inv" && o.linea === n.id) y = Math.max(y, o.y + 26);
  for (const { t, b } of nodes.filter(o => (o.type === "frag" || o.type === "ref") && Math.abs(o.x - n.x) < o.w / 2).map(cajaDe).sort((p, q) => p.b - q.b)) if (t < y) y = Math.max(y, b + 20);
  return y;
}

function papelDe(n) {
  const r = leerLineaDeVida(n.label);
  return n.type === "actor" ? "actor" : r.error ? "" : papelDeClase(r.tipo || r.nombre);
}
function revisarSecuencia(nodes, edges) {
  const obs = [], ver = (o, clausula, texto, nivel) => obs.push({ id: o.id, nivel: nivel || "error", texto, clausula });
  const lineas = nodes.filter(esLinea), porId = new Map(nodes.map(n => [n.id, n]));
  const nombre = (n) => n && n.label.trim() ? `«${n.label.trim()}»` : "una línea sin nombre";
  const msj = edges.filter(e => e.type !== "ancla"), rot = (m) => m.label.trim() ? `«${m.label.trim()}»` : "sin nombre";
  const excluyen = exclusiones(nodes), quien = (x) => x.id ? nombre(porId.get(x.id)) : "afuera";
  for (const n of lineas) {
    const r = leerLineaDeVida(n.label);
    if (r.error) ver(n, "17.3.4", `Línea de vida ${n.label.trim() ? nombre(n) : ""}: ${r.error}`.replace("  ", " "));
    // las creaciones y destrucciones que cuentan para un mensaje son las que pueden pasar con él
    const suyos = msj.filter(m => m.from.id === n.id || m.to.id === n.id), crean = suyos.filter(m => m.type === "crear" && m.to.id === n.id), matan = suyos.filter(m => m.type === "destruir" && m.to.id === n.id);
    if (crean.some((c, i) => crean.slice(0, i).some(o => !excluyen(o, c)))) ver(n, "17.4.3", `${nombre(n)} se crea más de una vez`);
    for (const m of suyos) {
      const con = crean.filter(c => !excluyen(c, m));
      if (con.length && con.every(c => c.y > m.y)) ver(m, "17.4.3", `El mensaje ${rot(m)} le pasa a ${nombre(n)} antes de que se cree`);
      if (matan.some(d => d !== m && m.y > d.y && !excluyen(d, m))) ver(m, "17.4.4", `El mensaje ${rot(m)} le pasa a ${nombre(n)} después de su destrucción`);
    }
  }
  for (const m of msj) {
    if (m.type === "resp") { const r = leerRespuesta(m.label); if (r.error) ver(m, "17.4.4", `Respuesta ${rot(m)}: ${r.error}`); }
    else if (m.label.trim() || m.type === "sinc" || m.type === "asinc") {
      const r = leerPedido(m.label), t = m.label.trim(), d = /^([^=(]+)=\s*([^=].*)$/.exec(t);
      if (/^\[/.test(t)) ver(m, "17.6.3", `Mensaje ${rot(m)}: la condición no va en el mensaje, va como guarda de un fragmento «opt» o «alt»`, "sugerencia");
      else if (/^\d+(\.\d+)*[a-z]?\s*:/.test(t)) ver(m, "17.9.1.3", `Mensaje ${rot(m)}: la numeración es de los diagramas de comunicación; acá el orden lo da la altura`, "sugerencia");
      else if (d) ver(m, "17.4.4", `Mensaje ${rot(m)}: la asignación va en la respuesta (${t}), y la llamada queda ${d[2]}`, "sugerencia");
      else if (r.error) ver(m, "17.4.4", `Mensaje ${rot(m)}: ${r.error}`);
    }
  }
  // una respuesta sin una llamada previa abierta
  const contesta = parejas(msj, excluyen, m => m.type === "sinc" || m.type === "asinc");
  for (const m of msj) if (m.type === "resp" && !contesta.has(m))
    ver(m, "17.4.3", `La respuesta ${rot(m)} de ${quien(m.from)} no contesta ninguna llamada de ${quien(m.to)}`);
  // quién le pide a quién, cuando las líneas se llaman como la pantalla o el control. Una vez por par
  const hayPantalla = lineas.some(n => papelDe(n) === "pantalla"), dichos = new Set();
  for (const m of msj) if ((m.type === "sinc" || m.type === "asinc") && m.from.id && m.to.id && m.from.id !== m.to.id) {
    const a = porId.get(m.from.id), b = porId.get(m.to.id), k = m.from.id + "|" + m.to.id;
    if (!a || !b || dichos.has(k)) continue;
    const pa = papelDe(a), pb = papelDe(b);
    if (!pa && pb === "control") { dichos.add(k); ver(m, "diseño", `${nombre(a)} le pide ${rot(m)} a ${nombre(b)}: es el control el que dirige a los demás, y no al revés`, "sugerencia"); }
    if (pa === "actor" && pb !== "pantalla" && pb !== "actor" && hayPantalla) { dichos.add(k); ver(m, "diseño", `${nombre(a)} le manda ${rot(m)} a ${nombre(b)}: una persona usa la pantalla, y la pantalla le avisa al control`, "sugerencia"); }
  }
  const frags = nodes.filter(n => n.type === "frag");
  for (const f of frags) {
    const F = cajaDe(f), adentro = (n) => n.x > F.l && n.x < F.r, k = operandosDe(f);
    if (UN_OPERANDO.includes(f.op) && k > 1) ver(f, "17.12.3", `«${f.op}» tiene un solo operando, y éste tiene ${k}`);
    if (f.op === "loop") { const r = leerCiclo(f.param); if (r.error) ver(f, "17.6.4.9", `En el loop, ${r.error}`); }
    if ((f.op === "ignore" || f.op === "consider") && !String(f.param || "").split(",").some(x => x.trim())) ver(f, "17.6.4.4", `«${f.op}» necesita la lista de mensajes`);
    if (f.op === "alt" && (f.guardas || []).slice(0, k).filter(g => g && g.trim()).length < k) ver(f, "17.6.3.7", "Un «alt» con un operando sin guarda: vale (se toma como verdadera), pero suele ser un olvido", "sugerencia");
    if (f.op === "alt" && k < 2) ver(f, "17.6.3.7", "Un «alt» con un solo operando es lo mismo que un «opt»", "sugerencia");
    const cubiertas = lineas.filter(adentro);
    if (!cubiertas.length) ver(f, "17.6.3", `El fragmento «${f.op}» no cubre ninguna línea de vida`);
    if (f.op === "break") {
      const padres = frags.map(g => ({ g, R: cajaDe(g) })).filter(p => p.g !== f && p.R.l <= F.l && p.R.r >= F.r && p.R.t <= F.t && p.R.b >= F.b).sort((p, q) => (p.R.r - p.R.l) - (q.R.r - q.R.l));
      const debe = padres.length ? lineas.filter(n => n.x > padres[0].R.l && n.x < padres[0].R.r) : lineas;
      const faltan = debe.filter(n => !cubiertas.includes(n));
      if (faltan.length) ver(f, "17.12.3", "Un «break» cubre todas las líneas de vida del fragmento que lo contiene: falta " + faltan.map(nombre).join(", "));
    }
    // un mensaje que cruza el borde del fragmento
    for (const m of msj) if (m.from.id && m.to.id && m.y > F.t && m.y < F.b) {
      const a = porId.get(m.from.id), b = porId.get(m.to.id);
      if (a && b && adentro(a) !== adentro(b)) ver(m, "17.6.3", `El mensaje ${rot(m)} cruza el borde del fragmento «${f.op}» sin una puerta: conviene que el fragmento cubra las dos líneas`);
    }
  }
  for (const n of nodes) if (n.type === "ref" && !n.label.trim()) ver(n, "17.7.4", "Un uso de interacción (ref) tiene que decir cuál es");
  for (const n of nodes) if (n.type === "inv" && !n.label.trim()) ver(n, "17.2.4", "Un invariante de estado está vacío");
  return obs;
}
