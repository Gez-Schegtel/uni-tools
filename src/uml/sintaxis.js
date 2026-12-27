/* ======================= sintaxis de UML 2.5.1 =======================
   Lo que se escribe adentro de un diagrama, según la gramática de la norma (OMG UML 2.5.1,
   formal/2017-12-05). Cada función devuelve lo leído o { error: "por qué no" }. Sin DOM: lo
   prueba tests/unidades/uml.test.js con los ejemplos que trae la propia norma. */
const VISIBILIDADES = { "+": "public", "-": "private", "#": "protected", "~": "package" };

/* Parte t por sep, salvo adentro de paréntesis, corchetes, llaves, <> o comillas */
function partirAfuera(t, sep) {
  const out = [];
  let hondo = 0, comilla = "", desde = 0;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (comilla) { if (c === comilla) comilla = ""; continue; }
    if (c === '"' || c === "'") comilla = c;
    else if ("([{<".includes(c)) hondo++;
    else if (")]}".includes(c) || (c === ">" && t[i - 1] !== "-")) hondo = Math.max(0, hondo - 1);
    else if (hondo === 0 && t.startsWith(sep, i)) { out.push(t.slice(desde, i)); desde = i + sep.length; i += sep.length - 1; }
  }
  return out.concat(t.slice(desde));
}
/* Dónde está el primero de esos caracteres afuera de paréntesis y comillas (o -1) */
function buscarAfuera(t, cars, desde = 0) {
  let hondo = 0, comilla = "";
  for (let i = desde; i < t.length; i++) {
    const c = t[i];
    if (comilla) { if (c === comilla) comilla = ""; continue; }
    if (hondo === 0 && cars.includes(c)) return i;
    if (c === '"' || c === "'") comilla = c;
    else if ("([{<".includes(c)) hondo++;
    else if (")]}".includes(c) || (c === ">" && t[i - 1] !== "-")) hondo = Math.max(0, hondo - 1);
  }
  return -1;
}

/* 7.5.4: [inferior..]superior [{ordered|unordered, unique|nonunique}]. Los límites son valores:
   un natural, * (sólo arriba) o el nombre de una constante, que no se puede comparar (NaN). */
function leerMultiplicidad(t0) {
  let t = String(t0).trim();
  const adorno = /\{([^{}]*)\}\s*$/.exec(t);
  if (adorno) {
    const ds = adorno[1].split(",").map(x => x.trim()), orden = ds.filter(d => /^(un)?ordered$/.test(d)), unico = ds.filter(d => /^(non)?unique$/.test(d));
    if (orden.length + unico.length !== ds.length || orden.length > 1 || unico.length > 1)
      return { error: "entre llaves sólo van ordered o unordered y unique o nonunique" };
    t = t.slice(0, adorno.index).trim();
  }
  if (!t) return { error: "la multiplicidad está vacía" };
  if (t.includes(",")) return { error: "UML 2 no admite listas con comas: va un solo rango, como 0..5" };
  const p = t.split("..");
  if (p.length > 2) return { error: "sobra un «..»: es mínimo..máximo" };
  const valor = (s, arriba) => {
    s = s.trim();
    if (arriba && s === "*") return Infinity;
    if (/^\d+$/.test(s)) return +s;
    return /^[\p{L}_][\p{L}\d_]*$/u.test(s) ? NaN : null;
  };
  const max = valor(p[p.length - 1], true);
  const min = p.length === 2 ? valor(p[0], false) : max === Infinity ? 0 : max;
  if (min === null || max === null)
    return { error: p[0].trim() === "*" && p.length === 2 ? "el * sólo va como máximo" : `«${t}» no es una multiplicidad (por ejemplo 1, 0..1, 1..* o *)` };
  if (min > max) return { error: `el mínimo (${min}) es mayor que el máximo (${max})` };
  return { min, max };
}

