/* ======================= ejemplo =======================
   La atención de un cajero automático: usa toda la paleta y no tiene observaciones. */
function cargarEjemplo() {
  const n = (id, type, x, y, label, mas) => Object.assign({}, UML.tipos[type].nuevo(), { id, type, x, y, label: label || "" }, mas);
  const t = (id, a, b, label) => ({ id, type: "transicion", label: label || "", from: { id: a }, to: { id: b } });
  cargarDoc({ marco: { ver: false, nombre: "Cajero automático" }, nodes: [
    n("n1", "inicial", 40, 100), n("n2", "estado", 40, 240, "Esperando", { acts: "entry / mostrar bienvenida" }), n("n3", "final", 40, 420),
    n("n4", "compuesto", 810, 290, "Atendiendo", { acts: "exit / devolver tarjeta", w: 780, h: 420 }),
    n("n5", "inicial", 480, 210), n("n6", "estado", 620, 210, "Pidiendo clave"), n("n7", "decision", 850, 210), n("n8", "estado", 1050, 210, "Eligiendo operación", { acts: "consultar / mostrar saldo" }),
    n("n9", "estado", 1050, 400, "Entregando dinero", { acts: "do / contar billetes" }), n("n10", "final", 770, 400), n("n11", "historia", 520, 400),
    n("n12", "estado", 500, 620, "Sin energía"), n("n13", "nota", 900, 620, "Si se corta la luz, al volver sigue donde estaba.", { w: 200 }),
  ], edges: [
    t("e1", "n1", "n2", "encender"), t("e2", "n2", "n4", "poner tarjeta / leer tarjeta"), t("e3", "n2", "n3", "apagar"),
    t("e4", "n5", "n6"), t("e5", "n6", "n7", "ingresar clave"), t("e6", "n7", "n8", "[correcta]"), t("e7", "n7", "n6", "[else] / avisar"),
    t("e8", "n8", "n9", "extraer(monto) [alcanza]"), t("e9", "n9", "n10", "retirar dinero"),
    t("e10", "n4", "n2"), t("e11", "n4", "n2", "cancelar, after 30 s"),
    t("e12", "n4", "n12", "cortarse la luz"), t("e13", "n12", "n11", "volver la luz"),
    { id: "e14", type: "ancla", from: { id: "n13" }, to: { id: "n12" } },
  ] }, S.nombre);
}
