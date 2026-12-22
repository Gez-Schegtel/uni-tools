/* ======================= ejemplo =======================
   Un cajero automático: usa todo lo de la paleta y no tiene observaciones. */
function cargarEjemplo() {
  const n = (id, type, x, y, label, mas) => Object.assign({ id, type, x, y, label }, mas);
  const e = (id, type, a, b, mas) => Object.assign({ id, type, from: { id: a }, to: { id: b } }, mas);
  cargarDoc({ marco: { ver: false, nombre: "Cajero automático" }, nodes: [
    n("n1", "sistema", 480, 300, "Cajero automático", { w: 520, h: 520 }),
    n("n2", "actor", 90, 200, "Cliente"), n("n3", "actor", 90, 430, "Cliente con caja de ahorro"), n("n4", "actor", 850, 200, "Banco"),
    n("n5", "caso", 360, 130, "Consultar saldo"),
    n("n6", "caso", 360, 270, "Extraer dinero", { puntos: "comprobante: al entregar el dinero" }),
    n("n7", "caso", 610, 200, "Validar la clave"),
    n("n8", "caso", 610, 420, "Imprimir comprobante"), n("n9", "caso", 360, 470, "Transferir entre cuentas"),
  ], edges: [
    e("e1", "asociacion", "n2", "n5"), e("e2", "asociacion", "n2", "n6", { from: { id: "n2", mult: "1" }, to: { id: "n6", mult: "0..*" } }),
    e("e3", "include", "n5", "n7"), e("e4", "include", "n6", "n7"), e("e5", "asociacion", "n4", "n7"),
    e("e6", "extend", "n8", "n6", { cond: "el cliente lo pide", puntos: ["comprobante"], ndx: 140, ndy: -40 }),
    e("e7", "generalizacion", "n3", "n2"), e("e8", "asociacion", "n3", "n9"),
  ] }, S.nombre);
}
