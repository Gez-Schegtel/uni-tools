/* ======================= casos de uso: qué se puede unir y qué revisar =======================
   Restricciones de UML 2.5.1, cláusula 18. Sin DOM: lo prueba tests/unidades/uml.test.js. */
const NOMBRE_ELEMENTO = { actor: "actor", caso: "caso de uso", sistema: "sistema", nota: "nota" };

/* { tipo } si se puede (que puede ser otro tipo, el que corresponde a ese par, con su aviso) o { error } */
function relacionPosible(tipo, a, b) {
  const es = (x, y) => (a.type === x && b.type === y) || (a.type === y && b.type === x);
  if (a.type === "nota" || b.type === "nota") return a.type === b.type ? { error: "Una nota se une a un elemento, no a otra nota" } : { tipo: "ancla" };
  if (tipo === "ancla") return { error: "Esa línea une una nota con un elemento" };
  if (a.type === "sistema" || b.type === "sistema") return { error: "El sistema no se une con líneas: los casos van adentro" };
  if (a.id === b.id) return { error: "Un elemento no se relaciona consigo mismo en este diagrama" };
  if (es("actor", "caso")) return tipo === "asociacion" ? { tipo } : { tipo: "asociacion", aviso: "Entre un actor y un caso de uso va una asociación (18.2.1)" };
  if (tipo === "asociacion") return { error: a.type === "actor"
    ? "Dos actores no se asocian (18.2.1): entre ellos va una generalización"
    : "Dos casos del mismo sistema no se asocian (18.2.5): va «include», «extend» o una generalización" };
  if (a.type === "actor" && tipo !== "generalizacion") return { error: "«include» y «extend» van entre casos de uso (18.2.2, 18.2.4)" };
  return { tipo };
}

function puntosDe(n) { return String(n.puntos || "").split("\n").filter(t => t.trim()); }

/* Lo que no cumple: [{ id, nivel, texto, clausula }] */
function revisarCasos(nodes, edges) {
  const obs = [], ver = (o, clausula, texto, nivel) => obs.push({ id: o.id, nivel: nivel || "error", texto, clausula });
  const nombre = (n) => n.label.trim() ? `«${n.label.trim()}»` : "sin nombre";
  const porId = new Map(nodes.map(n => [n.id, n]));
  const vistos = new Map();
  for (const n of nodes) {
    if (n.type === "nota") continue;
    if (!n.label.trim()) ver(n, n.type === "actor" ? "18.2.1" : n.type === "caso" ? "18.2.5" : "18.1.4", `Hay un ${NOMBRE_ELEMENTO[n.type]} sin nombre`);
    else {
      const k = n.type + "|" + n.label.trim().toLowerCase();
      if (vistos.has(k)) ver(n, "7.4.3", `Hay dos elementos con el nombre ${nombre(n)}: ${NOMBRE_ELEMENTO[n.type]} repetido`);
      vistos.set(k, n);
    }
    if (n.type !== "caso") continue;
    const ps = new Set();
    for (const t of puntosDe(n)) {
      const p = leerPuntoDeExtension(t);
      if (p.error) ver(n, "18.2.3", `En ${nombre(n)}, a un punto de extensión le falta el nombre`);
      else if (ps.has(p.nombre)) ver(n, "18.1.3.2", `En ${nombre(n)}, el punto de extensión «${p.nombre}» está repetido`);
      else ps.add(p.nombre);
    }
  }
  for (const e of edges) {
    const a = porId.get(e.from.id), b = porId.get(e.to.id);
    if (!a || !b) continue;
    if (e.type === "extend") for (const p of e.puntos || [])
      if (!puntosDe(b).some(t => leerPuntoDeExtension(t).nombre === p)) ver(e, "18.2.2", `${nombre(a)} extiende en «${p}», que no es un punto de extensión de ${nombre(b)}`);
    if (e.type === "asociacion") for (const x of [e.from, e.to]) if ((x.mult || "").trim()) {
      const m = leerMultiplicidad(x.mult);
      if (m.error) ver(e, "7.5.4", `En la asociación entre ${nombre(a)} y ${nombre(b)}: ${m.error}`);
    }
  }
  const ciclo = (tipo, clausula, texto) => { for (const g of ciclos(nodes, edges, tipo)) ver(g[0], clausula, texto + ": " + g.map(nombre).join(", ")); };
  ciclo("include", "18.2.5", "Un caso no se puede incluir a sí mismo, ni a través de otros");
  ciclo("generalizacion", "9.9.4", "La generalización no puede formar un ciclo");
  return obs;
}
