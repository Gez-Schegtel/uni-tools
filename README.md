<img src="uni-tools-logo.png" alt="uni-tools — Simulación y creación de diagramas lógicos, de bloques y de señales" width="480">

# uni-tools

Herramientas para la cursada: dibujar diagramas de control, circuitos lógicos y diagramas UML,
simularlos y exportarlos. Todo corre en el navegador, sin instalar nada ni necesitar un servidor.

**Probalo online:** https://gez-schegtel.github.io/uni-tools/

## Las herramientas

| Herramienta | Para qué sirve |
|---|---|
| **Diagrama de bloques** (`diagrama-bloque.html`) | Bloques con ecuaciones (fracciones apiladas, exponentes, subíndices, letras griegas), sumadores (hasta tres signos y un lado vacío para la salida) y bifurcaciones. Un bloque admite una sola entrada y las flechas deben conectarse siempre a un elemento (no quedan sueltas). Las flechas se rutean solas, muestran vista previa ortogonal y, una vez seleccionadas, se pueden correr a mano o invertir de sentido. Recuadros para agrupar, colores por elemento y área de impresión (A4, A3, 16:9…). |
| **Circuitos lógicos** (`simulador-logico.html`) | Compuertas, biestables (con uno *Custom* editable), semisumadores y sumadores. Simulación en vivo, reloj con 3 modos, tabla de verdad con la expresión mínima (Quine–McCluskey) y tabla de excitación. Cables que se rutean solos, compuertas giratorias, recuadros, colores y área de impresión. |
| **Diagrama de señales** (`diagrama-señales.html`) | Nodos y transmitancias, con análisis completo por la regla de Mason: ecuaciones, trayectorias, lazos, Δ, cofactores y función de transferencia (simbólica y numérica). Genera el diagrama de bloques equivalente, que se abre en la otra herramienta. |
| **Lugar de las raíces** (`simulador-lgr.html`) | Calculadora del lugar geométrico de las raíces desde la ecuación (N(s) y D(s)) o desde los ceros y polos: gráfico con asíntotas, puntos de ruptura, cruces con el eje imaginario y ángulos de salida y llegada, más todos los cálculos paso a paso y los comandos equivalentes de MatLab y SciLab. Simplifica los polos y ceros cancelados (y lo explica), funciona igual con constantes de tiempo de milisegundos o de miles de segundos, trae los ejercicios de la Guía 3 y exporta a SVG y PNG. Viene del proyecto original ([juli-sz/uni-tools](https://github.com/juli-sz/uni-tools)). |
| **Respuesta en frecuencia** (`respuesta-frecuencia.html`) | Diagramas de Bode y polar desde N(s) y D(s) o desde polos y ceros, con cruces, márgenes de ganancia y de fase, estabilidad, cálculo de K para un margen de fase pedido, un apunte de teoría y ejercicios que se corrigen solos. También viene del proyecto original. |

### UML

Con la notación de **UML 2.5.1**, la última versión publicada por la OMG. Una **revisión** señala lo que no cumple la norma y nombra la cláusula. Las convenciones de diseño, que no son de la norma, van aparte como sugerencias.

| Herramienta | Para qué sirve |
|---|---|
| **Casos de uso** (`uml-casos-de-uso.html`) | Actores, casos con puntos de extensión, el sistema, asociaciones con multiplicidad, «include», «extend» con su condición y generalización. No deja crear las relaciones que la norma prohíbe. Cada caso puede llevar su descripción, con pre y poscondición, el camino estándar y los alternativos. |
| **Clases** (`uml-clases.html`) | Clases, interfaces, enumeraciones, tipos de dato y paquetes; atributos y operaciones con la sintaxis de la norma; asociación, agregación, composición, herencia, realización y dependencia; roles, multiplicidades, navegabilidad, calificadores, clase asociación, `{xor}` y n-arias. Las líneas esquivan las clases y se pueden correr a mano. Además: tarjetas CRC, once patrones de diseño para insertar y el código que sale del diagrama. |
| **Secuencia** (`uml-secuencia.html`) | Líneas de vida, mensajes sincrónicos, asincrónicos, de respuesta, creación y destrucción, perdidos y encontrados; las barras de ejecución se arman solas; fragmentos combinados (`alt`, `opt`, `loop`, `par`…) con sus operandos y guardas. Compara los mensajes con el diagrama de clases y dice qué operaciones faltan. |
| **Máquina de estados** (`uml-estados.html`) | Estados simples y compuestos, transiciones con evento, guarda y efecto, decisión e historia. Se puede **hacer andar** evento por evento y ver la tabla de estados y eventos. |

### Diseño de salidas y entradas

| Herramienta | Para qué sirve |
|---|---|
| **Informes y pantallas** (`informes-y-pantallas.html`) | El layout de un informe, con su papel y la dimensión de cada dato, y su estructura en Warnier-Orr, que se escribe con sangría y se compara con el layout; y pantallas con sus decisiones de diseño numeradas. |

Lo que tienen en común las herramientas de diagramas (el LGR y la respuesta en frecuencia son calculadoras: no tienen elementos para editar. El LGR también tiene Inicio, la ayuda con **?**, autoguardado, Guardar y Abrir en JSON o SVG, y exportación a SVG y PNG):

- Atajos de teclado y una leyenda en la barra de estado (el botón **?** los explica todos).
- Deshacer y rehacer, copiar, cortar, pegar y duplicar, ajuste a la grilla (se puede apagar) y edición del tamaño y las opciones de cada elemento.
- Zoom y desplazamiento con mouse, trackpad o pantalla táctil (un dedo mueve, dos hacen zoom).
- Ejemplos para arrancar.
- **Mis diagramas**, en «Archivo»: varios guardados con nombre en el navegador, que se actualizan solos. «Descargar todos» los junta en un archivo para llevarlos a otra compu.
- **Ctrl+S** guarda en un archivo y **Ctrl+O** abre uno.
- Botón **Inicio** para volver a la portada, y **autoguardado**: lo que vas haciendo queda guardado en el navegador y al volver a abrir la herramienta seguís donde lo dejaste (no reemplaza a «Guardar»: no viaja a otra compu).
- Exportación a **SVG, PNG y JSON**; se puede volver a abrir un **JSON** o un **SVG** exportado desde acá (el SVG lleva los datos adentro).
- **Modo oscuro** con el botón de la luna (en oscuro, el sol vuelve a claro), también en el LGR y en la portada. Se recuerda en el navegador para todas las páginas. El dibujo se ve invertido sólo en pantalla: lo que se guarda y se exporta sale igual que en claro.

## Cómo usarlo

- **Online:** entrá al link de arriba.
- **En tu compu:** descargá el repo y abrí `index.html` con doble clic. No hay nada que compilar. También podés llevarte una sola herramienta: anda suelta. Si querés verlo como en el sitio, servilo por HTTP, por ejemplo con `python -m http.server` y entrando a `http://localhost:8000`.

## Cómo está hecho

```
index.html                  portada
diagrama-bloque.html        ┐
simulador-logico.html       │
diagrama-señales.html       │
simulador-lgr.html          ├ las diez herramientas, ARMADAS: no se editan a mano
respuesta-frecuencia.html   │
uml-casos-de-uso.html       │
uml-clases.html             │
uml-secuencia.html          │
uml-estados.html            │
informes-y-pantallas.html   ┘
src/
  construir.js              arma los diez HTML de arriba (Node pelado, sin npm)
  sitio.js                  junta lo que se publica en GitHub Pages
  comun/                    lo compartido: historial, ids, copiar/pegar, teclado, zoom,
                            gestos táctiles, abrir/exportar, autoguardado, colores, área
                            de impresión, recuadros, ruteo ortogonal, CSS base, modo oscuro,
                            pedazos de HTML
  bloque/ simulador/ senales/
                            lo propio de cada una: pagina.html (plantilla), estilos.css,
                            herramienta.js (lo que el código común necesita saber de ella)
                            y sus módulos (modelo, dibujo, panel, interacción, exportar…)
  uml/                      lo común a los diagramas UML: sintaxis de la norma, trazos,
                            dibujo, panel, paleta, interacción, revisión y exportación
  casos/ clases/ secuencia/ estados/
                            lo propio de cada diagrama UML, con sus reglas (sin DOM)
  pantallas/                informes y pantallas: usa lo común de uml/, con sus propias reglas
  frecuencia/               Bode y polar: cálculo (sin DOM), gráficos y ejercicios
  lgr/                      el LGR: entrada, formato, análisis, trazado y modelo
                            (sin DOM) + estado, dibujo, puntero, detalles, barra y arranque
tests/                      suite de Playwright (Chromium y Firefox) y unidades de los
                            cálculos puros; es lo único con npm
.github/workflows/          tests.yml (pruebas) y static.yml (comprueba y publica en GitHub Pages
                            sólo las páginas y sus imágenes, con src/sitio.js)
```

Cada herramienta que se publica es **un solo archivo HTML autocontenido**: el CSS, el JavaScript y los íconos viven adentro. No hay frameworks, ni CDN, ni dependencias. Por eso funcionan sin internet y se pueden mandar por mail o llevar en un pendrive.

Esos HTML se **arman** a partir de las fuentes de [`src/`](src/): lo que comparten (deshacer, copiar y pegar, teclado, zoom, gestos táctiles, abrir y exportar, autoguardado, colores, área de impresión…) vive una sola vez en `src/comun/`, y lo propio de cada una en su carpeta. Después de tocar una fuente:

```bash
node src/construir.js          # vuelve a armar las páginas de la raíz (Node pelado, sin npm)
```

Las páginas armadas se commitean junto con sus fuentes, así que el sitio se sigue publicando tal cual y el doble clic sigue andando. Las notas de arquitectura para quien quiera tocar el código están en [`CLAUDE.md`](CLAUDE.md) y en [`.claude/skills/uni-tools/SKILL.md`](.claude/skills/uni-tools/SKILL.md).

## Pruebas

Hay una suite automática con Playwright en `tests/`, que corre en Chromium y en Firefox. Además de los comportamientos, comprueba que los **resultados** sean correctos contra referencias independientes: Mason contra resolver el sistema lineal del grafo, la simplificación contra una búsqueda exhaustiva del mínimo, las tablas de verdad, los biestables y las ecuaciones de los bloques. Corre sola en GitHub Actions (`.github/workflows/tests.yml`) en cada push a `main` o `features/**` y en cada pull request. Para correrla en tu compu:

```bash
cd tests && npm install && npx playwright install chromium firefox && npm test
```

Las pruebas corren sobre las páginas armadas, así que primero hay que correr `node src/construir.js`. Si alguna página quedó desactualizada respecto de `src/`, lo avisan tanto las pruebas como el workflow de GitHub.

Los cálculos puros (la regla de Mason, la lógica de las compuertas, las ecuaciones de los bloques, el ruteo, el LGR, la respuesta en frecuencia y la sintaxis y las reglas de UML) tienen además pruebas unitarias que corren sin navegador ni dependencias: `node --test "tests/unidades/*.test.js"`.

`npm` se usa **sólo** para las pruebas; las herramientas siguen siendo HTML sueltos. Detalles en [`tests/README.md`](tests/README.md).

## Contribuir

Los cambios van a una rama `features/*` (el flujo de trabajo y las convenciones están en [`CLAUDE.md`](CLAUDE.md)); `main` es lo que se publica en GitHub Pages y se actualiza cuando ya se comprobó que todo anda. Los cambios se hacen en `src/` (nunca a mano en los HTML de la raíz): después correr `node src/construir.js` y las pruebas.

## Licencia

Software libre bajo la **GNU GPL v3 o posterior** (`GPL-3.0-or-later`). Podés usarlo, estudiarlo, modificarlo y redistribuirlo; si distribuís una versión modificada, tiene que seguir siendo libre bajo la misma licencia. Texto completo en [`LICENSE`](LICENSE). Las imágenes del logo (`uni-tools-marca.png` y `uni-tools-logo.png`) quedan afuera de esta licencia.
