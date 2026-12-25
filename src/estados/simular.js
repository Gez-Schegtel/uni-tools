/* ======================= hacer andar la máquina =======================
   Mientras se simula el diagrama no se edita: el panel muestra dónde está, qué puede pasar y qué se
   fue haciendo, y en la hoja se marca el estado y las transiciones que se pueden tomar. La lógica es
   la de maquina.js; acá no se guarda nada en el documento. */
let sim = null;                                    // { M, firma, pasos: [{ est, hecho, por }], ops }
const simulando = () => !!sim;
const firmaSim = () => JSON.stringify([S.nodes, S.edges].map(l => l.map(guardable)));
const nombreDe = (id) => { const n = sim.M.nodos.get(id); return esEstado(n) ? n.label.trim() || "sin nombre" : n.type === "final" ? "final" : NOMBRE_VERTICE[n.type]; };

function simular() {
  if (sim) return terminarSimulacion();
  if (herr) setHerr(null);
  if (!empezarSimulacion()) return;
  if ($("#inspector").classList.contains("collapsed")) $("#b-toggle-panel").click();
  render();
}
function empezarSimulacion() {
  const M = armarMaquina(S.nodes, S.edges, contenedorDe), r = arrancarMaquina(M);
  if (r.error) { sim = null; pintarBotonSim(); toast(r.error); return false; }
  sim = { M, firma: firmaSim(), pasos: [{ est: r.est, hecho: r.hecho, por: "Arranca" }], ops: [] };
  sim.ops = opcionesDe(M, r.est);
  S.sel = []; S.selEdges = []; pintarBotonSim();
  return true;
}
function terminarSimulacion() { sim = null; pintarBotonSim(); render(); }
function pintarBotonSim() { const b = $("#b-simular"); document.body.classList.toggle("simulando", !!sim); b.classList.toggle("on", !!sim); b.classList.toggle("ghost", !sim); b.textContent = sim ? "Dejar de simular" : "Simular"; }
const textoOpcion = (o) => [o.evento || (o.alTerminar ? "al terminar" : ""), o.guarda && `[${o.guarda}]`].filter(Boolean).join(" ") || "seguir";
function tomar(i) {
  const o = sim.ops[i], hoy = sim.pasos[sim.pasos.length - 1];
  if (!o) return;
  const r = seguir(sim.M, hoy.est, o.t);
  if (r.error) return toast(r.error);
  sim.pasos.push({ est: r.est, hecho: r.hecho, por: textoOpcion(o) });
  sim.ops = opcionesDe(sim.M, r.est);
  render();
}
function volverAtras() { if (sim.pasos.length > 1) { sim.pasos.pop(); sim.ops = opcionesDe(sim.M, sim.pasos[sim.pasos.length - 1].est); render(); } }

