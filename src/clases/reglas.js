/* ======================= clases: qué se puede unir y qué revisar =======================
   Restricciones de UML 2.5.1, cláusulas 7, 9, 10, 11 y 12. Sin DOM: lo prueba
   tests/unidades/uml.test.js. */
const NOMBRE_ELEMENTO = { clase: "clase", interfaz: "interfaz", enum: "enumeración", dato: "tipo de dato", paquete: "paquete", naria: "asociación n-aria", nota: "nota" };

/* { tipo, invertir, aviso } o { error }. Agregación y composición llegan como asociación con agr */
function relacionPosible(tipo, a, b, agr) {
  if (a.type === "nota" || b.type === "nota") return a.type === b.type ? { error: "Una nota se une a un elemento, no a otra nota" } : { tipo: "ancla" };
  if (tipo === "ancla") return { error: "Esa línea une una nota con un elemento" };
  const paquete = a.type === "paquete" || b.type === "paquete", naria = a.type === "naria" || b.type === "naria";
  if (naria) {
    if (a.type === b.type || paquete) return { error: "El rombo de una asociación n-aria se une a las clases que participan" };
    if (tipo !== "asociacion") return { error: "A una asociación n-aria sólo le llegan líneas de asociación" };
    return agr ? { tipo, sinAgr: true, aviso: "Agregación y composición son sólo para asociaciones de dos extremos (11.5.3)" } : { tipo };
  }
  if (tipo === "dependencia") return a.id === b.id ? { error: "Una dependencia va entre dos elementos distintos" } : { tipo };
  if (paquete) return { error: "Entre paquetes, o con un paquete, va una dependencia" };
  if (tipo === "asociacion") return { tipo };
  if (a.id === b.id) return { error: "Un clasificador no se generaliza ni se realiza a sí mismo (9.9.4)" };
  if (tipo === "generalizacion" && a.type !== "interfaz" && b.type === "interfaz") return { tipo: "realizacion", aviso: "De una clase a una interfaz va una realización (10.4)" };
  if (tipo === "realizacion") {
    if (b.type === "interfaz") return { tipo: a.type === "interfaz" ? "generalizacion" : tipo, aviso: a.type === "interfaz" ? "Entre interfaces va una generalización (9.9.4)" : "" };
    if (a.type === "interfaz") return { tipo, invertir: true, aviso: "La realización va de la clase a la interfaz: se dio vuelta (10.4)" };
    return { error: "Una realización termina en una interfaz (10.4)" };
  }
  return { tipo };
}

