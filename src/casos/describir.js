/* ======================= escribir la descripción =======================
   La ventana que edita n.desc. El modelo, los números y las reglas están en descripcion.js. Al escribir
   se cambia el modelo sin rehacer la ventana; al agregar, sacar o mover un paso se rehace y el foco va
   a donde corresponde. */
let descTarde = 0, descDe = null, descD = null;                    // el caso que se está describiendo, y su descripción
/* Una descripción vacía no se guarda: abrir la ventana y cerrarla no cambia el documento */
function anotarDescripcion() { descDe.desc = descD; if (!hayDescripcion(descDe)) descDe.desc = null; }
function describir(id) {
  const casos = S.nodes.filter(n => n.type === "caso");
  if (!casos.length) return toast("Agregá primero un caso de uso");
  descDe = getNode(id) || getNode(S.sel.find(x => casos.some(c => c.id === x))) || casos.find(hayDescripcion) || casos[0];
  descD = descDe.desc || descVacia();
  pintarDescripcion();
}
const areaDesc = (clave, v, et, pista) => `<textarea rows="1" data-d="${clave}" aria-label="${esc(et)}"${pista ? ` placeholder="${esc(pista)}"` : ""} spellcheck="true">${esc(v)}</textarea>`;
const botonDesc = (al, texto, titulo) => `<button type="button" class="btn ghost mini" data-al="${al}" title="${esc(titulo)}" aria-label="${esc(titulo)}">${texto}</button>`;
function pintarDescripcion(foco) {
  const n = descDe, d = descD, num = numerarDescripcion(d), casos = S.nodes.filter(x => x.type === "caso"), quienes = actoresDe(n.id, S.nodes, S.edges);
  const pasoOpc = (sel, vacio) => `<option value="">${vacio}</option>` + num.pasos.map((p, i) => `<option value="${esc(d.pasos[i].id)}"${d.pasos[i].id === sel ? " selected" : ""}>${p.num}${p.t.trim() ? ". " + esc(p.t.trim().slice(0, 40)) : ""}</option>`).join("");
  const h = `<div class="desc">
    <label class="dfila"><span>Caso de uso</span><select id="desc-caso">${casos.map(c => `<option value="${esc(c.id)}"${c === n ? " selected" : ""}>${esc(c.label.trim() || "sin nombre")}${hayDescripcion(c) ? " ✓" : ""}</option>`).join("")}</select></label>
    <label class="dfila"><span>Actor</span>${areaDesc("actores", d.actores, "Actor", quienes.length ? quienes.join(", ") + " (según el diagrama)" : "Quién lo inicia y quién participa")}</label>
    <label class="dfila"><span>Precondición</span>${areaDesc("pre", d.pre, "Precondición", "Qué tiene que ser cierto antes de empezar")}</label>
    <label class="dfila"><span>Poscondición</span>${areaDesc("pos", d.pos, "Poscondición", "Qué queda cierto al terminar bien")}</label>
    <h3>Camino estándar</h3>
    <ol class="dpasos">${num.pasos.map((p, i) => `<li><span class="dnum">${p.num}</span>${areaDesc("paso-" + i, p.t, "Paso " + p.num, i ? "" : "El actor…")}<span class="dbot">${botonDesc("sube-" + i, "↑", "Subir el paso " + p.num)}${botonDesc("baja-" + i, "↓", "Bajar el paso " + p.num)}${botonDesc("alt-" + i, "+ alternativo", "Agregar un camino alternativo en el paso " + p.num)}${botonDesc("saca-" + i, "✕", "Borrar el paso " + p.num)}</span></li>`).join("")}</ol>
    <button type="button" class="btn" data-al="nuevo">Agregar un paso</button> <span class="hint">Con Enter agregás el siguiente. Podés pegar varios renglones juntos.</span>
    <h3>Caminos alternativos</h3>
    ${num.alts.length ? num.alts.map(a => { const o = d.alts[a.i]; return `<div class="dalt"><div class="dcab"><b class="dnum">${esc(a.num)}</b>${areaDesc(`cond-${a.i}`, o.cond, "Condición de " + a.num, "Condición: qué pasó distinto")}
        <label class="hint">en el paso <select data-d="en-${a.i}">${pasoOpc(o.paso, "—")}</select></label>${botonDesc("altfuera-" + a.i, "✕", "Borrar el alternativo " + a.num)}</div>
      <ol class="dpasos">${o.pasos.map((t, j) => `<li><span class="dnum">${esc(a.num)}.${j + 1}</span>${areaDesc(`ap-${a.i}-${j}`, t, `Paso ${a.num}.${j + 1}`, j ? "" : "El sistema…")}<span class="dbot">${botonDesc(`apfuera-${a.i}-${j}`, "✕", `Borrar el paso ${a.num}.${j + 1}`)}</span></li>`).join("")}</ol>
      <div class="dfin"><button type="button" class="btn" data-al="apnuevo-${a.i}">Agregar un paso</button><label class="hint">y después <select data-d="fin-${a.i}">${pasoOpc(o.fin, "finaliza el caso de uso").replace(/>(\d+)/g, ">vuelve al paso $1")}</select></label></div></div>`; }).join("")
      : `<p class="hint">Qué pasa cuando algo sale distinto. Se agregan desde un paso, con «+ alternativo».</p>`}
    <div id="desc-obs"></div></div>`;
  const armada = { get label() { return n.label; }, desc: d };
  abrirVentana({ titulo: "Descripción del caso de uso", ancha: true, cuerpo: h, sub: "UML admite describir un caso con texto, precondiciones y poscondiciones (18.1.3.1) y no fija una plantilla: ésta sigue la de Diseño de Sistemas de la UTN Resistencia. Queda guardada con el diagrama.",
    pie: [{ texto: "Copiar", principal: true, titulo: "Copia la tabla, para pegarla en un documento", al: () => { copiarRico(descripcionHTML(armada, quienes), descripcionTexto(armada, quienes), "Descripción copiada: pegala en tu documento"); return true; } },
      { texto: "Imprimir", titulo: "Imprimir o guardar como PDF", al: () => { imprimirHTML(descripcionHTML(armada, quienes)); return true; } }] });
  observacionesDescripcion();
  document.querySelectorAll("#mas-cuerpo textarea").forEach(altoJusto);
  const f = foco && document.querySelector(`#mas-cuerpo [data-d="${foco}"]`);
  if (f) { f.focus(); if (f.setSelectionRange) f.setSelectionRange(f.value.length, f.value.length); }
}
function observacionesDescripcion() {
  const o = revisarDescripcion(descDe, S.nodes, S.edges).map(t => t.replace(/^En la descripción de «.*?», /, "").replace(/^./, c => c.toUpperCase()));
  $("#desc-obs").innerHTML = o.length ? `<h3>Para revisar</h3><ul>${o.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : "";
}
/* Lo que se escribe: la clave dice a qué parte del modelo va */
function ponerEnDescripcion(clave, v) {
  const d = descD, [k, a, b] = clave.split("-");
  if (k === "paso") d.pasos[a].t = v; else if (k === "cond") d.alts[a].cond = v; else if (k === "ap") d.alts[a].pasos[b] = v;
  else if (k === "en") d.alts[a].paso = v; else if (k === "fin") d.alts[a].fin = v; else d[k] = v;
}
/* Los botones: cada uno cambia el modelo y devuelve dónde queda el foco */
function hacerEnDescripcion(accion) {
  const d = descD, [k, x, y] = accion.split("-"), i = +x, j = +y;
  if (k === "nuevo") { d.pasos.push(pasoNuevo(d)); return "paso-" + (d.pasos.length - 1); }
  if (k === "sube" || k === "baja") {
    const o = i + (k === "sube" ? -1 : 1);
    if (o >= 0 && o < d.pasos.length) [d.pasos[i], d.pasos[o]] = [d.pasos[o], d.pasos[i]];
    return "paso-" + Math.max(0, Math.min(d.pasos.length - 1, o));
  }
  if (k === "saca") { sacarPaso(d, i); if (!d.pasos.length) d.pasos.push(pasoNuevo(d)); return "paso-" + Math.max(0, i - 1); }
  if (k === "alt") { d.alts.push({ paso: d.pasos[i].id, cond: "", pasos: [""], fin: "" }); return "cond-" + (d.alts.length - 1); }
  if (k === "altfuera") { d.alts.splice(i, 1); return ""; }
  if (k === "apnuevo") { d.alts[i].pasos.push(""); return `ap-${i}-${d.alts[i].pasos.length - 1}`; }
  if (k === "apfuera") { d.alts[i].pasos.splice(j, 1); return j ? `ap-${i}-${j - 1}` : "cond-" + i; }
  return "";
}
(function conectarDescripcion() {
  const c = $("#mas-cuerpo"), rehacer = (foco) => { anotarDescripcion(); commit(); render(); pintarDescripcion(foco); };
  const clave = (ev) => descDe && ev.target.closest(".desc") && ev.target.getAttribute("data-d");
  c.addEventListener("input", ev => { const k = clave(ev); if (k && ev.target.tagName === "TEXTAREA") { ponerEnDescripcion(k, ev.target.value); anotarDescripcion(); altoJusto(ev.target); } });
  c.addEventListener("change", ev => {
    if (ev.target.id === "desc-caso") { anotarDescripcion(); commit(); render(); return describir(ev.target.value); }
    const k = clave(ev); if (!k) return;
    ponerEnDescripcion(k, ev.target.value);
    if (ev.target.tagName === "SELECT") return rehacer(k);
    anotarDescripcion(); commit(); render();
    clearTimeout(descTarde); descTarde = setTimeout(() => { if ($("#desc-obs")) observacionesDescripcion(); }, 300);      // recién cuando terminó el clic que sacó el foco
  });
  c.addEventListener("click", ev => { const b = descDe && ev.target.closest(".desc [data-al]"); if (b) rehacer(hacerEnDescripcion(b.dataset.al)); });
  c.addEventListener("keydown", ev => {
    const k = clave(ev), m = k && /^(paso|ap)-(\d+)(?:-(\d+))?$/.exec(k), t = ev.target;
    if (!m) return;
    const d = descD, enPasos = m[1] === "paso", i = +(enPasos ? m[2] : m[3]), lista = enPasos ? d.pasos : d.alts[+m[2]].pasos, cual = (j) => enPasos ? "paso-" + j : `ap-${m[2]}-${j}`;
    if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) {
      ev.preventDefault();
      const corte = t.selectionStart, antes = t.value.slice(0, corte).trimEnd(), resto = t.value.slice(t.selectionEnd).trimStart();
      ponerEnDescripcion(k, antes); lista.splice(i + 1, 0, enPasos ? pasoNuevo(d, resto) : resto);
      rehacer(cual(i + 1));
    } else if (ev.key === "Backspace" && !t.value && lista.length > 1) {
      ev.preventDefault();
      if (enPasos) sacarPaso(d, i); else lista.splice(i, 1);
      rehacer(cual(Math.max(0, i - 1)));
    }
  });
  c.addEventListener("paste", ev => {
    const k = clave(ev), m = k && /^(paso|ap)-(\d+)(?:-(\d+))?$/.exec(k), f = m && partirPasos(ev.clipboardData.getData("text"));
    if (!m || f.length < 2) return;                 // un renglón solo se pega como siempre
    ev.preventDefault();
    const d = descD, enPasos = m[1] === "paso", i = +(enPasos ? m[2] : m[3]), lista = enPasos ? d.pasos : d.alts[+m[2]].pasos, vacio = !ev.target.value.trim();
    if (vacio) ponerEnDescripcion(k, f.shift());
    let j = i; for (const t of f) lista.splice(++j, 0, enPasos ? pasoNuevo(d, t) : t);
    rehacer(enPasos ? "paso-" + j : `ap-${m[2]}-${j}`);
  });
})();
