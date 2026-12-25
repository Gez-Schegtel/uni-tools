/* ======================= escribir las tarjetas CRC =======================
   Una ventana con las tarjetas de las clases que las tienen. Los colaboradores se proponen con lo que
   dice la última secuencia guardada (uml/cruce.js). El modelo está en crc.js. */
let crcFila = null;                                 // { id, i }: el renglón donde se escribió último, para agregarle un colaborador
const conCRC = () => S.nodes.filter(n => n.crc);
function mostrarTarjetas(foco) {
  const clases = S.nodes.filter(n => n.type === "clase" || n.type === "interfaz"), nombres = clases.map(n => n.label.trim());
  if (!clases.length) return toast("Agregá primero una clase");
  const g = guardadoDe("secuencia"), visto = g ? vistoEnSecuencia(g.doc) : new Map(), sin = clases.filter(n => !n.crc);
  const campo = (clave, v, et, pista, lista) => lista ? `<input type="text" data-c="${clave}" value="${esc(v)}" list="crc-clases" aria-label="${esc(et)}" placeholder="${esc(pista)}">`
    : `<textarea rows="1" data-c="${clave}" aria-label="${esc(et)}" placeholder="${esc(pista)}">${esc(v)}</textarea>`;
  const tarjeta = (n) => {
    const v = visto.get(n.label.trim()), puestos = new Set(n.crc.filas.flatMap(colaboradores)), faltan = v ? v.a.filter(x => !puestos.has(x)) : [], obs = revisarCRC(n, nombres);
    return `<div class="crc" data-crc="${esc(n.id)}"><div class="ctit"><b>${esc(n.label.trim() || "sin nombre")}</b>${`<button type="button" class="btn ghost mini" data-crc-al="fuera|${esc(n.id)}" title="Sacar la tarjeta">✕</button>`}</div>
      <label class="cprop"><span>Propósito</span>${campo(`${esc(n.id)}|prop`, n.crc.prop, "Propósito de " + n.label, "Para qué está esta clase, en una frase")}</label>
      <div class="crcgrid"><b>Responsabilidades</b><b>Colaboración</b><span></span>${n.crc.filas.map((f, i) => campo(`${esc(n.id)}|r|${i}`, f.r, "Responsabilidad " + (i + 1), i ? "" : "Saber o hacer algo, en palabras") + campo(`${esc(n.id)}|c|${i}`, f.c, "Colaboradores " + (i + 1), i ? "" : "Con qué clases", true) +
        `<button type="button" class="btn ghost mini" data-crc-al="menos|${esc(n.id)}|${i}" title="Borrar el renglón" aria-label="Borrar el renglón ${i + 1}">✕</button>`).join("")}</div>
      <div class="cpie"><button type="button" class="btn" data-crc-al="mas|${esc(n.id)}">Agregar un renglón</button>${faltan.length ? `<span class="hint">En la secuencia le habla a:</span>${faltan.map(x => `<button type="button" class="btn mini" data-crc-al="col|${esc(n.id)}|${esc(x)}" title="Agregar como colaborador">+ ${esc(x)}</button>`).join("")}` : ""}</div>
      ${v && v.le.length ? `<p class="hint">Le piden: ${esc(v.le.join(", "))}</p>` : ""}${obs.length && filasCRC(n).length ? `<p class="hint cobs">${obs.map(esc).join(" · ")}</p>` : ""}</div>`;
  };
  const h = `<datalist id="crc-clases">${nombres.map(x => `<option value="${esc(x)}">`).join("")}</datalist>${conCRC().map(tarjeta).join("") || `<p class="hint">Elegí de qué clases hacer la tarjeta: las más importantes suelen ser el controlador, la clase principal y la entidad del caso de uso.</p>`}` +
    (sin.length ? `<div class="fuente"><span class="cual">Agregar la tarjeta de</span><select id="crc-nueva"><option value="">Elegir una clase…</option>${sin.map(n => `<option value="${esc(n.id)}">${esc(n.label.trim() || "sin nombre")}</option>`).join("")}</select></div>` : "");
  abrirVentana({ titulo: "Tarjetas CRC", ancha: true, cuerpo: h, sub: "Clase, responsabilidades y colaboradores (Beck y Cunningham, 1989). No son de UML: ayudan a repartir las responsabilidades antes de dibujar las clases. Quedan guardadas con el diagrama.",
    pie: conCRC().length ? [{ texto: "Copiar", principal: true, titulo: "Copia las tarjetas como tablas, para pegarlas en un documento", al: () => { copiarRico(crcHTML(conCRC()), crcTexto(conCRC()), "Tarjetas copiadas: pegalas en tu documento"); return true; } },
      { texto: "Imprimir", titulo: "Imprimir o guardar como PDF", al: () => { imprimirHTML(crcHTML(conCRC())); return true; } }] : [] });
  document.querySelectorAll("#mas-cuerpo textarea").forEach(altoJusto);
  const f = foco && [...document.querySelectorAll("#mas-cuerpo [data-c]")].find(x => x.dataset.c === foco);
  if (f) f.focus();
}
(function conectarTarjetas() {
  const c = $("#mas-cuerpo"), rehacer = (foco) => { commit(); render(); mostrarTarjetas(foco); };
  const poner = (t) => {
    const [id, k, i] = t.dataset.c.split("|"), n = getNode(id);
    if (!n || !n.crc) return;
    if (k === "prop") n.crc.prop = t.value; else { n.crc.filas[i][k] = t.value; crcFila = { id, i: +i }; }
  };
  c.addEventListener("input", ev => { if (ev.target.dataset.c) { poner(ev.target); if (ev.target.tagName === "TEXTAREA") altoJusto(ev.target); } });
  c.addEventListener("focusin", ev => { const [id, k, i] = (ev.target.dataset.c || "").split("|"); if (k === "r" || k === "c") crcFila = { id, i: +i }; });
  c.addEventListener("change", ev => {
    if (ev.target.id === "crc-nueva") { const n = getNode(ev.target.value); if (n) { n.crc = crcVacia(); rehacer(n.id + "|prop"); } }
    else if (ev.target.dataset.c) { poner(ev.target); commit(); }
  });
  c.addEventListener("keydown", ev => {
    if (ev.key !== "Enter" || !ev.target.dataset.c || ev.isComposing) return;
    const [id, k, i] = ev.target.dataset.c.split("|"), n = getNode(id);
    ev.preventDefault(); poner(ev.target);
    if (k === "prop") return rehacer(id + "|r|0");
    if (+i === n.crc.filas.length - 1) n.crc.filas.push({ r: "", c: "" });
    rehacer(`${id}|r|${+i + 1}`);
  });
  c.addEventListener("click", ev => {
    const b = ev.target.closest("[data-crc-al]"); if (!b) return;
    const [k, id, x] = b.dataset.crcAl.split("|"), n = getNode(id), f = n.crc.filas;
    if (k === "fuera") { if (filasCRC(n).length && !confirm(`¿Sacar la tarjeta de «${n.label.trim()}»? La clase queda.`)) return; n.crc = null; return rehacer(); }
    if (k === "mas") f.push({ r: "", c: "" });
    if (k === "menos") { f.splice(+x, 1); if (!f.length) f.push({ r: "", c: "" }); }
    if (k === "col") { const o = f[crcFila && crcFila.id === id ? crcFila.i : f.length - 1] || f[f.length - 1]; o.c = colaboradores(o).concat(x).join(", "); }
    rehacer(k === "mas" ? `${id}|r|${f.length - 1}` : "");
  });
})();
