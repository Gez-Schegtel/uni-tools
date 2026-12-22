/* ======================= revisión =======================
   Lo que en el dibujo no cumple la norma, con su cláusula. Avisa y no bloquea: un diagrama a
   medio hacer siempre está incompleto. Las reglas son de cada diagrama (reglas.js). */
let observaciones = [];
function pintarRevision() {
  observaciones = UML.revisar(S.nodes, S.edges);
  const errores = observaciones.filter(o => o.nivel === "error").length, sug = observaciones.length - errores;
  const b = $("#b-rev"), t = !S.nodes.length ? "Revisión" : errores ? `${errores} ${errores === 1 ? "observación" : "observaciones"}`
    : sug ? `${sug} ${sug === 1 ? "sugerencia" : "sugerencias"}` : "Sin observaciones";
  b.textContent = t; b.className = !S.nodes.length ? "" : errores ? "mal" : sug ? "sug" : "bien";
}
function mostrarRevision() {
  pintarRevision();
  $("#rev-cuerpo").innerHTML = observaciones.length
    ? observaciones.map((o, i) => `<button type="button" class="obs ${o.nivel === "error" ? "mal" : "sug"}" data-obs="${i}">
        <span class="cl">${o.nivel === "error" ? "Norma" : "Sugerencia"} · ${esc(o.clausula)}</span>${esc(o.texto)}</button>`).join("")
    : `<p class="hint">${S.nodes.length ? "Lo dibujado cumple todo lo que se revisa." : "Todavía no hay nada dibujado."}</p>`;
  document.querySelectorAll("[data-obs]").forEach(b => b.onclick = () => irA(observaciones[+b.dataset.obs].id));
  $("#ov-revision").classList.add("show");
}
/* Elige el elemento de una observación y lo pone en el medio de la hoja */
function irA(id) {
  $("#ov-revision").classList.remove("show");
  const n = getNode(id), e = getEdge(id), p = n || (e && e.pts && mitadDe(e.pts));
  if (!p) return;
  S.sel = n ? [id] : []; S.selEdges = n ? [] : [id];
  const r = svg.getBoundingClientRect();
  S.pan.x = r.width / 2 - p.x * S.zoom; S.pan.y = r.height / 2 - p.y * S.zoom;
  render();
}
$("#b-rev").onclick = $("#b-revision").onclick = mostrarRevision;
