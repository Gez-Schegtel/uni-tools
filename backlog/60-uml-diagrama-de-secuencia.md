# Spec 60 — UML: Diagrama de Secuencia

- **ID:** `SPEC-60`
- **Estado:** ✅ Completada
- **Origen:** Pedido del dueño, 2026-12-22 («escribir una spec para hacer diagramas de secuencia»)
- **Prioridad:** Alta
- **Esfuerzo estimado:** Alto
- **Depende de:** `SPEC-57`
- **Archivos afectados:** `src/uml/`, `src/secuencia/`, `uml-secuencia.html`, pruebas

---

## 1. Historia de Usuario

> **Como** estudiante que explica cómo colaboran los objetos,
> **quiero** poner líneas de vida y mensajes y que las barras de ejecución se acomoden solas,
> **para** ocuparme de la interacción y no de alinear rectangulitos.

---

## 2. Normativa

**Norma:** OMG UML 2.5.1 (`formal/2017-12-05`), cláusula **17 Interactions**; diagramas de secuencia en **17.8**. Lo común está en `SPEC-57`.

### 2.1 Notación

| Elemento | Qué pide la norma | Cómo se dibuja |
|---|---|---|
| Marco | Rectángulo con `sd` y el nombre en un pentágono arriba a la izquierda (17.2.4). | Se ajusta solo al dibujo; se puede ocultar. |
| Línea de vida | Cabeza rectangular y línea vertical, que **puede** ser rayada. Rótulo `[nombre['['selector']']][: tipo][ref …]` o `self`; no puede quedar vacío (17.3.4). | Línea rayada. |
| Ejecución | Rectángulo angosto, gris o blanco, sobre la línea; si se superponen, corridos (17.2.4). | Se deduce de los mensajes. |
| Mensaje sincrónico | Línea continua, punta **llena** (17.4.4). | Igual. |
| Mensaje asincrónico | Línea continua, punta **abierta** (17.4.4). | Igual. |
| Respuesta | Línea **rayada**, punta abierta o llena (17.4.4). | Abierta, para distinguirla de la llamada. |
| Creación | Línea **rayada**, punta abierta, hasta la **cabeza** de la línea creada (17.4.4, 17.8). | La cabeza baja a la altura del mensaje. |
| Destrucción | El mensaje termina en una **×** en la línea de vida (17.4.4). | La línea de vida se corta ahí. |
| Perdido y encontrado | Un círculo negro chico en la punta (perdido) o en el arranque (encontrado) (17.4.4). | Igual. |
| Fragmento combinado | Rectángulo con el operador en un pentágono; los operandos se separan con una línea **rayada** horizontal; la guarda va entre corchetes (17.6.4). | Igual. |
| Uso de interacción | Lo mismo con `ref` y el nombre adentro (17.7.4). | Igual. |
| Invariante de estado | Texto entre llaves sobre la línea de vida (17.2.4). | Igual. |

### 2.2 Operadores (17.6.3 y 17.6.4)

`alt`, `opt`, `loop`, `break`, `par`, `seq`, `strict`, `critical`, `neg`, `assert`, `ignore`, `consider`. El `loop` se escribe `loop`, `loop(n)` o `loop(mín,máx)`; `ignore` y `consider` llevan la lista de mensajes entre llaves. La guarda `else` es la negación de las demás.

### 2.3 Reglas

| Regla | Cláusula | Qué hace la herramienta |
|---|---|---|
| Un mensaje va horizontal o hacia **abajo**, nunca hacia arriba. | 17.4.4 | Los mensajes entre dos líneas son horizontales; a sí mismo, baja. |
| `opt`, `loop`, `break`, `assert` y `neg` tienen **un solo** operando. | 17.12.3 | El panel no deja agregar otro; un archivo que lo traiga se marca. |
| `break` cubre todas las líneas de vida del fragmento que lo contiene. | 17.6.3.9, 17.12.3 | Lo avisa la revisión. |
| En `loop(mín,máx)`, máx es mayor o igual que mín o `*`. | 17.6.4.9 | Lo avisa la revisión. |
| El rótulo de la línea de vida no puede estar vacío. | 17.3.4 | Lo avisa la revisión. |
| `ignore` y `consider` necesitan su lista de mensajes. | 17.6.4.4 | Lo avisa la revisión. |
| Nada le pasa a un objeto antes de su creación ni después de su destrucción. | 17.4.3, 17.4.4 | Lo avisa la revisión. |
| La sintaxis de los rótulos de mensaje, de pedido y de respuesta. | 17.4.4 | Lo avisa la revisión. |

En un `alt`, que dos operandos no tengan guarda es válido (se toma como verdadera, 17.6.3.7), pero casi siempre es un olvido: se avisa como **sugerencia**, no como error.

La norma **no** define numeración de mensajes en los diagramas de secuencia (17.4.4; la figura 17.10 la usa sin explicarla y la OMG lo tiene abierto, UMLR-666), así que no se ofrece.

### 2.4 Lo que queda afuera

Las puertas (gates) quedaron afuera acá y se agregaron en la `SPEC-64`. Siguen afuera: corregiones, continuaciones, observaciones y restricciones de tiempo y de duración, orden general, descomposición de líneas de vida, y mensajes en diagonal que se adelantan unos a otros.

---

## 3. Interacción

- Paleta: línea de vida (`L`), actor (`A`), fragmento (`F`), uso de interacción (`R`), invariante (`I`), nota (`N`).
- Un mensaje se tira de una línea a otra, a la altura donde se quiere; se arrastra para arriba y para abajo para cambiar el orden. Si se suelta fuera de toda línea queda perdido.
- Las ejecuciones salen de los mensajes: una llamada sincrónica abre una y su respuesta la cierra. En un mensaje asincrónico se elige en el panel.
- «Hacer lugar» y «Compactar» separan o juntan los mensajes sin cambiar el orden.

---

## 4. Plan de Pruebas

- Unitarias: ejecuciones (llamada y respuesta, anidadas, a sí mismo, sin respuesta), sintaxis de los rótulos de la norma, reglas de 2.3.
- De navegador: trazo y punta de cada mensaje en la hoja y en el SVG; la cabeza de la línea creada a la altura del mensaje; la × y el corte; los operandos; arrastrar un mensaje cambia el orden y las ejecuciones se rehacen; deshacer.

---

## 5. Criterios de Aceptación

- [x] Se pueden dibujar los elementos de 2.1 y los operadores de 2.2 con su notación.
- [x] Las barras de ejecución se acomodan solas al mover un mensaje.
- [x] La revisión detecta los casos de 2.3 y cita la cláusula.
- [x] El ejemplo que trae la página no tiene ninguna observación.
