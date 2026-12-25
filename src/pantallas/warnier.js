/* ======================= diagrama de Warnier-Orr: lo escrito =======================
   Se escribe como una lista con sangría y las llaves se dibujan solas (sin DOM: lo prueba
   tests/unidades/pantallas.test.js). Cada renglón es un conjunto o un dato:

     Página (p veces)          cuántas veces va; sin nada es «1 vez»
       Cabecera
         Número de página
       Cuerpo
         Debe
         o                     alternancia: uno u otro (⊕), 0 o 1 vez cada uno
         Haber

   Un «+» solo en su renglón es concurrencia: van los dos, sin importar el orden. No hay una norma:
   son las construcciones que describen Warnier y Orr (jerarquía, secuencia, repetición, alternancia
   y concurrencia). */
const TOPE_WARNIER = 400;
const CUANTAS = /\s*\(\s*(\w{1,4}(?:\s*[,.]+\s*\w{1,4})?)\s*(vez|veces)?\s*\)\s*$/i;
function leerVeces(t) {
  const m = CUANTAS.exec(t);
  // «Importe (ARS)» no es una repetición: sin «veces» tiene que ser una letra, un número o «0,1»
  if (!m || !m[2] && !/^(\d+|[a-z]|0\s*,\s*1)$/i.test(m[1])) return { nombre: t.trim(), veces: "" };
  const v = m[1].replace(/\s*,\s*/, ",");
  return { nombre: t.slice(0, m.index).trim(), veces: v + (v === "1" || v === "0,1" ? " vez" : " veces") };
}
const SEPARADOR = { o: "⊕", "ó": "⊕", "⊕": "⊕", "+": "+" };
/* La raíz, con hijos: [{ nombre, veces, dicho (si se escribió cuántas), sep (lo que lo une al de arriba), fila, hijos }] */
function leerWarnier(texto) {
  const errores = [], pila = [];
  let raiz = null, sep = "", filaSep = 0, filas = String(texto).split("\n");
  if (filas.length > TOPE_WARNIER) { errores.push(`Se leen los primeros ${TOPE_WARNIER} renglones`); filas = filas.slice(0, TOPE_WARNIER); }
  filas.forEach((f, fila) => {
    const t = f.trim(); if (!t) return;
    const sangria = f.replace(/\t/g, "    ").search(/\S/), s = SEPARADOR[t.toLowerCase()];
    if (s) { sep = s; filaSep = fila; return; }
    const v = leerVeces(t.replace(/^[-•*]\s+/, "")), n = { nombre: v.nombre, veces: v.veces, dicho: !!v.veces, sep: "", fila, hijos: [] };
    if (!raiz) { raiz = n; pila.push({ n, sangria: -1 }); return; }
    while (pila.length > 1 && pila[pila.length - 1].sangria >= sangria) pila.pop();
    const p = pila[pila.length - 1].n;
    if (sep) { if (p.hijos.length) n.sep = sep; else errores.push(`Renglón ${filaSep + 1}: «${sep === "+" ? "+" : "o"}» va entre dos elementos con la misma sangría`); sep = ""; }
    p.hijos.push(n); pila.push({ n, sangria });
  });
  if (sep) errores.push(`Después de «${sep === "+" ? "+" : "o"}» falta el otro elemento`);
  if (!raiz) raiz = { nombre: "", veces: "", dicho: false, sep: "", fila: 0, hijos: [] };
  recorrer(raiz, (n) => n.hijos.forEach((h, i) => {
    const alterna = h.sep === "⊕" || (n.hijos[i + 1] || {}).sep === "⊕";
    h.alterna = alterna;
    if (!h.veces) h.veces = alterna ? "0,1 vez" : "1 vez";
  }));
  return { raiz, errores };
}
function recorrer(n, al, padre = null, nivel = 0) { al(n, padre, nivel); for (const h of n.hijos) recorrer(h, al, n, nivel + 1); }

