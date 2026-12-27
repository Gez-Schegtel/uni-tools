/* ======================= qué se revisa en un informe y en una pantalla =======================
   Sin DOM: lo prueba tests/unidades/pantallas.test.js. Para las pantallas hay una norma, WCAG 2.2
   (recomendación del W3C, 12/12/2024), y las diez heurísticas de Nielsen, que son una guía. Para el
   layout y el Warnier-Orr no hay norma: son sugerencias. */
const relacionPosible = (tipo, a, b) => (a.type === "decision") === (b.type === "decision") ? { error: "Esa línea une una decisión con lo que justifica" } : { tipo: "ancla", invertir: b.type === "decision" };

/* Qué hay en cada hoja, y lo que quedó suelto. dentroDe(n): el id de lo que lo contiene, o "" */
function repartirEnHojas(nodes, dentroDe) {
  const por = new Map(nodes.map(n => [n.id, n])), hojas = nodes.filter(n => n.type === "hoja").map(h => ({ hoja: h, dentro: [] }));
  for (const n of nodes) {
    if (["hoja", "warnier", "decision"].includes(n.type)) continue;
    let id = dentroDe(n), vueltas = 0;
    while (id && por.get(id) && por.get(id).type !== "hoja" && vueltas++ < 50) id = dentroDe(por.get(id));
    const h = hojas.find(x => x.hoja.id === id); if (h) h.dentro.push(n);
  }
  return hojas;
}
const celdas = (t) => String(t).split("|").map(x => x.trim());
/* Una línea de detalle: las columnas y, en el segundo renglón, la dimensión de cada una */
function columnasDe(n) { return celdas(n.label.split("\n")[0]); }
function dimensionesDe(n) { const d = celdas(n.label.split("\n")[1] || ""); return columnasDe(n).map((_, i) => d[i] || ""); }
/* Los datos variables y los textos fijos de un informe */
function datosDelLayout(dentro) {
  const datos = [], fijos = [];
  for (const n of dentro) {
    if (n.type === "dato") datos.push(...(n.partes === "pagina" ? n.label.split("/").map(t => t.trim()) : [n.label.trim()]));
    if (n.type === "detalle") datos.push(...columnasDe(n));
    if (n.type === "texto" || n.type === "grupo") fijos.push(n.label.replace(/:\s*$/, "").trim());
  }
  return { datos: datos.filter(Boolean), fijos: fijos.filter(Boolean) };
}
/* El Warnier-Orr de cada informe: el del mismo nombre o, si hay uno de cada uno, ése */
function parejas(hojas, warnier) {
  const inf = hojas.filter(h => h.hoja.clase === "informe"), r = [];
  for (const w of warnier) {
    const nombre = pelado(leerWarnier(w.label).raiz.nombre);
    const h = inf.find(x => pelado(x.hoja.label) === nombre) || (inf.length === 1 && warnier.length === 1 ? inf[0] : null);
    if (h) r.push({ w, h });
  }
  return r;
}
const VAGOS = ["aceptar", "ok", "si", "no", "enviar", "continuar", "siguiente", "click aqui", "clic aqui", "aqui", "ver mas", "boton"];
const VUELVE = /\b(volver|atras|cancelar|inicio|salir|cerrar|anterior|menu)\b/;

