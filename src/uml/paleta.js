/* ======================= herramientas: qué se está por poner o unir =======================
   herr es null (elegir y mover), { nuevo: tipo } o { rel: clave del menú de relaciones }. */
let herr = null, origen = null;                    // origen: el primer clic de una relación hecha con dos clics
function setHerr(h) {
  if (h && herr && h.nuevo === herr.nuevo && h.rel === herr.rel) h = null;       // la misma otra vez: se suelta
  herr = h; origen = null;
  document.querySelectorAll("[data-add]").forEach(b => b.classList.toggle(b.closest("#palette") ? "on" : "act", !!h && b.dataset.add === h.nuevo));
  document.querySelectorAll("[data-rel]").forEach(b => b.classList.toggle(b.closest("#palette") ? "on" : "act", !!h && b.dataset.rel === h.rel));
  svg.classList.toggle("poniendo", !!h);
  pintarPista();
}
const itemRel = (clave) => UML.menu.find(m => m.clave === clave);
function pintarPista(t) {
  $("#st-hint").textContent = t || (!herr ? "" : herr.nuevo
    ? (UML.tipos[herr.nuevo].recuadro ? "Arrastrá en diagonal para dibujarlo · Esc cancela" : "Hacé clic en la hoja para ponerlo · Esc cancela")
    : itemRel(herr.rel).pista + " · Esc termina");
}
(function armarPaleta() {
  const p = $("#palette"), pie = $("#atajos");
  const boton = (dato, valor, icono, nombre, tecla) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "ptool"; b.dataset[dato] = valor; b.title = nombre + (tecla ? ` (${tecla})` : "");
    b.innerHTML = `<svg viewBox="0 0 34 22">${icono}</svg><span>${nombre}</span><kbd>${tecla}</kbd>`;
    b.onclick = () => setHerr(dato === "add" ? { nuevo: valor } : { rel: valor });
    return b;
  };
  const titulo = (t) => { const d = document.createElement("div"); d.className = "ptitle"; d.textContent = t; p.appendChild(d); };
  let grupo = "";
  for (const [k, T] of Object.entries(UML.tipos)) {
    if ((T.grupo || "ELEMENTOS") !== grupo) titulo(grupo = T.grupo || "ELEMENTOS");
    p.appendChild(boton("add", k, T.icono, T.nombre, T.tecla));
    const c = document.createElement("button");
    c.type = "button"; c.dataset.add = k; c.title = `${T.nombre} (tecla ${T.tecla})`; c.innerHTML = `<kbd>${T.tecla}</kbd> ${T.corto || T.nombre}`;
    c.onclick = () => setHerr({ nuevo: k });
    pie.appendChild(c);
  }
  titulo(UML.tituloMenu || "RELACIONES");
  for (const m of UML.menu) p.appendChild(boton("rel", m.clave, m.icono, m.nombre, m.tecla));
})();
