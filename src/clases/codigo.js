/* ======================= de las clases al código =======================
   UML no dice cómo se pasa a un lenguaje: la tabla de equivalencias es de la SPEC-67. Dos estilos:
   "pseudo", como se escribe en la cursada (sin punto y coma ni cuerpos), y "java" (Java SE 21), que
   compila si los tipos existen.
   Sin DOM: lo prueba tests/unidades/codigo.test.js.

   codigoDeClases(nodes, edges, estilo) -> { clases: [{ id, nombre, renglones: [{ t, de?, porque? }] }], avisos }
   de es el id de la relación de la que sale un renglón, y porque, el motivo. */
const VIS_JAVA = { "+": "public ", "-": "private ", "#": "protected ", "~": "" };
const minuscula = (t) => /^[A-ZÁÉÍÓÚÑ]{2,}/.test(t) ? t.toLowerCase() : t.charAt(0).toLowerCase() + t.slice(1);
function plural(t) {
  if (/[aeiouáéó]$/i.test(t)) return t + "s";
  if (/z$/i.test(t)) return t.slice(0, -1) + "ces";
  if (/[sx]$/i.test(t)) return t;
  return t.replace(/ón$/, "on") + "es";
}
const enLista = (t) => `List<${{ int: "Integer", boolean: "Boolean", double: "Double", float: "Float", long: "Long", char: "Character" }[t] || t}>`;
function codigoDeClases(nodes, edges, estilo) {
  const java = estilo === "java", fin = java ? ";" : "", porId = new Map(nodes.map(n => [n.id, n])), avisos = [], out = [];
  const nom = (n) => n.label.trim().replace(/\s+/g, "") || "SinNombre", avisar = (de, t) => { if (!avisos.some(a => a.t === t)) avisos.push({ de, t }); };
  const gen = edges.filter(e => e.type === "generalizacion"), rea = edges.filter(e => e.type === "realizacion"), tieneHijas = (n) => gen.some(e => e.to.id === n.id);

  /* ---- lo que una clase guarda por una asociación: { de, tipo, nombre, vis, porque } ---- */
  const guarda = new Map(nodes.map(n => [n.id, []]));
  for (const e of edges.filter(x => x.type === "asociacion")) {
    const a = porId.get(e.from.id), b = porId.get(e.to.id);
    if (!a || !b) continue;
    if (a.type === "naria" || b.type === "naria") { avisar(e.id, "Una asociación n-aria no se pasa sola: suele ser una clase más, con una referencia a cada participante"); continue; }
    const conNav = [e.from, e.to].some(x => x.nav === "si"), A = `«${nom(a)}»`, B = `«${nom(b)}»`;
    // hacia el otro extremo se navega si tiene flecha; en una composición sin flechas, del todo a la parte
    const va = (x) => x.nav === "si" || x === e.to && !!e.agr && !conNav && x.nav !== "no";
    if (!va(e.from) && !va(e.to)) { avisar(e.id, e.from.nav === "no" && e.to.nav === "no" ? `Entre ${A} y ${B} ninguna guarda a la otra: los dos extremos tienen ×` : `Entre ${A} y ${B} no hay flecha, así que no está dicho quién guarda a quién (11.5.4)`); }
    const clase = e.clase && porId.get(e.clase);
    for (const [duenio, otro, x] of [[a, b, e.to], [b, a, e.from]]) if (va(x)) {
      const m = (x.mult || "").trim() ? leerMultiplicidad(x.mult) : null, muchos = !!m && !m.error && m.max > 1, tipo = clase ? nom(clase) : nom(otro);
      if (!m) avisar(e.id, `Falta la multiplicidad del lado de «${nom(otro)}»: se tomó una sola`);
      const r = leerAtributo((x.rol || "").trim()), rol = !r.error && /^[\p{L}_][\p{L}\d_]*$/u.test(r.nombre) ? r.nombre : "";
      const cal = (x === e.to ? e.from : e.to).cal || "", clave = cal.trim() && leerAtributo(cal.split(",")[0]);
      const flecha = x.nav === "si" ? `flecha hacia ${nom(otro)}` : `${e.agr === "compuesta" ? "composición" : "agregación"}: el todo guarda sus partes`;
      const base = clase ? nom(clase) : nom(otro);
      guarda.get(duenio.id).push({ de: e.id, vis: !r.error && r.vis ? VIS_JAVA[r.vis] : tieneHijas(duenio) ? "protected " : "private ",
        tipo: clave && !clave.error ? `Map<${clave.tipo || "String"}, ${muchos ? enLista(tipo) : tipo}>` : muchos ? enLista(tipo) : tipo, muchos,
        nombre: rol && !clase ? rol : minuscula(muchos || clave ? plural(base) : base), porque: flecha + (m ? `, ${x.mult.trim()}` : "") + (clase ? ", por la clase asociación" : "") });
    }
    if (clase) for (const [n] of [[a], [b]]) guarda.get(clase.id).push({ de: e.id, vis: "private ", tipo: nom(n), nombre: minuscula(nom(n)), porque: "clase asociación: cada objeto une uno de cada lado" });
  }

  for (const n of nodes) {
    if (!esClasificador(n)) continue;
    const R = [], renglon = (t, mas) => R.push(Object.assign({ t }, mas)), interfaz = n.type === "interfaz";
    const de = (es) => es.filter(e => e.from.id === n.id && porId.has(e.to.id)).map(e => nom(porId.get(e.to.id))), padres = de(gen), ifs = de(rea);
    if (!interfaz && padres.length > 1) avisar(n.id, `«${nom(n)}» hereda de ${padres.length} clases: en Java se hereda de una sola`);
    const cola = (padres.length ? " extends " + padres.join(", ") : "") + (ifs.length ? " implements " + ifs.join(", ") : "");
    const abstracta = n.abstracta && !interfaz && n.type !== "enum" ? "abstract " : "";
    renglon(`public ${interfaz ? "interface" : n.type === "enum" ? "enum" : abstracta + "class"} ${nom(n)}${cola} {`);
    if (n.type === "enum") { const l = renglonesDe(n.lits).map(t => t.trim().split(/[\s=]/)[0]); renglon("    " + l.join(", ") + (java && (renglonesDe(n.attrs).length || renglonesDe(n.ops).length) ? ";" : "")); }
    const usados = new Set();
    for (const t of renglonesDe(n.attrs)) {
      const r = leerAtributo(t);
      if (r.error) { avisar(n.id, `En «${nom(n)}» no se entiende «${t.trim()}»: ${r.error}`); continue; }
      const muchos = r.mult && r.mult.max > 1, tipo = r.tipo || (java ? "Object" : ""), nombre = r.nombre.replace(/\s+/g, "_");
      usados.add(nombre);
      renglon(`    ${VIS_JAVA[r.vis] === undefined ? "private " : VIS_JAVA[r.vis]}${r.estatico ? "static " : ""}${r.mods.includes("readOnly") ? "final " : ""}${tipo ? (muchos ? enLista(tipo) : tipo) + " " : ""}${nombre}${r.defecto ? " = " + r.defecto : ""}${fin}`,
        r.derivado ? { porque: "derivado: se calcula, no hace falta guardarlo" } : {});
    }
    for (const g of guarda.get(n.id) || []) {
      // si ya está escrito como atributo es el mismo dato dibujado dos veces
      if (usados.has(g.nombre)) { avisar(g.de, `En «${nom(n)}», «${g.nombre}» está como atributo y también como relación: alcanza con uno`); continue; }
      usados.add(g.nombre);
      renglon(`    ${g.vis}${g.tipo} ${g.nombre}${java && g.muchos && g.tipo.startsWith("List") ? " = new ArrayList<>()" : ""}${fin}`, { de: g.de, porque: g.porque });
    }
    if (R.length > 1 && renglonesDe(n.ops).length) renglon("");
    for (const t of renglonesDe(n.ops)) {
      const r = leerOperacion(t);
      if (r.error) { avisar(n.id, `En «${nom(n)}» no se entiende «${t.trim()}»: ${r.error}`); continue; }
      const constructor = r.nombre === nom(n) || /^(create|crear|new)$/i.test(r.nombre), muchos = (x) => x.mult && x.mult.max > 1, tipoDe = (x) => x.tipo ? (muchos(x) ? enLista(x.tipo) : x.tipo) : "";
      const ps = r.params.filter(p => p.dir !== "return").map(p => ((tipoDe(p) || (java ? "Object" : "")) + " " + p.nombre).trim()).join(", ");
      const abs = r.mods.includes("abstract") && !interfaz, tipo = tipoDe(r) || (java ? "void" : ""), firma = `${VIS_JAVA[r.vis] === undefined ? "public " : VIS_JAVA[r.vis]}`;
      if (java && constructor) { renglon(`    ${firma}${nom(n)}(${ps}) { }`); continue; }
      const devuelve = tipo && tipo !== "void" ? /^(int|long|double|float|short|byte|char)$/.test(tipo) ? "return 0; " : tipo === "boolean" ? "return false; " : "return null; " : "";
      renglon(`    ${interfaz && java ? "" : firma}${r.estatico ? "static " : ""}${abs ? "abstract " : ""}${tipo ? tipo + " " : ""}${r.nombre}(${ps})${!java ? "" : abs || interfaz ? ";" : ` { ${devuelve}}`}`);
      if (abs && !n.abstracta) avisar(n.id, `«${nom(n)}» tiene una operación abstracta, así que la clase también tiene que serlo`);
    }
    renglon("}");
    out.push({ id: n.id, nombre: nom(n), renglones: R });
  }
  return { clases: out, avisos };
}
function textoDelCodigo(r, estilo) {
  const cuerpo = r.clases.map(c => c.renglones.map(x => x.t).join("\n")).join("\n\n") + "\n", usa = ["ArrayList", "List", "Map"].filter(x => new RegExp("\\b" + x + "<").test(cuerpo));
  return (estilo === "java" && usa.length ? usa.map(x => `import java.util.${x};`).join("\n") + "\n\n" : "") + cuerpo;
}