/* ---------- lo que se revisa ---------- */
const pelado = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/n(ro|um|°|º)\.?(?=\s|$)/g, "numero").replace(/[^a-z0-9]+/g, " ").trim();
const seccionDe = (n) => (/^(cabecera|encabezado|cuerpo|pie)\b/.exec(pelado(n.nombre)) || [""])[0].replace("encabezado", "cabecera");
const seRepite = (n) => !["1 vez", "0,1 vez", ""].includes(n.veces);
const esPagina = (n) => /^(pagina|hoja|carilla)s?$/.test(pelado(n.nombre)) && n.hijos.length > 0;
/* Los datos: lo que no tiene nada adentro. Una sección vacía no es un dato */
function datosDeWarnier(raiz) {
  const r = [];
  recorrer(raiz, (n, padre) => { if (padre && !n.hijos.length && n.nombre && !seccionDe(n)) r.push(n.nombre); });
  return r;
}
function revisarWarnier(texto) {
  const { raiz, errores } = leerWarnier(texto), out = errores.map(t => ({ nivel: "error", texto: t }));
  const sug = (t) => out.push({ nivel: "sugerencia", texto: t }), H = (n) => `«${n.nombre}»`;
  if (!raiz.hijos.length) { sug("Escribí el informe en el primer renglón y, con más sangría, lo que tiene adentro"); return out; }
  const tiene = (n, s) => n.hijos.some(h => seccionDe(h) === s);
  const faltan = ["cabecera", "cuerpo", "pie"].filter(s => !tiene(raiz, s));
  if (faltan.length) sug(`Al informe le falta ${faltan.join(" y ").replace("cuerpo", "el cuerpo").replace("pie", "el pie").replace("cabecera", "la cabecera")}: es lo primero en que se divide`);
  let repite = false, pagina = null;
  recorrer(raiz, (n, padre) => {
    if (!padre) return;
    if (seRepite(n)) repite = true;
    if (esPagina(n)) pagina = pagina || n;
    const s = seccionDe(n);
    if (s && n.veces !== "1 vez") sug(`${H(n)} de ${H(padre)} va 1 vez: lo que se repite es lo de adentro`);
    if (s && !n.hijos.length) sug(`${H(n)} de ${H(padre)} es una sección, no un dato: falta lo que lleva adentro`);
    if (n.alterna && n.veces !== "0,1 vez") sug(`${H(n)} es una alternativa: va (0,1 vez)`);
    // un corte de control: se repite y adentro hay algo que también se repite
    if (seRepite(n) && !esPagina(n)) {
      let otro = null;
      recorrer(n, (m) => { if (m !== n && !otro && seRepite(m)) otro = m; });
      const f = otro ? ["cabecera", "pie"].filter(x => !tiene(n, x)) : [];
      if (f.length) sug(`${H(n)} es un corte de control: le falta ${f.map(x => x === "pie" ? "el pie (el subtotal)" : "la cabecera (por qué se corta)").join(" y ")}`);
    }
  });
  if (!repite) sug("Nada se repite: falta decir cuántas veces va la línea de detalle, por ejemplo «Línea (n veces)»");
  else if (!pagina) sug("No hay nivel de página. Hace falta si el informe puede ocupar más de una: «Página (p veces)» adentro del cuerpo");
  if (pagina && !seRepite(pagina)) sug(`${H(pagina)} se repite: si hay una sola, ese nivel no hace falta`);
  return out;
}
/* El Warnier contra el layout: tienen los mismos datos, y nada de lo que es fijo.
   layout: { datos: [nombre], fijos: [texto] } */
function compararConLayout(texto, layout) {
  const w = new Map(datosDeWarnier(leerWarnier(texto).raiz).map(t => [pelado(t), t])), l = new Map(layout.datos.filter(t => t.trim()).map(t => [pelado(t), t]));
  const fijos = new Set(layout.fijos.map(pelado)), out = [], lista = (v) => v.map(t => `«${t}»`).join(", ");
  const faltan = [...l].filter(([k]) => !w.has(k)).map(x => x[1]), sobran = [...w].filter(([k]) => !l.has(k));
  const sonFijos = sobran.filter(([k]) => fijos.has(k)).map(x => x[1]), resto = sobran.filter(([k]) => !fijos.has(k)).map(x => x[1]);
  if (faltan.length) out.push(`${faltan.length === 1 ? "Está" : "Están"} en el layout y no en el Warnier-Orr: ${lista(faltan)}`);
  if (sonFijos.length) out.push(`${sonFijos.length === 1 ? "Es un texto fijo" : "Son textos fijos"} del layout: ${lista(sonFijos)}. El Warnier-Orr lleva sólo lo que cambia`);
  if (resto.length) out.push(`${resto.length === 1 ? "Está" : "Están"} en el Warnier-Orr y no en el layout: ${lista(resto)}`);
  return out;
}
const WARNIER_NUEVO = `Informe
  Cabecera
    Fecha de emisión
  Cuerpo
    Página (p veces)
      Cabecera
        Número de página
      Cuerpo
        Línea (n veces)
          Dato
  Pie
    Total general`;
