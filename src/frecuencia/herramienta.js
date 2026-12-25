/* ======================= el formulario, los resultados y los ejercicios ======================= */
const CLAVE_AUTO = "uni-tools-autoguardado-frecuencia";
const CAMPOS = ["modo", "K", "num", "den", "ceros", "polos", "mf-obj"];

/* ---------- funciones de transferencia en HTML ---------- */
function polinomioHTML(p) {
  const n = p.length - 1;
  let s = "";
  p.forEach((c, i) => {
    if (c === 0) return;
    const k = n - i, a = Math.abs(c);
    const pot = k === 0 ? "" : k === 1 ? "s" : `s<sup>${k}</sup>`;
    s += (s ? (c < 0 ? " − " : " + ") : c < 0 ? "−" : "") + (a === 1 && k > 0 ? "" : fmt(a)) + pot;
  });
  return s || "0";
}
const tfHTML = (tf, conK) => `G(s) = ${conK ? "K · " : tf.K === 1 ? "" : fmt(tf.K) + " · "}` +
  `<span class="frac"><span>${polinomioHTML(tf.num)}</span><span>${polinomioHTML(tf.den)}</span></span>`;

/* ---------- lo escrito ---------- */
function leerPolos() {
  const lista = (id) => separarComplejos($(id).value).map(leerComplejo);
  return $("#modo").value === "cp"
    ? { num: polinomioDeRaices(lista("#ceros")), den: polinomioDeRaices(lista("#polos")) }
    : { num: leerPolinomio($("#num").value, "N(s)"), den: leerPolinomio($("#den").value, "D(s)") };
}
function leerTF() {
  const K = $("#K").value.trim() === "" ? 1 : leerNumero($("#K").value);
  if (K === 0) throw new Error("Con K = 0 no hay nada que analizar");
  return { K, ...leerPolos() };
}
function cambiarModo() {
  const cp = $("#modo").value === "cp";
  $("#entrada-poli").hidden = cp; $("#entrada-cp").hidden = !cp;
}
function pasarAlFormulario(e) {
  const coma = (v) => String(v).replace(".", ",");
  $("#modo").value = e.ceros ? "cp" : "poli";
  if (e.ceros) { $("#ceros").value = e.ceros.join("; "); $("#polos").value = e.polos.join("; "); }
  else { $("#num").value = e.num.map(coma).join(" "); $("#den").value = e.den.map(coma).join(" "); }
  $("#K").value = coma(e.K ?? 1);
  if (e.mfObj != null) $("#mf-obj").value = coma(e.mfObj);
  cambiarModo();
}

/* ---------- resultados ---------- */
function htmlMargenes(tf, M, E) {
  const lista = (xs) => xs.length ? xs.join("<br>") : `<span class="nota">no hay</span>`;
  const signo = (v) => `<span class="nota">(${v > 0 ? "positivo" : v < 0 ? "negativo" : "cero"})</span>`;
  const mal = E.clase === "estable" ? M.mfCrit < 0 || M.mgCrit < 0 : E.clase === "inestable" && M.mfCrit > 0 && M.mgCrit > 0;
  return `<div class="desborde"><table class="tab">
      <tr><th>Cruces de ganancia ω<sub>cg</sub></th><td>${lista(M.cg.map(p => `${fmt(p.w)} rad/s → MF = ${fmt(p.mf)}°`))}</td></tr>
      <tr><th>Cruces de fase ω<sub>cf</sub></th><td>${lista(M.cf.map(p => `${fmt(p.w)} rad/s → MG = ${fmt(p.mg)} dB`))}</td></tr>
      <tr><th>Margen de fase MF${M.cg.length > 1 ? " (el menor)" : ""}</th><td>${M.mfCrit === Infinity ? "no está definido: no hay cruce de ganancia" : `<b>${fmt(M.mfCrit)}°</b> ${signo(M.mfCrit)}`}</td></tr>
      <tr><th>Margen de ganancia MG${M.cf.length > 1 ? " (el menor)" : ""}</th><td>${M.mgCrit === Infinity ? "<b>∞</b>"
        : `<b>${fmt(M.mgCrit)} dB</b> ${signo(M.mgCrit)} <span class="nota">≈ ${fmt(Math.pow(10, M.mgCrit / 20))} veces la ganancia</span>`}</td></tr>
    </table></div>
    <p><b>Lazo cerrado (H = 1):</b> <span class="${E.clase === "estable" ? "ok" : "mal"}">${E.clase === "límite" ? "en el límite de la estabilidad" : E.clase}</span>.
      ${E.derecha ? `Polos con parte real positiva: ${E.derecha}.` : ""}</p>
    <p class="nota">Polos de lazo cerrado: ${E.polos.length ? E.polos.map(fmtComplejo).join(" ; ") : "ninguno"}</p>` +
    (mal ? `<p class="mal">Los márgenes solos dirían otra cosa. Con varios cruces, o con polos de G en el origen o en el semiplano
      derecho, ese criterio no alcanza: mandan los polos de lazo cerrado (y el diagrama polar, por Nyquist).</p>` : "");
}
/* Corre fn y muestra lo que falle en la caja de error: el mensaje puede traer lo que se escribió,
   así que va como texto y no como HTML */
