# Spec 63 — Errores de la auditoría de diciembre

- **ID:** `SPEC-63`
- **Estado:** ✅ Completada
- **Origen:** Pedido del dueño, 2026-12-25 («hacé todas las mejoras que creas pertinentes»), sobre [`auditoria/02`](../auditoria/02-tecnica-errores-y-rendimiento.md)
- **Prioridad:** Alta
- **Esfuerzo estimado:** Medio
- **Archivos afectados:** `src/comun/`, `src/uml/`, `src/secuencia/`, `src/lgr/`, `src/frecuencia/`, `src/bloque/`, pruebas

---

## 1. Historia de Usuario

> **Como** estudiante que hace sus prácticos en el navegador,
> **quiero** no perder lo que dibujé y que la revisión no me marque como mal algo que está bien,
> **para** poder confiar en la herramienta.

---

## 2. Normativa

**Norma:** OMG UML 2.5.1 (`formal/2017-12-05`), sólo para `T-2`. Lo demás es comportamiento de la página.

| Regla | Cláusula | Cómo se cumple |
|---|---|---|
| De un `alt` se ejecuta a lo sumo un operando. | 17.6.3.7 | Dos mensajes de operandos distintos del mismo `alt` se tratan como incompatibles: cada operando puede tener su respuesta, su creación o su destrucción. |
| Un `break` se ejecuta **en lugar** de lo que queda del fragmento que lo contiene. | 17.6.3.9 | Lo de adentro del `break` es incompatible con lo que sigue en ese fragmento (y en el mismo operando), no con lo que sigue afuera de él. |

`exclusiones()` (`src/secuencia/reglas.js`) devuelve la función que decide si dos mensajes se excluyen, y de ella salen el emparejado de respuestas, las barras, la vida de cada línea y las reglas de creación y destrucción.

---

## 3. Qué se arregló

| Ref. | Error | Arreglo |
|---|---|---|
| `T-1` | Dos pestañas de la misma herramienta se pisaban. | Cada pestaña guarda sólo si cambió algo, y avisa cuando otra guardó. |
| `T-2` | La revisión marcaba mal un `alt` o un `break` bien hechos. | Ver la sección 2. La barra llega hasta la última respuesta. |
| `T-3` | El SVG perdía texto en LibreOffice. | El halo es otro texto atrás, sin `paint-order`. En los UML, sólo en lo que se exporta. |
| `T-4` | En Firefox lo escrito en el panel no entraba al historial. | Al apretar en la hoja se confirma primero el campo activo. |
| `T-5` | Un archivo de una versión más nueva perdía elementos sin avisar. | Dice cuántos quedaron afuera y si el archivo es más nuevo. |
| `T-6` | Un PNG muy grande fallaba callado. | Baja la escala y lo dice; si aun así no sale, avisa. |
| `T-9` | Con las flechas y al alinear, un contenedor dejaba su contenido. | `juntosCon()`: lo mismo que se mueve con el mouse. |
| `T-10` | Mover un fragmento no movía sus mensajes. | Se mueven con él. Con <kbd>Alt</kbd> se mueve sólo el recuadro. |
| `T-11` | Al alinear por un borde quedaban diferencias. | En los UML va a la grilla el borde común. Bloques y simulador siguen como pidió la `SPEC-15`: ahí importa que los centros queden en la grilla. |
| `T-12` | Mover con las flechas y deshacer enseguida deshacía dos pasos. | `undo()` y `redo()` registran antes lo pendiente. |
| `T-13` | Con mucho zoom el LGR se colgaba. | La escala tiene tope. |
| `T-14` | El tamaño de un bloque aceptaba cualquier número. | Los mismos topes que al estirar con el mouse. |
| `T-16` | La × de una autodestrucción quedaba arriba de la punta; la grilla terminaba; la revisión corría dos veces. | Los tres. |

**Sin hacer:** `T-7`, `T-8`, `T-15` y, de `T-16`, el orden de las columnas de la tabla de verdad y la asociación entre casos de sistemas distintos. No tocan los diagramas de Diseño de Sistemas.

---

## 4. Plan de Pruebas

- Unitarias: respuestas, creaciones y destrucciones en operandos distintos de un `alt`; el `break` y el fragmento que lo contiene; la × de una autodestrucción.
- De contrato, para todas las herramientas de dibujo: dos pestañas, entrar y salir, el campo del panel y el clic en la hoja, las flechas y deshacer, archivos más nuevos, el PNG enorme y que el SVG no traiga `paint-order`.

---

## 5. Criterios de Aceptación

- [x] Lo hecho en una pestaña no se pierde al cerrar o recargar otra.
- [x] Un `alt` con una respuesta en cada operando no tiene observaciones.
- [x] Los SVG de los UML y del LGR no dependen de `paint-order`.
- [x] Cada arreglo tiene su prueba.
