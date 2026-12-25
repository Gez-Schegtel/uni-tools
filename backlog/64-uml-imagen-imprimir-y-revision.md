# Spec 64 — UML: copiar, imprimir, más revisión y lo que faltaba dibujar

- **ID:** `SPEC-64`
- **Estado:** ✅ Completada
- **Origen:** Pedido del dueño, 2026-12-25, sobre `F-1`, `F-2` y `F-16` de [`auditoria/01`](../auditoria/01-funcionalidades-diseno-de-sistemas.md)
- **Prioridad:** Alta
- **Esfuerzo estimado:** Medio
- **Depende de:** `SPEC-57`, `SPEC-59`, `SPEC-60`
- **Archivos afectados:** `src/comun/documento.js`, `src/comun/base.css`, `src/uml/sintaxis.js`, `src/clases/`, `src/secuencia/`, pruebas

---

## 1. Historia de Usuario

> **Como** estudiante que entrega un práctico,
> **quiero** pegar el diagrama en el informe, imprimirlo solo y dibujar lo que se usa en la cursada,
> **para** no dar vueltas entre programas.

---

## 2. Normativa

**Norma:** OMG UML 2.5.1 (`formal/2017-12-05`).

### 2.1 Notación que se agrega

| Elemento | Cláusula | Cómo se dibuja |
|---|---|---|
| × al pie de una línea de vida, sin mensaje. | 17.4.4.2: la × va al pie de la línea. Lo obligatorio es al revés, que un mensaje de borrado termine en ella. | Casilla «Termina en ×» en el panel: queda debajo de lo último que le pasa. |
| Puerta: el mensaje entra o sale por el borde del marco. | 17.4.4.3, 17.2.4.6 | Se tira el mensaje desde afuera del marco, o hacia afuera. La respuesta suelta es siempre una puerta. |
| Árbol de agregaciones: varias salen de un solo rombo. | 11.5.4 | Solo, si coinciden en el tipo, la multiplicidad, el rol y la navegabilidad del lado del rombo: lo escrito en el tramo común vale para todas. |

### 2.2 Reglas que se agregan

| Lo que se escribe | Qué dice | Cláusula | Nivel |
|---|---|---|---|
| Un miembro no público en una interfaz | Todo lo de una interfaz es público | 10.5.5.5 | Error |
| Un atributo, un literal o una operación con la misma firma, dos veces | Está repetido | 7.4.3 | Error |
| `+nombre String`, `String nombre` | ¿Falta el «:»? | 9.5.4 | Sugerencia |
| `abstract calcular()` | Va `calcular() {abstract}` | 9.6.4 | Sugerencia |
| `[saldo > 0] retirar(monto)` | La condición va como guarda de un fragmento | 17.6.3 | Sugerencia |
| `1.1: retirar(monto)` | La numeración es de comunicación | 17.9.1.3 | Sugerencia |
| `monto = saldo()` en una llamada | La asignación va en la respuesta | 17.4.4 | Sugerencia |

**Un parámetro sin tipo** era un error y ahora es una sola sugerencia para todo el diagrama. La norma pide el tipo (9.6.4, que remite a 9.4.4), pero se dibuja mucho sin él y una observación por operación tapaba los errores de verdad. La operación se lee igual.

UML 2.5.1 no le define notación a una operación abstracta (9.6.4). La cursiva viene de UML 1; `{abstract}` es lo prudente.

### 2.3 Copiar e imprimir

No son notación. «Copiar» manda al portapapeles la misma imagen que «PNG». Al imprimir, desde el botón o con <kbd>Ctrl</kbd>+<kbd>P</kbd>, sale sólo el dibujo, en una hoja, apaisada si es más ancho que alto, y nunca más grande que su tamaño real. Está en las seis herramientas de dibujo.

---

## 3. Plan de Pruebas

- Unitarias: cada regla nueva, y lo que **no** tiene que marcar (la sobrecarga, `retirar(monto = 3)`).
- De contrato: la imagen copiada mide lo mismo que el PNG; al imprimir queda visible sólo el dibujo y entra en la hoja.
- UML: el árbol comparte rombo, tronco y rótulo, y se separa si una dice otra cosa; la × al pie; las puertas.

---

## 4. Criterios de Aceptación

- [x] El diagrama se puede pegar en un documento sin descargarlo.
- [x] Al imprimir no salen la paleta ni el panel.
- [x] Un diagrama de clases sin tipos en los parámetros tiene una sugerencia y no una por operación.
- [x] Dos composiciones de la misma clase no quedan una encima de la otra sin que se note.
