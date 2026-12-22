/* ======================= ejemplo =======================
   Un banco: usa casi todo lo de la paleta y no tiene observaciones. */
function cargarEjemplo() {
  const n = (id, type, x, y, label, mas) => Object.assign({}, UML.tipos[type].nuevo(), { id, type, x, y, label }, mas);
  const e = (id, type, a, b, mas) => Object.assign({ id, type, from: { id: a }, to: { id: b } }, mas);
  cargarDoc({ marco: { ver: false, nombre: "Banco" }, nodes: [
    n("n1", "clase", 130, 110, "Banco", { attrs: "+nombre: String", ops: "+abrirCuenta(titular: Cliente): Cuenta" }),
    n("n2", "clase", 640, 110, "Cuenta", { abstracta: true, attrs: "-numero: Integer {readOnly}\n#saldo: Dinero = 0\nstatic -proximo: Integer", ops: "+depositar(monto: Dinero)\n+extraer(monto: Dinero): Boolean" }),
    n("n3", "clase", 1080, 110, "Cliente", { attrs: "+nombre: String\n+correo: String [0..1]", verOps: false }),
    n("n4", "clase", 530, 350, "CajaDeAhorro", { attrs: "-tasa: Real", ops: "+acreditarInteres()" }),
    n("n5", "clase", 760, 350, "CuentaCorriente", { attrs: "-descubierto: Dinero", verOps: false }),
    n("n6", "interfaz", 200, 350, "Auditable", { ops: "+auditar(): Informe" }),
    n("n7", "enum", 1080, 350, "Moneda", { lits: "PESO\nDOLAR\nEURO" }),
    n("n8", "nota", 1070, 500, "Cada cuenta opera en una sola moneda.", { w: 170 }),
  ], edges: [
    e("e1", "asociacion", "n1", "n2", { agr: "compuesta", from: { id: "n1", mult: "1" }, to: { id: "n2", mult: "0..*", rol: "cuentas" } }),
    e("e2", "asociacion", "n3", "n2", { label: "es titular de", lectura: "ida", from: { id: "n3", mult: "1..*" }, to: { id: "n2", mult: "0..*", nav: "si" } }),
    e("e3", "generalizacion", "n4", "n2"), e("e4", "generalizacion", "n5", "n2"),
    e("e5", "realizacion", "n4", "n6"), e("e6", "dependencia", "n2", "n7", { clave: "use" }), e("e7", "ancla", "n8", "n7"),
  ] }, S.nombre);
}
