/* ======================= la tabla de estados y eventos =======================
   Una fila por estado y una columna por evento: una casilla vacía es un evento que ahí se descarta,
   y mirarlas una por una es la forma de encontrar lo que falta. No es notación de UML. */
function verTabla() {
  const M = armarMaquina(S.nodes, S.edges, contenedorDe), orden = S.nodes.filter(esEstado);
  if (!orden.length) return toast("Agregá primero un estado");
  // de arriba abajo, con los subestados después de su compuesto
  const clave = (n) => cadenaDe(M, n.id).filter(Boolean).reverse().concat(n.id).map(id => { const x = getNode(id); return [Math.round((x.y - x.h / 2) / 60), x.x]; });
  orden.sort((a, b) => { const p = clave(a), q = clave(b); for (let i = 0; i < Math.min(p.length, q.length); i++) { const d = p[i][0] - q[i][0] || p[i][1] - q[i][1]; if (d) return d; } return p.length - q.length; });
  const r = tablaDeEstados(M, orden.map(n => n.id));
  if (!r.eventos.length) return toast("Todavía no hay transiciones");
  const nom = (id) => { const n = M.nodos.get(id); return esEstado(n) ? n.label.trim() || "sin nombre" : n.type === "final" ? "final" : NOMBRE_VERTICE[n.type]; };
  const linea = (d) => [d.guarda && `[${d.guarda}]`, d.efecto && `/ ${d.efecto}`, d.a ? "→\u00a0" + nom(d.a) : "(sin salir)"].filter(Boolean).join(" ");
  const sangria = (id) => cadenaDe(M, id).length - 1, cols = r.eventos.map(e => e || "al terminar");
  const tabla = (est) => `<table${est ? ' border="1" cellspacing="0" cellpadding="5" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:10pt"' : ' class="testados"'}><thead><tr><th>Estado</th>${cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${
    r.filas.map(f => `<tr><th>${"&nbsp;&nbsp;&nbsp;".repeat(sangria(f.id))}${esc(nom(f.id))}</th>${f.celdas.map(c => `<td>${c.map(d => `<div>${esc(linea(d))}</div>`).join("")}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  const texto = [["Estado", ...cols].join("\t")].concat(r.filas.map(f => ["  ".repeat(sangria(f.id)) + nom(f.id), ...f.celdas.map(c => c.map(linea).join(" | "))].join("\t"))).join("\n");
  const hayAdentro = r.filas.some(f => sangria(f.id));
  abrirVentana({ titulo: "Tabla de estados y eventos", ancha: true, sub: "Una casilla vacía es un evento que en ese estado se descarta (14.2.3.9.1). Conviene mirar cada una y preguntarse si está bien que no pase nada." + (hayAdentro ? " Lo del estado compuesto vale también en sus subestados." : ""),
    cuerpo: `<div class="tcaja">${tabla(false)}</div>`,
    pie: [{ texto: "Copiar", principal: true, titulo: "Para pegarla en un documento", al: () => { copiarRico(tabla(true), texto, "Tabla copiada"); return true; } },
      { texto: "Imprimir", al: () => { imprimirHTML(tabla(true)); return true; } }] });
}
