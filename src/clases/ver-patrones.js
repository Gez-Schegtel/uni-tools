/* ======================= la ventana de los patrones =======================
   Las fichas están en patrones.js. «Insertar» pega la estructura al costado de lo dibujado. */
let patronVisto = PATRONES[0].id;
function verPatrones() {
  const p = PATRONES.find(x => x.id === patronVisto), familias = [...new Set(PATRONES.map(x => x.familia))], dato = (t, v) => `<dt>${t}</dt><dd>${esc(v)}</dd>`;
  abrirVentana({ titulo: "Patrones de diseño", ancha: true, sub: "El catálogo es de Gamma, Helm, Johnson y Vlissides (1994). Un patrón es una solución conocida para un problema que se repite: si no tenés el problema, no hace falta.",
    cuerpo: `<div class="patrones"><div class="plista">${familias.map(f => `<h3>${esc(f)}</h3>` + PATRONES.filter(x => x.familia === f).map(x => `<button type="button" data-patron="${x.id}"${x === p ? ' class="on" aria-current="true"' : ""}>${esc(x.nombre)}</button>`).join("")).join("")}</div>
      <div class="pficha"><h3>${esc(p.nombre)}</h3><dl>${dato("El problema", p.problema)}${dato("La solución", p.solucion)}${dato("Por ejemplo", p.ejemplo)}${dato("Qué se gana", p.gana)}${dato("Qué cuesta", p.cuesta)}
        <dt>Quién hace qué</dt>${Object.entries(p.papeles).map(([k, v]) => `<dd><b>${esc(k)}</b>: ${esc(v)}</dd>`).join("")}</dl></div></div>`,
    pie: [{ texto: "Insertar en el diagrama", principal: true, al: () => { insertarPatron(p); return false; } }] });
  document.querySelectorAll("[data-patron]").forEach(b => b.onclick = () => { patronVisto = b.dataset.patron; verPatrones(); const x = document.querySelector(`[data-patron="${patronVisto}"]`); if (x) x.focus(); });
}
function insertarPatron(p) {
  const d = patronComoDiagrama(p), nodes = d.nodes.map(completarNodo), edges = d.edges.map(completarRelacion), izq = Math.min(...nodes.map(n => n.x)), arr = Math.min(...nodes.map(n => n.y));
  const B = S.nodes.length ? bboxAll() : null, x0 = B ? Math.ceil((B.r + 200) / 20) * 20 : 0, y0 = B ? Math.ceil((B.t + 60) / 20) * 20 : 0;
  nodes.forEach(n => { n.x += x0 - izq; n.y += y0 - arr; });
  insertar({ nodes, edges }, 0);
  commit(); fit(); toast(`${p.nombre}: cambiá los papeles por los nombres de tus clases`);
}
