# Spec 69 — UML: máquinas de estados

- **ID:** `SPEC-69`
- **Estado:** ✅ Completada
- **Origen:** Pedido del dueño, 2026-12-25, sobre `F-7` de [`auditoria/01`](../auditoria/01-funcionalidades-diseno-de-sistemas.md)
- **Prioridad:** Alta
- **Esfuerzo estimado:** Alto
- **Depende de:** `SPEC-57`, `SPEC-59`, `SPEC-64`
- **Archivos afectados:** `uml-estados.html`, `src/estados/`, `src/uml/ruteo.js` y `src/uml/puertos.js` (antes en `src/clases/`), `src/construir.js`, `index.html`, pruebas

---

## 1. Historia de Usuario

> **Como** estudiante que tiene que dibujar y explicar una máquina de estados,
> **quiero** dibujarla y hacerla andar,
> **para** ver si hace lo que pensé antes de que me lo pregunten.

---

## 2. Normativa

**Norma:** OMG UML 2.5.1 (`formal/2017-12-05`), cláusula 14.

### 2.1 Notación

| Qué | Cláusula |
|---|---|
| Estado, con su compartimento de `entry`, `do`, `exit` y transiciones internas | 14.2.4.4 |
| Estado compuesto, con una región | 14.2.4.4.1 |
| Final | 14.2.4.5 |
| Inicial, decisión e historia (H y H*) | 14.2.4.6 |
| Transición: `evento, evento [guarda] / acción` | 14.2.4.8 |
| Eventos: llamada, `after`, `at`, `when` | 13.3.4 |
| Marco `stm` | Anexo A |

Una flecha puede llevar varias transiciones, una por renglón: es una abreviatura de dibujar varias flechas iguales.

### 2.2 Lo que se revisa

| Regla | Cláusula | Nivel |
|---|---|---|
| Del final no sale nada | 14.5.2.5 | No se puede dibujar |
| Un inicial por región; historia, una de cada tipo | 14.5.8.6 | Error |
| Del inicial sale una sola transición, sin guarda | 14.5.6.7 | Error |
| La del inicial de un compuesto no lleva evento. La de la máquina puede llevar el que crea el objeto | 14.2.4.6 | Error |
| De una decisión o una historia no se sale con un evento | 14.5.11.8 | Error |
| A la decisión le llega y le sale algo; de la historia sale una a lo sumo | 14.5.6.7 | Error |
| La historia va adentro de un compuesto | 14.2.3.7 | Error |
| Sintaxis de las transiciones y de lo de adentro | 14.2.4.8, 14.2.4.4 | Error |
| Un solo `entry`, `do` y `exit` por estado | 14.5.9.6 | Error |
| Decisión sin `[else]` o con un camino sin guarda | 14.2.3.7 | Sugerencia |
| Dos transiciones que se pueden dar a la vez | 14.2.3.9.3 | Sugerencia |
| Una transición sin evento que tapa a las demás | 14.2.3.8.3 | Sugerencia |
| Compuesto al que se entra por el borde y no tiene inicial | 14.2.3.4.5 | Sugerencia |
| Estado al que no se llega, o del que no se sale | 14.2.3.8, 14.2.3.6 | Sugerencia |

### 2.3 Lo que se simula

- **Orden:** se sale de adentro hacia afuera, se hace la acción y se entra de afuera hacia adentro (14.2.3.9.6).
- **Prioridad:** el subestado le gana al compuesto en el mismo evento (14.2.3.9.4).
- **Interna:** no sale ni vuelve a entrar. La transición de un estado a sí mismo, sí (14.2.3.8.1).
- **Al terminar:** la transición sin evento de un compuesto se habilita cuando adentro se llega al final (14.2.3.8.3).
- **Historia:** superficial y profunda, con su primera vez (14.2.3.4.4 y 14.2.3.4.5).
- **Un evento que nadie atiende se descarta** (14.2.3.9.1), y el panel dice cuáles son.

Una diferencia a propósito: la transición sin evento de un estado simple no sale sola, se elige «al terminar». Así se ve cada paso.

La guarda no se calcula. Quien simula decide qué se cumple.

**Afuera:** regiones ortogonales, `fork`, `join`, `junction`, puntos de entrada y de salida, submáquinas, eventos diferidos y máquinas de protocolo.

---

## 3. Interacción

- La paleta tiene Estado, Compuesto, Inicial, Final, Decisión, Historia y Nota. Lo que está adentro de un compuesto se mueve con él.
- El texto de cada transición se ubica solo donde menos tapa. El panel la dice con palabras mientras se escribe.
- **Simular**: el panel muestra dónde está, qué puede pasar y qué se fue haciendo. Se elige ahí, con las teclas <kbd>1</kbd> a <kbd>9</kbd> o tocando la flecha marcada. Mientras tanto no se edita.
- **Tabla**: una fila por estado y una columna por evento, para copiar o imprimir. No es notación de UML: sirve para encontrar lo que falta.
- Un diagrama de navegación se dibuja con lo mismo: cada pantalla es un estado y cada botón, un evento.

---

## 4. Plan de Pruebas

- Unitarias: la sintaxis con los ejemplos de la norma, el orden de la figura 14.2, cada regla de §2.2 y §2.3, y máquinas que no arrancan o dan vueltas.
- En el navegador: dibujar desde cero, simular de las tres formas, que simular no toque el documento ni lo exportado, la tabla, y que ningún texto ni línea pise un estado.
- Las de contrato, humo, modo oscuro y armado, que cubren la página sin escribir nada.

---

## 5. Criterios de Aceptación

- [x] El ejemplo usa toda la paleta y no tiene observaciones.
- [x] La figura 14.2 da el mismo orden que la norma.
- [x] Con 60 estados y 120 transiciones se arrastra con fluidez.
