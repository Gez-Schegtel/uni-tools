/* ======================= comparar con el diagrama de clases =======================
   Las reglas están en uml/cruce.js; acá, la ventana. Lo que falta se puede agregar desde acá al
   diagrama de clases: si es el guardado en el navegador, ahí mismo; si es un archivo, se descarga. */
let conClases = null, clasesAntes = null;           // el diagrama de clases con el que se compara, y cómo estaba antes de agregarle algo
function compararClases() {
  if (!S.nodes.some(n => n.type === "linea")) return toast("Dibujá primero la secuencia");
  if (!conClases || !conClases.deArchivo) { const g = guardadoDe("clases"); conClases = g && { doc: g.doc, cuando: g.cuando, nombre: g.doc.nombre }; }
  mostrarComparacion();
}
function mostrarComparacion() {
  const r = conClases && compararConClases(docDatos(), conClases.doc), n = r ? r.obs.length : 0;
  let h = franjaDelOtro(conClases, "un diagrama de clases");
  if (!conClases) h += `<p class="hint">Hacé el diagrama de clases en uni-tools o abrí el archivo que guardaste. Se comprueba que cada clase exista, que tenga las operaciones que se le piden y que coincidan los argumentos.</p>`;
  else {
    h += r.obs.map((o, i) => `<div class="con-boton"><button type="button" class="obs ${o.nivel === "error" ? "mal" : "sug"}" data-cruce="${i}">
      <span class="cl">${o.nivel === "error" ? "No coincide" : "Sugerencia"} · ${esc(o.clausula)}${o.veces > 1 ? ` · ${esc(o.veces)} veces` : ""}</span>${esc(o.texto)}</button>${o.agregar
      ? `<button type="button" class="btn" data-agregar="${i}" title="${esc(o.agregar.renglon || "Agregar la clase")}">Agregar${o.agregar.renglon ? "" : " la clase"}</button>` : ""}</div>`).join("");
    if (!n) h += `<p><b>Coinciden.</b> ${r.comparados === 1 ? "Se comparó 1 mensaje" : `Se compararon ${esc(r.comparados)} mensajes`} con sus operaciones.</p>`;
    if (r.sinUso.length) h += `<h3>Operaciones que esta secuencia no usa</h3><p class="hint">No es un error: puede que las use otra secuencia, o la que está adentro de un «ref».</p>` +
      `<p>${r.sinUso.map(c => `<b>${esc(c.clase)}</b>: ${esc(c.ops.join(", "))}`).join("<br>")}</p>`;
  }
  abrirVentana({ titulo: "Comparar con las clases", cuerpo: h, sub: "Lo que la secuencia le pide a cada clase tiene que estar en el diagrama de clases (UML 2.5.1, 17.3.4 y 17.12.18.7). Un clic en una observación lleva al mensaje.",
    pie: clasesAntes ? [{ texto: "Deshacer lo agregado", al: () => { conClases.doc = clasesAntes; clasesAntes = null; guardarClases(); mostrarComparacion(); return true; } }]
      .concat(conClases.deArchivo ? [{ texto: "Descargar las clases corregidas", principal: true, al: () => { download(limpiarNombre(conClases.doc.nombre) + ".json", new Blob([JSON.stringify(conClases.doc, null, 1)], { type: "application/json" })); return true; } }] : []) : [] });
  $("#otro-archivo").onclick = () => pedirArchivoDe("clases", "un diagrama de clases de uni-tools", (doc, nombre) => { conClases = { doc, nombre: nombre.replace(/\.(json|svg)$/i, ""), deArchivo: true }; clasesAntes = null; mostrarComparacion(); });
  document.querySelectorAll("[data-cruce]").forEach(b => b.onclick = () => { const id = r.obs[+b.dataset.cruce].id; cerrarVentana(); irA(id); });
  document.querySelectorAll("[data-agregar]").forEach(b => b.onclick = () => agregarQueFalta(r.obs[+b.dataset.agregar].agregar));
}
function agregarQueFalta(que) {
  // el guardado puede haber cambiado en otra pestaña mientras la ventana estaba abierta
  if (!conClases.deArchivo) { const g = guardadoDe("clases"); if (g) conClases.doc = g.doc; }
  if (!clasesAntes) clasesAntes = clonar(conClases.doc);
  conClases.doc = agregarAClases(clonar(conClases.doc), que);
  if (guardarClases()) toast(que.renglon ? `Agregada a «${que.clase}» en tu diagrama de clases` : `Agregada la clase «${que.clase}»`);
  mostrarComparacion();
}
function guardarClases() {
  if (conClases.deArchivo || guardarEnOtra("clases", conClases.doc)) return true;
  toast("El navegador no dejó guardar el cambio en el diagrama de clases");
  return false;
}
