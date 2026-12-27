# Spec 74 — Fallas chicas que quedaban de la auditoría

- **ID:** `SPEC-74`
- **Estado:** ✅ Completada
- **Origen:** Pedido del dueño, 2026-12-26, sobre `T-7`, `T-8`, `U-3`, `U-9` y `U-10` de la [auditoría de diciembre](../auditoria/00-INDICE.md)
- **Prioridad:** Media
- **Esfuerzo estimado:** Medio
- **Depende de:** `SPEC-05`, `SPEC-71`, `SPEC-72`
- **Archivos afectados:** `src/comun/ventanas.js` y `src/comun/portada.js` (nuevos), `src/comun/marca.png` (nueva), `src/comun/cajas.js`, `src/comun/teclado.js`, `src/comun/autoguardado.js`, `src/construir.js`, `src/bloque/`, `src/simulador/`, `src/lgr/`, `src/frecuencia/`, `index.html`, las plantillas y las pruebas

---

## 1. Historia de Usuario

> **Como** estudiante que se lleva la herramienta en un pendrive, usa las máquinas de la facultad y entrega lo que exporta,
> **quiero** que no se corte ningún texto, que nada se vea roto y que mi trabajo no quede para el que sigue,
> **para** confiar en la página sin revisar cada cosa.

---

## 2. Normativa

[WCAG 2.2](https://www.w3.org/TR/WCAG22/), nivel AA, y el patrón de diálogo modal de la [guía de ARIA](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).

| Criterio | Cómo se cumple |
|---|---|
| 2.1.2 Sin trampas para el foco | De toda ventana se sale con Esc, también desde un campo de texto |
| 2.4.3 Orden del foco | Al abrirse, la ventana recibe el foco; lo de atrás queda `inert`; al cerrarla con el teclado, el foco vuelve a donde estaba |
| 4.1.2 Nombre, función, valor | Cada ventana es `role="dialog"` con `aria-modal` y su título como nombre |
| 4.1.3 Mensajes de estado | Los avisos quedan fuera de lo apagado: se pueden leer con una ventana abierta |

La tabla de verdad no tiene una norma que la rija. El criterio es la definición: la salida de un circuito secuencial depende de las entradas y del estado, así que una expresión de las entradas solas no la describe.

UML no aplica: no cambia ninguna notación.

---

## 3. Qué cambia

- **Etiquetas largas (`T-7`).** En bloques y en el simulador, la caja que se exporta y que encuadra `F` se calcula con los textos medidos en la hoja. Antes se sumaba un margen fijo y se cortaban.
- **Tamaño de las etiquetas.** Al probar lo anterior apareció otra falla: en bloques, la etiqueta de una flecha se veía de 11 px y se exportaba de 16. Ahora sale igual que en la hoja. En un sumador agrandado pasaba al revés: los signos crecían en el archivo y no en la hoja.
- **Circuitos con memoria (`T-8`).** Si siguiendo los cables hacia atrás desde una salida hay un biestable o un lazo entre compuertas, la ventana avisa que esa salida puede depender de lo que pasó antes y no da una expresión. Las demás salidas del mismo circuito la conservan. La forma de calcular las filas no cambia (`SPEC-05`).
- **Ventanas (`U-3`).** `ventanas.js` atiende a todas en un solo lugar, también en el LGR y en la respuesta en frecuencia. Esc confirma lo que se estaba escribiendo y cierra.
- **La herramienta suelta (`U-9`).** El logo de la barra va escrito adentro de cada página (4 KB; el archivo de antes pesaba 78). «Inicio» lleva al sitio publicado cuando no hay portada al lado, y lo avisa antes de salir.
- **Computadora compartida (`U-10`).** Si hay algo guardado, la portada ofrece «Borrar lo guardado en este navegador»: lo último de cada herramienta, «Mis diagramas» y los colores propios. Pregunta antes, y volver con «Atrás» no muestra lo borrado. El modo oscuro queda.

### 3.1 Cómo sabe si está suelta

Un archivo abierto con doble clic no puede preguntar si existe otro. Lo que sí puede es ver si carga `uni-tools-marca.png`, que acompaña a la portada. Si alguien se lleva los HTML sin las imágenes, «Inicio» también va al sitio publicado.

### 3.2 Afuera

- La tabla característica con el estado anterior como una entrada más.
- La selección múltiple con el dedo en UML y el tamaño de los botones en el celular (resto de `U-7`).
- Publicar recién cuando terminan las pruebas de navegador (`U-8`) y el hash en la política de seguridad (`T-15`).
- En Firefox, cada archivo abierto con doble clic tiene su propio almacenamiento: ahí la portada no ve lo guardado y no puede borrarlo.

---

## 4. Plan de Pruebas

- `comun.spec.js`: en bloques y en el simulador, los textos largos entran enteros en la vista y en el SVG, y elegir algo no cambia lo exportado.
- `contrato.spec.js`: en todas las de dibujo, cada texto se exporta del tamaño con el que se ve.
- `logica.test.js` y `simulador.spec.js`: qué salidas tienen memoria, con lazos, biestables y caminos que se abren y se juntan sin formar un lazo.
- `ventanas.spec.js`: en todas las páginas, el foco entra, no sale con Tab y vuelve; Esc cierra desde un campo y no pierde lo escrito.
- `inicio.spec.js`: cada página sola en una carpeta y con la portada al lado; borrar lo guardado, cancelar y volver con «Atrás».

Las pruebas nuevas se corrieron también contra la versión anterior: fallan ahí.

---

## 5. Criterios de Aceptación

- [x] Ningún texto se corta al exportar.
- [x] Una sola herramienta en una carpeta vacía se ve entera, y «Inicio» lleva a algún lado.
- [x] De toda ventana se sale con Esc.
- [x] Lo guardado se borra desde la portada en un solo paso.
