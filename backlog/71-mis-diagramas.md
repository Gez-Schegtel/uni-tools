# Spec 71 — Mis diagramas

- **ID:** `SPEC-71`
- **Estado:** ✅ Completada
- **Origen:** Pedido del dueño, 2026-12-25, sobre el primer paso de `F-11` de [`auditoria/01`](../auditoria/01-funcionalidades-diseno-de-sistemas.md)
- **Prioridad:** Alta
- **Esfuerzo estimado:** Medio
- **Depende de:** `SPEC-63`
- **Archivos afectados:** `src/comun/mis-diagramas.js`, `src/comun/ventana-mios.html`, `src/comun/autoguardado.js`, `src/comun/documento.js`, `src/comun/archivo.html`, `src/comun/base.css`, `src/uml/otros.js` y las nueve herramientas con hoja, pruebas

---

## 1. Historia de Usuario

> **Como** estudiante que practica con varios casos,
> **quiero** tener todos mis diagramas a mano en la herramienta,
> **para** pasar de uno a otro sin descargar archivos ni perder el anterior.

---

## 2. Normativa

No aplica una norma: es un formato propio. Usa `localStorage`, del [estándar HTML](https://html.spec.whatwg.org/multipage/webstorage.html), que es lo que ya usaba el autoguardado.

---

## 3. Interacción

En «Archivo», el botón **Mis diagramas** («Mis circuitos» en el simulador) abre la lista.

| Acción | Qué hace |
|---|---|
| Guardar en la lista | Suma lo que está en la hoja, con su nombre |
| Un clic en uno | Lo abre. Lo que había en la hoja queda en la lista |
| Empezar otro | Hoja nueva. Lo que había queda en la lista |
| Borrar | Pregunta antes. No se puede deshacer |
| Descargar todos | Un solo archivo, que se vuelve a traer con «Abrir» |

### 3.1 Que nada se pierda

- El que está abierto se guarda solo, también si se le cambia el nombre.
- Vaciar la hoja, cargar un ejemplo o abrir un archivo **no** cambian el guardado: la hoja deja de ser ése. Si se deshace el vaciado, vuelve a serlo.
- Abrir otro empieza un historial nuevo: deshacer no puede mezclar dos diagramas.
- Dos con el mismo nombre no se pisan: el segundo pasa a ser «Nombre (2)».
- Cada uno tiene su clave (`uni-tools-mios-<herramienta>-<id>`), así dos pestañas no se pisan la lista.
- Si el navegador no deja guardar, avisa y no cambia la hoja.

### 3.2 Límites

- Quedan en ese navegador. Borrar sus datos los borra: para eso está «Descargar todos».
- Con doble clic (`file://`), algunos navegadores le dan a cada página su propio guardado. La lista anda igual, porque es de una sola herramienta.
- **Afuera:** un trabajo que junte los de varias herramientas, y exportar todas las imágenes juntas. Son los pasos 2 y 3 de F-11.

---

## 4. Plan de Pruebas

- En las nueve herramientas con hoja: guardar, empezar otro, volver a abrir y recargar.
- En clases: cada regla de §3.1, la copia de todos ida y vuelta, guardados rotos o de otra herramienta, y un nombre con HTML.

---

## 5. Criterios de Aceptación

- [x] Se pasa de un diagrama a otro sin descargar nada y sin perder cambios.
- [x] Ninguna acción de la hoja pisa un guardado que ya no es el que está abierto.
