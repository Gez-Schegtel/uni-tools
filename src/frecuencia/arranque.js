/* ======================= arranque ======================= */
const opcionesDeEjercicios = gruposDeEjercicios().map(g => `<optgroup label="${esc(g)}">` +
  EJERCICIOS.filter(e => e.grupo === g).map(e => `<option value="${esc(e.id)}">${esc(e.titulo)}</option>`).join("") + "</optgroup>").join("");
$("#ej-sel").innerHTML = opcionesDeEjercicios;
$("#ejemplo").innerHTML = `<option value="">—</option>` + opcionesDeEjercicios;

document.querySelectorAll(".pestanas button").forEach(b => b.onclick = () => activarTab(b.dataset.tab));
document.querySelectorAll("[data-vista]").forEach(b => b.onclick = () => activarVista(b.dataset.vista));
$("#modo").onchange = () => { cambiarModo(); guardar(); };
$("#btn-calc").onclick = calcular;
$("#btn-k").onclick = calcularK;
$("#entrada-poli").onkeydown = $("#entrada-cp").onkeydown = $("#K").onkeydown = (ev) => { if (ev.key === "Enter") calcular(); };
$("#mf-obj").onkeydown = (ev) => { if (ev.key === "Enter") calcularK(); };
CAMPOS.forEach(c => $("#" + c).addEventListener("change", guardar));
$("#ejemplo").onchange = () => {
  const e = ejercicio($("#ejemplo").value);
  if (e) { pasarAlFormulario(e); calcular(); }
};
$("#espejo").onchange = () => { dibujar(); guardar(); };
$("#ej-sel").onchange = mostrarEjercicio;
$("#b-png").onclick = descargarPNG;
for (const id of ["#c-mag", "#c-fase"]) { $(id).onpointermove = leerBode; $(id).onpointerdown = leerBode; $(id).onpointerleave = soltarLectura; }
$("#c-polar").onpointermove = leerPolar; $("#c-polar").onpointerdown = leerPolar; $("#c-polar").onpointerleave = soltarLectura;
window.addEventListener("resize", pedirDibujo);
// los gráficos toman los colores del tema al dibujarse: si cambia (acá o en otra pestaña), se rehacen
new MutationObserver(dibujar).observe(document.documentElement, { attributes: true, attributeFilter: ["data-tema"] });

const verAyuda = (si) => $("#ov-help").classList.toggle("show", si);
$("#b-help").onclick = () => verAyuda(true);
$("#ov-help").onclick = (ev) => { if (ev.target.id === "ov-help" || ev.target.dataset.cerrar) verAyuda(false); };
document.addEventListener("keydown", ev => {
  if (ev.key === "Escape") return verAyuda(false);
  if (ev.key === "?" && !/^(INPUT|SELECT)$/.test(ev.target.tagName)) verAyuda(true);
});

pasarAlFormulario(ejercicio("ej-pdf"));
const recordado = recuperar();
cambiarModo();
mostrarEjercicio();
calcular();
activarVista(recordado ? recordado.vista : "bode");
activarTab(recordado ? recordado.seccion : "herramienta");
ultimoGuardado = JSON.stringify(docDatos());
recordar = true;
window.addEventListener("pagehide", guardar);
window.addEventListener("storage", ev => {
  if (ev.key === CLAVE_AUTO && ev.newValue) toast("Esto cambió en otra pestaña. Recargá la página para verlo; si seguís acá, lo que hagas lo reemplaza.");
});
if (recordado) setTimeout(() => toast("Se recuperó lo último que estabas haciendo"), 60);
