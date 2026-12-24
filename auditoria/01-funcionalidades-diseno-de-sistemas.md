# 01 · Funcionalidades: qué agregar para Diseño de Sistemas

> Parte de la [auditoría de diciembre de 2026](00-INDICE.md). Foto de `main` en el commit `587f419`. No cambia código.

## En resumen

Hoy uni-tools cubre tres de los diagramas de la materia: casos de uso, clases y secuencia. Los programas que encontré piden además comunicación, arquitectura (componentes y despliegue), datos, máquinas de estados, objetos y procesos. Y uno pone como criterio de evaluación que los modelos sean coherentes entre sí.

Mi recomendación, en orden:

1. **Cuatro mejoras chicas a lo que ya está**, que sirven desde el primer trabajo práctico: copiar el diagrama como imagen ([F-1](#f-1)), más reglas en la revisión ([F-2](#f-2)), plantillas de patrones ([F-3](#f-3)) y clases de análisis ([F-4](#f-4)).
2. **Comunicación, deducida de la secuencia** ([F-5](#f-5)). La piden los tres programas y los datos ya están dibujados.
3. **Arquitectura** ([F-6](#f-6)) y **máquina de estados** ([F-7](#f-7)), como dos páginas nuevas.
4. **Varios diagramas en un mismo trabajo** ([F-11](#f-11)) y **compararlos entre sí** ([F-12](#f-12)). Es donde uni-tools puede dar algo que un programa de dibujo no da, porque sabe qué es cada cosa.
5. **De las clases a las tablas** ([F-9](#f-9)).

Antes de cualquiera conviene arreglar los cuatro errores graves del [documento 02](02-tecnica-errores-y-rendimiento.md). Sobre todo T-2: la comunicación se apoya en el mismo cálculo.

## Qué pide la materia

No sé en qué facultad cursás. Usé tres programas públicos de Diseño de Sistemas de la UTN. Los de Buenos Aires y Rosario son del plan 2023; el de Córdoba es de 2020, con el plan anterior, pero es el único que encontré con el cronograma semana por semana. Si el tuyo es otro, la tabla cambia, y con ella el orden.

| Tema | [Buenos Aires, plan 2023](https://www.frba.utn.edu.ar/wp-content/uploads/2023/11/Diseno_de_sistemas_de_Informacion_23.pdf) | [Rosario, plan 2023](https://www.frro.utn.edu.ar/ordenanzas/archivo/9113/) | [Córdoba, 2020](https://www.institucional.frc.utn.edu.ar/sistemas/noticias/ACA/Modalidades/2020/AD2_dsi__2020.pdf) | Hoy en uni-tools |
|---|---|---|---|---|
| Clases | Unidad 2 | Unidad 2, «de diseño» | De análisis y de diseño | Sí |
| Secuencia | Unidad 2 | Unidad 2, también «de sistema» | Sí | Sí |
| Casos de uso | No lo nombra | Realización con GRASP | Sí; los prácticos parten de su especificación escrita | El diagrama sí; el texto no |
| Comunicación (antes «colaboración») | Unidad 2 | Unidad 2 | 5 semanas del cronograma | **No** |
| Patrones y GRASP | Unidad 3 | Unidades 2 y 5 | 5 semanas | A mano |
| Arquitectura | Unidades 2 y 6: componentes, despliegue, 4+1 | Unidad 6 | Unidad 3, con 4 semanas de práctica de vistas | **No** |
| Datos: entidad-relación y pasaje de objetos a tablas | Unidades 2 y 5 | Unidad 2 | Unidad 2 | **No** |
| Máquina de estados | No la nombra | No la nombra | 4 semanas | **No** |
| Objetos | Unidad 2 | No los nombra | No los nombra | **No** |
| Procesos | Unidad 2, «UML y BPMN» | Contenido mínimo | «Diseño de Procedimientos» | **No** |
| De diseño a código y al revés | No lo nombra | Unidad 2 | En la implementación del proyecto | **No** |
| Coherencia entre modelos | «Complementariedad de las herramientas» | «Verificación y Validación del Diseño» | Criterio de evaluación | Cada diagrama por separado |

El criterio de Córdoba es textual: «Consistencia entre cada uno de los modelos que se van desarrollando». Los contenidos mínimos del plan 2023, comunes a todas las regionales, están en la [Ordenanza 1877](https://www.frba.utn.edu.ar/wp-content/uploads/2023/09/1877.pdf).

**Sobre el esfuerzo.** Es relativo. **Chico**: una función o un módulo. **Mediano**: varios módulos con pruebas nuevas. **Grande**: una página nueva. Como vara, de las tres páginas UML la de casos de uso tiene 289 líneas de JavaScript propias, la de clases 518 y la de secuencia 583, sobre 986 comunes que ya están en `src/uml/`.

**Sobre las normas.** Las cláusulas son de [UML 2.5.1](https://www.omg.org/spec/UML/2.5.1/) (OMG, formal/2017-12-05), que sigue siendo la última publicada. La OMG tiene abierta una [revisión para la 2.6](https://issues.omg.org/issues/task-force/UMLR?view=ALL), sin publicar. Leí el texto de cada cláusula que cito, en una copia pública de la norma: el sitio de la OMG rechaza las descargas automáticas.

---

## Para hacer ya, sobre lo que está

### F-1

**Copiar el diagrama como imagen, e imprimirlo bien**

**Para qué.** Todo diagrama termina en un informe. Hoy hay que descargar el PNG, buscarlo e insertarlo, y repetirlo con cada corrección.

**Cómo sería.** Un botón «Copiar» junto a SVG y PNG que deja la imagen en el portapapeles, lista para pegar. Y una hoja de estilos de impresión que muestre sólo el diagrama, ajustado a la página, para poder guardarlo como PDF.

**Lo que comprobé.** Copiar anda con la política de seguridad actual en Chromium y Firefox, tanto en el sitio como con doble clic (al Chromium automatizado tuve que darle el permiso). Imprimir hoy saca la pantalla entera: la paleta, el panel y medio diagrama cortado.

**Norma.** No es notación.

**Esfuerzo.** Chico. `descargarPNG()` ya arma la imagen: falta mandarla a `navigator.clipboard.write()`.

### F-2

**Más reglas en la revisión**

Son errores comunes que hoy pasan sin aviso. Los probé uno por uno.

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

**Para qué.** Los patrones están en los tres programas. Buenos Aires y Córdoba piden además justificar la decisión, no sólo dibujarla.

**Cómo sería.** En clases, un botón «Patrones» con la lista por familia: creacionales, estructurales, de comportamiento y GRASP. Cada uno con el problema que resuelve, cuándo no conviene y los papeles que participan. «Insertar» pega las clases con el papel como nombre, para renombrarlas. Aparte, un elemento «Colaboración» para marcar en el diagrama final dónde está aplicado el patrón y qué clase cumple cada papel, que es lo que después se defiende.

**Norma.** UML lo prevé: «Collaborations are one way that UML may be used to capture design patterns» (11.7.1). La notación es una elipse punteada con el nombre y una línea a cada clase, con el papel escrito (11.7.4). El catálogo no es de una norma: es el de Gamma y otros, y para GRASP el de Larman, los dos en la bibliografía de esos programas. Los textos tienen que ser propios.

**Se apoya en.** El pegado con identificadores nuevos (`src/comun/portapapeles.js`).

**Esfuerzo.** Chico para las plantillas, mediano si se suma el elemento «Colaboración». Lo que lleva trabajo es escribir bien cada ficha. Se puede empezar con seis: Strategy, State, Observer, Adapter, Factory Method y Composite.

### F-4

**Clases de análisis: interfaz, control y entidad**

**Para qué.** El cronograma de Córdoba incluye la «Realización de CU de análisis» con clases de análisis, y en su bibliografía obligatoria está *El Proceso Unificado de Desarrollo*, de donde salen estos [tres tipos de clase](https://home.iscte-iul.pt/~hro/RUPSmallProjects/core.base_rup/guidances/guidelines/analysis_class_7E97273E.html). Hoy en clases se puede escribir `«boundary»` a mano. En una línea de vida queda como parte del nombre, y en ninguna de las dos aparece el ícono.

**Cómo sería.** Un selector en el panel de la clase y de la línea de vida: ninguno, interfaz, control o entidad. Se muestra como texto o como ícono. Con eso la revisión podría avisar, como sugerencia, que un actor le habla directo a una entidad.

**Norma.** UML 2.5.1 no define `«boundary»` ni `«control»`. En su perfil estándar hay un `«Entity»`, pero es para componentes (22.3). La spec tiene que decir que vienen del Proceso Unificado. Mostrarlos como ícono sí está previsto: 12.3.4.1 permite reemplazar la caja por la imagen, con el nombre abajo, si hay un solo estereotipo y no se muestran atributos ni operaciones.

**Esfuerzo.** Chico como texto, mediano con los íconos.

---

## Los diagramas que faltan

### F-5

**Comunicación, deducida de la secuencia**

**Para qué.** Está en los tres programas (en dos, con el nombre viejo de «colaboración») y en Córdoba ocupa cinco semanas. Muestra lo mismo que la secuencia desde otro ángulo: quién habla con quién.

**Cómo sería.** En secuencia, un botón «Ver como comunicación». Las líneas de vida pasan a ser cajas, los mensajes entre dos de ellas comparten un enlace, y cada uno lleva su número: 1, 1.1, 1.2, 2. Se acomodan las cajas y se exporta. Es el mismo camino que ya hace señales con el equivalente en bloques.

**Norma.** 17.9. A diferencia de la secuencia, acá la numeración sí está definida (17.9.1.3), con `[guarda]` para las condiciones y `*[i := 1..n]` para las repeticiones. La misma cláusula pone el límite: equivalen a secuencias simples, sin `ref` ni fragmentos. Un `opt` o un `loop` sencillo se puede pasar a guarda o repetición; con lo demás hay que avisar que no se puede.

**Se apoya en.** `ejecuciones()`, que ya sabe qué mensaje ocurre dentro de cuál. Por eso conviene arreglar antes [T-2](02-tecnica-errores-y-rendimiento.md#t-2).

**Esfuerzo.** Mediano.

### F-6

**Arquitectura: componentes y despliegue en una página**

**Para qué.** Está en los tres programas, y en Buenos Aires los dos diagramas figuran por su nombre. También sirve para integración de sistemas: qué se conecta con qué, y por qué protocolo.

**Cómo sería.** Componentes con sus interfaces provistas y requeridas, puertos, nodos, dispositivos, entornos de ejecución y artefactos. Un artefacto dentro de un nodo queda desplegado ahí, con el mismo gesto que ya usan los paquetes. Entre nodos van caminos de comunicación con su nombre (`«HTTPS»`). Ejemplo inicial: un sistema web con navegador, servidor y base de datos.

**Norma.** Componentes, 11.6.4; interfaces como bolita y enchufe, 10.4.4; artefactos y `«manifest»`, 19.3.4; nodos, `«device»`, `«executionEnvironment»` y `«deploy»`, 19.4.4. Una sola página alcanza porque el Anexo A aclara que los límites entre tipos de diagrama no son estrictos; el marco sería `cmp` o `dep`. Primera regla para la revisión: un camino de comunicación sólo une lugares donde se despliega algo, como nodos, dispositivos y entornos de ejecución (19.5.2.4).

**De paso.** Con esto se pueden dibujar las vistas del modelo 4+1 y los niveles de [C4](https://c4model.com/diagrams/notation), que no exige una notación propia. No hace falta una herramienta aparte.

**Esfuerzo.** Grande.

### F-7

**Máquina de estados, y que se pueda simular**

**Para qué.** Córdoba le dedica cuatro semanas. Además ayuda a justificar un patrón State.

**Cómo sería.** Estados con sus acciones de entrada y salida, inicial, final, decisión, estados compuestos e historia, y transiciones `evento [guarda] / efecto`. Lo que la haría distinta es simularla, como el simulador lógico: se hace clic en un evento, el estado activo cambia y queda el recorrido. También una tabla de estados por eventos, donde se ve enseguida qué evento nadie contempló.

**Norma.** 14.2.4, y 14.2.4.8 para las transiciones; marco `stm`. Varias reglas salen directo de las restricciones: del inicial sale a lo sumo una transición, sin evento ni guarda (14.5.6.7); del final no sale ninguna (14.5.2.5); una decisión tiene al menos una entrada y una salida (14.5.6.7).

**Esfuerzo.** Grande. Se puede entregar en dos partes: primero dibujar y revisar, después simular.

### F-8

**Objetos, dentro del diagrama de clases**

**Para qué.** Buenos Aires los pide. Sirven para mostrar un ejemplo concreto del modelo y comprobar que las multiplicidades cierran.

**Cómo sería.** Un elemento más en la paleta de clases, con el nombre subrayado (`c1 : Cliente`) y sus valores (`nombre = "Ana"`), y enlaces entre objetos. La revisión compara con la clase: que exista, que tenga ese atributo y que los enlaces respeten la multiplicidad.

**Norma.** 9.8.4.

**Esfuerzo.** Mediano.

---

## Del diseño a la implementación

### F-9

**De las clases a las tablas**

**Para qué.** El pasaje de objetos a base relacional está en los tres programas, y el diagrama entidad-relación en Buenos Aires. Lo que cuesta es decidir: qué hacer con una herencia, dónde va la clave foránea, cuándo hace falta una tabla intermedia.

**Cómo sería, en dos etapas.**

1. En clases, una ventana «Tablas» que propone el modelo relacional y muestra cada decisión para poder cambiarla: una tabla por jerarquía, por clase o por clase concreta; clave propia o natural; tabla intermedia para muchos a muchos. Con el porqué al lado, como el paso a paso del LGR, y el SQL para copiar.
2. Una página de modelo de datos para dibujar tablas y relaciones, que se pueda abrir desde lo anterior.

**Norma.** El atributo que identifica se marca con `{id}` (9.5.4), que la herramienta ya acepta, y la norma misma da como ejemplo usarlo de clave primaria (9.5.3). El SQL seguiría [ISO/IEC 9075:2023](https://www.iso.org/standard/76583.html). Para dibujar las tablas UML no es la norma: la formal es IDEF1X ([ISO/IEC/IEEE 31320-2:2012](https://www.iso.org/standard/60614.html), confirmada en 2024). La «pata de gallo», que es la más usada, no tiene una norma que yo haya encontrado, y la spec tendría que decirlo.

**Esfuerzo.** Mediano la primera etapa, grande la segunda. La primera sola ya cubre lo que más se pide.

### F-10

**De las clases al código**

**Para qué.** Rosario lo pide en los dos sentidos: «Transformación de Diseño a Código. Transformación de Código a Diseño».

**Cómo sería.** Una ventana «Código» con el esqueleto en Java: clases, atributos, métodos vacíos, herencia, interfaces, y las asociaciones como atributos según su navegabilidad y multiplicidad (`List<Cuenta>`). De ahí se puede sumar otro lenguaje, o texto de PlantUML y Mermaid para un README. El camino inverso, pegar código y obtener el diagrama, es bastante más difícil: lo dejaría para después de ver si se usa.

**Norma.** UML no define cómo se pasa a código, así que la spec tiene que escribir su propia tabla de equivalencias y citar la versión del lenguaje.

**Esfuerzo.** Mediano sólo de ida. Grande con la vuelta.

---

## Todo el trabajo junto

### F-11

**Varios diagramas en un mismo trabajo**

**Para qué.** Un trabajo práctico tiene un diagrama de secuencia por caso de uso. Hoy cada herramienta recuerda uno solo: para pasar de uno a otro hay que guardar el archivo y abrir el siguiente, y si te olvidás de guardar y cerrás, lo perdés.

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

**Para qué.** Es un criterio de evaluación, y una buena parte se puede comprobar automáticamente. Un error fácil de cometer es mandar un mensaje que ninguna clase tiene como operación.

**Cómo sería.** En secuencia, «Comparar con clases». Para cada línea de vida `c : Cuenta`, que la clase exista. Para cada llamada, que la clase que la recibe (o una de la que hereda) tenga esa operación, con esa cantidad de argumentos. Como sugerencia: que haya una relación entre quien llama y quien recibe, y qué operaciones no aparecen en ninguna secuencia. Cada observación con un botón para agregar la operación que falta.

**Norma.** La operación de un mensaje tiene que existir y llevar el mismo nombre, y sus argumentos corresponder a los parámetros (17.12.18.7, `signature_refer_to` y `signature_is_operation_request`). La sintaxis de la línea de vida es 17.3.4.

**Se apoya en.** Una función sin DOM, con pruebas unitarias, como las de `reglas.js`. No necesita esperar a F-11: puede abrir un archivo de clases o, si el navegador lo permite, leer el último que quedó guardado.

**Esfuerzo.** Mediano.

### F-13

**La especificación escrita de cada caso de uso**

**Para qué.** El diagrama es la mitad del trabajo. La otra es el texto: actores, precondiciones, flujo normal, alternativas y poscondiciones. En Córdoba, por ejemplo, los prácticos parten de esa especificación.

**Cómo sería.** Un formulario en el panel del caso de uso, con pasos numerados y alternativas que se enganchan a un paso, y exportación a texto para pegar en el informe. Los puntos de extensión que ya se dibujan se podrían elegir entre esos pasos.

**Norma.** UML admite describir un caso con texto, precondiciones y poscondiciones (18.1.3.1), y no fija una plantilla. La spec tiene que decir cuál se toma.

**Esfuerzo.** Mediano.

---

## Más adelante

### F-14

**Procesos con BPMN**

«Diseño de Procesos» es contenido mínimo del plan 2023 y Buenos Aires nombra BPMN. Es otra notación entera, así que la dejaría para el final. Si se hace, [BPMN 2.0.2](https://www.omg.org/spec/BPMN/) facilita elegir el alcance: define una subclase de conformidad, «Descriptive», que limita qué elementos hay que tener. No llegué a leer esa lista en la norma; hay que hacerlo antes de escribir la spec. La alternativa son las actividades de UML (cláusulas 15 y 16), que aprovechan más código pero no son lo que nombra el programa.

**Esfuerzo.** Grande.

### F-15

**Detalles de notación y de comodidad**

| Qué | Para qué | Nota |
|---|---|---|
| Chupetín y enchufe para interfaces en clases | Mostrar en poco lugar qué ofrece y qué necesita una clase | 10.4.4. La spec 59 lo dejó afuera; haría falta igual para F-6 |
| `{xor}` entre dos asociaciones | Un pago es con tarjeta **o** en efectivo | 7.6.4, figura 7.16 |
| `{disjoint, complete}` en una generalización | Decir si puede haber otro subtipo | 9.7.4. La spec 59 lo dejó afuera |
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

- **Prototipos de pantalla.** Los programas los piden, pero un buen editor de pantallas es otro producto y no aprovecha nada de lo que hay.
- **Cuentas, nube o edición en simultáneo.** Necesitan un servidor. Rompe la regla de un solo archivo que funciona sin internet.
- **Corrección automática del diseño.** La revisión dice si se respeta la notación, no si el modelo es bueno, y la spec 57 lo aclara. Mezclarlo haría perder la confianza en lo que sí es seguro.

## Orden y dependencias

| Etapa | Qué | Depende de |
|---|---|---|
| 1 | F-1, F-2, F-4 y las primeras fichas de F-3 | Nada |
| 2 | F-5 comunicación | T-2 |
| 3 | F-6 arquitectura y F-7 estados | Nada |
| 4 | F-11 varios diagramas y F-12 comparación | T-5 para F-11 |
| 5 | F-9 tablas, primera etapa | Nada |
| 6 | F-8, F-10, F-13 | Nada |
| 7 | F-9 segunda etapa y F-14 | Ver si se usó lo anterior |

El orden cambia con tu cursada: si ya te piden el modelo de datos, F-9 pasa adelante de F-6 y F-7.
