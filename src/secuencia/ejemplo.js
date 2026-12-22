/* ======================= ejemplo =======================
   Sacar plata de un cajero: usa casi todo lo de la paleta y no tiene observaciones. */
function cargarEjemplo() {
  const n = (id, type, x, y, label, mas) => Object.assign({ id, type, x, y, label }, mas);
  const m = (id, type, a, b, y, label, mas) => Object.assign({ id, type, y, label, from: { id: a }, to: { id: b } }, mas);
  cargarDoc({ marco: { ver: true, nombre: "Extraer dinero" }, nodes: [
    n("n1", "actor", 80, 0, "Cliente"), n("n2", "linea", 290, 0, "c : Cajero"), n("n3", "linea", 530, 0, "b : Banco"), n("n4", "linea", 760, 0, ": Comprobante"),
    n("n5", "ref", 185, 150, "Validar la clave", { w: 290, h: 50 }),
    n("n6", "frag", 435, 415, "", { w: 830, h: 330, op: "alt", cortes: [260], guardas: ["hay saldo", "else"] }),
    n("n7", "inv", 530, 320, "saldo >= 0", { linea: "n3" }),
    n("n8", "nota", 690, 150, "El banco lleva el saldo: el cajero no lo guarda.", { w: 170 }),
  ], edges: [
    m("e1", "sinc", "n1", "n2", 210, "extraer(monto)"),
    m("e2", "sinc", "n2", "n3", 290, "debitar(monto)"), m("e3", "resp", "n3", "n2", 350, "ok"),
    m("e4", "crear", "n2", "n4", 400, "new"), m("e5", "asinc", "n2", "n1", 460, "entregar(billetes)"),
    m("e6", "resp", "n2", "n1", 540, "sin fondos"), m("e7", "ancla", "n8", "n3", 0, ""),
  ] }, S.nombre);
}
