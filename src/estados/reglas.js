/* ======================= estados: qué se puede unir y qué revisar =======================
   Restricciones de UML 2.5.1, cláusula 14. Sin DOM: lo prueba tests/unidades/estados.test.js. */
const NOMBRE_VERTICE = { estado: "estado", compuesto: "estado compuesto", inicial: "inicial", final: "estado final", decision: "decisión", historia: "historia", nota: "nota" };

/* { tipo } si se puede o { error } */
function relacionPosible(tipo, a, b) {
  if (a.type === "nota" || b.type === "nota") return a.type === b.type ? { error: "Una nota se une a un elemento, no a otra nota" } : { tipo: "ancla" };
  if (tipo === "ancla") return { error: "Esa línea une una nota con un elemento" };
  if (a.type === "final") return { error: "Del estado final no sale ninguna transición (14.5.2.5)" };
  if (a.id === b.id && !esEstado(a)) return { error: "Una transición a sí misma va en un estado" };
  return { tipo };
}
/* Lo que no cumple: [{ id, nivel, texto, clausula }]. dentroDe(n): el compuesto que lo contiene, o "" */
function revisarEstados(nodes, edges, dentroDe) {
  const obs = [], ver = (o, clausula, texto, nivel) => obs.push({ id: o.id, nivel: nivel || "error", texto, clausula });
  const M = armarMaquina(nodes, edges, dentroDe), N = (id) => M.nodos.get(id);
  const llamar = (n) => esEstado(n) ? (n.label.trim() ? `«${n.label.trim()}»` : "un estado sin nombre") : (n.type === "decision" ? "la " : n.type === "historia" ? "la " : "el ") + NOMBRE_VERTICE[n.type];
  const lugar = (region) => region ? ` adentro de ${llamar(N(region))}` : "";
  const flechas = edges.filter(e => e.type === "transicion" && M.nodos.has(e.from.id) && M.nodos.has(e.to.id));
  const salen = new Map(), llegan = new Map();
  for (const e of flechas) { salen.set(e.from.id, (salen.get(e.from.id) || []).concat(e)); llegan.set(e.to.id, (llegan.get(e.to.id) || []).concat(e)); }
  const de = (m, n) => m.get(n.id) || [];

  /* ---- lo escrito ---- */
  const nombres = new Map();
  for (const n of nodes) if (esEstado(n)) {
    const k = n.label.trim().toLowerCase();
    if (k && nombres.has(k)) ver(n, "14.2.4.4", `Hay dos estados llamados ${llamar(n)}: es mejor no repetir el nombre en un mismo diagrama`, "sugerencia");
    nombres.set(k, n);
    const vistos = new Set();
    for (const t of renglonesDe(n.acts)) {
      const x = leerInterna(t), mal = /^\s*(entrada|salida|hacer|al entrar|al salir)\s*\//i.exec(t);
      if (x.error) ver(n, "14.2.4.4", `En ${llamar(n)}, «${t.trim()}»: ${x.error}`);
      else if (mal) ver(n, "14.2.4.4", `En ${llamar(n)}, la norma escribe «${/entra/i.test(mal[1]) ? "entry" : /sal/i.test(mal[1]) ? "exit" : "do"}» y no «${mal[1]}»: así se lee como un evento`, "sugerencia");
      else if (x.tipo === "interna" ? !x.efecto : !x.accion) ver(n, "14.2.4.4", x.tipo === "interna" ? `En ${llamar(n)}, «${t.trim()}» se lee como un evento que se atiende sin hacer nada. Si es lo que hace el estado, va «do / ${t.trim()}»` : `En ${llamar(n)}, «${t.trim()}» no dice qué hace: ${x.tipo} / …`, "sugerencia");
      if (!x.error && x.tipo !== "interna") { if (vistos.has(x.tipo)) ver(n, "14.5.9.6", `${llamar(n)} tiene dos «${x.tipo}»: va uno solo, con todo lo que hace`); vistos.add(x.tipo); }
    }
  }
  for (const e of flechas) {
    const a = N(e.from.id), b = N(e.to.id), cual = `de ${llamar(a)} a ${llamar(b)}`;
    const ts = transicionesDe(e.label).map(leerTransicion), mal = ts.find(t => t.error);
    if (mal) { ver(e, "14.2.4.8", `En la transición ${cual}: ${mal.error}`); continue; }
    const conEvento = ts.some(t => t.disparadores.length), conGuarda = ts.some(t => t.guarda);
    if (a.type === "inicial") {
      if (conGuarda) ver(e, "14.5.6.7", `La transición del inicial${lugar(M.padre.get(a.id))} no lleva guarda: si hay que elegir, va una decisión después`);
      if (conEvento && M.padre.get(a.id)) ver(e, "14.2.4.6", `La transición del inicial${lugar(M.padre.get(a.id))} no lleva evento`);
    } else if (!esEstado(a) && conEvento) ver(e, "14.5.11.8", `De ${llamar(a)} no se sale con un evento: la transición ${cual} lleva sólo la guarda o lo que hace`);
  }
  /* ---- cada vértice ---- */
  const cuenta = new Map();                         // región + tipo -> cuántos
  for (const n of M.nodos.values()) {
    const region = M.padre.get(n.id), k = region + "|" + n.type + (n.type === "historia" && n.honda ? "*" : ""), s = de(salen, n), l = de(llegan, n);
    cuenta.set(k, (cuenta.get(k) || 0) + 1);
    if ((n.type === "inicial" || n.type === "historia") && cuenta.get(k) === 2) ver(n, "14.5.8.6", n.type === "inicial" ? `Hay más de un inicial${lugar(region)}: va uno solo` : `Hay más de una historia del mismo tipo${lugar(region)}`);
    if (n.type === "inicial") {
      if (s.length > 1 || s.some(e => transicionesDe(e.label).length > 1)) ver(n, "14.5.6.7", `Del inicial${lugar(region)} sale más de una transición`);
      if (!s.length) ver(n, "14.2.3.7", `Del inicial${lugar(region)} no sale ninguna transición`, "sugerencia");
      if (l.length) ver(l[0], "14.2.3.7", `Al inicial${lugar(region)} le llega una transición: es un punto de partida, apuntala al estado`, "sugerencia");
    }
    if (n.type === "decision") {
      if (!l.length || !s.length) ver(n, "14.5.6.7", `A la decisión le falta ${l.length ? "una transición que salga" : s.length ? "una transición que llegue" : "que le llegue y que le salga una transición"}`);
      const g = M.salen.get(n.id);
      if (g.length > 1 && g.some(t => !t.guarda)) ver(n, "14.2.3.7", "De la decisión sale una transición sin guarda: cada camino lleva la suya entre corchetes", "sugerencia");
      else if (g.length && !g.some(t => t.guarda === "else") && g.some(t => t.guarda)) ver(n, "14.2.3.7", "La decisión no tiene un camino [else]: si no se cumple ninguna guarda, la máquina queda trabada", "sugerencia");
    }
    if (n.type === "historia") {
      if (!region) ver(n, "14.2.3.7", "La historia va adentro de un estado compuesto: recuerda en cuál de sus subestados estaba");
      if (s.length > 1) ver(n, "14.5.6.7", "De la historia sale más de una transición");
    }
  }
  /* ---- lo que pasaría al hacerla andar ---- */
  const regiones = new Map();
  for (const n of M.nodos.values()) if (esEstado(n)) { const r = M.padre.get(n.id); regiones.set(r, (regiones.get(r) || []).concat(n)); }
  for (const [r, ns] of regiones) if (!inicialDe(M, r) && (!r || de(llegan, N(r)).length))
    ver(r ? N(r) : ns[0], "14.2.3.4.5", r ? `A ${llamar(N(r))} se entra por el borde y adentro no tiene un inicial: no se sabe en qué subestado arranca` : "Falta el inicial: no se sabe en qué estado arranca", "sugerencia");
  for (const n of M.nodos.values()) if (esEstado(n)) {
    const ts = M.salen.get(n.id), libres = new Map();
    for (const t of ts) for (const k of t.disparadores.length ? t.disparadores.map(claveDeEvento) : [""]) libres.set(k, (libres.get(k) || []).concat(t));
    for (const [k, l] of libres) if (l.length > 1 && l.some(t => !t.guarda))
      ver(l[1].flecha ? edges.find(e => e.id === l[1].flecha) : n, "14.2.3.9.3", `De ${llamar(n)} salen dos transiciones ${k ? `con «${l[0].disparadores.find(d => claveDeEvento(d) === k)}»` : "sin evento"} que se pueden dar a la vez: distinguilas con una guarda`, "sugerencia");
    const sola = ts.find(t => !t.disparadores.length && !t.guarda);
    if (n.type === "estado" && sola && !M.acts.get(n.id).do && ts.some(t => t.disparadores.length))
      ver(edges.find(e => e.id === sola.flecha), "14.2.3.8.3", `De ${llamar(n)} se sale apenas se entra, porque una transición no tiene evento: las demás no llegan a ocurrir`, "sugerencia");
  }
  const arranque = inicialDe(M, "");
  if (arranque && de(salen, arranque).length) {
    const vistos = new Set(), cola = [arranque.id];
    while (cola.length) {
      const id = cola.pop();
      if (vistos.has(id)) continue;
      vistos.add(id);
      cadenaDe(M, id).filter(Boolean).forEach(c => cola.push(c));                 // estar adentro es estar en el compuesto
      for (const e of de(salen, N(id))) cola.push(e.to.id);
      const r = N(id).type === "compuesto" ? id : N(id).type === "historia" ? M.padre.get(id) : "", i = r && inicialDe(M, r);
      if (i) cola.push(i.id);
    }
    for (const n of M.nodos.values()) if (esEstado(n) && !vistos.has(n.id)) ver(n, "14.2.3.8", `A ${llamar(n)} no se llega desde el inicial`, "sugerencia");
    for (const n of M.nodos.values()) if (n.type === "estado" && vistos.has(n.id) && ![n.id].concat(cadenaDe(M, n.id)).some(x => x && de(salen, N(x)).length))
      ver(n, "14.2.3.6", `De ${llamar(n)} no se sale: si ahí termina, se muestra con una transición a un estado final`, "sugerencia");
  }
  return obs;
}
