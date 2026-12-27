/* ======================= patrones de diseño =======================
   Los once del programa. El catálogo es de E. Gamma, R. Helm, R. Johnson y J. Vlissides, «Design
   Patterns» (1994); los textos son propios. «Insertar» pone las clases con el papel como nombre, para
   renombrarlas. En las estructuras, los roles son atributos de la clase del otro extremo (11.5.4).
   Sin DOM: lo prueba tests/unidades/codigo.test.js.

   c(papel, x, y, { ops, attrs, abstracta, interfaz }) y r(tipo, de, a, { nombre, rol, mult, nav, agr… }) */
const c_ = (papel, x, y, mas) => Object.assign({ papel, x, y }, mas);
const r_ = (tipo, de, a, mas) => Object.assign({ tipo, de, a }, mas);
const PATRONES = [
  { id: "factory", nombre: "Factory Method", familia: "Creación", problema: "Una clase tiene que crear objetos, pero no conviene que sepa de qué clase concreta son.",
    solucion: "La creación va en una operación aparte, y cada subclase decide qué crear.", ejemplo: "Un sistema de envíos que según la modalidad crea un envío por moto o por correo, sin un «if» por cada tipo.",
    gana: "Se agrega un producto nuevo sin tocar el código que lo usa.", cuesta: "Hace falta una subclase por producto, aunque sólo cambie qué se crea.",
    papeles: { Creador: "Usa el producto y declara la operación que lo crea.", CreadorConcreto: "Decide qué producto crear.", Producto: "Lo que tienen en común los productos.", ProductoConcreto: "Uno de los productos." },
    clases: [c_("Creador", 0, 0, { abstracta: true, ops: "+operar()\n+crearProducto(): Producto {abstract}" }), c_("Producto", 380, 0, { interfaz: true, ops: "+usar()" }), c_("CreadorConcreto", 0, 200, { ops: "+crearProducto(): Producto" }), c_("ProductoConcreto", 380, 200, { ops: "+usar()" })],
    relaciones: [r_("generalizacion", "CreadorConcreto", "Creador"), r_("realizacion", "ProductoConcreto", "Producto"), r_("dependencia", "CreadorConcreto", "ProductoConcreto", { clave: "create" }), r_("dependencia", "Creador", "Producto", { clave: "use" })] },
  { id: "abstracta", nombre: "Abstract Factory", familia: "Creación", problema: "Hay que crear varios objetos que van juntos, y mezclarlos estaría mal.",
    solucion: "Una fábrica por familia, todas con las mismas operaciones. Quien la usa conoce sólo la fábrica abstracta.", ejemplo: "Botones y ventanas de una interfaz clara o de una oscura: nunca un botón claro en una ventana oscura.",
    gana: "Garantiza que los productos sean de la misma familia, y la familia se cambia en un solo lugar.", cuesta: "Agregar un producto nuevo obliga a tocar todas las fábricas.",
    papeles: { FabricaAbstracta: "Declara cómo se crea cada producto.", FabricaConcreta: "Crea los de una familia.", ProductoA: "Un tipo de producto.", ProductoB: "Otro, de la misma familia.", Cliente: "Usa la fábrica y los productos sin saber cuáles son." },
    clases: [c_("Cliente", -60, 0), c_("FabricaAbstracta", 240, 0, { interfaz: true, ops: "+crearA(): ProductoA\n+crearB(): ProductoB" }), c_("FabricaConcreta", 240, 220, { ops: "+crearA(): ProductoA\n+crearB(): ProductoB" }), c_("ProductoA", 580, 0, { interfaz: true }), c_("ProductoAConcreto", 580, 140), c_("ProductoB", 820, 0, { interfaz: true }), c_("ProductoBConcreto", 820, 140)],
    relaciones: [r_("asociacion", "Cliente", "FabricaAbstracta", { nombre: "usa", nav: "si", mult: "1" }), r_("realizacion", "FabricaConcreta", "FabricaAbstracta"), r_("realizacion", "ProductoAConcreto", "ProductoA"), r_("realizacion", "ProductoBConcreto", "ProductoB"), r_("dependencia", "FabricaConcreta", "ProductoAConcreto", { clave: "create" }), r_("dependencia", "FabricaConcreta", "ProductoBConcreto", { clave: "create" })] },
  { id: "singleton", nombre: "Singleton", familia: "Creación", problema: "De una clase tiene que haber un solo objeto, y todos tienen que llegar a él.",
    solucion: "La clase guarda su única instancia y la entrega con una operación estática. El constructor es privado.", ejemplo: "La configuración del sistema, o la conexión con una impresora fiscal.",
    gana: "Asegura que haya uno solo y le da un acceso conocido.", cuesta: "Es una variable global con otro nombre: esconde dependencias y complica probar por separado.",
    papeles: { Unica: "Se crea a sí misma una sola vez y se entrega." }, clases: [c_("Unica", 0, 0, { attrs: "static -instancia: Unica", ops: "-Unica()\nstatic +obtenerInstancia(): Unica" })], relaciones: [] },
  { id: "adapter", nombre: "Adapter", familia: "Estructura", problema: "Hay que usar una clase que ya existe, pero sus operaciones no son las que el sistema espera.",
    solucion: "Una clase en el medio que ofrece lo esperado y por dentro llama a la otra.", ejemplo: "Un sistema que cobra con «pagar(monto)» y una empresa de pagos que se usa con otros nombres y otros datos.",
    gana: "Se usa lo que ya está sin modificarlo, y si cambia se toca un solo lugar.", cuesta: "Una clase más por cada cosa que se adapta.",
    papeles: { Cliente: "Usa la interfaz que conoce.", Objetivo: "Lo que el cliente espera.", Adaptador: "Traduce un pedido en el otro.", Adaptado: "La clase que ya existía." },
    clases: [c_("Cliente", 0, 0), c_("Objetivo", 300, 0, { interfaz: true, ops: "+pedir()" }), c_("Adaptador", 300, 180, { ops: "+pedir()" }), c_("Adaptado", 640, 180, { ops: "+pedirDeOtraForma()" })],
    relaciones: [r_("asociacion", "Cliente", "Objetivo", { nombre: "usa", nav: "si", mult: "1" }), r_("realizacion", "Adaptador", "Objetivo"), r_("asociacion", "Adaptador", "Adaptado", { nav: "si", mult: "1", rol: "-adaptado" })] },
  { id: "facade", nombre: "Facade", familia: "Estructura", problema: "Para hacer algo simple hay que conocer y coordinar muchas clases.",
    solucion: "Una clase que ofrece las operaciones que hacen falta y por dentro habla con las demás.", ejemplo: "«inscribir(alumno, materia)», que por atrás revisa correlativas, cupo y arancel.",
    gana: "Quien la usa depende de una sola clase y no de todas.", cuesta: "Si se le agrega de todo termina siendo una clase que sabe demasiado.",
    papeles: { Cliente: "Le habla sólo a la fachada.", Fachada: "Sabe a quién pedirle cada cosa.", SubsistemaA: "Hace una parte del trabajo.", SubsistemaB: "Hace otra.", SubsistemaC: "Y otra. Ninguna conoce a la fachada." },
    clases: [c_("Cliente", 260, -150), c_("Fachada", 260, 0, { ops: "+operar()" }), c_("SubsistemaA", 0, 180), c_("SubsistemaB", 260, 180), c_("SubsistemaC", 520, 180)],
    relaciones: [r_("asociacion", "Cliente", "Fachada", { nombre: "usa", nav: "si", mult: "1" }), r_("asociacion", "Fachada", "SubsistemaA", { nombre: "coordina", nav: "si", mult: "1" }), r_("asociacion", "Fachada", "SubsistemaB", { nombre: "coordina", nav: "si", mult: "1" }), r_("asociacion", "Fachada", "SubsistemaC", { nombre: "coordina", nav: "si", mult: "1" })] },
  { id: "proxy", nombre: "Proxy", familia: "Estructura", problema: "Hay que controlar cómo se llega a un objeto: porque es caro de crear, está en otra máquina o no cualquiera puede usarlo.",
    solucion: "Un objeto con las mismas operaciones que se pone delante, y pasa el pedido cuando corresponde.", ejemplo: "Un documento pesado que se carga recién cuando alguien lo abre, o que antes comprueba el permiso.",
    gana: "Quien lo usa no se entera: es la misma interfaz.", cuesta: "Un paso más en cada pedido.",
    papeles: { Cliente: "Usa el sujeto sin saber si es el real.", Sujeto: "Lo que tienen en común el real y su representante.", Representante: "Controla el acceso y, si va, le pasa el pedido.", SujetoReal: "Hace el trabajo." },
    clases: [c_("Cliente", -80, 0), c_("Sujeto", 260, 0, { interfaz: true, ops: "+pedir()" }), c_("Representante", 100, 200, { ops: "+pedir()\n-comprobarAcceso(): boolean" }), c_("SujetoReal", 460, 200, { ops: "+pedir()" })],
    relaciones: [r_("asociacion", "Cliente", "Sujeto", { nombre: "usa", nav: "si", mult: "1" }), r_("realizacion", "Representante", "Sujeto"), r_("realizacion", "SujetoReal", "Sujeto"), r_("asociacion", "Representante", "SujetoReal", { nav: "si", mult: "0..1", rol: "-real" })] },
  { id: "composite", nombre: "Composite", familia: "Estructura", problema: "Hay cosas que contienen a otras del mismo tipo, y se quiere tratar igual a una sola que a un grupo.",
    solucion: "Un componente común; el compuesto guarda componentes y les pasa el pedido a todos.", ejemplo: "Una carpeta con archivos y carpetas: «tamaño()» funciona en las dos.",
    gana: "Quien lo usa no pregunta si es uno o muchos, y se arman árboles de cualquier profundidad.", cuesta: "Cuesta limitar qué puede ir adentro de qué.",
    papeles: { Componente: "Lo que se le puede pedir a cualquiera.", Hoja: "No contiene a nadie.", Compuesto: "Guarda a sus hijos y les reparte el pedido." },
    clases: [c_("Componente", 200, 0, { abstracta: true, ops: "+operar() {abstract}" }), c_("Hoja", 0, 200, { ops: "+operar()" }), c_("Compuesto", 380, 200, { ops: "+operar()\n+agregar(c: Componente)\n+quitar(c: Componente)" })],
    relaciones: [r_("generalizacion", "Hoja", "Componente"), r_("generalizacion", "Compuesto", "Componente"), r_("asociacion", "Compuesto", "Componente", { agr: "compartida", nav: "si", mult: "0..*", rol: "-hijos", lados: ["r", "r"] })] },
  { id: "iterator", nombre: "Iterator", familia: "Comportamiento", problema: "Hay que recorrer una colección sin saber cómo está guardada por dentro.",
    solucion: "El recorrido lo lleva otro objeto, que sabe por dónde va.", ejemplo: "Recorrer los pagos de un socio, estén en una lista, en un árbol o en una base de datos.",
    gana: "Varios recorridos a la vez y de distinta forma sobre la misma colección.", cuesta: "Para una lista común es más de lo que hace falta: los lenguajes ya lo traen.",
    papeles: { Coleccion: "Sabe crear un iterador.", ColeccionConcreta: "Guarda los elementos.", Iterador: "Las operaciones para recorrer.", IteradorConcreto: "Lleva la posición actual." },
    clases: [c_("Coleccion", 0, 0, { interfaz: true, ops: "+crearIterador(): Iterador" }), c_("Iterador", 420, 0, { interfaz: true, ops: "+siguiente(): Elemento\n+haySiguiente(): boolean" }), c_("ColeccionConcreta", 0, 200, { ops: "+crearIterador(): Iterador" }), c_("IteradorConcreto", 420, 200, { attrs: "-posicion: int", ops: "+siguiente(): Elemento\n+haySiguiente(): boolean" })],
    relaciones: [r_("realizacion", "ColeccionConcreta", "Coleccion"), r_("realizacion", "IteradorConcreto", "Iterador"), r_("asociacion", "IteradorConcreto", "ColeccionConcreta", { nombre: "recorre", nav: "si", mult: "1" }), r_("dependencia", "Coleccion", "Iterador", { clave: "create" })] },
  { id: "observer", nombre: "Observer", familia: "Comportamiento", problema: "Cuando un objeto cambia hay que avisarles a otros, y no se sabe de antemano a cuántos ni a cuáles.",
    solucion: "Los interesados se suscriben. El que cambia les avisa a todos con la misma operación.", ejemplo: "Un producto que vuelve a tener existencias y les avisa a quienes lo esperaban.",
    gana: "Se agregan interesados sin tocar al que avisa.", cuesta: "No se ve a simple vista quién reacciona, y un aviso puede disparar otros en cadena.",
    papeles: { Sujeto: "Guarda a los observadores y les avisa.", SujetoConcreto: "El que cambia.", Observador: "La operación con la que se avisa.", ObservadorConcreto: "Reacciona al aviso." },
    clases: [c_("Sujeto", 0, 0, { abstracta: true, ops: "+suscribir(o: Observador)\n+desuscribir(o: Observador)\n+notificar()" }), c_("Observador", 440, 0, { interfaz: true, ops: "+actualizar()" }), c_("SujetoConcreto", 0, 220, { attrs: "-estado: Estado", ops: "+obtenerEstado(): Estado" }), c_("ObservadorConcreto", 440, 220, { ops: "+actualizar()" })],
    relaciones: [r_("generalizacion", "SujetoConcreto", "Sujeto"), r_("realizacion", "ObservadorConcreto", "Observador"), r_("asociacion", "Sujeto", "Observador", { nav: "si", mult: "0..*", rol: "-observadores" }), r_("asociacion", "ObservadorConcreto", "SujetoConcreto", { nav: "si", mult: "1", rol: "-sujeto" })] },
  { id: "strategy", nombre: "Strategy", familia: "Comportamiento", problema: "Algo se puede hacer de varias maneras, y hay que poder elegir o cambiar cuál.",
    solucion: "Cada manera es una clase con la misma operación. El contexto tiene una y le pide el trabajo.", ejemplo: "Calcular un descuento por jubilado, por estudiante o por cantidad.",
    gana: "Saca los «if» según el tipo, y una manera nueva es una clase nueva.", cuesta: "Quien la elige tiene que conocer las diferencias.",
    papeles: { Contexto: "Usa la estrategia que le pusieron.", Estrategia: "Lo que todas saben hacer.", EstrategiaA: "Una manera.", EstrategiaB: "Otra." },
    clases: [c_("Contexto", 0, 0, { ops: "+operar()\n+cambiarEstrategia(e: Estrategia)" }), c_("Estrategia", 440, 0, { interfaz: true, ops: "+calcular()" }), c_("EstrategiaA", 320, 180, { ops: "+calcular()" }), c_("EstrategiaB", 560, 180, { ops: "+calcular()" })],
    relaciones: [r_("asociacion", "Contexto", "Estrategia", { nav: "si", mult: "1", rol: "-estrategia" }), r_("realizacion", "EstrategiaA", "Estrategia"), r_("realizacion", "EstrategiaB", "Estrategia")] },
  { id: "state", nombre: "State", familia: "Comportamiento", problema: "Un objeto se comporta distinto según en qué estado está, y el código se llena de preguntas por el estado.",
    solucion: "Cada estado es una clase que sabe qué hacer y a cuál se pasa. El contexto le delega.", ejemplo: "Un préstamo reservado, activo o vencido: «renovar()» hace algo distinto en cada uno.",
    gana: "Lo de cada estado queda junto, y sale directo de una máquina de estados.", cuesta: "Una clase por estado. Con dos estados y poca lógica es demasiado.",
    papeles: { Contexto: "Tiene un estado actual y le pasa los pedidos.", Estado: "Lo que se le puede pedir en cualquier estado.", EstadoA: "Qué hace en ese estado, y a cuál pasa.", EstadoB: "Otro estado." },
    clases: [c_("Contexto", 0, 0, { ops: "+pedir()\n+cambiarEstado(e: Estado)" }), c_("Estado", 440, 0, { abstracta: true, ops: "+manejar(c: Contexto) {abstract}" }), c_("EstadoA", 300, 200, { ops: "+manejar(c: Contexto)" }), c_("EstadoB", 580, 200, { ops: "+manejar(c: Contexto)" })],
    relaciones: [r_("asociacion", "Contexto", "Estado", { nav: "si", mult: "1", rol: "-actual" }), r_("generalizacion", "EstadoA", "Estado"), r_("generalizacion", "EstadoB", "Estado")] },
];
/* La estructura como un pedazo de diagrama, con las claves del documento: { nodes, edges } */
function patronComoDiagrama(p) {
  const ids = new Map(p.clases.map((c, i) => [c.papel, "k" + (i + 1)]));
  return { nodes: p.clases.map(c => ({ id: ids.get(c.papel), type: c.interfaz ? "interfaz" : "clase", x: c.x, y: c.y, label: c.papel, attrs: c.attrs || "", ops: c.ops || "", abstracta: !!c.abstracta, verAttrs: !!c.attrs, verOps: !!c.ops })),
    edges: p.relaciones.map((r, i) => Object.assign({ id: "v" + (i + 1), type: r.tipo, label: r.nombre || "", from: { id: ids.get(r.de) }, to: { id: ids.get(r.a), mult: r.mult || "", rol: r.rol || "", nav: r.nav || "" } }, r.agr ? { agr: r.agr } : {}, r.clave ? { clave: r.clave } : {})) };
}
