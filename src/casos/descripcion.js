/* ======================= la descripción de un caso de uso =======================
   UML admite describir un caso con texto, precondiciones y poscondiciones (18.1.3.1) y no fija una
   plantilla. Ésta es la de la cátedra (SPEC-66 y 73): actor, precondición, poscondición, camino estándar
   numerado y caminos alternativos enganchados a un paso (3.a). Los números no se guardan: se guarda a qué
   paso apunta cada cosa, así insertar un paso no rompe las referencias.
   Sin DOM: lo prueba tests/unidades/descripcion.test.js.

   { actores, pre, pos, pasos: [{ id, t }], alts: [{ paso: id, cond, pasos: [texto], fin: "" | id }] }
   fin es a qué paso vuelve; vacío, el caso termina ahí. */
const TOPE_TEXTO = 2000;
const textoCorto = (v) => typeof v === "string" ? v.slice(0, TOPE_TEXTO) : "";
const descVacia = () => ({ actores: "", pre: "", pos: "", pasos: [{ id: "p1", t: "" }], alts: [] });
/* Lo que llega de un archivo: null si no hay descripción */
function descValida(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const lista = (x) => (Array.isArray(x) ? x : []).slice(0, 200), objeto = (x) => !!x && typeof x === "object", ids = new Set();
  const pasos = lista(v.pasos).filter(objeto).map((p, i) => {
    let id = typeof p.id === "string" && /^p\d{1,6}$/.test(p.id) && !ids.has(p.id) ? p.id : "";
    for (let k = i + 1; !id; k++) if (!ids.has("p" + k) && !lista(v.pasos).some(q => objeto(q) && q.id === "p" + k)) id = "p" + k;
    ids.add(id);
    return { id, t: textoCorto(p.t) };
  });
  const alts = lista(v.alts).filter(objeto).map(a => ({ paso: ids.has(a.paso) ? a.paso : "", cond: textoCorto(a.cond), pasos: lista(a.pasos).map(textoCorto), fin: ids.has(a.fin) ? a.fin : "" }));
  return { actores: textoCorto(v.actores), pre: textoCorto(v.pre), pos: textoCorto(v.pos), pasos, alts };
}
function pasoNuevo(d, t) { let k = 1; while (d.pasos.some(p => p.id === "p" + k)) k++; return { id: "p" + k, t: t || "" }; }
/* Sacar un paso: lo que apuntaba a él pasa al de antes (o al que quede) */
function sacarPaso(d, i) {
  const [p] = d.pasos.splice(i, 1), otro = d.pasos[Math.max(0, i - 1)], id = otro ? otro.id : "";
  for (const a of d.alts) { if (a.paso === p.id) a.paso = id; if (a.fin === p.id) a.fin = id; }
}
/* Lo pegado de un apunte: un paso por renglón, sin su número ni su viñeta */
function partirPasos(t) { return String(t).split(/\r?\n/).map(x => x.replace(/^\s*(?:\d+(?:\.[a-z\d]+)*[.)\-:]|[-•*])\s+/i, "").trim()).filter(Boolean); }

/* Los números: el camino estándar 1, 2, 3 y los alternativos por paso, 3.a, 3.b. Los del mismo paso van
   en el orden en que están; i es su lugar en la lista original */
function numerarDescripcion(d) {
  const lugar = new Map(d.pasos.map((p, i) => [p.id, i + 1])), letras = new Map();
  const alts = d.alts.map((a, i) => ({ a, i, n: lugar.get(a.paso) || 0 })).sort((x, y) => x.n - y.n || x.i - y.i).map(({ a, i, n }) => {
    const k = letras.get(n) || 0; letras.set(n, k + 1);
    return { i, num: (n || "?") + "." + (k < 26 ? String.fromCharCode(97 + k) : "z" + (k - 25)), cond: a.cond, pasos: a.pasos, fin: a.fin ? "Ir a " + lugar.get(a.fin) : "Finaliza el caso de uso" };
  });
  return { pasos: d.pasos.map((p, i) => ({ num: i + 1, t: p.t })), alts };
}
/* Quiénes participan, según el diagrama: los actores asociados al caso, y los de quien lo incluye */
function actoresDe(id, nodes, edges) {
  const porId = new Map(nodes.map(n => [n.id, n])), otro = (e) => e.from.id === id ? porId.get(e.to.id) : e.to.id === id ? porId.get(e.from.id) : null;
  return [...new Set(edges.filter(e => e.type === "asociacion").map(otro).filter(n => n && n.type === "actor").map(n => n.label.trim()).filter(Boolean))];
}
const hayDescripcion = (n) => !!n.desc && !!(n.desc.actores.trim() || n.desc.pre.trim() || n.desc.pos.trim() || n.desc.alts.length || n.desc.pasos.some(p => p.t.trim()));
const resumenDescripcion = (d) => { const p = d.pasos.filter(x => x.t.trim()).length, a = d.alts.length; return `${p} ${p === 1 ? "paso" : "pasos"} y ${a} ${a === 1 ? "camino alternativo" : "caminos alternativos"}.`; };

