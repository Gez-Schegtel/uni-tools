# Spec 72 — Teclado, contraste y nombres

- **ID:** `SPEC-72`
- **Estado:** ✅ Completada
- **Origen:** Pedido del dueño, 2026-12-25, sobre `U-1`, `U-2`, `U-4`, `U-5`, `U-6` y parte de `U-7` de [`auditoria/03`](../auditoria/03-accesibilidad-uso-y-publicacion.md)
- **Prioridad:** Media
- **Esfuerzo estimado:** Chico
- **Depende de:** ninguna
- **Archivos afectados:** `src/comun/teclado.js`, `src/comun/barra.js`, `src/comun/base.css`, `src/comun/tema.css`, `src/comun/documento.js`, `src/comun/zoom.html`, `src/comun/hoja.js`, `src/lgr/`, `src/simulador/`, `src/uml/`, las plantillas y las pruebas

---

## 1. Historia de Usuario

> **Como** estudiante que pasa horas dibujando,
> **quiero** guardar con Ctrl+S y leer la interfaz sin esfuerzo,
> **para** no cortar el trabajo buscando botones.

---

## 2. Normativa

[WCAG 2.2](https://www.w3.org/TR/WCAG22/), nivel AA.

| Criterio | Cómo se cumple |
|---|---|
| 1.4.3 Contraste (mínimo) | Todo texto de la interfaz tiene 4,5:1 o más, en claro y en oscuro |
| 2.1.1 Teclado | El nombre de cada grupo de la barra es un botón: Tab llega y Enter o Espacio lo abre |
| 2.4.3 Orden del foco | El panel plegado no recibe el foco (`inert`) |
| 4.1.2 Nombre, función, valor | Cada control tiene un nombre; los grupos dicen si están abiertos y los interruptores del simulador, su valor |
| 4.1.3 Mensajes de estado | Los avisos se anuncian (`role="status"`) |

No se declara conformidad con WCAG: no se revisaron todos los criterios ni se probó con un lector de pantalla.

---

## 3. Qué cambia

- **Ctrl+S** guarda y **Ctrl+O** abre, en todas las de dibujo (el LGR ya los tenía). Valen mientras se escribe: lo que está a medio escribir entra en el archivo, y en un campo del panel se sigue escribiendo donde se estaba.
- **La barra espaciadora** aprieta un botón sólo si se llegó a él con Tab. Con el mouse sigue moviendo la hoja, aunque el foco haya quedado en el último botón. Si la ventana pierde el foco con la barra apretada, la mano se suelta.
- **Doble clic en una nota** con el panel plegado lo abre. Antes se escribía sin ver nada.
- **Los grises** de la interfaz pasan a `#5f6c7a`, y el 0 y el 1 del simulador también llegan a 4,5:1. El dibujo no cambia.
- **El SVG exportado** lleva el nombre del diagrama en `<title>`.

### 3.1 Afuera

- Que las ventanas tomen el foco (U-3).
- La selección múltiple con el dedo en UML y el tamaño de los botones en el celular (resto de U-7).
- El logo en el archivo suelto (U-9), la compu compartida (U-10) y la publicación (U-8).

---

## 4. Plan de Pruebas

- `con-teclado.spec.js`: los atajos en cada herramienta, también a mitad de un texto; los grupos con Tab, Enter y Espacio; el panel plegado; y que cada control visible tenga nombre en todas las páginas.
- `tema.spec.js`: la medición de contraste corre también en claro.

---

## 5. Criterios de Aceptación

- [x] Se guarda y se abre sin tocar el mouse.
- [x] Ningún texto de la interfaz queda por debajo de 4,5:1.
