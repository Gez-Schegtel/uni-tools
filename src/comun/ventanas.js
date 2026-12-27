/* ======================= ventanas =======================
   Toda ventana es un .overlay que se ve con la clase «show», la ponga quien la ponga. Acá está lo que
   vale para todas: al abrirse recibe el foco y lo de atrás queda apagado (Tab no sale a lo que está
   tapado), Esc la cierra también mientras se escribe adentro y, al cerrarla con el teclado, el foco
   vuelve a donde estaba. */
(function ventanas() {
  const todas = [...document.querySelectorAll(".overlay")], enUna = (e) => !!(e && e.closest && e.closest(".overlay"));
  const abiertas = () => todas.filter(o => o.classList.contains("show"));
  let fuera = null, volver = null, apagados = [], conTeclado = false;
  document.addEventListener("focusin", ev => { if (!enUna(ev.target)) fuera = ev.target; });
  document.addEventListener("focusout", ev => { if (!ev.relatedTarget && !enUna(ev.target)) fuera = null; });
  window.addEventListener("pointerdown", () => { conTeclado = false; }, true);
  window.addEventListener("keydown", ev => {
    conTeclado = true;
    if (ev.key !== "Escape" || ev.isComposing || !abiertas().length) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    if (enUna(document.activeElement)) document.activeElement.blur();      // confirma lo que se estaba escribiendo
    abiertas().forEach(o => o.classList.remove("show"));
  }, true);
  /* Los avisos quedan afuera: un lector de pantalla tiene que poder leerlos con la ventana abierta */
  function apagar(padre) {
    for (const h of padre.children) {
      if (h.matches(".overlay,#toast,#papel,script,style") || h.inert) continue;
      if (h.querySelector("#toast")) apagar(h); else { h.inert = true; apagados.push(h); }
    }
  }
  function alAbrir(o) {
    volver = fuera;
    if (!o.contains(document.activeElement)) o.querySelector(".modal").focus({ preventScroll: true });
    apagar(document.body);
  }
  function alCerrar() {
    apagados.forEach(h => { h.inert = false; }); apagados = [];
    if (enUna(document.activeElement)) document.activeElement.blur();      // en Firefox seguiría en un campo que ya no se ve
    // el panel se rehace al dibujar: el botón de antes puede ser otro con el mismo id
    const a = volver && (volver.isConnected ? volver : volver.id && document.getElementById(volver.id));
    volver = fuera = null;
    if (a && conTeclado && document.activeElement === document.body) a.focus({ preventScroll: true });
  }
  let habia = false;
  const mirar = new MutationObserver(() => {
    const a = abiertas(), hay = a.length > 0;
    if (hay && !habia) alAbrir(a[a.length - 1]);
    else if (hay && !enUna(document.activeElement)) a[a.length - 1].querySelector(".modal").focus({ preventScroll: true });   // una dio paso a otra
    else if (!hay && habia) alCerrar();
    habia = hay;
  });
  for (const o of todas) {
    const m = o.querySelector(".modal"), h = m.querySelector("h2");
    if (!h.id) h.id = o.id + "-titulo";
    m.tabIndex = -1; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-labelledby", h.id);
    mirar.observe(o, { attributes: true, attributeFilter: ["class"] });
  }
})();
