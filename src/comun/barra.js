/* ======================= barra de arriba, panel y ventanas ======================= */
$("#b-undo").onclick = undo;
$("#b-redo").onclick = redo;
$("#b-del").onclick = () => { borrar(); commit(); render(); };
if ($("#b-dup")) $("#b-dup").onclick = duplicar;
if ($("#b-snap")) $("#b-snap").onclick = () => { S.snap = !S.snap; $("#b-snap").classList.toggle("on", S.snap); };
$("#b-help").onclick = () => $("#ov-help").classList.add("show");
// las ventanas se cierran con un clic afuera
document.querySelectorAll(".overlay").forEach(o =>
  o.addEventListener("click", e => { if (e.target === o) o.classList.remove("show"); }));
/* «Cerrar» de cada ventana: data-cerrar="id" en vez de un onclick escrito en el HTML (así no
   hace falta permitir manejadores en línea, y está en un solo lugar) */
document.querySelectorAll("[data-cerrar]").forEach(b =>
  b.addEventListener("click", () => document.getElementById(b.dataset.cerrar).classList.remove("show")));
// los grupos de la barra se pliegan y despliegan con un clic en su nombre
document.querySelectorAll(".glab").forEach(g => {
  const decir = () => g.setAttribute("aria-expanded", String(!g.parentElement.classList.contains("collapsed")));
  g.addEventListener("click", () => { g.parentElement.classList.toggle("collapsed"); decir(); });
  decir();
});
// el panel lateral se oculta y se muestra; la hoja se redibuja cuando termina la transición
const togglePanelBtn = $("#b-toggle-panel"), inspectorPanel = $("#inspector");
function plegarPanel(si) {                   // plegado no recibe el foco: no se ve
  inspectorPanel.classList.toggle("collapsed", si); inspectorPanel.inert = si;
  togglePanelBtn.classList.toggle("on", !si);
}
togglePanelBtn.addEventListener("click", () => { plegarPanel(!inspectorPanel.classList.contains("collapsed")); setTimeout(render, 210); });
if (window.innerWidth <= 720) plegarPanel(true);              // en el celular la hoja va primero
/* Para escribir en un campo del panel: si está plegado, lo abre */
function enfocarEnPanel(sel) {
  if (inspectorPanel.classList.contains("collapsed")) { plegarPanel(false); render(); }
  const a = $(sel); if (a) a.focus();
  return a;
}