/* Lo que se puede comprobar. Son sugerencias: la norma no fija la plantilla (18.1.3.1) */
function revisarDescripcion(n, nodes, edges) {
  if (!hayDescripcion(n)) return [];
  const d = n.desc, num = numerarDescripcion(d), obs = [], ver = (texto) => obs.push(`En la descripción de «${n.label.trim()}», ${texto}`);
  if (!d.pasos.some(p => p.t.trim())) ver("falta el camino estándar");
  else num.pasos.filter(p => !p.t.trim()).forEach(p => ver(`el paso ${p.num} está vacío`));
  for (const a of num.alts) {
    if (a.num[0] === "?") ver(`el alternativo «${a.cond.trim() || "sin condición"}» no dice en qué paso ocurre`);
    if (!a.cond.trim()) ver(`al alternativo ${a.num} le falta la condición`);
    if (!a.pasos.some(t => t.trim())) ver(`el alternativo ${a.num} no dice qué pasa`);
  }
  if (!d.actores.trim() && !actoresDe(n.id, nodes, edges).length) ver("falta el actor: no está escrito ni unido al caso en el diagrama");
  // lo que incluye se ejecuta siempre (18.1.3.3): algún paso tiene que decir dónde
  const todo = parejoDesc(d.pasos.map(p => p.t).concat(d.alts.flatMap(a => a.pasos)).join(" "));
  for (const e of edges) if (e.type === "include" && e.from.id === n.id) {
    const b = nodes.find(x => x.id === e.to.id);
    if (b && b.label.trim() && !todo.includes(parejoDesc(b.label.trim()))) ver(`ningún paso nombra a «${b.label.trim()}», que este caso incluye`);
  }
  return obs;
}
const parejoDesc = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ");

/* Para el informe: las mismas filas como tabla de HTML (lo que se pega en un documento) y como texto */
function filasDescripcion(n, actores) {
  const d = n.desc, num = numerarDescripcion(d), alt = (a) => [`${a.num}. ${a.cond.trim()}`].concat(a.pasos.filter(t => t.trim()).map((t, i) => `    ${a.num}.${i + 1}. ${t.trim()}`), `    ${a.num}.${a.pasos.filter(t => t.trim()).length + 1}. ${a.fin}`);
  return [["Descripción de caso de uso", [`«${n.label.trim()}»`]], ["Actor" + (/[,;]| y /.test(d.actores.trim() || actores.join(", ")) ? "es" : ""), [d.actores.trim() || actores.join(", ")]], ["Precondición", d.pre.trim().split("\n")], ["Poscondición", d.pos.trim().split("\n")],
    ["Camino estándar", num.pasos.filter(p => p.t.trim()).map(p => `${p.num}. ${p.t.trim()}`)], ["Caminos alternativos", num.alts.flatMap(alt)]]
    .filter(([t, r]) => r.some(x => x.trim()) || t !== "Caminos alternativos");
}
function descripcionTexto(n, actores) { return filasDescripcion(n, actores).map(([t, r]) => r.length > 1 ? `${t}:\n${r.join("\n")}` : `${t}: ${r[0] || ""}`).join("\n") + "\n"; }
function descripcionHTML(n, actores) {
  const c = "border:1px solid #444;padding:5px 8px;vertical-align:top;text-align:left";
  const renglon = (t) => { const s = /^ */.exec(t)[0].length; return `<p style="margin:0 0 3px${s ? ";margin-left:" + s * 5 + "px" : ""}">${esc(t.trim()) || "&nbsp;"}</p>`; };
  return `<table style="border-collapse:collapse;width:100%;font-family:Arial,Helvetica,sans-serif;font-size:11pt;color:#000"><tbody>${filasDescripcion(n, actores).map(([t, r]) =>
    `<tr><th style="${c};width:24%;font-weight:bold">${esc(t)}</th><td style="${c}">${r.map(renglon).join("")}</td></tr>`).join("")}</tbody></table>`;
}