/* Lo escrito en un compartimento: la sintaxis, los repetidos y las confusiones de siempre */
function revisarMiembros(n, campo, leer, ver, sinTipo) {
  const vistos = new Set();
  for (const t0 of renglonesDe(n[campo])) {
    const t = t0.trim(), r = leer(t), pon = (x, nivel, cual) => ver(`«${t}»: ${x}`, nivel, cual);
    if (r.error) { pon(r.error); continue; }
    if (n.type === "interfaz" && r.vis && r.vis !== "+") pon("todo lo de una interfaz es público (+)", "error", "10.5.5.5");
    // se distinguen por el nombre y, las operaciones, también por los tipos de sus parámetros
    const falta = (r.params || []).some(p => p.sinTipo), k = r.nombre + (r.params ? "(" + r.params.map(p => p.tipo || p.nombre).join() + ")" : "");
    if (vistos.has(k)) pon("está repetido", "error", "7.4.3");
    vistos.add(k);
    if (falta && !sinTipo.includes(n)) sinTipo.push(n);
    const p = r.nombre.split(/\s+/);
    if (p.length < 2) continue;
    if (p[0] === "abstract") pon(`«abstract» quedó como parte del nombre: va ${t.replace(/\babstract\s+/, "")} {abstract}`, "sugerencia");
    else if (!r.tipo && r.params) pon(`el tipo va al final: ${p.slice(1).join(" ")}(…): ${p[0]}`, "sugerencia");
    else if (!r.tipo) pon(`¿falta el «:»? Se escribe ${/^[A-Z]/.test(p[0]) && !/^[A-Z]/.test(p[1]) ? p[1] + ": " + p[0] : p[0] + ": " + p.slice(1).join(" ")}`, "sugerencia");
  }
}
function revisarClases(nodes, edges, paqueteDe) {
  const obs = [], ver = (o, clausula, texto, nivel) => obs.push({ id: o.id, nivel: nivel || "error", texto, clausula });
  const nombre = (n) => n.type === "naria" ? "la asociación n-aria" : n.label.trim() ? `«${n.label.trim()}»` : "sin nombre";
  const porId = new Map(nodes.map(n => [n.id, n])), vistos = new Map(), sinTipo = [];
  for (const n of nodes) {
    if (n.type === "nota") continue;
    if (n.type === "naria") {
      const k = edges.filter(e => e.type === "asociacion" && (e.from.id === n.id || e.to.id === n.id)).length;
      if (k < 3) ver(n, "11.5.4", `Una asociación n-aria une tres extremos o más, y ésta tiene ${k}`);
      continue;
    }
    if (!n.label.trim()) ver(n, "9.2.4", `Hay un elemento sin nombre: ${NOMBRE_ELEMENTO[n.type]}`);
    else {
      const k = (paqueteDe ? paqueteDe(n) : "") + "|" + n.label.trim();
      if (vistos.has(k)) ver(n, "7.4.3", `${nombre(n)} está dos veces en el mismo espacio de nombres`);
      vistos.set(k, n);
    }
    if (!esClasificador(n)) continue;
    for (const [campo, leer, clausula, que] of [["attrs", leerAtributo, "9.5.4", "el atributo"], ["ops", leerOperacion, "9.6.4", "la operación"], ["recs", leerOperacion, "10.3.4", "la recepción"]])
      revisarMiembros(n, campo, leer, (texto, nivel, cual) => ver(n, cual || clausula, `En ${nombre(n)}, ${que} ${texto}`, nivel), sinTipo);
    const lits = renglonesDe(n.lits).map(t => t.trim());
    if (n.type === "enum") for (const t of new Set(lits.filter((t, i) => lits.indexOf(t) !== i))) ver(n, "7.4.3", `En ${nombre(n)}, el literal «${t}» está repetido`);
    if (n.type === "enum" && !renglonesDe(n.lits).length) ver(n, "10.2.4", `La enumeración ${nombre(n)} no tiene ningún literal`, "sugerencia");
  }
  for (const e of edges) {
    const a = porId.get(e.from.id), b = porId.get(e.to.id);
    if (!a || !b) continue;
    const entre = `entre ${nombre(a)} y ${nombre(b)}`;
    if (e.type === "asociacion") {
      for (const x of [e.from, e.to]) if ((x.mult || "").trim()) {
        const m = leerMultiplicidad(x.mult);
        if (m.error) ver(e, "7.5.4", `En la asociación ${entre}: ${m.error}`);
        else if (e.agr === "compuesta" && x === e.from && m.max > 1)
          ver(e, "9.5.3", `En la composición ${entre}, una parte está a lo sumo en un compuesto a la vez: del lado del todo la multiplicidad no puede pasar de 1`);
      }
      if (e.agr && (a.type === "naria" || b.type === "naria")) ver(e, "11.5.3", `La agregación ${entre} sólo vale en asociaciones de dos extremos`);
    }
    if (e.type === "generalizacion" && a.type !== b.type) ver(e, "9.9.4", `La generalización ${entre} une elementos de distinto tipo (${NOMBRE_ELEMENTO[a.type]} y ${NOMBRE_ELEMENTO[b.type]})`);
    if (e.type === "realizacion" && b.type !== "interfaz") ver(e, "10.4", `La realización ${entre} no termina en una interfaz`);
  }
  // de diseño, no de la norma: una sola de cada una para todo el diagrama
  const lista = (l, t) => l.slice(0, 4).map(t).join(", ") + (l.length > 4 ? ` y ${l.length - 4} más` : ""), entreDos = (e) => `${nombre(porId.get(e.from.id))} y ${nombre(porId.get(e.to.id))}`;
  const lineas = edges.filter(e => e.type === "asociacion" && [e.from, e.to].every(x => porId.has(x.id) && porId.get(x.id).type !== "naria"));
  const falta = (x, otro) => !(x.mult || "").trim() && !(otro.nav === "si" && x.nav !== "si");      // si sólo se va hacia el otro lado, de éste no importa
  const sinMult = lineas.filter(e => falta(e.from, e.to) || falta(e.to, e.from)), mudas = lineas.filter(e => ![e.from.id, e.to.id].some(id => papelDeClase(porId.get(id).label.trim())) && ![e.label, e.from.rol, e.to.rol].some(t => (t || "").trim()) && !e.clase && !e.agr);
  if (sinMult.length) ver(sinMult[0], "7.5.4", `Falta la multiplicidad entre ${lista(sinMult, entreDos)}: sin escribirla no se sabe cuántos hay`, "sugerencia");
  if (mudas.length) ver(mudas[0], "diseño", `No ${mudas.length === 1 ? "tiene" : "tienen"} nombre ni rol ${mudas.length === 1 ? "la asociación" : "las asociaciones"} entre ${lista(mudas, entreDos)}`, "sugerencia");
  const dibujadas = new Map(nodes.filter(n => (n.type === "clase" || n.type === "interfaz") && n.label.trim()).map(n => [n.label.trim(), n])), repetidos = [];
  for (const n of nodes) if (esClasificador(n)) for (const t of renglonesDe(n.attrs)) {
    const r = leerAtributo(t), g = r.error ? "" : (/^\w+\s*<\s*([^<>]+?)\s*>$/.exec(r.tipo) || [0, r.tipo])[1], otra = dibujadas.get(g);
    if (otra && otra !== n) repetidos.push({ n, t: `«${r.nombre}» de ${nombre(n)}` });
  }
  if (repetidos.length) ver(repetidos[0].n, "diseño", `${lista(repetidos, x => x.t)}: ${repetidos.length === 1 ? "su tipo es una clase" : "sus tipos son clases"} del diagrama. Se muestra con una asociación, y el atributo no se repite`, "sugerencia");
  // una sola para todo el diagrama: si se dibuja sin tipos es a propósito, y una por operación taparía lo demás
  if (sinTipo.length) ver(sinTipo[0], "9.4.4", `Hay parámetros sin tipo (la norma pide fecha: Date) en ${sinTipo.slice(0, 4).map(nombre).join(", ")}${sinTipo.length > 4 ? ` y ${sinTipo.length - 4} más` : ""}`, "sugerencia");
  for (const g of ciclos(nodes, edges, "generalizacion")) ver(g[0], "9.9.4", "La jerarquía de generalización forma un ciclo: " + g.map(nombre).join(", "));
  return obs;
}
