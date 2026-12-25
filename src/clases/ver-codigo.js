/* ======================= la ventana del código =======================
   Cada renglón que sale de una relación dice de cuál y por qué; un clic lleva a ella. La
   equivalencia está en codigo.js. */
let estiloCodigo = "pseudo";
function verCodigo() {
  if (!S.nodes.some(esClasificador)) return toast("Agregá primero una clase");
  // se leen de izquierda a derecha y de arriba abajo, como en el diagrama
  const enOrden = S.nodes.slice().sort((a, b) => Math.round((a.y - a.h / 2) / 120) - Math.round((b.y - b.h / 2) / 120) || a.x - b.x);
  const r = codigoDeClases(enOrden, S.edges, estiloCodigo);
  const h = `<div class="fuente"><label class="cual">Escrito como <select id="codigo-estilo"><option value="pseudo">pseudocódigo</option><option value="java"${estiloCodigo === "java" ? " selected" : ""}>Java</option></select></label></div>
    ${r.avisos.length ? `<h3>Para decidir</h3><ul class="cavisos">${r.avisos.map((a, i) => `<li><button type="button" data-codigo-ir="${esc(a.de)}">${esc(a.t)}</button></li>`).join("")}</ul>` : ""}
    <div class="codigo">${r.clases.map(c => c.renglones.map(x => `<div class="cr${x.de ? " rel" : ""}"${x.de ? ` data-codigo-ir="${esc(x.de)}" title="Ver la relación"` : ""}><code>${esc(x.t) || " "}</code>${x.porque ? `<span>${esc(x.porque)}</span>` : ""}</div>`).join("")).join('<div class="cr"><code> </code></div>')}</div>`;
  abrirVentana({ titulo: "Código de las clases", ancha: true, cuerpo: h, sub: "El esqueleto que sale del diagrama. UML no dice cómo se pasa a un lenguaje: lo que guarda cada clase sale de la navegabilidad y de la multiplicidad de cada relación, y al costado está el porqué.",
    pie: [{ texto: "Copiar", principal: true, al: () => { navigator.clipboard ? navigator.clipboard.writeText(textoDelCodigo(r, estiloCodigo)).then(() => toast("Código copiado"), () => toast("El navegador no dejó copiar")) : toast("El navegador no dejó copiar"); return true; } }] });
  $("#codigo-estilo").onchange = (ev) => { estiloCodigo = ev.target.value; verCodigo(); };
  document.querySelectorAll("[data-codigo-ir]").forEach(b => b.onclick = () => { const id = b.dataset.codigoIr; cerrarVentana(); irA(id); });
}
