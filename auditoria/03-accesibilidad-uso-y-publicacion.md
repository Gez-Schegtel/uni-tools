# 03 · Accesibilidad, uso y publicación

> Parte de la [auditoría de diciembre de 2026](00-INDICE.md). Foto de `main` en el commit `587f419`. No cambia código.

Este documento es lo que no habías pedido. Junta tres cosas que ni las pruebas ni las specs miran hoy: si se puede usar sin mouse o con baja visión, qué pasa en el celular o con el archivo suelto, y cómo llega cada versión al sitio.

## En resumen

- **Sin mouse no se puede guardar.** Con el teclado solo no se llega a Guardar, Abrir, SVG ni PNG.
- **En modo claro hay 94 textos con poco contraste; en oscuro, ninguno.** Se arregla cambiando dos colores.
- **En el celular, editar una nota es escribir a ciegas**, y en UML no se pueden elegir varios elementos.
- **El sitio se publica aunque las pruebas de navegador fallen.** Pasó el 22 de diciembre.

Hay un motivo extra para la accesibilidad: es contenido de la materia. La unidad 4 del [programa de la FRBA](https://www.frba.utn.edu.ar/wp-content/uploads/2023/11/Diseno_de_sistemas_de_Informacion_23.pdf) incluye «Aspectos generales de Accesibilidad Web. Normas, leyes y herramientas de validación».

La norma de referencia es [WCAG 2.2](https://www.w3.org/TR/WCAG22/), del W3C, la última recomendación publicada. Al lado de cada punto va su criterio y nivel. El esfuerzo es relativo, como en el [documento 02](02-tecnica-errores-y-rendimiento.md).

| | Qué pasa | Criterio | Esfuerzo |
|---|---|---|---|
| [U-1](#u-1) | Textos grises con poco contraste en modo claro | 1.4.3 (AA) | Chico |
| [U-2](#u-2) | Con el teclado no se llega a guardar ni a abrir | 2.1.1 (A) | Chico |
| [U-3](#u-3) | Las ventanas no toman el foco | 2.4.3 (A) | Mediano |
| [U-4](#u-4) | El panel plegado sigue recibiendo el foco | 2.4.3 (A) | Chico |
| [U-5](#u-5) | La barra espaciadora no activa los botones | 2.1.1 (A) | Chico |
| [U-6](#u-6) | Controles, avisos y diagramas sin nombre para un lector de pantalla | 1.1.1 y 4.1.2 (A), 4.1.3 (AA) | Chico |
| [U-7](#u-7) | En el celular: notas a ciegas y sin selección múltiple | 2.5.8 (AA), en parte | Mediano |
| [U-8](#u-8) | Se publica sin esperar a las pruebas de navegador | — | Chico |
| [U-9](#u-9) | El archivo suelto muestra el logo roto y el botón Inicio lleva a un error | — | Chico |
| [U-10](#u-10) | En una computadora compartida, tu diagrama queda para el que sigue | — | Chico |
| [U-11](#u-11) | Documentación que quedó atrás | — | Chico |

---

## Accesibilidad

### U-1

**Textos grises con poco contraste en modo claro**

Pasé axe-core por las nueve páginas, en claro y en oscuro. En claro encontró 94 textos por debajo del mínimo de 4,5:1: 18 en el simulador, 17 en secuencia, 15 en bloques, 12 en señales, 12 en el LGR, 10 en casos y 10 en clases. La portada y la respuesta en frecuencia no tienen ninguno, y en modo oscuro no hay ninguno en todo el sitio.

Son dos grises, los títulos de la barra, las teclas y las ayudas del panel: `--muted` (`#8a97a5`, 2,98:1 sobre blanco) y `--muted-2` (`#93a0ae`, 2,66:1). Muchos están además a 9 y 10 px.

**Propuesta.** Cambiar los dos por un gris más oscuro en `src/comun/base.css` y en `src/lgr/estilos.css`, que tiene su copia. Por ejemplo `#5f6c7a`, que da 5,37:1 sobre blanco y 4,77:1 sobre el fondo más gris de la interfaz (`#eef2f6`). La prueba de contraste que ya existe para el modo oscuro debería correr también en claro.

### U-2

**Con el teclado no se llega a guardar ni a abrir**

Los grupos Edición, Alinear, Grilla, Vista y Archivo arrancan plegados, y el título que los abre (`.glab`) es un `<span>`: responde al clic, pero no recibe el foco. En clases recorrí con Tab los 67 controles de la pantalla y ninguno era Guardar, Abrir, SVG ni PNG. Tampoco hay un atajo: Ctrl+S abre el «Guardar página» del navegador.

**Propuesta.** Que el título del grupo sea un `<button>` con `aria-expanded`. Y sumar Ctrl+S para guardar y Ctrl+O para abrir en `src/comun/teclado.js`, que además le sirve a todo el mundo.

### U-3

**Las ventanas no toman el foco**

Al abrir la ayuda, el foco queda en la página de atrás y Tab recorre lo que está tapado. Además, en «Abrir», con el cursor en el cuadro de texto, Esc no la cierra, ni siquiera apretándolo dos veces: `teclado.js` ignora toda tecla que venga de un campo.

**Propuesta.** Usar el elemento `<dialog>` con `showModal()`, que ya viene con los navegadores y no agrega ninguna dependencia. Lo probé en clases, en Chromium y Firefox y con la política de seguridad puesta: el foco entra solo, Tab no sale a la página de atrás y Esc cierra.

### U-4

**El panel plegado sigue recibiendo el foco**

Con el panel de la derecha cerrado, 39 controles que no se ven siguen en el recorrido de Tab. Propuesta: ponerle `inert` al panel mientras está plegado.

### U-5

**La barra espaciadora no activa los botones**

En Chromium, con el foco en un botón, Enter lo activa y la barra espaciadora no: `teclado.js` la toma siempre para mover la hoja. Relacionado: si la ventana pierde el foco con la barra apretada, la mano queda activada hasta volver a apretarla. Propuesta: no tomar la barra cuando el foco está en un botón o un enlace, y soltarla en el evento `blur` de la ventana.

### U-6

**Controles, avisos y diagramas sin nombre para un lector de pantalla**

- **Sin nombre:** los botones de acercar y alejar (en las seis de dibujo), el tamaño del área de impresión (en cinco), el fondo en bloques y tres interruptores del panel del simulador. Alcanza con `aria-label` o con unir la etiqueta.
- **Avisos:** «Diagrama cargado», «PNG descargado» y los errores salen en `#toast`, que no tiene `role="status"`. Un lector de pantalla no se entera.
- **La hoja y lo exportado:** el `<svg>` no tiene nombre ni descripción, ni en la página ni en el archivo. Para el archivo propongo un `<title>` con el nombre del diagrama y un `<desc>` armado solo («Diagrama de clases con 8 elementos y 7 relaciones»).

No probé con un lector de pantalla real. Es el paso siguiente después de corregir esto.

---

## Uso

### U-7

**En el celular: notas a ciegas y sin selección múltiple**

Probado con una pantalla de 390 × 844 y toques, en los dos motores.

- **Editar una nota.** Con doble toque en una clase se escribe ahí mismo y anda bien. En una nota, el cursor va al cuadro de texto del panel, que está plegado y fuera de la pantalla: se escribe sin ver nada. Pasa en clases y en secuencia, y el código es común a los tres UML. Propuesta: abrir el panel en ese caso, o editar la nota sobre la hoja con varios renglones.
- **Elegir varios.** En UML, tocar un segundo elemento suelta el primero. Bloques y señales ya lo resuelven con el modo de selección múltiple (`X`): falta llevarlo a UML.
- **Botones chicos.** Unos 40 controles miden menos de 24 px de lado. Los títulos de grupo de la barra, por ejemplo, 54 × 10. El criterio 2.5.8 admite excepciones según la separación, que no revisé una por una.

No hay desborde horizontal en ninguna página. No probé en un teléfono de verdad ni en Safari.

### U-9

**El archivo suelto muestra el logo roto y el botón Inicio lleva a un error**

La regla del proyecto es que una herramienta se pueda mandar por mail o llevar en un pendrive. Copié sólo `uml-clases.html` a una carpeta vacía y lo abrí con doble clic: la herramienta anda entera, pero en la barra se ve una imagen rota y «Inicio» termina en la página de «archivo no encontrado» del navegador.

**Propuesta.**

- Meter la marca adentro de cada página como `data:`, que la política de seguridad ya permite. Reducida a 52 px pesa 5,7 KB, contra los 79 KB de `uni-tools-marca.png`, que hoy se descarga para mostrarse a 26 px. `construir.js` puede hacerlo solo.
- Que «Inicio» lleve al sitio publicado cuando la portada no está al lado. Para saberlo alcanza con probar si carga alguna imagen de la carpeta.

**Con la carpeta completa** hay una diferencia entre navegadores. En Chromium todo anda como en el sitio. En Firefox, con su configuración de fábrica, cada archivo abierto con doble clic tiene su propio almacenamiento: la portada no avisa que hay un diagrama guardado y el modo oscuro no pasa de una página a otra. Lo dibujado no se pierde, porque cada herramienta recupera lo suyo. No se ve en las pruebas porque el Firefox de Playwright viene con esa regla desactivada. Si molesta, la portada puede pasar el modo en el enlace; el aviso no tiene arreglo.

### U-10

**En una computadora compartida, tu diagrama queda para el que sigue**

El autoguardado queda en el navegador. En una máquina de la facultad, quien abra la herramienta después ve tu trabajo. Hoy la forma de evitarlo es entrar a cada herramienta y usar «Vaciar». Propuesta: un «Borrar lo guardado en este navegador» en la portada, que ya sabe qué herramientas tienen algo.

---

## Publicación y documentación

### U-8

**Se publica sin esperar a las pruebas de navegador**

`static.yml` y `tests.yml` arrancan a la vez con cada push a `main`. El primero comprueba que las páginas estén al día y corre las unitarias, pero no espera a las de navegador. La spec 37 lo decidió así a sabiendas, y dejó anotada la alternativa.

El 22 de diciembre se vio el costo: para el commit `f392108`, los cuatro grupos de pruebas de navegador fallaron porque no pudieron instalar los navegadores ([corrida](https://github.com/Gez-Schegtel/uni-tools/actions/runs/51031881108)), y el sitio [se publicó igual](https://github.com/Gez-Schegtel/uni-tools/actions/runs/51031881118). Esa vez el código estaba bien. No había forma de saberlo en el momento.

**Propuesta.** Disparar la publicación con `workflow_run` cuando «Pruebas» termina bien en `main`, y dejar `workflow_dispatch` para publicar a mano si hace falta. Cuesta esperar unos tres minutos y medio por publicación. No lo probé: hay que hacerlo con un push. Antes conviene sacar los topes de tiempo de las unitarias ([Las pruebas](02-tecnica-errores-y-rendimiento.md#las-pruebas)), para que un servidor lento no frene una versión buena.

### U-11

**Documentación que quedó atrás**

| Dónde | Qué dice | Qué corresponde |
|---|---|---|
| `README.md`, «Licencia» | Que la imagen `logo.png` queda afuera de la licencia | No existe: es `uni-tools-marca.png` |
| `tests/README.md`, `lgr.test.js` | Que prueba `src/lgr/calculo.js` | Se partió en `entrada.js`, `formato.js`, `analisis.js`, `trazado.js` y `modelo.js` |
| `.gitattributes` | Marca como generadas tres páginas | Son ocho: faltan el LGR, la respuesta en frecuencia y las tres de UML |
| `.claude/skills/uni-tools/SKILL.md` | Habla de «las tres herramientas» en varios lugares | Son ocho, seis de ellas de dibujo |
| `CLAUDE.md`, política de seguridad | Que no deja ejecutar manejadores escritos en el HTML | Sí los deja ([T-15](02-tecnica-errores-y-rendimiento.md#t-15)). Corregir el texto o la política |

`fuentes.spec.js` ya comprueba los enlaces de la documentación. Las dos primeras filas se habrían detectado si comprobara también los archivos nombrados entre comillas invertidas.

---

## Lo que revisé y está bien

- En modo oscuro no hay un solo texto con contraste insuficiente.
- Las herramientas respetan la preferencia del sistema de reducir las animaciones.
- Ninguna página carga ni manda nada afuera.
- Las acciones de GitHub están fijadas por SHA y los permisos son los mínimos.
