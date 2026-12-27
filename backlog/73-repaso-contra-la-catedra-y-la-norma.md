# Spec 73 — Repaso contra la cátedra y la norma

- **ID:** `SPEC-73`
- **Estado:** ✅ Completada
- **Origen:** Pedido del dueño, 2026-12-26: comprobar que la página siga lo que explica la cátedra y las reglas de UML antes de publicarla
- **Prioridad:** Alta
- **Esfuerzo estimado:** Chico
- **Depende de:** `SPEC-64`, `SPEC-65`, `SPEC-66`, `SPEC-68`, `SPEC-69`, `SPEC-70`
- **Archivos afectados:** `src/casos/`, `src/clases/`, `src/secuencia/reglas.js`, `src/estados/`, `src/pantallas/`, `src/uml/sintaxis.js`, `src/uml/cruce.js`, `src/uml/modelo.js` y las pruebas

---

## 1. Historia de Usuario

> **Como** estudiante que prepara el final de Diseño de Sistemas,
> **quiero** que la página pida lo mismo que la cátedra y no marque como error algo que UML permite,
> **para** practicar con las reglas con las que me van a corregir.

---

## 2. Normativa

**OMG UML 2.5.1** (`formal/2017-12-05`).

| Cláusula | Qué dice | Cómo se cumple |
|---|---|---|
| 14.2.4.4 | Un comportamiento interno es `entry`, `exit` o `do` con `['/' acción]`; una transición interna, `{evento}* ['[' guarda ']'] ['/' acción]`. La acción es optativa | **Antes se marcaba como error.** Ahora vale, y sin acción se sugiere completarla |
| 14.2.4.8 | Una transición es una sola aunque su texto ocupe varios renglones | Una guarda abierta sigue en el renglón de abajo |
| 7.6.4, figura 7.16 | Una restricción entre dos asociaciones es una línea rayada que las une, con su texto | «Excluyente con» en el panel de una asociación dibuja `{xor}` |
| 7.5.4 | Sin multiplicidad escrita no se puede concluir cuál es | Se sugiere escribirla |
| 18.1.3.1 | Un caso de uso se describe con texto, precondiciones y poscondiciones. No fija el orden | Se toma el de la cátedra |

Lo que no sale de la norma se muestra como **Sugerencia · diseño**: son convenciones de la materia, no errores de UML.

---

## 3. Qué cambia

- **Descripción de un caso de uso.** El orden es el de la cátedra: actor, precondición, poscondición, camino estándar y caminos alternativos. La poscondición estaba al final.
- **Clases.** Sugerencias nuevas, una sola de cada una por diagrama:
  - asociaciones sin multiplicidad en un extremo. Si sólo se navega hacia un lado, la del otro no se pide;
  - asociaciones sin nombre ni rol. Quedan afuera las composiciones, las que tienen clase asociación y las de la pantalla o el control;
  - atributos cuyo tipo ya es una clase del diagrama: se muestran con la línea.
- **Secuencia.** Dos sugerencias, sólo si las líneas de vida se llaman como la pantalla (`UI…`) o el control (`CTRL…`): una entidad que le pide algo al control, y una persona que le habla a otra cosa que la pantalla.
- **Secuencia contra clases.** `rem` se reconoce como operación de una colección, junto con `get` y `add`.
- **Patrones.** Las asociaciones sin rol llevan nombre.
- **Informe.**
  - La hoja dice su papel y su orientación (A4, Carta o Legal), y toma esa proporción.
  - Cada dato y cada columna pueden llevar su dimensión: `X(30)`, `9(4)`.
  - Se sugiere poner el papel y, si algunos datos tienen dimensión, completar los que faltan.

### 3.1 Afuera

- **Nombres de clases en plural.** No se distinguen solos del nombre de una empresa o de un singular terminado en «s».
- **Diagramas que la página no dibuja:** comunicación, objetos, actividades, componentes, despliegue y estructura compuesta. Tampoco regiones ortogonales, submáquinas, ni la interfaz con círculo y semicírculo (10.4.4): va como rectángulo con `«interface»`, que es la otra notación de la norma.

---

## 4. Plan de Pruebas

- Unitarias: cada sugerencia, con lo que la dispara y lo que no; el orden de la descripción; lo interno sin acción; la guarda en dos renglones; el papel y las dimensiones.
- `uml-ventanas.spec.js`: `{xor}` en el panel, en lo exportado, al copiar, al borrar y al abrir un archivo dañado; el orden de la ventana.
- `pantallas.spec.js`: la proporción de la hoja y las dimensiones en la cubeta.

---

## 5. Criterios de Aceptación

- [x] Nada que la norma permita se marca como error.
- [x] La descripción copiada tiene el orden de la cátedra.
- [x] Los ejemplos y los once patrones no tienen observaciones.
