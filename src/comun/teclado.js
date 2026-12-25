/* ======================= teclado =======================
   Lo común a las tres herramientas. Lo propio (insertar, cambiar de modo, análisis)
   lo atiende teclaPropia(k, ev) de cada una, que devuelve true si la usó, y Esc lo
   resuelve alEscape(). */
/* La barra espaciadora mueve la hoja, salvo que se haya llegado a un botón con Tab: ahí lo aprieta.
   Con el mouse el foco queda en el último botón, y la barra tiene que seguir moviendo la hoja. */
let conTab = false;
window.addEventListener("pointerdown", () => { conTab = false; }, true);
window.addEventListener("blur", () => { spaceDown = false; });
/* Guardar y abrir valen también mientras se escribe: en captura, porque los campos del panel y el
   editor de la hoja no dejan pasar sus teclas. Soltar el foco confirma lo que se estaba escribiendo. */
window.addEventListener("keydown", ev => {
  if (ev.key === "Tab") conTab = true;
  if (!(ev.ctrlKey || ev.metaKey) || ev.altKey || ev.shiftKey || !/^[so]$/i.test(ev.key)) return;
  ev.preventDefault(); ev.stopPropagation();
  const a = document.activeElement, campo = /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.id, donde = campo && a.selectionStart;
  a.blur(); commitPendiente();
  if (/s/i.test(ev.key)) $("#b-save").click(); else if (!document.querySelector(".overlay.show")) return $("#b-open").click();
  const otra = campo && document.getElementById(campo);
  if (otra) { otra.focus(); if (donde != null) otra.setSelectionRange(donde, donde); }
}, true);
window.addEventListener("keydown", ev => {
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) return;
  const k = ev.key.toLowerCase();
  // Con una ventana abierta (ayuda, tabla de verdad, análisis, abrir) los atajos no tocan el
  // diagrama de atrás: Ctrl+C copia el texto de la ventana, Supr no borra lo seleccionado, etc.
  // Sólo Esc hace algo: cerrarla.
  if (document.querySelector(".overlay.show")) {
    if (k === "escape") document.querySelectorAll(".overlay.show").forEach(o => o.classList.remove("show"));
    return;
  }
  if (ev.code === "Space" && conTab && ev.target.closest("button,a,summary,[role=switch]")) return;
  if (ev.code === "Space") { spaceDown = true; ev.preventDefault(); return; }
  if (ev.ctrlKey || ev.metaKey) {
    if (k === "z") { ev.preventDefault(); ev.shiftKey ? redo() : undo(); }
    else if (k === "y") { ev.preventDefault(); redo(); }
    else if (k === "c") { ev.preventDefault(); copiarSel(); }
    else if (k === "x") { ev.preventDefault(); cortarSel(); }
    else if (k === "v") { ev.preventDefault(); pegarSel(); }
    else if (k === "d") { ev.preventDefault(); duplicar(); }
    else if (k === "a") { ev.preventDefault(); S.sel = S[HERRAMIENTA.nodos].map(n => n.id); render(); }
    return;
  }
  if (k === "delete" || k === "backspace") { ev.preventDefault(); borrar(); commit(); render(); return; }
  if (k === "escape") return alEscape();
  if (teclaPropia(k, ev)) return;
  if (k === "f") return fit();
  if (k === "?") return $("#ov-help").classList.add("show");
  if (ev.key.startsWith("Arrow") && S.sel.length) {        // un paso de grilla; con Shift, 1 px
    ev.preventDefault();
    const d = ev.shiftKey ? 1 : S.grid;
    const dx = ev.key === "ArrowLeft" ? -d : ev.key === "ArrowRight" ? d : 0;
    const dy = ev.key === "ArrowUp" ? -d : ev.key === "ArrowDown" ? d : 0;
    const ids = juntosCon(S.sel);
    if (HERRAMIENTA.alCorrer && HERRAMIENTA.alCorrer(ids, dx, dy) === false) return;
    if (HERRAMIENTA.direcciones) correrManuales(manualesEntre(new Set(ids)), dx, dy);
    ids.map(buscarNodo).forEach(n => { if (n) { n.x += dx; n.y += dy; } });
    render(); commitPronto();
  }
});
window.addEventListener("keyup", ev => { if (ev.code === "Space") spaceDown = false; });
