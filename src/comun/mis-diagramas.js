/* ======================= mis diagramas =======================
   Varios diagramas con nombre, guardados en este navegador, para no tener que descargar uno para
   empezar otro. El que está abierto se actualiza solo con el autoguardado. Cada uno tiene su propia
   clave en localStorage: así dos pestañas no se pisan la lista.

   mio es el id del que está abierto, o "" si lo de la hoja no está en la lista. La regla que evita
   perder algo: cuando la hoja pasa a ser otra cosa (vacía, un ejemplo, un archivo) deja de ser ése. */
const PREFIJO_MIOS = "uni-tools-mios-" + HERRAMIENTA.clave + "-";
let mio = "", mioAntes = "", ejemploTal = "";
const idDeMio = (v) => typeof v === "string" && /^[a-z0-9]{1,40}$/.test(v) ? v : "";
function leerMio(id) {
  try {
    const g = JSON.parse(localStorage.getItem(PREFIJO_MIOS + id) || "null");
    return g && esObj(g.doc) && Array.isArray(g.doc[HERRAMIENTA.nodos]) && !docAjeno(g.doc) ? { id, cuando: num(g.guardado, 0), doc: g.doc } : null;
  } catch (e) { return null; }
}
function listaDeMios() {
  const r = [];
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), id = k.startsWith(PREFIJO_MIOS) && idDeMio(k.slice(PREFIJO_MIOS.length)); if (id) r.push(leerMio(id)); } } catch (e) { /* sin permiso para guardar: la lista queda vacía */ }
  return r.filter(Boolean).sort((a, b) => b.cuando - a.cuando);
}
/* Lo que escribe el autoguardado: el último de esta herramienta y, si está en la lista, también ahí */
function escribirGuardado(doc) {
  if (!S[HERRAMIENTA.nodos].length) { if (mio) mioAntes = mio; mio = ""; }
  else if (!mio && mioAntes) { const g = leerMio(mioAntes); if (g && JSON.stringify(g.doc) === doc) mio = mioAntes; }      // se deshizo el vaciado
  const r = `{"guardado":${Date.now()},"mio":"${mio}",${doc === ejemploTal ? `"ejemplo":true,` : ""}"doc":${doc}}`;
  localStorage.setItem(CLAVE_AUTO, r);
  if (mio) localStorage.setItem(PREFIJO_MIOS + mio, r);
}
/* La hoja tiene ahora otra cosa. ejemplo: es uno de los que trae la herramienta, no hace falta cuidarlo */
function soltarMio(ejemplo) {
  mio = mioAntes = "";
  if (ejemplo) ejemploTal = JSON.stringify(docDatos());
}
const nombresDeMios = () => new Set(listaDeMios().map(g => g.id === mio ? null : limpiarNombre(g.doc.nombre)));
function nombreLibre(t) {
  const usados = nombresDeMios(), base = limpiarNombre(t);
  let n = base; for (let k = 2; usados.has(n); k++) n = `${base} (${k})`;
  return n;
}
const idNuevoDeMio = () => "m" + Date.now().toString(36) + Math.floor(Math.random() * 1e8).toString(36);
/* Suma lo de la hoja a la lista. Devuelve si pudo */
function sumarActual() {
  S.nombre = nombreLibre(S.nombre);
  mio = idNuevoDeMio(); autoUltimo = ""; commit(); guardarAhora();
  if (!autoOk) { mio = ""; toast("Este navegador no deja guardar: usá «Guardar» para descargarlo"); }
  return autoOk;
}
/* Antes de poner otra cosa en la hoja: que lo que hay no se pierda. Devuelve qué quedó guardado, o "" */
function conservarActual() {
  commitPendiente(); guardarAhora();
  if (mio || !S[HERRAMIENTA.nodos].length || JSON.stringify(docDatos()) === ejemploTal) return "";
  return sumarActual() ? S.nombre : null;
}
function empezarHistorial() { lastSnap = snapshot(); undoStack = []; redoStack = []; }
/* Cambia lo de la hoja por otro documento, sin historial: deshacer no puede mezclar dos diagramas */
function cambiarHoja(doc, id, aviso) {
  const q = conservarActual();
  if (q === null) return;
  cargarDoc(clonar(doc)); mio = id; mioAntes = "";
  empezarHistorial(); fit(); autoUltimo = ""; guardarAhora();
  $("#ov-mios").classList.remove("show");
  toast(q ? `«${q}» quedó en la lista. ${aviso}` : aviso);
}
const nombreDeMios = "Mis " + HERRAMIENTA.textos.doc + "s";
function abrirMio(id) {
  const g = leerMio(id);
  if (g) cambiarHoja(g.doc, id, `Abierto «${limpiarNombre(g.doc.nombre)}»`); else mostrarMios();
}
function empezarOtro() {
  const K = HERRAMIENTA;
  cambiarHoja({ [K.nodos]: [], [K.conexiones]: [], nombre: nombreLibre(NOMBRE_DEF) }, "", "Hoja nueva: ponele nombre en «Archivo»");
}
function borrarMio(id) {
  const g = leerMio(id);
  if (!g || !confirm(`¿Borrar «${limpiarNombre(g.doc.nombre)}» de la lista?\n\nNo se puede deshacer.${id === mio ? " Lo que está en la hoja queda, sin guardar en la lista." : ""}`)) return;
  try { localStorage.removeItem(PREFIJO_MIOS + id); } catch (e) { return toast("El navegador no dejó borrarlo"); }
  if (id === mio) { soltarMio(); autoUltimo = ""; guardarAhora(); }
  mostrarMios();
}
/* Una copia de todos en un solo archivo, que se vuelve a traer con «Abrir» */
function descargarMios() {
  conservarActual();
  const l = listaDeMios();
  download(limpiarNombre(nombreDeMios) + ".json", new Blob([JSON.stringify({ herramienta: HERRAMIENTA.clave, version: VERSION_DOC, diagramas: l.map(g => g.doc) }, null, 1)], { type: "application/json" }));
  mostrarMios();
}
/* Los que ya están iguales no se repiten */
function traerMios(d) {
  const hay = new Set(listaDeMios().map(g => JSON.stringify(g.doc)));
  let n = 0;
  for (const doc of d.diagramas) {
    if (!esObj(doc) || !Array.isArray(doc[HERRAMIENTA.nodos]) || docAjeno(doc) || hay.has(JSON.stringify(doc))) continue;
    try { localStorage.setItem(PREFIJO_MIOS + idNuevoDeMio() + n, `{"guardado":${Date.now()},"doc":${JSON.stringify(Object.assign({}, doc, { nombre: nombreLibre(doc.nombre) }))}}`); n++; }
    catch (e) { toast("No entraron todos: el navegador no deja guardar más"); break; }
  }
  $("#ov-io").classList.remove("show"); mostrarMios();
  toast(n ? `${n === 1 ? "Se sumó 1" : `Se sumaron ${n}`} a la lista` : "No había nada nuevo en ese archivo");
}
function mostrarMios() {
  const l = listaDeMios(), K = HERRAMIENTA, hay = S[K.nodos].length > 0;
  $("#mios-titulo").textContent = nombreDeMios;
  $("#mios-cuerpo").innerHTML = (hay && !mio ? `<div class="mio"><span class="cual"><b>${esc(limpiarNombre(S.nombre))}</b><span>en la hoja, todavía no está en la lista</span></span><button type="button" class="btn on" id="mio-sumar">Guardar en la lista</button></div>` : "") +
    l.map(g => { const n = g.doc[K.nodos].length, abierto = g.id === mio; return `<div class="mio"><button type="button" class="cual" data-mio="${esc(g.id)}"${abierto ? " disabled" : ""}><b>${esc(limpiarNombre(g.doc.nombre))}</b><span>${abierto ? "abierto, se guarda solo" : esc(haceCuanto(g.cuando) || "guardado")} · ${esc(n)} ${n === 1 ? "elemento" : "elementos"}</span></button>
      <button type="button" class="btn ghost" data-mio-borrar="${esc(g.id)}" aria-label="Borrar ${esc(limpiarNombre(g.doc.nombre))}">Borrar</button></div>`; }).join("") +
    (l.length || hay && !mio ? "" : `<p class="hint">Todavía no guardaste ninguno.</p>`);
  $("#mios-todos").disabled = !l.length;
  if ($("#mio-sumar")) $("#mio-sumar").onclick = () => { if (sumarActual()) { render(); mostrarMios(); } };
  document.querySelectorAll("[data-mio]").forEach(b => b.onclick = () => abrirMio(b.dataset.mio));
  document.querySelectorAll("[data-mio-borrar]").forEach(b => b.onclick = () => borrarMio(b.dataset.mioBorrar));
  $("#ov-mios").classList.add("show");
}
$("#b-mios").onclick = () => { commitPendiente(); guardarAhora(); mostrarMios(); };
$("#b-mios").textContent = nombreDeMios;
$("#mios-otro").onclick = empezarOtro;
$("#mios-todos").onclick = descargarMios;
