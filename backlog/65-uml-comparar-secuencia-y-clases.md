# Spec 65 — UML: comparar la secuencia con las clases

- **ID:** `SPEC-65`
- **Estado:** ✅ Completada
- **Origen:** Pedido del dueño, 2026-12-25, sobre `F-12` de [`auditoria/01`](../auditoria/01-funcionalidades-diseno-de-sistemas.md)
- **Prioridad:** Alta
- **Esfuerzo estimado:** Medio
- **Depende de:** `SPEC-59`, `SPEC-60`, `SPEC-64`
- **Archivos afectados:** `src/uml/cruce.js`, `src/uml/otros.js`, `src/uml/ventana.js`, `src/secuencia/comparar.js`, `tests/unidades/cruce.test.js`

---

## 1. Historia de Usuario

> **Como** estudiante que dibuja la secuencia y las clases por separado,
> **quiero** saber si la secuencia llama a algo que no está en las clases,
> **para** no entregar dos diagramas que se contradicen.

---

## 2. Normativa

**Norma:** OMG UML 2.5.1 (`formal/2017-12-05`).

| Regla | Cláusula | Qué hace la herramienta |
|---|---|---|
| Una línea de vida representa a un elemento de una clase: `nombre : Clase`. | 17.3.4 | La clase tiene que estar en el diagrama. |
| El mensaje se refiere a una operación, o a una señal, con el mismo nombre. | 17.12.18.7, `signature_refer_to` | La busca en la clase que lo recibe y en lo que hereda. |
| Los argumentos corresponden a los parámetros `in` e `inout`. | 17.12.18.7, `signature_is_operation_request` | Compara cuántos son. Los que tienen valor por defecto pueden faltar. |
| La visibilidad limita quién lo puede usar. | 7.4.3 | Avisa si se le pide a otra clase algo privado o protegido. |
| Una clase abstracta no tiene instancias propias. | 9.2.3.2 | Avisa si se la crea. |

**No se comparan los tipos** de los argumentos: en la secuencia se escriben nombres.

**Lo que la norma no dice y acá se decide:**

- `LP(*) : Pago`, `LP[*] : Pago` y `: List<Pago>` son la colección: se le pide `get`, `add`, `remove`… y no lo de `Pago`. `LP(i) : Pago` es un elemento.
- `create(…)`, con puntos suspensivos, no dice cuántos argumentos lleva.
- Crear y destruir no hace falta que estén en la clase.
- Si más de la mitad de las clases no está, va un solo aviso: los dos diagramas son de trabajos distintos.
- **No** se pide una relación dibujada entre quien llama y quien recibe: el objeto puede llegar por parámetro o como respuesta. Se probó y todos los avisos que daba eran falsos.

---

## 3. Interacción

En secuencia, «Comparar con clases». Usa el último diagrama de clases que quedó en el navegador o un archivo. Cada observación lleva al mensaje; si lo que falta es una clase o una operación, «Agregar» la escribe en el diagrama de clases, y se puede deshacer. Con un archivo, el corregido se descarga. Aparte se listan las operaciones que la secuencia no usa, que no son un error.

---

## 4. Plan de Pruebas

- Unitarias: cada regla y cada excepción de la lista; un documento mal armado no la rompe.
- En el navegador: con el diagrama guardado, agregar lo que falta y deshacerlo, y con un archivo.

---

## 5. Criterios de Aceptación

- [x] Una operación que falta se dice una vez, con cuántos mensajes la piden.
- [x] Un nombre mal escrito se pregunta («¿es …?»).
- [x] Lo agregado queda en el diagrama de clases y se puede deshacer.
