/* ======================= la portada =======================
   «Inicio» lleva a index.html, que está al lado. Pero cada herramienta se puede mandar suelta por mail
   o llevar en un pendrive, y ahí no hay portada: entonces lleva a la publicada. Un archivo abierto con
   doble clic no puede preguntar si existe otro, pero sí ver si carga la imagen que acompaña a la portada. */
const SITIO = "https://gez-schegtel.github.io/uni-tools/";
let sinPortada = false;
const enlaceInicio = document.getElementById("b-inicio");
if (!/^https?:$/.test(location.protocol)) {
  const i = new Image();
  i.onerror = () => {
    sinPortada = true;
    document.querySelectorAll('a[href="index.html"]').forEach(a => {
      a.href = SITIO; a.title = "Abrir uni-tools en internet: esta copia está suelta, sin la portada al lado";
    });
  };
  i.src = "uni-tools-marca.png";
}
/* La portada puede borrar lo guardado en este navegador. Si después se vuelve con «Atrás», el navegador
   muestra la página como estaba, con el dibujo: si lo que había guardado ya no está, se empieza de nuevo. */
function olvidarLoBorrado(clave) {
  const hay = () => { try { return localStorage.getItem(clave) !== null; } catch (e) { return false; } };
  let habia = false;
  window.addEventListener("pagehide", () => { habia = hay(); });
  window.addEventListener("pageshow", ev => { if (ev.persisted && habia && !hay()) location.reload(); });
}