/* El principio de un atributo o una operación: static (nuestro, no se dibuja), ^ heredado, visibilidad */
function leerPrefijo(t0) {
  let t = String(t0).trim();
  const r = { estatico: false, heredado: false, vis: "" };
  if (/^static\s+/.test(t)) { r.estatico = true; t = t.replace(/^static\s+/, ""); }
  if (t[0] === "^") { r.heredado = true; t = t.slice(1).trim(); }
  if (VISIBILIDADES[t[0]]) { r.vis = t[0]; t = t.slice(1).trim(); }
  r.resto = t;
  return r;
}
/* Lo que va después del nombre: [: tipo] ['['mult']'] [= valor] ['{'modificadores'}'] */
function leerCola(t, r, que) {
  t = t.trim();
  if (t[0] === ":") {
    const f = buscarAfuera(t, "[={", 1), tipo = t.slice(1, f < 0 ? t.length : f).trim();
    if (!tipo && !(que === "operacion" && f >= 0)) return "falta el tipo después de los dos puntos";
    r.tipo = tipo; t = f < 0 ? "" : t.slice(f);
  }
  if (t[0] === "[") {
    const f = t.indexOf("]");
    if (f < 0) return "falta cerrar el corchete de la multiplicidad";
    const m = leerMultiplicidad(t.slice(1, f));
    if (m.error) return m.error;
    r.mult = m; t = t.slice(f + 1).trim();
  }
  if (t[0] === "=" && que !== "operacion") {
    // los modificadores son la última llave: el valor también puede ser una ({} o {1, 2})
    let k = t.length;
    if (t.endsWith("}")) for (let i = buscarAfuera(t, "{", 1); i > 0; i = buscarAfuera(t, "{", i + 1 + buscarAfuera(t.slice(i + 1), "}") + 1)) k = i;
    if (!t.slice(1, k).trim()) k = t.length;
    r.defecto = t.slice(1, k).trim(); t = t.slice(k);
    if (!r.defecto) return "falta el valor después del signo igual";
  }
  if (t[0] === "{") {
    if (!t.endsWith("}")) return "falta cerrar la llave";
    r.mods = partirAfuera(t.slice(1, -1), ",").map(x => x.trim());
    if (r.mods.some(m => !m)) return "hay un modificador vacío entre las llaves";
    t = "";
  }
  return t ? `no se entiende «${t}»` : "";
}
/* 9.5.4: [vis] ['/'] nombre [':' tipo] ['['mult']'] ['=' valor] ['{'modificador…'}'] */
function leerAtributo(t0) {
  const r = Object.assign(leerPrefijo(t0), { derivado: false, tipo: "", mult: null, defecto: "", mods: [] });
  let t = r.resto;
  if (t[0] === "/") { r.derivado = true; t = t.slice(1).trim(); }
  const f = buscarAfuera(t, ":[={"), nombre = (f < 0 ? t : t.slice(0, f)).trim();
  if (!nombre) return { error: "falta el nombre del atributo" };
  if (/[()]/.test(nombre)) return { error: "un atributo no lleva paréntesis: si es una operación, va en el otro compartimento" };
  r.nombre = nombre;
  const e = f < 0 ? "" : leerCola(t.slice(f), r, "atributo");
  delete r.resto;
  return e ? { error: e } : r;
}
/* 9.4.4: [in|out|inout] nombre ':' tipo ['['mult']'] ['=' valor] ['{'propiedad…'}']. El tipo es
   obligatorio, pero se dibuja mucho sin él: se lee igual, con sinTipo, y la revisión lo sugiere */
