/* ======================= el diagrama de otra herramienta =======================
   Para comparar hace falta el otro diagrama: el último que quedó guardado en este navegador o un
   archivo. Con doble clic (file://) algunos navegadores le dan a cada página su propio guardado:
   entonces no aparece nada y queda el archivo. */
const claveGuardado = (clave) => "uni-tools-autoguardado-" + clave;
const esDocDe = (d, clave) => esObj(d) && d.herramienta === clave && Array.isArray(d.nodes);
function guardadoDe(clave) {
  try {
    const g = JSON.parse(localStorage.getItem(claveGuardado(clave)) || "null");
    return g && esDocDe(g.doc, clave) && g.doc.nodes.length ? { doc: g.doc, cuando: num(g.guardado, 0) } : null;
  } catch (e) { return null; }
}
function guardarEnOtra(clave, doc) {
  try {                                            // si ese diagrama está en su lista, también ahí (comun/mis-diagramas.js)
    const antes = JSON.parse(localStorage.getItem(claveGuardado(clave)) || "{}"), mio = typeof antes.mio === "string" && /^[a-z0-9]{1,40}$/.test(antes.mio) ? antes.mio : "";
    const r = JSON.stringify({ guardado: Date.now(), mio, doc });
    localStorage.setItem(claveGuardado(clave), r); if (mio) localStorage.setItem(`uni-tools-mios-${clave}-${mio}`, r);
    return true;
  }
  catch (e) { return false; }
}
/* Pide un archivo de esa herramienta (.json, o el .svg exportado) y lo entrega leído: al(doc, nombre) */
function pedirArchivoDe(clave, cual, al) {
  const i = document.createElement("input");
  i.type = "file"; i.accept = ".json,.svg,application/json,image/svg+xml";
  i.onchange = async () => {
    const f = i.files && i.files[0];
    if (!f) return;
    let d = null;
    try { const t = (await f.text()).trim(); d = t[0] === "<" ? datosDeSVG(t) : JSON.parse(t); } catch (e) { /* no se pudo leer: lo dice abajo */ }
    if (esDocDe(d, clave)) al(d, f.name); else toast("Ese archivo no es " + cual);
  };
  i.click();
}
/* La franja que dice con qué se está trabajando y deja cambiarlo. otro: { doc, nombre, cuando, deArchivo } o null */
const franjaDelOtro = (otro, cual) => `<div class="fuente"><span class="cual">${otro
  ? `<b>${esc(otro.nombre || otro.doc.nombre || cual)}</b> <span class="hint">${otro.deArchivo ? "del archivo" : "el último de este navegador" + (haceCuanto(otro.cuando) ? ", guardado " + esc(haceCuanto(otro.cuando)) : "")}</span>`
  : `No hay ${esc(cual)} guardado en este navegador.`}</span><button type="button" class="btn" id="otro-archivo">Abrir un archivo…</button></div>`;