function revisarPantallas(nodes, edges, dentroDe) {
  const out = [], poner = (n, nivel, clausula, texto) => out.push({ id: n.id, nivel, clausula, texto });
  const hojas = repartirEnHojas(nodes, dentroDe), adentro = new Set(hojas.flatMap(h => h.dentro.map(n => n.id)));
  const W = "WCAG 2.2, ", N = "Nielsen, ";
  for (const n of nodes) {
    const t = n.label.trim();
    if (["campo", "opciones"].includes(n.type) && !t) poner(n, "error", W + "3.3.2", "No dice qué hay que poner: le falta la etiqueta");
    if (n.type === "boton" && !t) poner(n, "error", W + "4.1.2", "El botón no tiene nombre");
    if (n.type === "imagen" && !t) poner(n, "error", W + "1.1.1", "Decí qué muestra la imagen: es el texto para quien no la ve");
    if (n.type === "boton" && VAGOS.includes(pelado(t))) poner(n, "sugerencia", W + "2.4.6", `«${t}» no dice qué va a pasar. Mejor un verbo con lo que hace, como «Confirmar la reserva»`);
    if (n.type === "opciones" && !n.varias && opcionesDeLista(n.items).length === 1) poner(n, "sugerencia", N + "4", `«${t}» tiene una sola opción y no se podría desmarcar: va una casilla`);
    if (n.type === "opciones" && !n.varias && opcionesDeLista(n.items).filter(o => o.si).length > 1) poner(n, "error", N + "4", `En «${t}» hay más de una opción marcada y son excluyentes. Si se pueden elegir varias, van casillas`);
    if (n.type === "opciones" && !n.varias && opcionesDeLista(n.items).length > 7) poner(n, "sugerencia", N + "8", `«${t}» tiene muchas opciones a la vista: conviene una lista desplegable`);
    if (n.type === "dato" && !t) poner(n, "sugerencia", "layout", "Poné qué dato va acá, aunque no se muestre: así se lo compara con el Warnier-Orr");
    if (n.type === "decision" && !t) poner(n, "sugerencia", "diseño", "Falta escribir la decisión y su porqué");
    if (n.type === "warnier") for (const o of revisarWarnier(n.label)) poner(n, o.nivel, "Warnier-Orr", o.texto);
    if (hojas.length && !adentro.has(n.id) && !["hoja", "warnier", "decision"].includes(n.type)) poner(n, "sugerencia", "layout", `${t ? `«${t.split("\n")[0].slice(0, 40)}»` : "Un elemento"} no está entero adentro de una hoja`);
  }
  for (const { hoja, dentro } of hojas) {
    if (!dentro.length) { poner(hoja, "sugerencia", "layout", `«${hoja.label}» está vacía`); continue; }
    pisados(dentro.concat(nodes.filter(n => n.type === "grupo" && adentro.has(n.id) && !dentro.includes(n)))).forEach(([a, b]) => poner(b, "sugerencia", "layout", `${rotuloDe(b)} se pisa con ${rotuloDe(a)}`));
    if (hoja.clase === "informe") revisarInforme(hoja, dentro, poner);
    else revisarPantalla(hoja, dentro, nodes, poner, W, N);
  }
  for (const { w, h } of parejas(hojas, nodes.filter(n => n.type === "warnier")))
    for (const t of compararConLayout(w.label, datosDelLayout(h.dentro))) poner(w, "sugerencia", "Warnier-Orr y layout", t);
  return out;
}
const rotuloDe = (n) => n.label.trim() ? `«${n.label.trim().split("\n")[0].slice(0, 40)}»` : "un elemento sin nombre";
/* Los pares que se tapan de verdad (más que un roce), sin contar lo que está adentro de un grupo */
function pisados(l) {
  const r = [], caja = (n) => ({ l: n.x - n.w / 2, r: n.x + n.w / 2, t: n.y - n.h / 2, b: n.y + n.h / 2 });
  const s = l.filter(n => n.type !== "raya"), dentro = (a, b) => a.l >= b.l && a.r <= b.r && a.t >= b.t && a.b <= b.b;
  for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) {
    const a = caja(s[i]), b = caja(s[j]);
    if (Math.min(a.r, b.r) - Math.max(a.l, b.l) <= 6 || Math.min(a.b, b.b) - Math.max(a.t, b.t) <= 6) continue;
    if (s[i].type === "grupo" && dentro(b, a) || s[j].type === "grupo" && dentro(a, b)) continue;
    r.push([s[i], s[j]]);
  }
  return r;
}
function revisarInforme(hoja, dentro, poner) {
  const { datos } = datosDelLayout(dentro), hay = (re) => datos.some(t => re.test(pelado(t)));
  const sug = (t) => poner(hoja, "sugerencia", "layout", `«${hoja.label}»: ${t}`);
  if (!dentro.some(n => n.type === "texto" && (n.negrita || +n.tam >= 16))) sug("no se ve el título");
  if (!hay(/pagina|hoja/) && !dentro.some(n => n.partes === "pagina")) sug("falta el número de página");
  if (!hay(/fecha|emision|emitido|dia/) && !dentro.some(n => n.partes === "fecha")) sug("falta la fecha de emisión");
  if (!hoja.papel) sug("falta decir el tamaño y la orientación de la hoja");
  // la dimensión de cada dato es optativa: si se empezó a poner, se dice dónde falta. Una fecha ya la muestra
  const medidos = dentro.flatMap(n => n.type === "detalle" ? columnasDe(n).map((t, i) => [t, dimensionesDe(n)[i]]) : n.type === "dato" && n.partes === "una" ? [[n.label.trim(), (n.medida || "").trim()]] : []);
  const sinMedida = medidos.filter(x => !x[1] && x[0]).map(x => `«${x[0]}»`);
  if (sinMedida.length && sinMedida.length < medidos.length) sug(`falta la dimensión de ${sinMedida.slice(0, 5).join(", ")}${sinMedida.length > 5 ? ` y ${sinMedida.length - 5} más` : ""}`);
  for (const n of dentro) if (n.type === "detalle" && columnasDe(n).some(c => !c)) poner(n, "sugerencia", "layout", "Hay una columna sin nombre");
}
function revisarPantalla(hoja, dentro, nodes, poner, W, N) {
  const sug = (c, t) => poner(hoja, "sugerencia", c, `«${hoja.label}»: ${t}`), textos = dentro.filter(n => n.type === "texto").map(n => n.label);
  const botones = dentro.filter(n => n.type === "boton"), campos = dentro.filter(n => n.type === "campo" || n.type === "opciones");
  if (!dentro.some(n => n.type === "texto" && (n.negrita || +n.tam >= 16))) sug(W + "2.4.2", "falta un título que diga para qué es");
  if (botones.filter(b => b.principal).length > 1) sug(N + "8", "hay más de un botón principal. Dejá uno solo destacado: el que termina la tarea");
  if (campos.length && !botones.length) sug(N + "1", "se completan datos y no hay un botón para mandarlos");
  if (![...textos, ...botones.map(b => b.label)].some(t => VUELVE.test(pelado(t)))) sug(N + "3", "no hay cómo volver, cancelar o salir");
  if (campos.some(c => c.obligatorio) && campos.some(c => !c.obligatorio) && !textos.some(t => /\*|obligatori/i.test(t))) sug(W + "3.3.2", "explicá en la pantalla que el asterisco marca lo obligatorio");
  if (!nodes.some(n => n.type === "decision")) sug("diseño", "agregá al lado las decisiones que tomaste y por qué: sin eso es un dibujo, no un diseño");
}
/* Las opciones de una lista, una por renglón: «* Efectivo» o «(x) Efectivo» es la elegida */
function opcionesDeLista(t) {
  return String(t || "").split("\n").filter(x => x.trim()).slice(0, 60).map(x => {
    const m = /^\s*(\*|[([]\s*[xX*•]\s*[)\]])\s*/.exec(x), v = /^\s*[([]\s*[)\]]\s*/.exec(x);
    return { si: !!m, t: x.slice((m || v || [""])[0].length).trim() };
  });
}
