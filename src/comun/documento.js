/* ======================= el documento: nombre, abrir, guardar y exportar =======================
   Lo que se guarda en el JSON y viaja adentro del SVG lo arma docDatos() de cada
   herramienta; lo que llega de un archivo lo valida su cargarDoc(). Esto es el resto,
   que es igual en las tres. */

/* Versión del formato del documento: viaja en el JSON y adentro del SVG para que, si
   cambia la forma de guardar, se sepa con qué se está tratando (los archivos viejos
   no la traen). Al subirla, migrar en cargarDoc() según la que venga. */
const VERSION_DOC = 1;

/* Un archivo mal armado (a mano, truncado, de otra versión) no tiene que tumbar la
   herramienta: se descarta lo que no se puede dibujar y se completa lo que falte,
   sin tocar lo que ya está bien. */
const esObj = (o) => !!o && typeof o === "object" && !Array.isArray(o);
const num = (v, def) => (typeof v === "number" && isFinite(v)) ? v : def;

/* Un nombre de archivo que no incomode a ningún sistema operativo */
function limpiarNombre(s) {
  const t = String(s || "").replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ").trim().slice(0, 60);
  return t || NOMBRE_DEF;
}
const nombreArchivo = (ext) => limpiarNombre(S.nombre) + "." + ext;

/* Los SVG exportados llevan el documento adentro, en <metadata>, así que se
   pueden volver a abrir. Los exportados antes de esto no lo tienen. */
function datosDeSVG(txt) {
  const doc = new DOMParser().parseFromString(txt, "image/svg+xml");
  if (doc.querySelector("parsererror")) throw new Error("no es un SVG válido");
  const m = doc.querySelector("metadata#uni-tools-datos");
  if (!m || !m.textContent.trim()) throw new Error("ese SVG no trae los datos adentro");
  return JSON.parse(m.textContent);
}
/* Un documento de otra herramienta: lo dice su campo herramienta o, en los archivos viejos
   que no lo traen, que trae las conexiones con el nombre de otra (edges / wires). */
function docAjeno(d) {
  if (!esObj(d)) return false;
  if (typeof d.herramienta === "string" && d.herramienta !== HERRAMIENTA.clave) return true;
  const K = HERRAMIENTA.conexiones;
  if (K === "edges") return Array.isArray(d.wires) && !Array.isArray(d.edges);
  if (K === "wires") return Array.isArray(d.edges) && !Array.isArray(d.wires);
  return false;
}
function abrirTexto(txt, nombreDelArchivo) {
  const t = String(txt || "").trim();
  if (!t) return toast("No hay nada para abrir");
  let d;
  try {
    // lo que no empieza como JSON ni como SVG ni se intenta leer (Firefox se queja en la consola)
    if (t[0] !== "{" && t[0] !== "<") throw new Error("no es JSON ni SVG");
    d = t[0] === "{" ? JSON.parse(t) : datosDeSVG(t);
  } catch (e) {
    return toast(/metadata|datos/.test(e.message) ? HERRAMIENTA.textos.svgSinDatos : "Ese archivo no se pudo leer");
  }
  if (esObj(d) && Array.isArray(d.diagramas) && !docAjeno(d)) return traerMios(d);        // la copia de todos
  if (!d || docAjeno(d) || !Array.isArray(d[HERRAMIENTA.nodos])) return toast(HERRAMIENTA.textos.noEsDoc);
  // si todo lo que traía se descarta por inválido, no era un documento de esta herramienta:
  // se vuelve al diagrama de antes sin tocar el historial ni el autoguardado
  guardarAhora();
  const previo = snapshot(), traia = cuantosTiene(d);
  cargarDoc(d, nombreDelArchivo && nombreDelArchivo.replace(/\.(json|svg)$/i, ""));
  if (d[HERRAMIENTA.nodos].length > 0 && S[HERRAMIENTA.nodos].length === 0) {
    restore(previo); render();
    return toast(HERRAMIENTA.textos.noEsDoc);
  }
  soltarMio(); commit(); fit();
  $("#ov-io").classList.remove("show");
  toast(avisoDeCarga(d, traia, cuantosTiene(S)));
}
/* Un archivo hecho con una versión más nueva puede traer cosas que ésta no conoce: se descartan
   (no habría cómo dibujarlas), pero se dice, porque al guardarlo desde acá se pierden. */