function leerParametro(t0) {
  let t = String(t0).trim();
  const r = { dir: "in", tipo: "", mult: null, defecto: "", mods: [] }, d = /^(inout|in|out|return)\s+/.exec(t);
  if (d) { r.dir = d[1]; t = t.slice(d[0].length); }
  const f = buscarAfuera(t, ":[={");
  r.nombre = (f < 0 ? t : t.slice(0, f)).trim();
  if (!r.nombre) return { error: "hay un parámetro sin nombre" };
  const e = f < 0 ? "" : leerCola(t.slice(f), r, "parametro");
  if (e) return { error: `en el parámetro «${r.nombre}», ${e}` };
  if (!r.tipo) r.sinTipo = true;
  return r;
}
/* 9.6.4: [vis] nombre '(' [parámetros] ')' [':' [tipo] ['['mult']'] ['{'propiedad…'}']] */
function leerOperacion(t0) {
  const r = Object.assign(leerPrefijo(t0), { tipo: "", mult: null, mods: [], params: [] }), t = r.resto;
  const a = t.indexOf("("), nombre = (a < 0 ? t : t.slice(0, a)).trim();
  if (!nombre) return { error: "falta el nombre de la operación" };
  if (a < 0) return { error: "faltan los paréntesis: sin ellos se lee como un atributo" };
  const c = buscarAfuera(t, ")", a + 1);
  if (c < 0) return { error: "falta cerrar el paréntesis" };
  r.nombre = nombre;
  const adentro = t.slice(a + 1, c).trim();
  if (adentro) for (const p of partirAfuera(adentro, ",")) {
    const q = leerParametro(p);
    if (q.error) return q;
    r.params.push(q);
  }
  const e = leerCola(t.slice(c + 1), r, "operacion");
  delete r.resto;
  return e ? { error: e } : r;
}
/* 18.1.4: nombre [':' explicación] */
function leerPuntoDeExtension(t) {
  const f = String(t).indexOf(":"), nombre = (f < 0 ? String(t) : String(t).slice(0, f)).trim();
  return nombre ? { nombre, explicacion: f < 0 ? "" : String(t).slice(f + 1).trim() } : { error: "falta el nombre del punto de extensión" };
}
/* 17.3.4: [nombre['['selector']']] [':' tipo] ['ref' interacción ['strict']] | self. No puede ser vacío */
function leerLineaDeVida(t0) {
  let t = String(t0).trim();
  if (!t) return { error: "el rótulo no puede quedar vacío" };
  if (t === "self") return { nombre: "self", tipo: "" };
  const d = /\s+ref\s+(\S+)(\s+strict)?$/.exec(t);
  if (d) t = t.slice(0, d.index);
  const f = buscarAfuera(t, ":"), izq = (f < 0 ? t : t.slice(0, f)).trim(), tipo = f < 0 ? "" : t.slice(f + 1).trim();
  if (f >= 0 && !tipo) return { error: "falta el tipo después de los dos puntos" };
  const m = /^([^[\]]*)(?:\[([^[\]]*)\])?$/.exec(izq);
  if (!m) return { error: "los corchetes del selector están mal puestos" };
  if (m[2] !== undefined && (!m[1].trim() || !m[2].trim())) return { error: "el selector va entre corchetes después de un nombre: cuenta[i]" };
  return { nombre: m[1].trim(), selector: m[2] || "", tipo, ref: d ? d[1] : "" };
}
/* 17.4.4, pedido: nombre ['(' [argumento…] ')'], con todos los argumentos nombrados o ninguno; o «*» */
function leerPedido(t0) {
  const t = String(t0).trim();
  if (t === "*") return { nombre: "*", args: [] };
  const a = t.indexOf("("), nombre = (a < 0 ? t : t.slice(0, a)).trim();
  if (!nombre) return { error: "falta el nombre del mensaje" };
  if (a < 0) return { nombre, args: [] };
  const c = buscarAfuera(t, ")", a + 1);
  if (c < 0) return { error: "falta cerrar el paréntesis" };
  if (t.slice(c + 1).trim()) return { error: `sobra «${t.slice(c + 1).trim()}» después del paréntesis: el valor devuelto va en la respuesta` };
  const adentro = t.slice(a + 1, c).trim(), args = adentro ? partirAfuera(adentro, ",").map(x => x.trim()) : [];
  if (args.some(x => !x)) return { error: "hay un argumento vacío (para «cualquiera» se escribe -)" };
  const conNombre = args.filter(x => buscarAfuera(x, "=") > 0).length;
  if (conNombre && conNombre < args.length) return { error: "los argumentos van todos con nombre (a = 1) o todos sin nombre" };
  return { nombre, args };
}
/* 17.4.4, respuesta: [destino '='] nombre ['(' [salida…] ')'] [':' valor]. Puede no llevar rótulo */
function leerRespuesta(t0) {
  let t = String(t0).trim();
  if (!t || t === "*") return { nombre: t };
  const r = { destino: "", valor: "" }, i = buscarAfuera(t, "=");
  if (i >= 0) { r.destino = t.slice(0, i).trim(); t = t.slice(i + 1).trim(); if (!r.destino) return { error: "falta a qué se asigna, antes del signo igual" }; }
  const v = buscarAfuera(t, ":");
  if (v >= 0) { r.valor = t.slice(v + 1).trim(); t = t.slice(0, v).trim(); if (!r.valor) return { error: "falta el valor después de los dos puntos" }; }
  const a = t.indexOf("(");
  if (a >= 0 && !t.endsWith(")")) return { error: "falta cerrar el paréntesis" };
  r.nombre = (a < 0 ? t : t.slice(0, a)).trim();
  return r.nombre ? r : { error: "falta el nombre del mensaje al que responde" };
}
/* 17.6.4.9: loop ['(' mín [',' máx | '*'] ')'] */
function leerCiclo(t0) {
  const t = String(t0).trim();
  if (!t) return { min: 0, max: Infinity };
  const p = t.split(",").map(x => x.trim());
  if (p.length > 2 || p.some(x => !x)) return { error: "es (mín,máx), (n) o nada" };
  const v = p.map(x => x === "*" ? Infinity : /^\d+$/.test(x) ? +x : /^[\p{L}_][\p{L}\d_]*$/u.test(x) ? NaN : null);
  if (v.includes(null) || v[0] === Infinity && p.length === 2) return { error: `«${t}» no son límites válidos` };
  const [min, max] = v.length === 2 ? v : v[0] === Infinity ? [0, Infinity] : [v[0], v[0]];
  return max < min ? { error: `el máximo (${max}) es menor que el mínimo (${min})` } : { min, max };
}
/* Un compartimento es un texto con un miembro por renglón */
const renglonesDe = (t) => String(t || "").split("\n").filter(x => x.trim());
/* Qué papel cumple una clase por cómo se llama: UIPrestar y CTRLPrestar son la pantalla y el control del
   caso de uso «Prestar». UML no fija esos nombres: son una convención del diseño */
function papelDeClase(t) {
  return /^(UI|IU|GUI|Pantalla|Ventana|Formulario)(?![a-z])/.test(t) ? "pantalla" : /^(CTRL|Ctrl|Control|Controlador|Controladora)(?![a-z])/.test(t) ? "control" : "";
}
const esClasificador = (n) => ["clase", "interfaz", "enum", "dato"].includes(n.type);
