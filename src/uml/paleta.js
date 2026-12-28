/* ======================= herramientas: qué se está por poner o unir =======================
   herr es null (elegir y mover), { nuevo: tipo }, { rel: clave del menú de relaciones }
   o { multi: true }: cada toque suma o saca de la selección, para el dedo, que no tiene Shift. */
let herr = null, origen = null;                    // origen: el primer clic de una relación hecha con dos clics
function setHerr(h) {
  if (h && herr && h.nuevo === herr.nuevo && h.rel === herr.rel) h = null;       // la misma otra vez: se suelta
  const antes = eligiendoVarios();
  herr = h; origen = null;
  document.querySelectorAll("[data-multi]").forEach(b => { b.classList.toggle(b.closest("#palette") ? "on" : "act", eligiendoVarios()); b.setAttribute("aria-pressed", eligiendoVarios()); });
  if (antes !== eligiendoVarios()) render("superpuesto");
  document.querySelectorAll("[data-add]").forEach(b => b.classList.toggle(b.closest("#palette") ? "on" : "act", !!h && b.dataset.add === h.nuevo));
  document.querySelectorAll("[data-rel]").forEach(b => b.classList.toggle(b.closest("#palette") ? "on" : "act", !!h && b.dataset.rel === h.rel));
  svg.classList.toggle("poniendo", !!h && !h.multi);
  pintarPista();
}
const eligiendoVarios = () => !!(herr && herr.multi);
const itemRel = (clave) => UML.menu.find(m => m.clave === clave);
function pintarPista(t) {
  $("#st-hint").textContent = t || (!herr ? "" : herr.multi ? "Cada toque suma o saca de la selección · arrastrá en el fondo para encerrar varios" : herr.nuevo
    ? (UML.tipos[herr.nuevo].recuadro ? "Arrastrá en diagonal para dibujarlo · Esc cancela" : "Hacé clic en la hoja para ponerlo · Esc cancela")
    : itemRel(herr.rel).pista + " · Esc termina");
}
(function armarPaleta() {
  const p = $("#palette"), pie = $("#atajos");
  const boton = (dato, valor, icono, nombre, tecla) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "ptool"; b.dataset[dato] = valor; b.title = nombre + (tecla ? ` (${tecla})` : "");
    b.innerHTML = `<svg viewBox="0 0 34 22">${icono}</svg><span>${nombre}</span><kbd>${tecla}</kbd>`;
    b.onclick = () => setHerr(dato === "multi" ? { multi: true } : dato === "add" ? { nuevo: valor } : { rel: valor });
    return b;
  };
  const titulo = (t) => { const d = document.createElement("div"); d.className = "ptitle"; d.textContent = t; p.appendChild(d); };
  p.appendChild(boton("multi", "si", '<rect class="d" x="5" y="3" width="24" height="16" rx="2"/><path d="M12 11l4 4 7-8"/>', "Elegir varios", "X"));
  let grupo = "";
  for (const [k, T] of Object.entries(UML.tipos)) {
    if ((T.grupo || "ELEMENTOS") !== grupo) titulo(grupo = T.grupo || "ELEMENTOS");
    p.appendChild(boton("add", k, T.icono, T.nombre, T.tecla));
    const c = document.createElement("button");
    c.type = "button"; c.dataset.add = k; c.title = `${T.nombre} (tecla ${T.tecla})`; c.innerHTML = `<kbd>${T.tecla}</kbd> ${T.corto || T.nombre}`;
    c.onclick = () => setHerr({ nuevo: k });
    pie.appendChild(c);
  }
  const m = document.createElement("button");
  m.type = "button"; m.dataset.multi = "si"; m.title = "Elegir varios (tecla X)"; m.innerHTML = "<kbd>X</kbd> Varios"; m.onclick = () => setHerr({ multi: true });
  pie.appendChild(m);
  titulo(UML.tituloMenu || "RELACIONES");
  for (const m of UML.menu) p.appendChild(boton("rel", m.clave, m.icono, m.nombre, m.tecla));
})();
