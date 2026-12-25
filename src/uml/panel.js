/* ======================= panel derecho =======================
   Cada diagrama dice qué secciones tiene un elemento con UML.panel(o): [{ titulo, campos, pista }].
   Un campo es { de: objeto, k: clave, et: etiqueta, tipo, … } y acá se dibuja y se conecta:
   texto, area (varios renglones), opcion (con su tabla), casilla, num y boton. */
const idCampo = (c) => c.id || "f-" + c.k;
function htmlCampo(c) {
  const id = idCampo(c), v = c.de ? c.de[c.k] : "", pista = c.pista ? ` placeholder="${esc(c.pista)}"` : "";
  if (c.tipo === "boton") return `<button type="button" class="btn" id="${id}">${esc(c.et)}</button>`;
  if (c.tipo === "casilla") return `<label class="casilla"><input type="checkbox" id="${id}"${v ? " checked" : ""}> ${esc(c.et)}</label>`;
  if (c.tipo === "area") return `<label class="arriba" for="${id}">${esc(c.et)}</label>
    <textarea id="${id}"${c.clase ? ` class="${esc(c.clase)}"` : ""} rows="${c.filas || 3}" spellcheck="false"${pista}>${esc(v)}</textarea>`;
  const adentro = c.tipo === "opcion" ? `<select id="${id}">${Object.entries(c.tabla).map(([k, t]) => `<option value="${esc(k)}"${k === String(v || "") ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>`
    : `<input type="${c.tipo === "num" ? "number" : "text"}" id="${id}" value="${esc(v)}"${pista}>`;
  return `<div class="row"><label for="${id}">${esc(c.et)}</label><div class="fill">${adentro}</div></div>`;
}
function conectarCampo(c) {
  const id = idCampo(c), poner = c.poner || ((v) => { c.de[c.k] = v; });
  if (c.tipo === "boton") return alClic(id, c.al);
  if (c.tipo === "casilla" || c.tipo === "opcion") {
    const e = document.getElementById(id);
    e.onchange = () => { poner(c.tipo === "casilla" ? e.checked : e.value); commit(); render(); };
    return;
  }
  enVivo(id, v => { if (c.tipo !== "num") poner(v); else if (v !== "" && isFinite(+v)) poner(+v); });
}
function seccionObservaciones(id) {
  const o = observaciones.filter(x => x.id === id);
  return o.length ? `<div class="sec avisos">${o.map(x => `<p>${esc(x.texto)} <span>(${esc(x.clausula)})</span></p>`).join("")}</div>` : "";
}
const seccionDiagrama = () => ({ titulo: "Diagrama", campos: [
  { id: "f-marco-ver", de: S.marco, k: "ver", et: `Marco con encabezado «${UML.marco}»`, tipo: "casilla" },
  ...(S.marco.ver ? [{ id: "f-marco-nombre", de: S.marco, k: "nombre", et: "Nombre", tipo: "texto", pista: "nombre del diagrama" }] : []) ] });
function renderInspector() {
  if (inspLock || UML.panelPropio && UML.panelPropio()) return;
  const uno = S.sel.length + S.selEdges.length === 1 ? getNode(S.sel[0]) || getEdge(S.selEdges[0]) : null;
  const varios = S.sel.map(getNode).concat(S.selEdges.map(getEdge)).filter(Boolean);
  const secciones = uno ? UML.panel(uno) : varios.length ? [] : (UML.marco ? [seccionDiagrama()] : []).concat(UML.panelVacio ? UML.panelVacio() : []);
  let h = uno ? seccionObservaciones(uno.id) : "";
  for (const s of secciones) h += `<div class="sec"><h3>${esc(s.titulo)}</h3>` + s.campos.map(htmlCampo).join("") + (s.pista ? `<div class="hint">${s.pista}</div>` : "") + "</div>";
  if (varios.length > 1) h += `<div class="sec"><h3>${varios.length} elegidos</h3><div class="hint">Se mueven, copian y borran juntos. En «Alinear» se acomodan entre sí.</div></div>`;
  const claves = varios.length ? ["relleno", "borde", "texto", "linea"].filter(k => (k === "relleno" || k === "borde" ? S.sel.length : k === "linea" ? S.selEdges.length : true)) : [];
  if (varios.length) h += seccionColorPropio(varios[0], "c-", claves) + seccionPaleta();
  else h += seccionHoja() + seccionTema() + seccionPaleta();
  $("#insp").innerHTML = h;
  secciones.forEach(s => s.campos.forEach(conectarCampo));
  if (varios.length) { wireColorPropio("c-", claves, varios); wirePaleta(); } else { wireHoja(); wireTema(); }
}
