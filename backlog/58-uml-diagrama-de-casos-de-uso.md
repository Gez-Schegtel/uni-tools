# Spec 58 — UML: Diagrama de Casos de Uso

- **ID:** `SPEC-58`
- **Estado:** ✅ Completada
- **Origen:** Pedido del dueño, 2026-12-22 («escribir una spec para hacer diagramas de caso de uso»)
- **Prioridad:** Alta
- **Esfuerzo estimado:** Alto
- **Depende de:** `SPEC-57`
- **Archivos afectados:** `src/uml/`, `src/casos/`, `uml-casos-de-uso.html`, pruebas

---

## 1. Historia de Usuario

> **Como** estudiante que releva los requisitos de un sistema,
> **quiero** dibujar los actores, los casos de uso y sus relaciones,
> **para** entregar un diagrama con la notación correcta y enterarme si puse un «extend» al revés.

---

## 2. Normativa

**Norma:** OMG UML 2.5.1 (`formal/2017-12-05`), cláusula **18 UseCases**; notación en **18.1.4**, semántica en **18.1.3**, restricciones en **18.2**. Lo común (notas, multiplicidad, marco) está en `SPEC-57`.

### 2.1 Notación

| Elemento | Qué pide la norma (18.1.4) | Cómo se dibuja |
|---|---|---|
| Caso de uso | Una elipse con el nombre adentro (o debajo). Estereotipo opcional arriba del nombre. | Elipse con el nombre adentro, que crece con el texto. |
| Puntos de extensión | Un compartimento de la elipse titulado **extension points**; cada uno `<nombre>[: <explicación>]`. | Compartimento con ese título, uno por renglón. |
| Actor | Un monigote con el nombre arriba o abajo. También un rectángulo con «actor». | Monigote (por defecto) o rectángulo «actor», a elección. |
| Sujeto (límite del sistema) | Un rectángulo con el nombre en la esquina **superior izquierda** y los casos adentro, sin encabezado ni compartimentos. | Recuadro que va por detrás y se estira. Palabra clave opcional («Subsystem»). |
| Asociación | Línea continua entre actor y caso; multiplicidad opcional en cada extremo. | Línea recta, con multiplicidades. |
| **Include** | Flecha **rayada** de punta **abierta**, del caso **base** al **incluido**, con «include». | Igual. |
| **Extend** | Flecha **rayada** de punta **abierta**, del caso que **extiende** al **extendido**, con «extend». La condición y los puntos de extensión van, si se quiere, en una nota unida a la flecha. | Igual; la nota se arma sola con la condición y el punto, y se puede mover. |
| Generalización | Triángulo hueco hacia el general (9.2.4). | Entre actores o entre casos. |

### 2.2 Reglas

| Regla | Cláusula | Qué hace la herramienta |
|---|---|---|
| Un actor sólo se asocia con casos de uso, componentes y clases, y de a dos. | 18.2.1 | No deja asociar dos actores; ofrece la generalización. |
| Dos casos de uso del mismo sujeto no se asocian. | 18.1.3.1, 18.2.5 | No deja asociar dos casos: ofrece include, extend y generalización. |
| Actor y caso de uso tienen que tener nombre. | 18.2.1, 18.2.5 | Lo avisa la revisión. |
| Un caso no se incluye a sí mismo, ni directa ni indirectamente. | 18.2.5 | Lo avisa la revisión y nombra el ciclo. |
| El punto que menciona un extend tiene que ser del caso **extendido**. | 18.2.2 | El panel sólo ofrece esos; si se borró, lo avisa la revisión. |
| Cada punto de extensión tiene nombre, y es único en su caso. | 18.1.3.2, 18.2.3 | Lo avisa la revisión. |
| Include, extend | 18.2.2, 18.2.4 | Sólo entre dos casos distintos. |

La norma **no** exige que un caso de uso tenga actor (el texto es ambiguo y la OMG tiene el tema abierto, UMLR-284), así que un caso suelto no se marca como error.

### 2.3 Lo que queda afuera

Notación alternativa que la norma permite y no se ofrece: el caso de uso como rectángulo con ícono de elipse, el nombre debajo de la elipse, atributos y operaciones dentro del caso, íconos propios de actor y casos anidados en el compartimento de su dueño.

---

## 3. Interacción

- Paleta: actor (`A`), caso de uso (`U`), sistema (`S`), nota (`N`).
- Relaciones: se elige el tipo y se arrastra de un elemento a otro. Si el tipo elegido no vale entre esos dos, se usa el que corresponda o se avisa por qué no.
- Doble clic edita el nombre sobre la hoja.
- Mover un sistema mueve los casos que tiene adentro.

---

## 4. Plan de Pruebas

- Unitarias: ciclo de include directo e indirecto, punto de extensión ajeno o repetido, asociación actor-actor y caso-caso, nombres vacíos.
- De navegador: la flecha de include sale del base y la de extend del que extiende; trazo, punta y palabra clave de cada relación, en la hoja **y en el SVG exportado**; el nombre del sistema arriba a la izquierda; la línea termina en el borde de la elipse y no en su caja.

---

## 5. Criterios de Aceptación

- [x] Se pueden dibujar los elementos y relaciones de 2.1 con su notación.
- [x] No se puede crear una relación que la norma prohíbe entre esos dos elementos.
- [x] La revisión detecta los casos de 2.2 y cita la cláusula.
- [x] El ejemplo que trae la página no tiene ninguna observación.
