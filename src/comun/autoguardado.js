/* ======================= autoguardado =======================
   Lo que se va haciendo queda guardado en este navegador (localStorage), una copia por
   herramienta: al volver a abrirla se recupera tal como quedó. Se guarda un rato después de
   cada cambio y al salir de la página, pero sólo si esta pestaña cambió algo: una abierta de
   más no pisa lo que se hizo en otra. Es una red de seguridad, no reemplaza a "Guardar": no
   viaja a otra compu ni a otro navegador. Los guardados con nombre están en mis-diagramas.js. */
const CLAVE_AUTO = "uni-tools-autoguardado-" + HERRAMIENTA.clave;
let autoActivo = false, autoOk = true, autoTimer = 0;
let autoUltimo = "", autoAjeno = false;            // lo último que guardó (o recuperó) esta pestaña, y si otra guardó después
function guardarAhora() {
  if (!autoActivo) return;
  clearTimeout(autoTimer);
  const doc = JSON.stringify(docDatos());
  if (doc === autoUltimo && autoOk) return;
  try { escribirGuardado(doc); autoOk = true; autoUltimo = doc; autoAjeno = false; }
  catch (e) { autoOk = false; }                    // modo privado, cuota llena, etc.
}
function autoguardar() {
  if (!autoActivo) return;
  clearTimeout(autoTimer);
  autoTimer = setTimeout(guardarAhora, 400);
}
function recuperarAutoguardado() {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE_AUTO) || "null");
    if (!g || !esObj(g.doc) || !Array.isArray(g.doc[HERRAMIENTA.nodos])) return false;
    cargarDoc(g.doc);                                // pasa por la misma validación que un archivo
    mio = idDeMio(g.mio);
    if (g.ejemplo === true) ejemploTal = JSON.stringify(docDatos());        // sigue siendo el ejemplo, sin tocar
    return true;
  } catch (e) { return false; }
}
window.addEventListener("pagehide", guardarAhora);
olvidarLoBorrado(CLAVE_AUTO);
document.addEventListener("visibilitychange", () => { if (document.hidden) guardarAhora(); else avisarOtraPestania(); });
/* Otra pestaña de esta misma herramienta guardó: se avisa cuando esta se vuelve a mirar. No se
   cambia sola, porque puede tener otro diagrama abierto a propósito. */
window.addEventListener("storage", ev => {
  if (ev.key !== CLAVE_AUTO || !ev.newValue || !autoActivo) return;
  autoAjeno = true;
  if (!document.hidden) avisarOtraPestania();
});
function avisarOtraPestania() {
  if (!autoAjeno) return;
  autoAjeno = false;
  toast(HERRAMIENTA.textos.otraPestania || "Este diagrama cambió en otra pestaña. Recargá la página para verlo; si seguís acá, lo que hagas lo reemplaza.");
}
// Si el navegador no deja guardar y hay algo dibujado, avisa antes de cerrar o recargar
window.addEventListener("beforeunload", ev => {
  guardarAhora();
  if (!autoOk && S[HERRAMIENTA.nodos].length) { ev.preventDefault(); ev.returnValue = ""; }
});

/* ======================= volver al inicio ======================= */
function irAlInicio() {
  guardarAhora();
  const msg = sinPortada
    ? "Esta copia está suelta, sin la portada al lado: «Inicio» abre uni-tools en internet.\n\n" + (autoOk
      ? "Tu diagrama queda guardado en esta copia: cuando la vuelvas a abrir lo vas a encontrar como lo dejaste."
      : "Este navegador no deja guardar automáticamente: si no descargaste el diagrama con «Guardar», se va a perder.")
    : autoOk
    ? `¿Volver al inicio?\n\nTu diagrama queda guardado en este navegador: cuando vuelvas a abrir ${HERRAMIENTA.nombre} lo vas a encontrar como lo dejaste.`
    : "¿Volver al inicio?\n\nEste navegador no deja guardar automáticamente: si no descargaste el diagrama con «Guardar», se va a perder.";
  if (!S[HERRAMIENTA.nodos].length || confirm(msg)) location.href = enlaceInicio.href;
}
enlaceInicio.addEventListener("click", ev => { ev.preventDefault(); irAlInicio(); });

/* ======================= arranque =======================
   Lo último de cada herramienta: recupera lo autoguardado o, si no hay, carga su ejemplo. */
function arrancar(cargarEjemploInicial) {
  if (recuperarAutoguardado()) { fit(); setTimeout(() => toast("Se recuperó tu último diagrama"), 60); }
  else { cargarEjemploInicial(); soltarMio(true); }
  empezarHistorial();
  autoUltimo = JSON.stringify(docDatos()); autoActivo = true;
  window.addEventListener("resize", render);
}