const QUE_HIZO = { entry: "entry", exit: "exit", do: "empieza do", corta: "corta do", termina: "termina do", efecto: "acción" };
function panelSimulacion() {
  const { M, pasos, ops } = sim, est = pasos[pasos.length - 1].est, n = M.nodos.get(est.donde);
  const camino = [est.donde].concat(cadenaDe(M, est.donde)).filter(Boolean).reverse().map(nombreDe);
  const hay = new Set(ops.flatMap(o => o.evento ? [claveDeEvento(o.evento)] : [])), sordos = [...eventosDe(M)].filter(([k]) => !hay.has(k)).map(([, t]) => t);
  const boton = (o, i) => { const d = destinosDe(M, o.t); return `<button type="button" class="sop" data-sim="${i}">${i < 9 ? `<kbd>${i + 1}</kbd>` : ""}<b>${esc(textoOpcion(o))}</b><span>${o.t.interna ? "sin salir del estado" : "→ " + esc([...new Set(d.map(x => nombreDe(x.a)))].join(" o "))}</span></button>`; };
  let h = `<div class="sec"><h3>${est.fin ? "Terminó" : n.type === "decision" ? "En una decisión" : "Está en"}</h3><p class="sdonde">${camino.map(esc).join(" › ")}</p></div>`;
  h += `<div class="sec"><h3>${est.fin ? "Qué puede pasar" : n.type === "decision" ? "¿Qué se cumple?" : "¿Qué pasa ahora?"}</h3>${ops.map(boton).join("") || `<div class="hint">${est.fin ? "Llegó al estado final: ya no atiende eventos." : n.type === "decision" ? "No tiene por dónde seguir: a la decisión le faltan transiciones." : "Nada: de acá no se sale."}</div>`}
    ${!est.fin && n.type !== "decision" && sordos.length ? `<div class="hint">Si acá ocurre ${esc(sordos.join(", "))}, no pasa nada: el evento se descarta (14.2.3.9.1).</div>` : ""}</div>`;
  h += `<div class="sec"><div class="iconbar"><button type="button" class="btn" id="sim-atras"${pasos.length > 1 ? "" : " disabled"}>Volver un paso</button><button type="button" class="btn" id="sim-otra">Empezar de nuevo</button><button type="button" class="btn" id="sim-fin">Terminar</button></div></div>`;
  h += `<div class="sec"><h3>Lo que fue pasando</h3><ol class="spasos">${pasos.map((p, i) => `<li${i === pasos.length - 1 ? ' class="hoy"' : ""}><b>${esc(p.por)}</b>${p.hecho.filter(x => x.que !== "entra").map(x => `<div><span>${QUE_HIZO[x.que]}</span> ${esc(x.t)}</div>`).join("")}<div class="slugar">${esc(lugarDe(p.est))}</div></li>`).join("")}</ol></div>`;
  return h;
}
const lugarDe = (est) => [est.donde].concat(cadenaDe(sim.M, est.donde)).filter(Boolean).reverse().map(nombreDe).join(" › ");
UML.panelPropio = () => {
  if (!sim) return false;
  $("#insp").innerHTML = panelSimulacion();
  document.querySelectorAll("[data-sim]").forEach(b => b.onclick = () => tomar(+b.dataset.sim));
  $("#sim-atras").onclick = volverAtras; $("#sim-fin").onclick = terminarSimulacion;
  $("#sim-otra").onclick = () => { empezarSimulacion(); render(); };
  const hoy = document.querySelector(".spasos .hoy"); if (hoy && sim.pasos.length > 1) hoy.scrollIntoView({ block: "nearest" });
  return true;
};
UML.superpuesto = () => {
  if (!sim) return;
  if (sim.firma !== firmaSim()) {                   // deshacer, abrir otro archivo…
    const seguia = empezarSimulacion();
    toast(seguia ? "Cambió el diagrama: la simulación vuelve a empezar" : "Cambió el diagrama y no se puede simular: falta el inicial");
  }
  if (!sim) return;
  const est = sim.pasos[sim.pasos.length - 1].est;
  for (const e of new Set(sim.ops.map(o => o.t.flecha).filter(Boolean))) {
    const x = getEdge(e), g = el("g", { class: "sim-op", "data-sim-e": e }, gOv), d = UML.camino(x), p = x.pts;
    el("path", { class: "u-hit", d }, g); el("path", { class: "sim-linea", d }, g);
    const g2 = el("g", { class: "sim-punta" }, g); dibujarPunta(g2, "abierta", p[p.length - 1], p[p.length - 2]);
  }
  [est.donde].concat(cadenaDe(sim.M, est.donde)).filter(Boolean).forEach((id, i) => {
    const n = getNode(id), R = rectOf(n), m = i ? 2 : 4;
    el("rect", { class: "sim-aca" + (i ? " afuera" : ""), x: R.l - m, y: R.t - m, width: R.w + m * 2, height: R.h + m * 2, rx: RADIO[n.type] ? R.w / 2 + m : 14 }, gOv);
  });
};
/* Un clic en una transición marcada la toma; en lo demás, se mueve la hoja */
UML.alApretar = (w, t, ev) => {
  if (!sim) return false;
  const g = cerca(t, "[data-sim-e]");
  if (!g) { empezarPan(ev); return true; }
  const is = sim.ops.map((o, i) => o.t.flecha === g.getAttribute("data-sim-e") ? i : -1).filter(i => i >= 0);
  if (is.length === 1) tomar(is[0]); else toast("Por ahí se puede ir de varias maneras: elegí cuál en el panel");
  return true;
};
UML.tecla = (k) => {
  if (!sim) return false;
  if (/^[1-9]$/.test(k)) tomar(+k - 1);
  return k !== "f" && k !== "?";
};
UML.alEscape = () => { if (!sim) return false; terminarSimulacion(); return true; };
