/* ======================= la ventana de las acciones propias =======================
   Una sola (#ov-mas) para comparar, escribir la descripción, ver el código… cuerpo es HTML ya
   escapado; pie, los botones: [{ texto, al, principal, titulo }]. Un botón cuyo al() devuelve true
   deja la ventana abierta; «Cerrar» se agrega solo. */
function abrirVentana({ titulo, sub, cuerpo, pie, ancha }) {
  $("#mas-titulo").textContent = titulo;
  $("#mas-sub").textContent = sub || "";
  $("#mas-cuerpo").innerHTML = cuerpo;
  const p = $("#mas-pie"); p.textContent = "";
  for (const b of (pie || []).concat({ texto: "Cerrar", al: () => false })) {
    const x = document.createElement("button");
    x.type = "button"; x.className = "btn" + (b.principal ? " on" : ""); x.textContent = b.texto; if (b.titulo) x.title = b.titulo;
    x.onclick = () => { if (b.al() !== true) cerrarVentana(); };
    p.appendChild(x);
  }
  $("#ov-mas").classList.toggle("ancha", !!ancha);
  $("#ov-mas").classList.add("show");
}
function cerrarVentana() { $("#ov-mas").classList.remove("show"); $("#mas-cuerpo").textContent = ""; }
