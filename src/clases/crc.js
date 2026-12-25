/* ======================= tarjetas CRC =======================
   Clase, responsabilidades y colaboradores: K. Beck y W. Cunningham, «A laboratory for teaching
   object-oriented thinking», OOPSLA '89. No son de UML. El propósito lo agrega la cátedra (SPEC-66).
   Se guardan en la clase: crc = { prop, filas: [{ r: responsabilidad, c: "Clase, Clase" }] } o null.
   Sin DOM: lo prueba tests/unidades/descripcion.test.js. */
function crcValida(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const t = (x) => typeof x === "string" ? x.slice(0, 2000) : "";
  return { prop: t(v.prop), filas: (Array.isArray(v.filas) ? v.filas : []).slice(0, 60).filter(f => f && typeof f === "object").map(f => ({ r: t(f.r), c: t(f.c) })) };
}
const crcVacia = () => ({ prop: "", filas: [{ r: "", c: "" }] });
const colaboradores = (f) => f.c.split(/[,;\n]/).map(x => x.trim()).filter(Boolean);
/* Lo que se puede mirar en una tarjeta. visto es lo que dice la secuencia de esa clase, si se la tiene */
function revisarCRC(n, nombres, visto) {
  const c = n.crc, obs = [], filas = c.filas.filter(f => f.r.trim() || f.c.trim()), puestos = new Set(filas.flatMap(colaboradores));
  if (!c.prop.trim()) obs.push("Falta el propósito");
  if (!filas.some(f => f.r.trim())) obs.push("No tiene ninguna responsabilidad");
  for (const f of filas) {
    if (!f.r.trim()) obs.push(`Hay colaboradores sin su responsabilidad (${f.c.trim()})`);
    else if (/^[\p{L}_][\p{L}\d_]*\s*\(.*\)$/u.test(f.r.trim())) obs.push(`«${f.r.trim()}» es una operación: la responsabilidad va en palabras`);
  }
  for (const x of puestos) { if (x === n.label.trim()) obs.push("Una clase no colabora consigo misma"); else if (!nombres.includes(x)) obs.push(`«${x}» no es una clase del diagrama`); }
  if (visto) { const faltan = visto.a.filter(x => !puestos.has(x)); if (faltan.length) obs.push(`En la secuencia también le habla a ${faltan.join(", ")}`); }
  return obs;
}
const filasCRC = (n) => n.crc.filas.filter(f => f.r.trim() || f.c.trim());
function crcHTML(tarjetas) {
  const c = "border:1px solid #444;padding:5px 8px;vertical-align:top;text-align:left";
  return tarjetas.map(n => `<table class="tarjeta" style="border-collapse:collapse;width:100%;margin-bottom:16px;font-family:Arial,Helvetica,sans-serif;font-size:11pt;color:#000"><tbody>
    <tr><td colspan="2" style="${c}"><b>Clase:</b> ${esc(n.label.trim())}</td></tr><tr><td colspan="2" style="${c}"><b>Propósito:</b> ${esc(n.crc.prop.trim())}</td></tr>
    <tr><th style="${c};width:60%">Responsabilidades</th><th style="${c}">Colaboración</th></tr>${(filasCRC(n).length ? filasCRC(n) : [{ r: "", c: "" }]).map(f => `<tr><td style="${c}">${esc(f.r.trim()) || "&nbsp;"}</td><td style="${c}">${esc(colaboradores(f).join(", ")) || "&nbsp;"}</td></tr>`).join("")}</tbody></table>`).join("<p></p>");
}
function crcTexto(tarjetas) {
  return tarjetas.map(n => `Clase: ${n.label.trim()}\nPropósito: ${n.crc.prop.trim()}\nResponsabilidades | Colaboración\n${filasCRC(n).map(f => `- ${f.r.trim()} | ${colaboradores(f).join(", ")}`).join("\n")}\n`).join("\n");
}
