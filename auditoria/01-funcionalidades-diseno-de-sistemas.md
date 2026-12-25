# 01 · Funcionalidades: qué agregar para Diseño de Sistemas

> Parte de la [auditoría de diciembre de 2026](00-INDICE.md). Foto de `main` en el commit `587f419`. No cambia código.

## En resumen

Hoy uni-tools cubre los tres diagramas que más pesan en la práctica de Resistencia: casos de uso, clases y secuencia. Lo que falta para completar un práctico es el texto que los acompaña (la descripción del caso de uso y las tarjetas CRC) y, sobre todo, comprobar que la secuencia y las clases digan lo mismo.

Mi recomendación, en orden:

1. **Mejoras chicas a lo que ya está**: copiar el diagrama como imagen ([F-1](#f-1)), que la revisión no trate como error un parámetro sin tipo ([F-2](#f-2)) y poder dibujar tres cosas de las prácticas que hoy no salen ([F-16](#f-16)).
2. **Comparar la secuencia con las clases** ([F-12](#f-12)). Es lo que un programa de dibujo no puede dar. Ya hice un prototipo y encontró un error de verdad.
3. **La descripción del caso de uso y las tarjetas CRC** ([F-13](#f-13)).
4. **Máquina de estados** ([F-7](#f-7)) y **patrones** ([F-3](#f-3)), que también sirven para practicar el oral.
5. **Layout y Warnier-Orr** ([F-17](#f-17)) y **pseudocódigo desde las clases** ([F-10](#f-10)), que se piden en los prácticos de la cursada.

Antes de cualquiera conviene arreglar los cuatro errores graves del [documento 02](02-tecnica-errores-y-rendimiento.md).

## Qué pide la materia

La referencia es Diseño de Sistemas de Información de la UTN **Facultad Regional Resistencia**. Usé el programa 2026 y material de la cursada, que no se publica acá, y dos trabajos integradores públicos. El último programa que encontré en internet es el [archivado en 2025](http://web.archive.org/web/20250526173411/https://www.frre.utn.edu.ar/isi/clean/files/get/item/13740.pdf); la diferencia que importa es que el de 2026 ya no tiene diseño estructurado (DFD y diagramas de estructura).

La primera versión de este documento comparaba los programas de Buenos Aires, Rosario y Córdoba. Quedó en el historial, en el commit `adb480d`. Con Resistencia el orden cambia bastante: bajan comunicación y arquitectura, y salen las tablas y BPMN.

| Tema | Programa 2026 | En la práctica | Hoy en uni-tools |
|---|---|---|---|
| Casos de uso, el diagrama | Unidad 3 | Prácticos, integrador y final | Sí |
| Casos de uso, la descripción | Unidad 3 | Prácticos, integrador y final | **No** |
| Tarjetas CRC | Unidad 3 | Prácticos, integrador y final | **No** |
| Clases | Unidad 3 | Prácticos, integrador y final | Sí |
| Secuencia | Unidad 3 | Prácticos, integrador y final: es lo que más pesa | Sí |
| Que secuencia y clases coincidan | No lo nombra | El error más caro, según el material | **No** |
| Pseudocódigo desde las clases | No lo nombra | Prácticos | **No** |
| Máquina de estados | Unidad 3 | Prácticos y oral. El integrador la usa para la navegación entre pantallas | **No** |
| Patrones GoF | Unidad 6, once | Prácticos, integrador y oral | A mano |
| Layout y Warnier-Orr | Unidad 2 | Prácticos e integrador | **No** |
| Paquetes | Unidad 3 | Integrador | Sí |
| Despliegue | Unidad 3 | Integrador | **No** |
| Componentes y estructura compuesta | Unidad 3 | No los vi | **No** |
| Comunicación, objetos y actividades | Unidad 3 | No los vi | **No** |
| Diseño de pantallas | Unidad 2 | Integrador y final | No, y [lo dejaría afuera](#lo-que-dejaría-afuera) |

«No los vi» quiere decir eso: el material que tengo no es todo lo que se tomó.

**Lo que probé con ese material.** Pasé a uni-tools los diagramas de cinco casos resueltos y algunos de los apuntes, en Chromium:

| | Entró | Observaciones de la revisión |
|---|---|---|
| Casos de uso | 4 diagramas, completos | Ninguna |
| Clases | 6 diagramas con 58 clases, completas. Las relaciones, en los cinco casos: 65 de 65 | 71, todas por parámetros sin tipo ([F-2](#f-2)) |
| Secuencia | 17 diagramas con 267 mensajes. En 7 no se puede dibujar cómo termina una línea de vida ([F-16](#f-16)) | Ninguna |

En las clases no pasé multiplicidades ni nombres de las relaciones, así que eso no quedó probado acá.

**Sobre el esfuerzo.** Es relativo. **Chico**: una función o un módulo. **Mediano**: varios módulos con pruebas nuevas. **Grande**: una página nueva. Como vara, de las tres páginas UML la de casos de uso tiene 289 líneas de JavaScript propias, la de clases 518 y la de secuencia 583, sobre 986 comunes que ya están en `src/uml/`.

**Sobre las normas.** Las cláusulas son de [UML 2.5.1](https://www.omg.org/spec/UML/2.5.1/) (OMG, formal/2017-12-05), que sigue siendo la última publicada. La OMG tiene abierta una [revisión para la 2.6](https://issues.omg.org/issues/task-force/UMLR?view=ALL), sin publicar. Leí el texto de cada cláusula que cito, en una copia pública de la norma: el sitio de la OMG rechaza las descargas automáticas.

---

## Para hacer ya, sobre lo que está

### F-1

**Copiar el diagrama como imagen, e imprimirlo bien**

**Para qué.** Todo diagrama termina en un informe, y el final se entrega en un PDF. Hoy hay que descargar el PNG, buscarlo e insertarlo, y repetirlo con cada corrección.

**Cómo sería.** Un botón «Copiar» junto a SVG y PNG que deja la imagen en el portapapeles, lista para pegar. Y una hoja de estilos de impresión que muestre sólo el diagrama, ajustado a la página, para poder guardarlo como PDF.

**Lo que comprobé.** Copiar anda con la política de seguridad actual en Chromium y Firefox, tanto en el sitio como con doble clic (al Chromium automatizado tuve que darle el permiso). Imprimir hoy saca la pantalla entera: la paleta, el panel y medio diagrama cortado.

**Norma.** No es notación.

**Esfuerzo.** Chico. `descargarPNG()` ya arma la imagen: falta mandarla a `navigator.clipboard.write()`.

### F-2

**Más reglas en la revisión**

**Primero, una que sobra.** `estaLibre(fecha)` se marca como error porque al parámetro le falta el tipo. La norma lo pide (9.6.4, que remite a 9.4.4) y sólo permite suprimir la lista entera. Pero en los prácticos se escribe así: en los seis diagramas que probé, las 71 observaciones eran ésta, y entre tantas no se vería un error de verdad. Propongo que pase a sugerencia y se junte en una sola por clase. Además `leerOperacion()` hoy descarta la operación entera cuando falta el tipo, y [F-12](#f-12) la necesita leída.

**Después, las que faltan.** Son errores comunes que hoy pasan sin aviso. Los probé uno por uno.

| Lo que se escribe | Lo que diría | Cláusula | Nivel |
|---|---|---|---|
| Una interfaz con un miembro privado | Todo lo de una interfaz es público | 10.5.5.5 | Error |
| Un atributo, un literal o una operación con la misma firma dos veces en la clase | Está repetido | 7.4.3 | Error |
| `+nombre String` o `String nombre` | ¿Falta el «:»? Se escribe `nombre: String` | 9.5.4 | Sugerencia |
| `abstract calcular()` | «abstract» quedó como parte del nombre: va `calcular() {abstract}` | 9.6.4 | Sugerencia |
| `[saldo > 0] retirar(monto)` en secuencia | La guarda va en un fragmento `opt` o `alt` | 17.6.3 | Sugerencia |
| `1.1: retirar(monto)` en secuencia | La numeración es de los diagramas de comunicación | 17.9.1.3 | Sugerencia |
| `monto = saldo()` en una llamada | La asignación va en la respuesta | 17.4.4 | Sugerencia |

Sobre la operación abstracta: 9.6.4 no le define ninguna notación en UML 2.5.1. La cursiva viene de UML 1. `{abstract}` es lo prudente, y la spec tendría que decirlo así.

**Esfuerzo.** Chico. `revisarClases()` y `revisarSecuencia()` no tocan el DOM y ya tienen pruebas unitarias.

### F-3

**Plantillas de patrones de diseño**

**Para qué.** Los patrones son lo que más se repite en el oral, con el dibujo incluido, y el integrador pide aplicar uno.

**Cómo sería.** En clases, un botón «Patrones» con la lista por familia: creacionales, estructurales y de comportamiento. Cada uno con el problema que resuelve, cuándo no conviene y los papeles que participan. «Insertar» pega las clases con el papel como nombre, para renombrarlas. Aparte, un elemento «Colaboración» para marcar en el diagrama final dónde está aplicado el patrón y qué clase cumple cada papel, que es lo que después se defiende.

**Norma.** UML lo prevé: «Collaborations are one way that UML may be used to capture design patterns» (11.7.1). La notación es una elipse punteada con el nombre y una línea a cada clase, con el papel escrito (11.7.4). El catálogo no es de una norma: es el de Gamma y otros. Los textos tienen que ser propios.

**Se apoya en.** El pegado con identificadores nuevos (`src/comun/portapapeles.js`).

**Esfuerzo.** Chico para las plantillas, mediano si se suma el elemento «Colaboración». Lo que lleva trabajo es escribir bien cada ficha. Alcanza con los once del programa: Factory Method, Abstract Factory, Singleton, Adapter, Facade, Proxy, Composite, Iterator, Observer, Strategy y State.

### F-4

**Clases de análisis: interfaz, control y entidad**

**Para qué.** El Proceso Unificado está en la Unidad 5, y de ahí salen estos [tres tipos de clase](https://home.iscte-iul.pt/~hro/RUPSmallProjects/core.base_rup/guidances/guidelines/analysis_class_7E97273E.html). En las prácticas alcanza con el nombre (`UIRegistrarPago`, `CTRLRegistrarPago`), que ya se puede escribir, así que no es urgente. Hoy en clases se puede poner `«boundary»` a mano; en una línea de vida queda como parte del nombre, y en ninguna de las dos aparece el ícono.

**Cómo sería.** Un selector en el panel de la clase y de la línea de vida: ninguno, interfaz, control o entidad. Se muestra como texto o como ícono. Con eso la revisión podría avisar, como sugerencia, que un actor le habla directo a una entidad.

**Norma.** UML 2.5.1 no define `«boundary»` ni `«control»`. En su perfil estándar hay un `«Entity»`, pero es para componentes (22.3). La spec tiene que decir que vienen del Proceso Unificado. Mostrarlos como ícono sí está previsto: 12.3.4.1 permite reemplazar la caja por la imagen, con el nombre abajo, si hay un solo estereotipo y no se muestran atributos ni operaciones.

**Esfuerzo.** Chico como texto, mediano con los íconos.

### F-16

**Tres cosas que las prácticas dibujan y la herramienta no**

| Qué | Hoy | Norma |
|---|---|---|
| **Terminar una línea de vida en × sin un mensaje.** El controlador termina el caso de uso y muere, sin que nadie lo destruya | No se puede: la × aparece sólo con un mensaje «Destrucción». A sí mismo se puede, pero [la × queda mal puesta](02-tecnica-errores-y-rendimiento.md#t-16) | 17.4.4.2: la × va al pie de la línea de vida. Lo obligatorio es al revés, que un mensaje de borrado termine en ella |
| **Un mensaje que entra por el borde del marco, y su respuesta que sale por ahí.** Es la forma de modelar una sola operación, como `buscarSocio(dni)`. Lo vi en prácticas de años anteriores, no en el material de 2026 | El que entra se dibuja con el círculo de «encontrado», que dice otra cosa: que no se sabe de dónde viene. La respuesta hacia afuera no se puede dibujar | 17.4.4.3: una puerta es un punto del marco donde termina el mensaje. La spec 60 las dejó afuera |
| **Varias composiciones que salen de la misma clase.** Es el dibujo habitual: la clase principal compuesta por todas las demás | Dos líneas pueden compartir un tramo sin que se note que son dos. Pasó en tres de los cinco casos, entre 44 y 78 px | 11.5.4 permite juntarlas en un árbol con un solo rombo |

El árbol ya existe para la herencia (`src/clases/ruteo.js`). Para las composiciones hace falta una condición más: lo que se escribe en el tramo común vale para todas, así que sólo se juntan las que tienen la misma multiplicidad del lado del rombo.

**Esfuerzo.** Chico la ×, que es la más frecuente: haría ésa primero. Mediano cada una de las otras dos.

---

## Los diagramas que faltan

### F-5

**Comunicación, deducida de la secuencia**

**Para qué.** Está en el programa, aunque no la vi en los prácticos ni en los finales. Muestra lo mismo que la secuencia desde otro ángulo: quién habla con quién.

**Cómo sería.** En secuencia, un botón «Ver como comunicación». Las líneas de vida pasan a ser cajas, los mensajes entre dos de ellas comparten un enlace, y cada uno lleva su número: 1, 1.1, 1.2, 2. Se acomodan las cajas y se exporta. Es el mismo camino que ya hace señales con el equivalente en bloques.

**Norma.** 17.9. A diferencia de la secuencia, acá la numeración sí está definida (17.9.1.3), con `[guarda]` para las condiciones y `*[i := 1..n]` para las repeticiones. La misma cláusula pone el límite: equivalen a secuencias simples, sin `ref` ni fragmentos. Un `opt` o un `loop` sencillo se puede pasar a guarda o repetición; con lo demás hay que avisar que no se puede.

**Se apoya en.** `ejecuciones()`, que ya sabe qué mensaje ocurre dentro de cuál. Por eso conviene arreglar antes [T-2](02-tecnica-errores-y-rendimiento.md#t-2).

**Esfuerzo.** Mediano.

### F-6

**Arquitectura: componentes y despliegue en una página**

**Para qué.** Los dos están en el programa. El integrador pide dos vistas de la arquitectura, y en los que leí fueron paquetes, que ya se puede, y despliegue. Si vas a hacer el integrador, esto sube en el orden; se puede empezar sólo por despliegue.

**Cómo sería.** Componentes con sus interfaces provistas y requeridas, puertos, nodos, dispositivos, entornos de ejecución y artefactos. Un artefacto dentro de un nodo queda desplegado ahí, con el mismo gesto que ya usan los paquetes. Entre nodos van caminos de comunicación con su nombre (`«HTTPS»`). Ejemplo inicial: un sistema web con navegador, servidor y base de datos.

**Norma.** Componentes, 11.6.4; interfaces como bolita y enchufe, 10.4.4; artefactos y `«manifest»`, 19.3.4; nodos, `«device»`, `«executionEnvironment»` y `«deploy»`, 19.4.4. Una sola página alcanza porque el Anexo A aclara que los límites entre tipos de diagrama no son estrictos; el marco sería `cmp` o `dep`. Primera regla para la revisión: un camino de comunicación sólo une lugares donde se despliega algo, como nodos, dispositivos y entornos de ejecución (19.5.2.4).

**De paso.** Con esto se pueden dibujar las vistas del modelo 4+1 y los niveles de [C4](https://c4model.com/diagrams/notation), que no exige una notación propia. No hace falta una herramienta aparte.

**Esfuerzo.** Grande.

### F-7

**Máquina de estados, y que se pueda simular**

**Para qué.** Hay un práctico entero, aparece en el oral y ayuda a justificar un patrón State. Con la misma notación se hacen los diagramas de navegación del integrador, donde cada estado es una pantalla.

**Cómo sería.** Estados con sus acciones de entrada y salida, inicial, uno o más finales, decisión, estados compuestos e historia, y transiciones `evento [guarda] / efecto`. Del material salen dos cosas que no pueden faltar: las transiciones internas (`modificar / guardar`, sin salir del estado) y el evento de tiempo (`after 2 min`). Lo que la haría distinta es simularla, como el simulador lógico: se hace clic en un evento, el estado activo cambia y queda el recorrido. También una tabla de estados por eventos, donde se ve enseguida qué evento nadie contempló.

**Norma.** 14.2.4, y 14.2.4.8 para las transiciones; las internas, 14.2.4.4; el evento de tiempo, 13.3.4; marco `stm`. Varias reglas salen directo de las restricciones: del inicial sale a lo sumo una transición, sin evento ni guarda (14.5.6.7); del final no sale ninguna (14.5.2.5); una decisión tiene al menos una entrada y una salida (14.5.6.7).

**Esfuerzo.** Grande. Se puede entregar en dos partes: primero dibujar y revisar, después simular.

### F-8

**Objetos, dentro del diagrama de clases**

**Para qué.** Está en el programa, y tampoco lo vi en la práctica. Sirven para mostrar un ejemplo concreto del modelo y comprobar que las multiplicidades cierran.

**Cómo sería.** Un elemento más en la paleta de clases, con el nombre subrayado (`c1 : Cliente`) y sus valores (`nombre = "Ana"`), y enlaces entre objetos. La revisión compara con la clase: que exista, que tenga ese atributo y que los enlaces respeten la multiplicidad.

**Norma.** 9.8.4.

**Esfuerzo.** Mediano.

### F-17

**Layout y Warnier-Orr**

**Para qué.** Son la forma de diseñar un informe: el layout muestra dónde va cada dato y el Warnier-Orr cómo se arma, por niveles. Hay un práctico y una parte del integrador. No conozco una herramienta que haga las dos cosas, y en un programa de dibujo agregar un renglón obliga a acomodar todas las llaves.

**Cómo sería.** El Warnier se escribe como una lista con sangría, un renglón por elemento con sus veces, y las llaves se dibujan solas a la altura justa. No hace falta arrastrar nada. El layout es una hoja con textos fijos y casilleros para lo variable. La revisión podría avisar:

- que falta la cabecera, el cuerpo o el pie, en el informe o en un corte de control;
- que no hay nivel de página, si el informe puede ocupar más de una;
- que un dato variable del layout no está en el Warnier, o al revés. Es lo mismo que F-12, con otro par.

**Norma.** Ninguna: no es UML ni encontré un estándar. La notación viene de los [trabajos de Warnier y de Orr](https://en.wikipedia.org/wiki/Warnier/Orr_diagram), de los años setenta, y tiene variantes: las veces se escriben `(1,n)` en unos textos y `(n veces)` en otros. La spec tiene que elegir la de la cátedra y decirlo.

**Esfuerzo.** Mediano el Warnier solo, grande con el layout.

### F-18

**Actividades**

**Para qué.** Está en el programa, con excepciones y regiones de expansión. No lo vi en los prácticos ni en los finales.

**Norma.** Cláusulas 15 y 16.

**Esfuerzo.** Grande. Lo dejaría para el final de los que faltan.

---

## Del diseño a la implementación

### F-10

**De las clases al pseudocódigo**

**Para qué.** Hay un práctico que pide el pseudocódigo derivado del diagrama. Lo que se evalúa es la navegabilidad: quién guarda una referencia a quién.

**Cómo sería.** Una ventana «Código» con el esqueleto al estilo Java, que es como se escribe en la práctica: clases, atributos, métodos vacíos y herencia. Las asociaciones salen de la navegabilidad y la multiplicidad: una flecha hacia muchos es `List<Pago>`, hacia uno es un atributo, y con flechas en los dos extremos las dos clases se guardan. Al pasar el mouse por un renglón se marca la relación de la que salió, para que sirva de explicación y no sólo de resultado. El camino inverso, pegar código y obtener el diagrama, es bastante más difícil: lo dejaría para después de ver si se usa.

**Un caso para definir en la spec.** En las prácticas las composiciones van sin flecha, y aun así el todo tiene la lista de sus partes. Para UML, sin flecha ni cruz la navegabilidad no está dicha.

**Norma.** UML no define cómo se pasa a código, así que la spec tiene que escribir su propia tabla de equivalencias y citar la versión del lenguaje.

**Esfuerzo.** Mediano sólo de ida. Grande con la vuelta.

---

## Todo el trabajo junto

### F-11

**Varios diagramas en un mismo trabajo**

**Para qué.** Un trabajo práctico tiene un diagrama de secuencia por caso de uso, y varios más si se separan partes con `ref`. Hoy cada herramienta recuerda uno solo: para pasar de uno a otro hay que guardar el archivo y abrir el siguiente, y si te olvidás de guardar y cerrás, lo perdés.

**Cómo sería, de a pasos.**

1. En cada herramienta, «Mis diagramas»: crear, renombrar, duplicar y borrar, todo en el navegador.
2. Un «trabajo» que junta los de todas las herramientas, se ve en la portada y se guarda en un solo archivo.
3. Exportar todas las imágenes juntas.

**Lo que comprobé.** En el sitio las páginas comparten el almacenamiento, así que la portada puede mostrar todo. Con doble clic depende del navegador: Chromium lo comparte entre los archivos de una carpeta; Firefox, con su configuración de fábrica, le da a cada archivo el suyo. Por eso el camino principal tiene que ser el archivo del trabajo, y lo guardado en el navegador una comodidad. El espacio alcanza: los ejemplos UML ocupan entre 1,5 y 3,6 KB cada uno.

**De paso** resuelve de fondo el problema de las dos pestañas ([T-1](02-tecnica-errores-y-rendimiento.md#t-1)).

**Norma.** No aplica: es un formato propio. Conviene hacer antes [T-5](02-tecnica-errores-y-rendimiento.md#t-5), para que las versiones viejas avisen cuando no entienden un archivo.

**Esfuerzo.** Mediano el primer paso, grande completo.

### F-12

**Comparar los diagramas entre sí**

**Para qué.** El error más caro, según el material de la materia, es que la secuencia llame a una operación que no está en el diagrama de clases. Es también el más fácil de cometer, porque los dos se dibujan por separado, y se puede comprobar automáticamente.

**Cómo sería.** En secuencia, «Comparar con clases». Para cada línea de vida `c : Cuenta`, que la clase exista. Para cada llamada, que la clase que la recibe (o una de la que hereda) tenga esa operación, con esa cantidad de argumentos. Como sugerencia, qué operaciones no aparecen en ninguna secuencia. Cada observación, con un botón para agregar la operación que falta.

**Lo que comprobé.** Hice un prototipo y lo pasé por 14 secuencias de cinco casos resueltos: 140 mensajes. Encontró una llamada a una operación que no estaba en su clase, en un caso ya resuelto, y cinco operaciones que ninguna secuencia usa. También mostró qué tiene que contemplar:

- **Las listas.** `LP(*) : Pago` es la colección, no un pago: recibe `get`, `add` y `remove`, que no van en la clase `Pago`. En cambio `LP(i)` sí es un pago.
- **Los argumentos abreviados.** `create(…)` no es un error.
- **Una secuencia de otro caso de uso.** Si sus clases no están en ese diagrama, corresponde un solo aviso y no uno por mensaje.
- **No pedir una relación dibujada entre quien llama y quien recibe.** Lo probé y los 10 avisos que dio eran falsos: el objeto llegaba por parámetro, lo devolvía otra llamada o se acababa de crear.

**Norma.** La operación de un mensaje tiene que existir y llevar el mismo nombre, y sus argumentos corresponder a los parámetros (17.12.18.7, `signature_refer_to` y `signature_is_operation_request`). La sintaxis de la línea de vida es 17.3.4.

**Se apoya en.** Una función sin DOM, con pruebas unitarias, como las de `reglas.js`. No necesita esperar a F-11: puede abrir un archivo de clases o, si el navegador lo permite, leer el último que quedó guardado.

**Esfuerzo.** Mediano.

### F-13

**La descripción del caso de uso y las tarjetas CRC**

**Para qué.** Son la parte escrita de la realización de un caso de uso. Van juntas en los prácticos, en el integrador y en el final, y hoy hay que hacerlas en otro programa.

**Cómo sería la descripción.** Un formulario en el panel del caso de uso: actores, precondición, poscondición, camino estándar numerado y caminos alternativos enganchados a un paso (`3.a`), que terminan o vuelven a otro. Los números se corrigen solos al insertar un paso, que es donde a mano se rompen las referencias. La revisión avisa si un alternativo apunta a un paso que no existe. Se copia como texto o como tabla para pegar en el informe.

**Cómo serían las tarjetas.** Nombre, propósito, responsabilidades y colaboradores. Los nombres pueden salir del diagrama de clases y los colaboradores, de la secuencia: son las clases a las que esa clase le manda mensajes. Las responsabilidades se escriben a mano, porque van en palabras y no como métodos. Se exportan como imagen, igual que un diagrama.

**Norma.** UML admite describir un caso con texto, precondiciones y poscondiciones (18.1.3.1), y no fija una plantilla: la spec tiene que decir cuál se toma. Las tarjetas CRC no son de UML; la fuente es el [artículo de Beck y Cunningham de 1989](https://c2.com/doc/oopsla89/paper.html), donde llevan nombre, responsabilidades y colaboradores. El propósito es un agregado de la cátedra.

**Esfuerzo.** Mediano cada una.

---

## Más adelante o para otra materia

### F-9

**De las clases a las tablas**

**Para qué.** En Resistencia es tema de Base de Datos, no de Diseño, así que bajó en el orden. Lo que cuesta es decidir: qué hacer con una herencia, dónde va la clave foránea, cuándo hace falta una tabla intermedia.

**Cómo sería, en dos etapas.**

1. En clases, una ventana «Tablas» que propone el modelo relacional y muestra cada decisión para poder cambiarla: una tabla por jerarquía, por clase o por clase concreta; clave propia o natural; tabla intermedia para muchos a muchos. Con el porqué al lado, como el paso a paso del LGR, y el SQL para copiar.
2. Una página de modelo de datos para dibujar tablas y relaciones, que se pueda abrir desde lo anterior.

**Norma.** El atributo que identifica se marca con `{id}` (9.5.4), que la herramienta ya acepta, y la norma misma da como ejemplo usarlo de clave primaria (9.5.3). El SQL seguiría [ISO/IEC 9075:2023](https://www.iso.org/standard/76583.html). Para dibujar las tablas UML no es la norma: la formal es IDEF1X ([ISO/IEC/IEEE 31320-2:2012](https://www.iso.org/standard/60614.html), confirmada en 2024). La «pata de gallo», que es la más usada, no tiene una norma que yo haya encontrado, y la spec tendría que decirlo.

**Esfuerzo.** Mediano la primera etapa, grande la segunda. La primera sola ya cubre lo que más se pide.

### F-14

**Procesos con BPMN**

No está en el programa de Resistencia; sí en el de Buenos Aires. Es otra notación entera, así que la haría sólo si te la piden en otra materia. Si se hace, [BPMN 2.0.2](https://www.omg.org/spec/BPMN/) facilita elegir el alcance: define una subclase de conformidad, «Descriptive», que limita qué elementos hay que tener. No llegué a leer esa lista en la norma; hay que hacerlo antes de escribir la spec. Para tu materia, lo que corresponde son las actividades de UML ([F-18](#f-18)).

**Esfuerzo.** Grande.

### F-15

**Detalles de notación y de comodidad**

| Qué | Para qué | Nota |
|---|---|---|
| Chupetín y enchufe para interfaces en clases | Mostrar en poco lugar qué ofrece y qué necesita una clase | 10.4.4. La spec 59 lo dejó afuera; haría falta igual para F-6 |
| `{xor}` entre dos asociaciones | Un pago es con tarjeta **o** en efectivo | 7.6.4, figura 7.16 |
| `{disjoint, complete}` en una generalización | Decir si puede haber otro subtipo. Está en el programa | 9.7.4. La spec 59 lo dejó afuera |
| Punta de flecha del actor al caso de uso | Marcar quién lo inicia. La usan los integradores que leí, no el resto del material | 11.5.4 la permite |
| Copiar en una pestaña y pegar en otra | Reusar clases entre diagramas | Hoy lo copiado vive en la memoria de la página |
| Guías al arrastrar | Alinear a ojo sin usar los botones | |
| Buscar un elemento por nombre | Diagramas grandes | |

## Para las otras herramientas

No era el foco, pero esto apareció al revisarlas.

| Herramienta | Qué agregaría | Esfuerzo |
|---|---|---|
| Señales | Entender `1/2`, `2*3` y `0,5` como números. Hoy quedan como texto, y Δ no se calcula aunque todo sea numérico; con `0.5` sí | Chico |
| Respuesta en frecuencia | Guardar y abrir, y exportar a SVG. Hoy sólo baja PNG y recuerda lo último | Mediano |
| LGR y respuesta en frecuencia | Pasar la misma función de una a la otra. Hoy no se conocen | Chico |
| Simulador | Mapa de Karnaugh junto a la expresión simplificada, y diagrama de tiempos para los circuitos con reloj | Mediano |

## Lo que dejaría afuera

- **Prototipos de pantalla.** Se piden en el integrador y en el final, y valen puntos. Pero un buen editor de pantallas es otro producto y no aprovecha nada de lo que hay.
- **DFD y diagramas de estructura.** Salieron del programa en 2026.
- **Cuentas, nube o edición en simultáneo.** Necesitan un servidor. Rompe la regla de un solo archivo que funciona sin internet.
- **Corrección automática del diseño.** La revisión dice si se respeta la notación, no si el modelo es bueno, y la spec 57 lo aclara. Mezclarlo haría perder la confianza en lo que sí es seguro.

## Orden y dependencias

| Etapa | Qué | Depende de |
|---|---|---|
| 1 | F-1, F-2 y F-16 | Nada |
| 2 | F-12 comparar secuencia y clases | El cambio de F-2 en los parámetros |
| 3 | F-13 descripción y tarjetas CRC | Nada |
| 4 | F-7 máquina de estados y F-3 patrones | Nada |
| 5 | F-17 Warnier-Orr y layout, y F-10 pseudocódigo | Nada |
| 6 | F-6 despliegue y componentes, y F-11 varios diagramas | T-5 para F-11 |
| 7 | F-5 comunicación, F-8 objetos, F-4 clases de análisis y F-18 actividades | T-2 para F-5 |
| Sin fecha | F-9 tablas y F-14 BPMN | Que los pida otra materia |

El orden está pensado para el final. Para quien esté haciendo el integrador, F-17 y F-6 pasan adelante de F-7.