function conErrores(caja, fn) {
  try { caja.hidden = true; fn(); return true; }
  catch (e) { caja.textContent = e.message; caja.hidden = false; return false; }
}
function calcular() {
  const ok = conErrores($("#err"), () => {
    const tf = leerTF();
    estado.tf = tf; estado.curvas = curvas(tf); estado.mar = margenes(tf);
    estado.cursor = estado.cursorP = null;
    $("#tf-texto").innerHTML = tfHTML(tf, false);
    $("#resultados").innerHTML = htmlMargenes(tf, estado.mar, estabilidad(tf));
    $("#resultado-k").textContent = "";              // el K de antes era de otra función
    lectura(); dibujar();
  });
  guardar();
  return ok;
}
function calcularK() {
  const caja = $("#resultado-k");
  try {
    const tf = { K: 1, ...leerPolos() }, mf = leerNumero($("#mf-obj").value), sols = kParaMargen(tf, mf);
    caja.innerHTML = sols.length ? sols.map(s => {
      const M = margenes({ ...tf, K: s.K });
      return `<table class="tab">
        <tr><th>ω<sub>cg</sub></th><td>${fmt(s.w)} rad/s</td></tr>
        <tr><th>K</th><td><b>${fmt(s.K)}</b></td></tr>
        <tr><th>ω<sub>cf</sub></th><td>${M.cf.length ? M.cf.map(p => fmt(p.w) + " rad/s").join(", ") : "no hay"}</td></tr>
        <tr><th>MG</th><td>${M.mgCrit === Infinity ? "∞" : fmt(M.mgCrit) + " dB"}</td></tr>
        <tr><th>Lazo cerrado con ese K</th><td>${estabilidad({ ...tf, K: s.K }).clase}</td></tr></table>`;
    }).join("") : `<p class="mal">Sin solución.</p><p class="nota">Con este G(s) la fase nunca vale −180° + ${fmt(mf)}°
      (ni eso más vueltas enteras), así que ningún K da ese margen.</p>`;
  } catch (e) {
    caja.innerHTML = `<p class="error">${esc(e.message)}</p>`;
  }
  guardar();
}

/* ---------- ejercicios ---------- */
const ETIQUETA = { mf: "Margen de fase MF (°)", mg: "Margen de ganancia MG (dB)", wcg: "ω cruce de ganancia (rad/s)",
  wcf: "ω cruce de fase (rad/s)", K: "Valor de K", estab: "Lazo cerrado" };
const filaPregunta = (p) => `<div class="fila"><label for="ej-${p}">${ETIQUETA[p]}</label>` + (p === "estab"
  ? `<select id="ej-estab"><option value="">elegir</option><option>estable</option><option>límite</option><option>inestable</option></select>`
  : `<input type="text" id="ej-${p}" inputmode="decimal" autocomplete="off" placeholder="número o «no hay»">`) +
  `<span class="nota" id="ej-r-${p}"></span></div>`;
