# 02 · Técnica: errores y rendimiento

> Parte de la [auditoría de diciembre de 2026](00-INDICE.md). Foto de `main` en el commit `587f419`. No cambia código.

## En resumen

- **La base está sana.** La suite completa pasa en Chromium y Firefox (1184 pruebas: 1178 bien, 6 omitidas a propósito, ninguna falla). Un programa que usó al azar las seis herramientas de dibujo, con unas 6.750 acciones de mouse y teclado, encontró un solo defecto: el T-4.
- **Hay 16 problemas que las pruebas no ven.** Cuatro son graves: dos pestañas que se pisan, la revisión de secuencia que marca errores donde no los hay, los SVG que pierden texto en LibreOffice y el historial en Firefox.
- **El rendimiento no es un problema** para el tamaño de un trabajo práctico. Recién con 200 compuertas el arrastre deja de ser fluido.

Todo lo que sigue lo reproduje, salvo donde dice lo contrario. Los pasos son para hacerlos a mano. Gravedad: **alta**, se pierde trabajo o la herramienta dice algo falso en un caso común; **media**, pasa en casos menos comunes o tiene salida; **baja**, es una molestia. El esfuerzo es relativo: **chico**, una función o dos; **mediano**, varios módulos con pruebas nuevas.

| | Qué pasa | Gravedad | Dónde | Esfuerzo |
|---|---|---|---|---|
| [T-1](#t-1) | Dos pestañas de la misma herramienta se pisan y se pierde trabajo | Alta | Las ocho | Chico |
| [T-2](#t-2) | La revisión marca errores en un `alt` o un `break` bien hechos | Alta | Secuencia | Mediano |
| [T-3](#t-3) | El SVG pierde texto en LibreOffice | Alta | UML y LGR | Chico |
| [T-4](#t-4) | En Firefox, lo escrito en el panel no entra en el historial | Alta | Las seis de dibujo | Chico |
| [T-5](#t-5) | Abrir un archivo de una versión más nueva descarta elementos sin avisar | Media | Las seis de dibujo | Chico |
| [T-6](#t-6) | Un PNG muy grande no se descarga y no avisa | Media | Las seis de dibujo | Chico |
| [T-7](#t-7) | La exportación corta las etiquetas largas | Media | Bloques y simulador | Chico |
| [T-8](#t-8) | La tabla de verdad de un circuito con memoria no avisa que depende del estado | Media | Simulador | Mediano |
| [T-9](#t-9) | Con las flechas del teclado o al alinear, un paquete se mueve sin su contenido | Media | Casos y clases | Chico |
| [T-10](#t-10) | Mover un fragmento no mueve sus mensajes | Media | Secuencia | Mediano |
| [T-11](#t-11) | «Alinear» deja los bordes corridos | Baja | Bloques, simulador, casos y clases | Chico |
| [T-12](#t-12) | Mover con las flechas y deshacer enseguida deshace dos pasos | Baja | Las seis de dibujo | Chico |
| [T-13](#t-13) | Con mucho zoom la pestaña se cuelga | Baja | LGR | Chico |
| [T-14](#t-14) | El ancho y el alto de un bloque aceptan cualquier número | Baja | Bloques | Chico |
| [T-15](#t-15) | La política de seguridad deja pasar manejadores escritos en el HTML | Baja | Todas | Chico |
| [T-16](#t-16) | Detalles sueltos | Baja | Varias | Chico |

---

## Gravedad alta

### T-1

**Dos pestañas de la misma herramienta se pisan y se pierde trabajo**

**Cómo verlo.** Abrí el diagrama de clases en dos pestañas. En la segunda dibujá algo y cerrala. Recargá o cerrá la primera, sin haberla tocado. Al volver a abrir la herramienta aparece lo viejo: lo de la segunda se perdió.

**Alcance.** Pasa en las ocho herramientas en Chromium y en las seis de dibujo en Firefox. En Firefox, el LGR y la respuesta en frecuencia conservaron lo nuevo.

**Causa.** Hay un solo lugar de guardado por herramienta, y `guardarAhora()` (`src/comun/autoguardado.js`) escribe siempre al salir de la página, aunque esa pestaña no haya cambiado nada. El LGR y la respuesta en frecuencia tienen su propia versión, con el mismo efecto.

**Propuesta.** Guardar sólo si el diagrama cambió desde la última vez que esa pestaña guardó, y escuchar el evento `storage` para avisar «Este diagrama cambió en otra pestaña». Probé las dos cosas en una copia del diagrama de clases: en los dos navegadores se conserva lo nuevo y la otra pestaña se entera. Si las dos pestañas dibujan a la vez sigue ganando la última; eso se resuelve de verdad con varios diagramas por herramienta ([F-11](01-funcionalidades-diseno-de-sistemas.md#f-11)).

**Prueba que falta.** Dos páginas en el mismo contexto de Playwright, con los pasos de arriba, en `contrato.spec.js` para que valga para todas.

### T-2

**La revisión marca errores en un `alt` o un `break` bien hechos**

**Cómo verlo.** En secuencia dibujá una llamada `validar(clave)` y, abajo, un `alt` con dos operandos: en uno la respuesta `bienvenida` y en el otro la respuesta `clave incorrecta`. La revisión dice: «La respuesta «clave incorrecta» […] no contesta ninguna llamada», con la cláusula 17.4.3. El diagrama está bien. Es, además, el ejemplo más típico de un `alt`.

**Otros casos que marca mal:**

| Dibujo correcto | Lo que dice |
|---|---|
| Un `break` con la respuesta de error y la respuesta normal después | Que la respuesta normal no contesta ninguna llamada |
| Destruir un objeto en un operando y usarlo en el otro | Que el mensaje llega después de la destrucción |
| Crear el objeto en los dos operandos | Que se crea más de una vez |

Con las barras pasa algo parecido: la ejecución termina en la primera respuesta y la segunda sale de una línea sin barra.

**Lo que dice la norma.** En un `alt` se elige a lo sumo uno de los operandos (UML 2.5.1, 17.6.3.7), y un `break` se ejecuta en lugar del resto del fragmento que lo contiene (17.6.3.9). Dos mensajes de operandos distintos nunca ocurren en la misma ejecución.

**Causa.** `revisarSecuencia()`, `ejecuciones()` y `vidaDe()` (`src/secuencia/reglas.js`) recorren los mensajes sólo por su altura, sin mirar en qué operando están.

**Propuesta.** Calcular para cada mensaje en qué fragmento y operando está, y tratar como incompatibles dos mensajes de operandos distintos del mismo `alt`, o uno de adentro de un `break` y otro posterior. Una respuesta sólo compite por la llamada con respuestas compatibles, y las reglas de creación y destrucción se aplican igual. Para la barra, si las respuestas están en operandos distintos, llega hasta la última. No lo probé: es más que un retoque.

**Prueba que falta.** Los cuatro dibujos de arriba en `tests/unidades/uml.test.js`: ninguno tiene que dar observaciones. No hace falta navegador.

### T-3

**El SVG pierde texto en LibreOffice**

**Cómo verlo.** Exportá a SVG el ejemplo de clases e insertalo en un documento de LibreOffice. Faltan las multiplicidades, los roles, el nombre de la asociación y «use».

**Alcance.** Lo miré en LibreOffice 26.2.7:

| Herramienta | Qué se pierde |
|---|---|
| Clases | Multiplicidades, roles, nombres de relaciones y «use» |
| Secuencia | Nombres de los mensajes, guardas e invariantes |
| Casos de uso | «include» y «extend»: queda una flecha rayada sin decir qué es |
| LGR | θ, σₐ y los ángulos de las asíntotas |
| Bloques, simulador y señales | Nada: se ven completos |

En Inkscape y en `rsvg` los mismos archivos se ven bien. No pude probar Word. El PNG no tiene el problema y sirve mientras tanto.

**Causa.** Esos textos llevan un borde blanco para que la línea no los tape, y el borde depende de `paint-order="stroke"` (`u-rotulo` en `src/uml/estilo.js`, `halo` en `src/lgr/dibujo.js`). Un programa que no conoce ese atributo pinta el borde blanco encima de la letra.

**Propuesta.** Dibujar el texto dos veces: atrás la copia con el borde y adelante el texto limpio, sin `paint-order`. Lo probé sobre los SVG de clases y de secuencia: en LibreOffice salen completos.

**Prueba que falta.** Que ningún SVG exportado contenga `paint-order`. La spec 62 ya cuidó algo parecido con las variables de CSS.

### T-4

**En Firefox, lo escrito en el panel no entra en el historial**

**Cómo verlo.** En Firefox, elegí una clase, cambiale el nombre en el panel y, sin apretar Enter ni Tab, hacé clic en la hoja. El nombre cambia, pero no se guardó un paso para deshacer. El siguiente Ctrl+Z deshace ese cambio y también el anterior.

**Alcance.** Las seis herramientas con panel. En Chromium anda bien.

**Causa.** El clic en la hoja llama a `render()`, que rehace el panel y saca el campo antes de que Firefox avise que cambió. El evento `change`, que es el que llama a `commit()`, no llega nunca.

**Propuesta.** Al apretar en la hoja, sacarle primero el foco al campo activo (`document.activeElement.blur()`), con un solo escucha en `src/comun/`. Lo probé en clases en los dos navegadores: queda un paso por cambio.

**Prueba que falta.** Escribir en el panel, clic en la hoja, un Ctrl+Z y comprobar que sólo se deshizo lo último. La suite ya corre en Firefox: alcanza con agregarla a `contrato.spec.js`.

---

## Gravedad media

### T-5

**Abrir un archivo de una versión más nueva descarta elementos sin avisar**

**Cómo verlo.** Es el caso de quien usa una copia vieja del HTML y abre un archivo hecho con la nueva. Lo simulé con `version: 99` y la mitad de los elementos de un tipo desconocido. La herramienta dice «Diagrama cargado» y muestra menos cosas: en bloques quedaron 8 de 16 elementos y 3 de 20 flechas; en clases, 4 de 8 y ninguna relación de 7. En señales no se descartan: pasan a ser nodos comunes. Si después se guarda, lo perdido no vuelve.

**Causa.** `VERSION_DOC` (`src/comun/documento.js`) se escribe en cada archivo, pero nadie la lee al abrir. Y `abrirTexto()` sólo protesta si se descartó todo.

**Propuesta.** Dos avisos en `abrirTexto()`: si la versión es mayor que la propia, «Este archivo es de una versión más nueva de uni-tools»; si quedaron menos elementos que los que traía, cuántos quedaron afuera. Conviene hacerlo antes de agregar tipos nuevos de elementos, porque las copias que ya están dando vueltas no lo van a tener.

### T-6

**Un PNG muy grande no se descarga y no avisa**

**Cómo verlo.** En Chromium, con un dibujo de unos 7.300 × 5.750 px, el botón PNG no hace nada: ni archivo ni aviso, sólo un error en la consola. Con 5.900 × 4.600 px anda, y tarda entre 3 y 6 segundos en Chromium y hasta 12 en Firefox. Más allá de ese tamaño no medí Firefox.

**Causa.** `descargarPNG()` (`src/comun/documento.js`) exporta siempre al triple. Pasado un tope, el navegador devuelve una imagen vacía y `download()` falla con ella.

**Propuesta.** Bajar la escala cuando el resultado pasa un tope de píxeles y decirlo («PNG descargado a 2×»). Si aun así viene vacío, avisar y sugerir el SVG. Es raro llegar a ese tamaño; lo grave es que no diga nada.

### T-7

**La exportación corta las etiquetas largas**

**Cómo verlo.** En bloques ponele una etiqueta larga a la flecha del extremo del dibujo y exportá. Con unas 50 letras se cortaron 141 px de texto. En el simulador, con una salida de nombre largo (`Salida_del_comparador_de_magnitud`), 57 px. En UML y en señales no pasa.

**Causa.** `bboxAll()` (`src/comun/cajas.js`) le suma a cada conexión con etiqueta un margen fijo de 18 px, sin medir el texto. De los elementos cuenta la caja, no el nombre que va al lado.

**Propuesta.** Medir la etiqueta ya dibujada (`getBBox()`) y sumarla a la caja.

### T-8

**La tabla de verdad de un circuito con memoria no avisa que depende del estado**

**Cómo verlo.** Armá un latch con dos NOR y pedí la tabla. Dice `Q = R′` y, para R = 0 y S = 0, Q = 1. Esa fila en realidad conserva el valor anterior.

**Causa.** No es un error de cálculo. La spec 05 decidió que cada fila arranque del mismo estado inicial, y está bien. Lo que falta es decirlo: `mostrarTabla()` (`src/simulador/tabla.js`) presenta el resultado y la expresión como si el circuito fuera combinacional.

**Propuesta.** Detectar si hay un biestable o un lazo entre compuertas. En ese caso, avisar «Este circuito tiene memoria: cada fila parte del estado inicial», no mostrar la expresión simplificada y, como paso siguiente, ofrecer la tabla característica con el estado anterior como una entrada más.

### T-9

**Con las flechas del teclado o al alinear, un paquete se mueve sin su contenido**

**Cómo verlo.** Elegí un paquete con clases adentro. Si lo arrastrás con el mouse, las clases van con él. Si lo movés con las flechas del teclado o con «Alinear», se quedan. Con un sistema en casos de uso pasa lo mismo.

**Causa.** El mouse arma el grupo en `empezarMover()` (`src/uml/interaccion.js`), que suma lo que devuelve `contenidos()`. `teclado.js` y `alinear()` (`src/comun/cajas.js`) usan sólo lo seleccionado.

**Propuesta.** Sacar a una función «lo que se mueve junto» y usarla en los tres lugares.

### T-10

**Mover un fragmento no mueve sus mensajes**

**Cómo verlo.** En secuencia, arrastrá hacia abajo un `alt` con mensajes adentro. El recuadro baja y los mensajes quedan donde estaban, así que ahora están afuera y cambió lo que el diagrama dice.

**Causa.** El fragmento es un recuadro y la altura de cada mensaje es un dato aparte. La spec 60 no menciona este caso.

**Propuesta.** Al mover un fragmento en vertical, correr lo mismo los mensajes, invariantes y fragmentos que tiene adentro. Con una tecla (Alt, por ejemplo) mover sólo el recuadro, que también hace falta para acomodarlo sobre mensajes ya dibujados.

---

## Gravedad baja

### T-11

**«Alinear» deja los bordes corridos.** Al alinear por un borde elementos de distinto tamaño quedan diferencias de hasta 8 px en casos y clases, 16 en el simulador y 18 en bloques. `alinear()` calcula bien el borde y después ajusta cada centro a la grilla, y ese ajuste es distinto en cada uno. Lo pidió la spec 15 para que los centros no salgan de la grilla, y su prueba usa dos bloques iguales, así que no se nota. Propuesta: en los cuatro bordes, ajustar a la grilla la línea común y no cada centro. A cambio, algunos centros quedan fuera de la grilla: es decisión tuya.

### T-12

**Mover con las flechas y deshacer enseguida deshace dos pasos.** El movimiento con el teclado se registra 400 ms después (`window._kt` en `src/comun/teclado.js`). Un Ctrl+Z antes de eso deshace el movimiento y también el paso anterior, en los dos navegadores. Propuesta: que `undo()` y `redo()` registren primero lo que haya pendiente.

### T-13

**Con mucho zoom el LGR se cuelga.** No hay tope: con unas 180 muescas de rueda la escala llega a 10¹⁸, el espacio entre líneas de la grilla deja de alcanzar para avanzar y `dibujar()` no termina. La pestaña queda colgada. Propuesta: limitar la escala. Hasta 10¹⁷ anda.

### T-14

**El ancho y el alto de un bloque aceptan cualquier número.** Con −50 el bloque desaparece y la consola se llena de errores; con 99999 tapa todo. Propuesta: aplicar en `n-w` y `n-h` los mismos límites que al estirar con el mouse, y también al cargar un archivo.

### T-15

**La política de seguridad deja pasar manejadores escritos en el HTML.** `CLAUDE.md` dice que la CSP no los deja ejecutar, pero `script-src 'unsafe-inline'` sí: probé inyectar un `onerror` y corrió en los dos navegadores. **No encontré ninguna forma de inyectarlo desde un archivo**, porque todo pasa por `esc()`; es la segunda defensa la que está más floja de lo que se cree.

La spec 48 dejó `'unsafe-inline'` porque cada página es un único `<script>` en línea. Hay una alternativa que respeta esa regla: que `construir.js` calcule el SHA-256 del script y lo escriba en la política. Lo probé en clases y en el LGR abriendo el archivo con doble clic, en los dos navegadores: la herramienta anda y el manejador inyectado no se ejecuta. `index.html` no la arma `construir.js`, así que ahí habría que calcularlo aparte y agregar una prueba que lo compare.

### T-16

**Detalles sueltos**

- **Orden de las columnas de la tabla de verdad.** `truthTable()` ordena las entradas por `x` y después por `y`. Con las entradas en una columna, si A está 20 px a la derecha de B, la tabla sale «B A». Convendría ordenar por `y`, como ya hacen las salidas.
- **Asociación entre dos casos de uso.** La herramienta la prohíbe siempre, y el aviso dice «Dos casos del mismo sistema», aunque estén en sistemas distintos. La norma sólo la prohíbe si los dos describen el mismo sujeto (18.2.5.6, `no_association_to_use_case`).
- **La × de una destrucción a sí mismo.** Queda a la altura donde sale el mensaje, 20 px más arriba de donde llega, y la punta de la flecha termina debajo de la ×. `vidaDe()` (`src/secuencia/reglas.js`) usa `m.y` y no suma `BAJA`, que es lo que baja un mensaje a sí mismo.
- **La grilla termina.** El fondo cuadriculado cubre de −6000 a 8000; más allá la hoja queda lisa.
- **La revisión corre dos veces.** `renderInspector()` y `pintarRevision()` llaman cada una a `UML.revisar()`. Con 80 clases son 1,6 ms de más en cada redibujado completo. No se nota, pero se arregla en una línea.

---

## Rendimiento

Tiempo de redibujado en cada movimiento del mouse durante un arrastre real, y al soltar. Es la mediana de 20 a 30 movimientos en una notebook con un i7-8550U en modo de ahorro de energía. Para que se vea fluido a 60 cuadros por segundo tiene que entrar en 16,7 ms.

| Diagrama | Chromium, por paso | Firefox, por paso | Al soltar (Chromium / Firefox) |
|---|---|---|---|
| Clases: 15 clases, 20 relaciones | 3 ms | 3 ms | 10 / 7 ms |
| Clases: 40 y 70 | 6 ms | 5 ms | 17 / 20 ms |
| Clases: 80 y 150 | 8 ms | 11 ms | 27 / 48 ms |
| Bloques: 40 y 39 flechas | 3 ms | 6 ms | 15 / 24 ms |
| Bloques: 100 y 99 | 5 ms | 8 ms | 34 / 36 ms |
| Señales: 40 nodos, 52 ramas | 3 ms | 11 ms | 4 / 11 ms |
| Señales: 100 y 132 | 10 ms | 14 ms | 10 / 12 ms |
| Simulador: 30 compuertas, 60 cables | 4 ms | 14 ms | 12 / 33 ms |
| Simulador: 100 y 200 | 10 ms | 16 ms | 37 / 75 ms |
| **Simulador: 200 y 400** | **17 ms** | **37 ms** | **163 / 201 ms** |

Los números pueden variar al doble según a qué velocidad esté el procesador en ese momento.

**Mi lectura:** no hace falta tocar nada. Lo que hizo la spec 62 alcanza y un trabajo de la materia no llega a estos tamaños. Si algún día interesa ir más allá de 200 compuertas, lo que pesa es el ruteo completo al soltar.

**La descarga tampoco es un problema.** Cada herramienta pesa entre 75 y 220 KB, y entre 26 y 70 KB comprimida. Lo único desproporcionado es `uni-tools-marca.png`: 79 KB para mostrarse a 26 px. Lo retomo en [U-9](03-accesibilidad-uso-y-publicacion.md#u-9), porque se arregla junto con otra cosa.

## Las pruebas

**Las unitarias dependen de qué más corra en la máquina.** Con la computadora muy ocupada fallaron 13 de 14 corridas; sin esa carga, 6 de 6 pasaron. No es un error del código. Las que fallaron son tres, y todas dependen del reloj: dos de `mason.test.js` ponen un tope en milisegundos, y una de `lgr.test.js` necesita que el trazado termine dentro de su presupuesto de tiempo. En `logica.test.js` y `ecuaciones.test.js` hay otros dos topes del mismo tipo, que no llegaron a fallar. La spec 62 ya anotó lo mismo para las de navegador, que en GitHub tienen un reintento. Estas no lo tienen y corren antes de publicar, así que un servidor lento puede frenar una publicación sin motivo.

Propuesta: contar operaciones en vez de milisegundos, como ya hace `simplify()` en el simulador. En el LGR conviene cambiarlo en el código y no sólo en la prueba: el trazado corta a los 1,5 s de cálculo (`PRESUPUESTO_TRAZADO`), así que en una máquina lenta la misma función puede salir incompleta. Ahí al menos lo avisa.

## Lo que revisé y está bien

- Las páginas coinciden con `src/` (`construir.js --comprobar`).
- El uso al azar: deshacer y rehacer todo vuelve al mismo diagrama, guardar y abrir no pierde nada, no quedan conexiones colgadas ni identificadores repetidos, ni errores en la consola.
- Los SVG se ven completos en Inkscape y en `rsvg`.
- Las 28 cláusulas de UML 2.5.1 que cita la revisión existen y tratan de lo que dice cada aviso. Las comparé una por una con el índice de la norma.
- Abrir un archivo de otra herramienta o dañado se rechaza sin perder lo que había: ya lo cubre la suite.

## Lo que no pude comprobar

- Cómo se ven los SVG en Word y en Google Docs.
- Safari: las pruebas y mis mediciones son en Chromium y Firefox.
- El tope de tamaño del PNG en Firefox.
