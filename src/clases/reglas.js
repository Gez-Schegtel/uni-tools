/* ======================= clases: qué se puede unir y qué revisar =======================
   Restricciones de UML 2.5.1, cláusulas 7, 9, 10, 11 y 12. Sin DOM: lo prueba
   tests/unidades/uml.test.js. */
const NOMBRE_ELEMENTO = { clase: "clase", interfaz: "interfaz", enum: "enumeración", dato: "tipo de dato", paquete: "paquete", naria: "asociación n-aria", nota: "nota" };
const esClasificador = (n) => ["clase", "interfaz", "enum", "dato"].includes(n.type);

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

const renglonesDe = (t) => String(t || "").split("\n").filter(x => x.trim());

function revisarClases(nodes, edges, paqueteDe) {
  const obs = [], ver = (o, clausula, texto, nivel) => obs.push({ id: o.id, nivel: nivel || "error", texto, clausula });
  const nombre = (n) => n.type === "naria" ? "la asociación n-aria" : n.label.trim() ? `«${n.label.trim()}»` : "sin nombre";
  const porId = new Map(nodes.map(n => [n.id, n])), vistos = new Map();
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
      for (const t of renglonesDe(n[campo])) {
        const r = leer(t);
        if (r.error) ver(n, clausula, `En ${nombre(n)}, ${que} «${t.trim()}»: ${r.error}`);
      }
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
  for (const g of ciclos(nodes, edges, "generalizacion")) ver(g[0], "9.9.4", "La jerarquía de generalización forma un ciclo: " + g.map(nombre).join(", "));
  return obs;
}
