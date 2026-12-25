# Spec 70 — Informes y pantallas: layout, Warnier-Orr y decisiones

- **ID:** `SPEC-70`
- **Estado:** ✅ Completada
- **Origen:** Pedido del dueño, 2026-12-25, sobre `F-17` de [`auditoria/01`](../auditoria/01-funcionalidades-diseno-de-sistemas.md)
- **Prioridad:** Alta
- **Esfuerzo estimado:** Alto
- **Depende de:** `SPEC-57`, `SPEC-64`
- **Archivos afectados:** `informes-y-pantallas.html`, `src/pantallas/`, `src/uml/cuerpo.html`, `src/uml/paleta.js`, `src/uml/panel.js`, `src/uml/estilo.js`, `src/construir.js`, `index.html`, pruebas

---

## 1. Historia de Usuario

> **Como** estudiante que tiene que diseñar un informe o una pantalla,
> **quiero** dibujarlos con sus piezas y que las llaves del Warnier-Orr se hagan solas,
> **para** ocuparme de qué va en cada lugar y por qué.

La auditoría dejaba afuera las pantallas porque un editor de pantallas es otro producto. Lo que se agrega es más chico: doce piezas fijas, para un boceto de examen con sus decisiones al lado. No hay interacción, ni temas, ni componentes propios.

---

## 2. Normativa

| Parte | Qué se sigue |
|---|---|
| Pantallas | **WCAG 2.2**, recomendación del W3C del 12/12/2024: <https://www.w3.org/TR/WCAG22/> |
| Pantallas | Las diez heurísticas de Nielsen. Son una guía, no una norma: <https://www.nngroup.com/articles/ten-usability-heuristics/> |
| Warnier-Orr | No hay norma. Se usan sus construcciones conocidas: jerarquía, secuencia, repetición, alternancia y concurrencia: <https://en.wikipedia.org/wiki/Warnier/Orr_diagram> |
| Layout | No hay norma |

UML no se aplica: no define ni informes ni pantallas.

### 2.1 Lo que se revisa en una pantalla

| Regla | De dónde sale | Nivel |
|---|---|---|
| Un campo o unas opciones sin etiqueta | WCAG 3.3.2 (A) | Error |
| Un botón sin nombre | WCAG 4.1.2 (A) | Error |
| Una imagen que no dice qué muestra | WCAG 1.1.1 (A) | Error |
| Más de una opción marcada cuando son excluyentes | Nielsen 4 | Error |
| Falta un título | WCAG 2.4.2 (A) | Sugerencia |
| Un botón que no dice qué hace, como «Aceptar» | WCAG 2.4.6 (AA) | Sugerencia |
| Hay obligatorios y no se explica el asterisco | WCAG 3.3.2 (A) | Sugerencia |
| Se completan datos y no hay botón | Nielsen 1 | Sugerencia |
| No hay cómo volver o cancelar | Nielsen 3 | Sugerencia |
| Una sola opción que no se puede desmarcar | Nielsen 4 | Sugerencia |
| Más de un botón principal, o más de siete opciones a la vista | Nielsen 8 | Sugerencia |
| Ninguna decisión justificada | Diseño | Sugerencia |

### 2.2 Lo que se revisa en un informe

- **Layout:** título, número de página, fecha de emisión, columnas y datos sin nombre.
- **Warnier-Orr:** cabecera, cuerpo y pie una vez cada uno; el nivel de página; cabecera y pie en cada corte de control; `(0,1 vez)` en las alternativas; secciones vacías.
- **Uno contra otro:** los datos del layout tienen que ser los del Warnier-Orr, sin textos fijos. Se comparan sin mirar mayúsculas ni acentos.
- **Todo:** elementos que se pisan o que no entran en su hoja.

El número y el total de página son dos datos: en la pieza van separados con `/`.

---

## 3. Interacción

- **Hoja:** es un informe, una pantalla o una pantalla de celular. Lo de adentro se mueve con ella.
- **Dato:** la cubeta. Guarda su nombre aunque no se muestre. Puede ser simple, una fecha o página y total.
- **Warnier-Orr:** se escribe como una lista con sangría y las llaves se dibujan solas.

```
Informe
  Cuerpo
    Página (p veces)
      Línea (n veces)
        Debe
        o
        Haber
```

- <kbd>Enter</kbd> mantiene la sangría y <kbd>Tab</kbd> la cambia. <kbd>Esc</kbd> sale del campo, para no dejar atrapado a quien usa el teclado (WCAG 2.1.2).
- **Decisión:** se numera sola. Unida a un elemento, le deja su número al lado.
- Al crecer un texto o un Warnier-Orr, el borde de arriba y el de su lado quedan quietos.

---

## 4. Plan de Pruebas

- Unitarias: la lectura de la lista, cada regla de §2.1 y §2.2, y la comparación.
- En el navegador: un informe desde cero con la paleta, la sangría con el teclado, que las llaves no se encimen, estirar, mover la hoja, las decisiones y lo exportado.
- Las de contrato, humo, modo oscuro y armado, que cubren la página sin escribir nada.

---

## 5. Criterios de Aceptación

- [x] El ejemplo usa toda la paleta y no tiene observaciones.
- [x] Un informe hecho desde cero avisa qué dato falta en el Warnier-Orr y deja de avisar al agregarlo.
- [x] La página es un solo HTML, sin nada de afuera.
