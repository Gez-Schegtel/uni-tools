/* ======================= la máquina: leerla y hacerla andar =======================
   UML 2.5.1, cláusula 14. Una sola región por estado (sin regiones ortogonales). Sin DOM: lo prueba
   tests/unidades/estados.test.js. Usa partirAfuera() y renglonesDe() de uml/sintaxis.js. */
const esEstado = (n) => n.type === "estado" || n.type === "compuesto";

/* 14.2.4.8: [disparador {, disparador}] ['[' guarda ']'] ['/' lo que hace] */
function leerTransicion(t0) {
  const t = String(t0 || "").trim(), i = t.search(/[[\/]/), disp = (i < 0 ? t : t.slice(0, i)).trim();
  const r = { disparadores: [], guarda: "", efecto: "" };
  let resto = i < 0 ? "" : t.slice(i);
  if (resto[0] === "[") {
    let hondo = 0, j = 0;
    for (; j < resto.length; j++) if (resto[j] === "[") hondo++; else if (resto[j] === "]" && --hondo === 0) break;
    if (j === resto.length) return { error: "falta cerrar el corchete de la guarda" };
    r.guarda = resto.slice(1, j).trim(); resto = resto.slice(j + 1).trim();
    if (!r.guarda) return { error: "la guarda está vacía" };
    if (resto && resto[0] !== "/") return { error: `sobra «${resto}»: después de la guarda va / y lo que hace` };
  }
  if (resto) { r.efecto = resto.slice(1).trim(); if (!r.efecto) return { error: "después de la / falta lo que hace" }; }
  if (!disp) return r;
  if (disp.includes("]")) return { error: "falta abrir el corchete de la guarda" };
  // 13.3.4: «at» puede llevar una fecha con comas
  r.disparadores = (/^at\s/i.test(disp) ? [disp] : partirAfuera(disp, ",")).map(x => x.trim());
  if (r.disparadores.includes("")) return { error: "sobra una coma en los eventos" };
  const mal = r.disparadores.find(d => (d.match(/\(/g) || []).length !== (d.match(/\)/g) || []).length);
  if (mal) return { error: `en «${mal}» falta cerrar o abrir un paréntesis` };
  const vacio = r.disparadores.find(d => /^(after|at|when)$/i.test(d));
  return vacio ? { error: `después de «${vacio}» falta ${/when/i.test(vacio) ? "la condición" : "el tiempo"}` } : r;
}
/* 14.2.4.4: entry, exit o do con lo que hacen, o una transición interna. Lo que hacen es optativo en los
   dos casos. { tipo, accion } o { tipo: "interna", …leerTransicion } */
function leerInterna(t0) {
  const t = String(t0 || "").trim(), m = /^(entry|exit|do)\s*(\/\s*(.*))?$/i.exec(t);
  if (m) return m[2] && !m[3] ? { error: `en «${t}», después de la / falta lo que hace` } : { tipo: m[1].toLowerCase(), accion: m[3] || "" };
  const r = leerTransicion(t);
  if (r.error) return r;
  return r.disparadores.length ? Object.assign({ tipo: "interna" }, r) : { error: "falta entry, exit, do o el evento" };
}
/* Una flecha puede llevar varias transiciones, una por renglón. Un renglón sigue al de arriba si empieza con
   [ o /, o si el de arriba quedó con un corchete abierto: una guarda larga se escribe en dos */
function transicionesDe(texto) {
  const out = [];
  const abierta = (t) => t.split("[").length > t.split("]").length;
  for (const t of renglonesDe(texto).map(x => x.trim())) if (out.length && (/^[[\/]/.test(t) || /[,\/]$/.test(out[out.length - 1]) || abierta(out[out.length - 1]))) out[out.length - 1] += " " + t; else out.push(t);
  return out.length ? out : [""];
}
/* Un evento se reconoce por su nombre: extraer(monto) y extraer() son el mismo */
const claveDeEvento = (d) => (/^(after|at|when)\b/i.test(d) ? d : d.replace(/\(.*$/, "")).trim().toLowerCase();

/* La máquina lista para recorrer. dentroDe(n) da el id del estado compuesto que lo contiene, o "" */
function armarMaquina(nodes, edges, dentroDe) {
  const M = { nodos: new Map(), padre: new Map(), salen: new Map(), acts: new Map() };
  for (const n of nodes) if (n.type !== "nota") {
    M.nodos.set(n.id, n); M.padre.set(n.id, dentroDe(n)); M.salen.set(n.id, []);
    const a = { entry: "", exit: "", do: "" };
    if (esEstado(n)) renglonesDe(n.acts).forEach((t, i) => {
      const x = leerInterna(t);
      if (x.error) return;
      if (x.tipo !== "interna") { if (!a[x.tipo]) a[x.tipo] = x.accion; }
      else M.salen.get(n.id).push(Object.assign(x, { id: n.id + ":" + i, interna: true, de: n.id, a: n.id }));
    });
    M.acts.set(n.id, a);
  }
  for (const e of edges) if (e.type === "transicion" && M.nodos.has(e.from.id) && M.nodos.has(e.to.id))
    transicionesDe(e.label).forEach((t, i) => { const x = leerTransicion(t); if (!x.error) M.salen.get(e.from.id).push(Object.assign(x, { id: e.id + ":" + i, flecha: e.id, de: e.from.id, a: e.to.id })); });
  return M;
}
/* Los estados compuestos que contienen a un vértice, de adentro hacia afuera; el último es "", la máquina */
function cadenaDe(M, id) {
  const out = [];
  for (let p = M.padre.get(id); p; p = M.padre.get(p)) out.push(p);
  return out.concat("");
}
const inicialDe = (M, region) => [...M.nodos.values()].find(n => n.type === "inicial" && M.padre.get(n.id) === region);

/* Dónde está la máquina: { donde: vértice, hist: { compuesto: { directo, hondo } }, fin }. Cada paso devuelve
   { est, hecho } con est nuevo y, en hecho, lo que se ejecutó y en qué orden: [{ que, de, t }] */
function arrancarMaquina(M) {
  const i = inicialDe(M, "");
  if (!i) return { error: "Falta el inicial: es de donde arranca la máquina" };
  if (!M.salen.get(i.id).length) return { error: "Del inicial no sale ninguna transición" };
  return seguir(M, { donde: i.id, hist: {}, fin: false }, M.salen.get(i.id)[0]);
}
function seguir(M, est0, t) {
  const est = { donde: est0.donde, hist: Object.assign({}, est0.hist), fin: false }, hecho = [], cuentas = { n: 0 };
  const error = pasarPor(M, est, hecho, t, cuentas);
  return error ? { error } : { est, hecho };
}
/* 14.2.3.9.6: se sale de adentro hacia afuera hasta lo que contiene a los dos, se hace el efecto y se entra */
function pasarPor(M, est, hecho, t, cuentas) {
  if (++cuentas.n > 200) return "La máquina da vueltas sin llegar a ningún estado";
  if (t.interna) { if (t.efecto) hecho.push({ que: "efecto", de: t.de, t: t.efecto }); return ""; }       // ni sale ni vuelve a entrar (14.2.3.8.1)
  const arriba = cadenaDe(M, t.a), comun = cadenaDe(M, t.de).find(c => arriba.includes(c)), sigue = t.disparadores.length === 0;
  const activos = [est.donde].concat(cadenaDe(M, est.donde));
  for (let i = 0; activos[i] !== comun; i++) {
    const n = M.nodos.get(activos[i]), a = M.acts.get(n.id), region = M.padre.get(n.id);
    if (!esEstado(n)) continue;
    // para la historia de lo que lo contiene (14.2.3.4.4)
    if (region) est.hist[region] = { directo: n.id, hondo: esEstado(M.nodos.get(activos[0])) ? activos[0] : (est.hist[n.id] || { hondo: n.id }).hondo };
    if (a.do) hecho.push({ que: sigue && n.id === t.de ? "termina" : "corta", de: n.id, t: a.do });
    if (a.exit) hecho.push({ que: "exit", de: n.id, t: a.exit });
  }
  if (t.efecto) hecho.push({ que: "efecto", de: t.de, t: t.efecto });
  for (const c of arriba.slice(0, arriba.indexOf(comun)).reverse()) entrarA(M, est, hecho, c);
  return llegarA(M, est, hecho, t.a, cuentas);
}
function entrarA(M, est, hecho, id) {
  const a = M.acts.get(id);
  hecho.push({ que: "entra", de: id, t: "" });
  if (a.entry) hecho.push({ que: "entry", de: id, t: a.entry });
  if (a.do) hecho.push({ que: "do", de: id, t: a.do });
}
function llegarA(M, est, hecho, id, cuentas) {
  const n = M.nodos.get(id), salen = M.salen.get(id), region = M.padre.get(id);
  est.donde = id;
  if (n.type === "final") { delete est.hist[region]; est.fin = !region; return ""; }
  if (n.type === "decision") return salen.length === 1 && !salen[0].guarda ? pasarPor(M, est, hecho, salen[0], cuentas) : "";
  if (n.type === "inicial") return salen.length ? pasarPor(M, est, hecho, salen[0], cuentas) : "Del inicial no sale ninguna transición";
  if (n.type === "historia") {                          // 14.2.3.4.5
    const h = est.hist[region];
    if (!region) return "La historia va adentro de un estado compuesto";
    if (!h) return salen.length ? pasarPor(M, est, hecho, salen[0], cuentas) : porDefecto(M, est, hecho, region, cuentas);
    if (!n.honda) return llegarA(M, est, hecho, h.directo, cuentas);
    const camino = cadenaDe(M, h.hondo);
    for (const c of camino.slice(0, camino.indexOf(region)).reverse()) entrarA(M, est, hecho, c);
    return llegarA(M, est, hecho, h.hondo, cuentas);
  }
  entrarA(M, est, hecho, id);
  return n.type === "compuesto" ? porDefecto(M, est, hecho, id, cuentas) : "";
}
/* La entrada por el borde: sigue por el inicial de adentro. Si no tiene, se queda en el compuesto */
function porDefecto(M, est, hecho, region, cuentas) {
  const i = inicialDe(M, region), t = i && M.salen.get(i.id)[0];
  est.donde = region;
  if (!t) return "";
  est.donde = i.id;
  return pasarPor(M, est, hecho, t, cuentas);
}
/* Lo que puede pasar ahora: [{ t, evento, guarda, alTerminar }]. El de un subestado le gana al del compuesto (14.2.3.9.4) */
function opcionesDe(M, est) {
  const n = M.nodos.get(est.donde), out = [], tomados = new Set();
  if (est.fin) return out;
  if (n.type === "decision") return M.salen.get(n.id).slice().sort((a, b) => (a.guarda === "else") - (b.guarda === "else")).map(t => ({ t, evento: "", guarda: t.guarda, rama: true }));
  for (const id of [est.donde].concat(cadenaDe(M, est.donde)).filter(Boolean)) {
    // 14.2.3.8.3: sin evento, un estado simple sale cuando termina lo suyo; uno compuesto, cuando adentro llegó al final
    const termino = id === est.donde ? esEstado(n) : n.type === "final" && M.padre.get(n.id) === id, nuevos = new Set();
    for (const t of M.salen.get(id)) {
      if (!t.disparadores.length) { if (termino) out.push({ t, evento: "", guarda: t.guarda, alTerminar: true }); continue; }
      for (const d of t.disparadores) {
        const k = claveDeEvento(d);
        if (tomados.has(k)) continue;
        out.push({ t, evento: d, guarda: t.guarda });
        if (!t.guarda) nuevos.add(k);
      }
    }
    nuevos.forEach(k => tomados.add(k));
  }
  return out;
}
/* Los eventos que atiende algún estado, sin repetir (el que crea el objeto, en el inicial, no es de ninguno) */
function eventosDe(M) {
  const v = new Map();
  for (const [id, ts] of M.salen) if (esEstado(M.nodos.get(id))) for (const t of ts) for (const d of t.disparadores) if (!v.has(claveDeEvento(d))) v.set(claveDeEvento(d), d);
  return v;
}
/* A qué estados se llega por una transición, pasando por las decisiones: [{ guarda, efecto, a }] */
function destinosDe(M, t, hondo = 0) {
  const n = M.nodos.get(t.a), une = (x, y, s) => [x, y].filter(Boolean).join(s);
  if (t.interna || n.type !== "decision" || hondo > 6) return [{ guarda: t.guarda, efecto: t.efecto, a: t.interna ? "" : t.a }];
  return M.salen.get(n.id).flatMap(s => destinosDe(M, s, hondo + 1).map(d => ({ guarda: une(t.guarda, d.guarda, " y "), efecto: une(t.efecto, d.efecto, "; "), a: d.a })));
}
/* La tabla de estados por eventos: { eventos: [texto], filas: [{ id, celdas: [[{ guarda, efecto, a }]] }] }; la última columna es «al terminar» */
function tablaDeEstados(M, orden) {
  const ev = eventosDe(M), claves = [...ev.keys()];
  const filas = orden.filter(id => M.nodos.has(id) && esEstado(M.nodos.get(id))).map(id => {
    const celdas = claves.concat("").map(() => []);
    for (const t of M.salen.get(id)) {
      const donde = t.disparadores.length ? t.disparadores.map(d => claves.indexOf(claveDeEvento(d))) : [claves.length];
      for (const i of new Set(donde)) celdas[i].push(...destinosDe(M, t));
    }
    return { id, celdas };
  });
  const sobra = filas.every(f => !f.celdas[claves.length].length);
  if (sobra) filas.forEach(f => f.celdas.pop());
  return { eventos: [...ev.values()].concat(sobra ? [] : ""), filas };
}