function mostrarEjercicio() {
  const e = ejercicio($("#ej-sel").value) || EJERCICIOS[0], conK = e.mfObj != null;
  $("#ej-cuerpo").innerHTML = `<h2>${e.titulo}</h2><p>${e.enunciado}</p>
    <p class="tf">${tfHTML(tfDeEjercicio(e), conK)}</p>
    ${e.nota ? `<p class="nota">${e.nota}</p>` : ""}
    ${e.pregs.map(filaPregunta).join("")}
    <div class="botones"><button class="btn on" id="ej-ver">Verificar</button>
      <button class="btn" id="ej-sol">Ver la solución</button>
      <button class="btn" id="ej-abrir">Abrir en la herramienta</button></div>
    <div id="ej-res" aria-live="polite"></div>`;
  $("#ej-ver").onclick = () => verificar(e);
  $("#ej-sol").onclick = () => verSolucion(e);
  $("#ej-abrir").onclick = () => { pasarAlFormulario(e); activarTab("herramienta"); calcular(); if (conK) calcularK(); };
  guardar();
}
function verificar(e) {
  const r = valoresEjercicio(e);
  let bien = 0;
  for (const p of e.pregs) {
    const ok = respuestaCorrecta(p, $("#ej-" + p).value, r);
    if (ok) bien++;
    $("#ej-r-" + p).innerHTML = `<span class="${ok ? "ok" : "mal"}">${ok ? "✓" : "✗"}</span> ${esc(mostrarValor(p, r))}`;
  }
  $("#ej-res").innerHTML = `<p><b>${bien} de ${e.pregs.length}</b> correctas.</p>`;
}
function verSolucion(e) {
  const r = valoresEjercicio(e);
  let h = "<h3>Solución</h3>";
  if (e.mfObj != null) h += `<p class="nota">La fase ∠G(jω<sub>cg</sub>) = −180° + ${fmt(e.mfObj)}° da ω<sub>cg</sub>.
    Después, K = 1/|G₀(jω<sub>cg</sub>)|, con G₀ = N(s)/D(s) sin K.</p>` + (r.sinSolucion
      ? `<p class="mal">Sin solución: en ninguna frecuencia la fase vale eso.</p>`
      : `<p>ω<sub>cg</sub> = <b>${fmt(r.v.wcg)}</b> rad/s y K = <b>${fmt(r.v.K)}</b>.</p>`);
  if (!r.sinSolucion) h += htmlMargenes(r.tf, margenes(r.tf), estabilidad(r.tf));
  $("#ej-res").innerHTML = h;
}

/* ---------- secciones, y lo que se recuerda en este navegador ---------- */
function activarTab(t) {
  document.querySelectorAll(".pestanas button").forEach(b => { const on = b.dataset.tab === t;
    b.classList.toggle("activa", on); b.setAttribute("aria-pressed", String(on)); });
  document.querySelectorAll(".panel-tab").forEach(s => s.hidden = s.id !== t);
  $("#b-png").hidden = t !== "herramienta";
  $("main").scrollTop = 0;
  dibujar(); guardar();
}
function activarVista(v) {
  document.querySelectorAll("[data-vista]").forEach(b => b.classList.toggle("on", b.dataset.vista === v));
  $("#vista-bode").hidden = v !== "bode"; $("#vista-polar").hidden = v !== "polar";
  lectura(); dibujar(); guardar();
}
const docDatos = () => ({ version: 1, herramienta: "frecuencia", ...Object.fromEntries(CAMPOS.map(c => [c, $("#" + c).value])),
  vista: vistaPolar() ? "polar" : "bode", espejo: $("#espejo").checked, ejercicio: $("#ej-sel").value,
  seccion: [...document.querySelectorAll(".panel-tab")].find(s => !s.hidden).id });
let recordar = false, ultimoGuardado = null;
function guardar() {
  if (!recordar) return;
  const d = JSON.stringify(docDatos());
  if (d === ultimoGuardado) return;          // entrar y salir no deja nada, ni pisa lo que se hizo en otra pestaña
  try { localStorage.setItem(CLAVE_AUTO, `{"guardado":${Date.now()},"doc":${d}}`); ultimoGuardado = d; } catch (e) {}
}
/* Lo recordado puede venir de otra versión o tocado a mano: sólo se toma lo que tiene sentido */
function recuperar() {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE_AUTO) || "null"), d = g && g.doc;
    if (!d || typeof d !== "object" || d.herramienta !== "frecuencia") return null;
    for (const c of CAMPOS) if (typeof d[c] === "string" && d[c].length < 2000 && (c !== "modo" || ["poli", "cp"].includes(d[c]))) $("#" + c).value = d[c];
    $("#espejo").checked = d.espejo === true;
    if (ejercicio(d.ejercicio)) $("#ej-sel").value = d.ejercicio;
    return { vista: d.vista === "polar" ? "polar" : "bode", seccion: ["herramienta", "aprender", "ejercitar"].includes(d.seccion) ? d.seccion : "herramienta" };
  } catch (e) { return null; }
}
