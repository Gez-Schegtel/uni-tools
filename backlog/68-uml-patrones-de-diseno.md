# Spec 68 — UML: patrones de diseño

- **ID:** `SPEC-68`
- **Estado:** ✅ Completada
- **Origen:** Pedido del dueño, 2026-12-25, sobre `F-3` de [`auditoria/01`](../auditoria/01-funcionalidades-diseno-de-sistemas.md)
- **Prioridad:** Media
- **Esfuerzo estimado:** Bajo
- **Depende de:** `SPEC-59`
- **Archivos afectados:** `src/clases/patrones.js`, `src/clases/ver-patrones.js`, pruebas

---

## 1. Historia de Usuario

> **Como** estudiante que rinde oral y aplica un patrón en su trabajo,
> **quiero** ver para qué sirve cada uno y poner su estructura en mi diagrama,
> **para** practicar el dibujo y no arrancar de cero.

---

## 2. Normativa

**El catálogo no es de una norma.** Es el de E. Gamma, R. Helm, R. Johnson y J. Vlissides, *Design Patterns* (1994). Están los once del programa: Factory Method, Abstract Factory, Singleton, Adapter, Facade, Proxy, Composite, Iterator, Observer, Strategy y State. Los textos y los ejemplos son propios.

El dibujo sigue OMG UML 2.5.1 (`formal/2017-12-05`), como cualquier diagrama de clases (`SPEC-59`). La referencia a otra clase es una asociación con flecha y rol; crear y usar son dependencias `«create»` y `«use»` (7.7.4, 22.3).

**Afuera:** la colaboración, la elipse punteada que marca dónde está aplicado un patrón (11.7.4).

---

## 3. Interacción

En clases, «Patrones»: la lista por familia y, de cada uno, el problema, la solución, un ejemplo, qué se gana, qué cuesta y quién hace qué. «Insertar» pone las clases al costado de lo dibujado, elegidas, con el papel como nombre. Se deshace de una vez.

---

## 4. Plan de Pruebas

- Unitarias: los once, con sus textos y papeles, sin observaciones de la revisión.
- En el navegador: ninguno pisa lo dibujado ni pasa una línea por encima de una clase.

---

## 5. Criterios de Aceptación

- [x] Están los once del programa.
- [x] Insertar y deshacer deja el diagrama como estaba.
