/* ======================= barra y teclado propios ======================= */
document.querySelectorAll("[data-align]").forEach(b => b.onclick = () => alinear(b.dataset.align));
instalarRueda();
$("#b-clear").onclick = () => {
  if (!S.nodes.length || confirm("¿Vaciar la hoja? Se borra todo el diagrama.")) { S.nodes = []; S.edges = []; S.sel = []; S.selEdges = []; commit(); render(); }
};
$("#b-example").onclick = () => {
  if (S.nodes.length && undoStack.length && !confirm("¿Cargar el ejemplo? Reemplaza lo que hay en la hoja (se puede deshacer).")) return;
  guardarAhora(); cargarEjemplo(); soltarMio(true); commit(); fit(); toast("Ejemplo cargado");
};
/* Los botones propios de cada diagrama, al lado de «Revisión»: UML.acciones = [{ id, texto, titulo, al }] */
for (const a of UML.acciones || []) {
  const b = document.createElement("button");
  b.className = "btn ghost"; b.id = a.id; b.textContent = a.texto; b.title = a.titulo; b.onclick = () => a.al();
  $("#acciones").appendChild(b);
}
(function armarAyuda() {
  const fila = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
  $("#ayuda-propia").innerHTML = Object.values(UML.tipos).map(T => fila(`<kbd>${T.tecla}</kbd> ${esc(T.nombre)}`, esc(T.ayuda || ""))).join("") +
    UML.menu.map(m => fila(`<kbd>${m.tecla}</kbd> ${esc(m.nombre)}`, esc(m.pista))).join("") +
    (UML.acciones || []).map(a => fila(esc(a.texto), esc(a.titulo))).join("") + (UML.ayuda || []).map(([a, b]) => fila(a, b)).join("");
})();
function teclaPropia(k, ev) {
  if (UML.tecla && UML.tecla(k, ev)) return true;
  const t = Object.keys(UML.tipos).find(x => UML.tipos[x].tecla.toLowerCase() === k), m = UML.menu.find(x => x.tecla === k);
  if (k === "x") setHerr({ multi: true }); else if (t) setHerr({ nuevo: t }); else if (m) setHerr({ rel: m.clave }); else return false;
  return true;
}
function alEscape() {
  if (drag) cancelarDrag();                        // lo que se estaba arrastrando vuelve a su lugar
  else if (UML.alEscape && UML.alEscape()) return;
  if (herr) setHerr(null); else { S.sel = []; S.selEdges = []; }
  render();
}
