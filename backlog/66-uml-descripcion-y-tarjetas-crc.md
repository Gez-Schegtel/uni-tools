# Spec 66 — UML: la descripción del caso de uso y las tarjetas CRC

- **ID:** `SPEC-66`
- **Estado:** ✅ Completada
- **Origen:** Pedido del dueño, 2026-12-25, sobre `F-13` de [`auditoria/01`](../auditoria/01-funcionalidades-diseno-de-sistemas.md)
- **Prioridad:** Alta
- **Esfuerzo estimado:** Medio
- **Depende de:** `SPEC-58`, `SPEC-59`, `SPEC-65`
- **Archivos afectados:** `src/casos/descripcion.js`, `src/casos/describir.js`, `src/clases/crc.js`, `src/clases/tarjetas.js`, `src/uml/ventana.js`, pruebas

---

## 1. Historia de Usuario

> **Como** estudiante que entrega la realización de un caso de uso,
> **quiero** escribir la descripción y las tarjetas CRC junto a los diagramas,
> **para** no renumerar a mano cada vez que agrego un paso.

---

## 2. Normativa

### 2.1 La descripción

**Norma:** OMG UML 2.5.1 (`formal/2017-12-05`), 18.1.3.1: un caso de uso se puede describir con texto, precondiciones y poscondiciones. **No fija una plantilla**, así que todas las observaciones son sugerencias. Se toma la de Diseño de Sistemas de la UTN Resistencia: actor, precondición, camino estándar, caminos alternativos y poscondición.

| Decisión | Por qué |
|---|---|
| Un alternativo se numera por el paso y una letra: `3.a`, y sus pasos `3.a.1`. | Es la plantilla. |
| No se guardan los números sino a qué paso apunta cada cosa. | Al insertar un paso se corrigen solos el alternativo y el «Ir a 4». |
| El actor sale del diagrama si no se escribe. | Ya está dibujado. |
| Se sugiere nombrar en un paso cada caso que se incluye. | El incluido se ejecuta siempre (18.1.3.3), y la descripción es donde se ve cuándo. |

### 2.2 Las tarjetas

**No son de UML.** La fuente es K. Beck y W. Cunningham, *[A Laboratory for Teaching Object-Oriented Thinking](https://c2.com/doc/oopsla89/paper.html)* (OOPSLA, 1989): clase, responsabilidades y colaboradores. El **propósito** lo agrega la cátedra. Las responsabilidades van en palabras: si se escribe una operación, se avisa.

Los colaboradores se proponen con la última secuencia guardada: son las clases a las que ésa les manda mensajes.

---

## 3. Interacción

- **Descripción**: en casos de uso, desde la barra o desde el panel del caso. <kbd>Enter</kbd> agrega el paso siguiente (o parte el actual), <kbd>Retroceso</kbd> en uno vacío lo borra, y pegar varios renglones los reparte en pasos, sin sus números.
- **Tarjetas CRC**: en clases. Se elige de qué clases hacerlas.
- Las dos se guardan con el diagrama. «Copiar» deja una tabla lista para pegar en un documento e «Imprimir» saca sólo el texto.

---

## 4. Plan de Pruebas

- Unitarias: la numeración al insertar, mover y borrar; cada sugerencia; lo pegado; el texto escapado; archivos mal armados.
- En el navegador: escribir una descripción sólo con el teclado; abrir y cerrar sin escribir no cambia el documento; el clic en un botón no se pierde aunque cambie el alto de la ventana.

---

## 5. Criterios de Aceptación

- [x] Insertar un paso no rompe ninguna referencia.
- [x] La tabla se pega en un documento con su formato.
- [x] Un documento viejo, sin descripción ni tarjetas, se abre igual.