const cuantosTiene = (d) => [HERRAMIENTA.nodos, HERRAMIENTA.conexiones].map(k => Array.isArray(d[k]) ? d[k].length : 0);
function avisoDeCarga(d, traia, quedaron) {
  const n = traia[0] - quedaron[0], c = traia[1] - quedaron[1], hay = (k, uno, varios) => k > 0 ? [k === 1 ? "1 " + uno : k + " " + varios] : [];
  const faltan = hay(n, "elemento", "elementos").concat(hay(c, "conexión", "conexiones")).join(" y ");
  const nuevo = num(d.version, 0) > VERSION_DOC ? "Este archivo es de una versión más nueva de uni-tools" : "";
  if (!faltan) return nuevo ? nuevo + ": puede faltar algo" : HERRAMIENTA.textos.cargado;
  return (nuevo || HERRAMIENTA.textos.cargado) + ", pero " + (n + c === 1 ? "quedó" : "quedaron") + " afuera " + faltan + " que no se " + (n + c === 1 ? "pudo" : "pudieron") + " dibujar";
}

function download(name, blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
/* Texto (con acentos y símbolos) a base64: btoa sólo acepta bytes, así que va por UTF-8.
   Reemplaza al viejo btoa(unescape(encodeURIComponent(s))): unescape() está obsoleta. */
function aBase64(s) {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
/* El PNG sale de dibujar el SVG en un canvas, al triple de tamaño. Un dibujo enorme va a menos:
   pasado cierto tamaño el navegador devuelve una imagen vacía. */
const escalaPNG = (W, H) => Math.min(3, Math.sqrt(1.2e8 / (W * H)), 30000 / Math.max(W, H));
const FALLO_PNG = "No se pudo generar el PNG: probá con el SVG";
/* Promesa de { blob, escala } */
function armarPNG(s, W, H, fondo) {
  return new Promise((listo, mal) => {
    const img = new Image();
    img.onload = () => {
      const escala = escalaPNG(W, H), c = document.createElement("canvas");
      c.width = Math.round(W * escala); c.height = Math.round(H * escala);
      const ctx = c.getContext("2d");
      if (!ctx) return mal(new Error(FALLO_PNG));
      ctx.fillStyle = fondo; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(blob => blob ? listo({ blob, escala }) : mal(new Error(FALLO_PNG)), "image/png");
    };
    img.onerror = () => mal(new Error(FALLO_PNG));
    img.src = "data:image/svg+xml;base64," + aBase64(new XMLSerializer().serializeToString(s));
  });
}
function descargarPNG(s, W, H, fondo, nombre) {
  return armarPNG(s, W, H, fondo).then(({ blob, escala }) => {
    download(nombre, blob);
    toast(`PNG descargado (${String(Math.round(escala * 10) / 10).replace(".", ",")}×)` + (escala < 3 ? ": el dibujo es muy grande para el triple" : ""));
  }, (e) => toast(e.message));
}

/* ---- armado del SVG exportado ----
   El esqueleto: tamaño, recorte (caja b con margen m) y el documento adentro. */
function svgExportado(b, m, W, H) {
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("width", W); s.setAttribute("height", H);   // el xmlns lo pone el serializador
  s.setAttribute("viewBox", `${b.l - m} ${b.t - m} ${W} ${H}`);
  const t = document.createElementNS(NS, "title"); t.textContent = limpiarNombre(S.nombre); s.appendChild(t);
  // el documento viaja adentro del SVG para poder volver a abrirlo desde acá
  const meta = document.createElementNS(NS, "metadata");
  meta.setAttribute("id", "uni-tools-datos");
  meta.textContent = JSON.stringify(docDatos());
  s.appendChild(meta);
  return s;
}
function fondoExportado(s, b, m, W, H, color) {
  const bg = document.createElementNS(NS, "rect");
  bg.setAttribute("x", b.l - m); bg.setAttribute("y", b.t - m);
  bg.setAttribute("width", W); bg.setAttribute("height", H); bg.setAttribute("fill", color);
  s.appendChild(bg);
}
/* Copias de las capas del dibujo tal como se ven sin nada seleccionado */
function capasSinSeleccion(capas) {
  const sel = S.sel, selC = S[HERRAMIENTA.selConexiones];
  S.sel = []; S[HERRAMIENTA.selConexiones] = []; render();
  const copias = capas.map(c => c.cloneNode(true));
  S.sel = sel; S[HERRAMIENTA.selConexiones] = selC; render();
  return copias;
}

/* ---- botones de Archivo y ventana de abrir ---- */
$("#b-svg").onclick = () => {
  if (!S[HERRAMIENTA.nodos].length) return toast(HERRAMIENTA.textos.vacio);
  download(nombreArchivo("svg"), new Blob([new XMLSerializer().serializeToString(buildExportSVG().svg)], { type: "image/svg+xml" }));
  toast("SVG descargado");
};
$("#b-png").onclick = () => {
  if (!S[HERRAMIENTA.nodos].length) return toast(HERRAMIENTA.textos.vacio);
  const { svg: s, W, H } = buildExportSVG();
  descargarPNG(s, W, H, HERRAMIENTA.fondoPNG(), nombreArchivo("png"));
};
/* Copiar: la misma imagen del PNG, al portapapeles, para pegarla en un informe. Va una promesa y no la
   imagen lista porque el navegador sólo deja escribir en el portapapeles mientras dura el clic. */
if ($("#b-copiar")) $("#b-copiar").onclick = () => {
  if (!S[HERRAMIENTA.nodos].length) return toast(HERRAMIENTA.textos.vacio);
  const { svg: s, W, H } = buildExportSVG(), sinCopiar = () => toast("El navegador no dejó copiar la imagen: descargala con «PNG»");
  if (!navigator.clipboard || typeof ClipboardItem === "undefined") return sinCopiar();
  return navigator.clipboard.write([new ClipboardItem({ "image/png": armarPNG(s, W, H, HERRAMIENTA.fondoPNG()).then(r => r.blob) })])
    .then(() => toast("Imagen copiada: pegala en tu documento"), sinCopiar);
};
/* Imprimir: en el papel (o en el PDF) sale sólo lo dibujado, ajustado a la página. #papel existe
   mientras se imprime; lo demás lo esconde @media print (comun/base.css). */
let papelPropio = "";                               // lo que se imprime en vez del dibujo (imprimirHTML)
function imprimirHTML(html) { papelPropio = html; try { window.print(); } finally { papelPropio = ""; } }
function ponerPapel() {
  sacarPapel();
  if (papelPropio) {
    const d = document.createElement("div"); d.id = "papel"; d.className = "texto"; d.innerHTML = papelPropio;
    const pag = document.createElement("style"); pag.id = "papel-orientacion"; pag.textContent = "@page{size:portrait;margin:15mm}";
    document.body.appendChild(d); document.head.appendChild(pag);
    return;
  }
  if (!S[HERRAMIENTA.nodos].length) return;
  const d = document.createElement("div"), { svg: s, W, H } = buildExportSVG();
  d.id = "papel"; s.setAttribute("preserveAspectRatio", "xMidYMid meet");
  // a tamaño real si entra: un diagrama de tres cajas no se agranda hasta llenar la hoja
  s.style.maxWidth = W + "px"; s.style.maxHeight = H + "px";
  d.appendChild(s); document.body.appendChild(d);
  const pag = document.createElement("style"); pag.id = "papel-orientacion"; pag.textContent = `@page{size:${W > H ? "landscape" : "portrait"};margin:12mm}`;
  document.head.appendChild(pag);
}
const sacarPapel = () => document.querySelectorAll("#papel, #papel-orientacion").forEach(e => e.remove());
window.addEventListener("beforeprint", ponerPapel);
window.addEventListener("afterprint", sacarPapel);
if ($("#b-imprimir")) $("#b-imprimir").onclick = () => S[HERRAMIENTA.nodos].length ? window.print() : toast(HERRAMIENTA.textos.vacio);
$("#b-save").onclick = () => {
  download(nombreArchivo("json"), new Blob([JSON.stringify(docDatos(), null, 1)], { type: "application/json" }));
  toast(HERRAMIENTA.textos.guardado);
};
$("#b-open").onclick = () => {
  $("#io-text").value = ""; $("#io-file").value = "";
  $("#io-file-nom").textContent = "Ningún archivo elegido";
  $("#ov-io").classList.add("show");
};
$("#io-cancel").onclick = () => $("#ov-io").classList.remove("show");
$("#io-file-btn").onclick = () => $("#io-file").click();
$("#io-file").onchange = (ev) => {
  const f = ev.target.files && ev.target.files[0];
  if (!f) return;
  $("#io-file-nom").textContent = f.name;
  const r = new FileReader();
  r.onload = () => abrirTexto(r.result, f.name);
  r.onerror = () => toast("No se pudo leer el archivo");
  r.readAsText(f);
};
$("#io-ok").onclick = () => abrirTexto($("#io-text").value);
// nombre del archivo: se usa para el SVG, el PNG y el JSON
$("#b-nombre").addEventListener("input", () => {
  S.nombre = $("#b-nombre").value;
  document.title = limpiarNombre(S.nombre) + " · " + HERRAMIENTA.titulo;
});
$("#b-nombre").addEventListener("change", () => {
  S.nombre = limpiarNombre($("#b-nombre").value);
  $("#b-nombre").value = S.nombre; commit();
});
$("#b-nombre").addEventListener("keydown", ev => ev.stopPropagation());
