# uni-tools

Herramientas de escritorio-en-el-navegador para la cursada: se dibujan diagramas de control,
circuitos lógicos y diagramas UML, se simulan y se exportan. Publicado con GitHub Pages desde `main`
(https://gez-schegtel.github.io/uni-tools/).

## Las páginas

| archivo | qué es |
|---|---|
| `index.html` | portada con el logo y los accesos, en tres grupos: «Sistemas de control y lógica», «UML» y «Diseño de salidas y entradas» |
| `diagrama-bloque.html` | diagramas de bloques: bloques con ecuaciones, sumadores, flechas ruteadas solas |
| `simulador-logico.html` | circuitos lógicos: compuertas, biestables, sumadores, simulación en vivo y tabla de verdad |
| `diagrama-señales.html` | flujo de señales: nodos, transmitancias y análisis por la regla de Mason |
| `simulador-lgr.html` | lugar geométrico de las raíces: desde la ecuación o desde ceros y polos, gráfico y cálculos paso a paso (viene del proyecto original, `juli-sz/uni-tools`) |
| `respuesta-frecuencia.html` | Bode, polar, márgenes de ganancia y de fase, K para un margen, teoría y ejercicios (viene del proyecto original) |
| `uml-casos-de-uso.html` | UML: actores, casos de uso, sistema, include, extend, generalización y la descripción de cada caso |
| `uml-clases.html` | UML: clases, interfaces, enumeraciones, paquetes y todas las relaciones; tarjetas CRC, patrones y código |
| `uml-secuencia.html` | UML: líneas de vida, mensajes, ejecuciones y fragmentos combinados; se compara con las clases |
| `uml-estados.html` | UML: máquina de estados, que se puede hacer andar, y su tabla de estados y eventos |
| `informes-y-pantallas.html` | layout de informes con su Warnier-Orr, y pantallas con sus decisiones numeradas (no es UML) |

**Toda spec nueva detalla la norma que sigue** y cómo se cumple (pedido del dueño): para UML, la última
publicada por la OMG (hoy **UML 2.5.1**, formal/2017-12-05). La revisión de cada diagrama nombra la
cláusula de lo que señala; si se agrega notación o una regla, va con su cláusula en la spec y en el código.

## La regla que manda sobre todo lo demás

**Cada herramienta que se publica es un único archivo HTML autocontenido**: el CSS, el JavaScript y
los íconos SVG viven adentro. Sin `npm`, sin dependencias, sin frameworks, sin CDN. Se abre con
doble clic y funciona, también sin internet.

Esto no es casualidad ni provisorio: es lo que hace que la herramienta se pueda mandar por mail,
abrir en la compu de la facultad o guardar en un pendrive. Cualquier propuesta que rompa esto
—un `<script src>` externo, una librería, un bundler con dependencias— hay que conversarla antes, no
darla por supuesta.

Una herramienta no depende de ningún otro archivo: el logo de la barra (`src/comun/marca.png`) va escrito
adentro de cada página con `{{imagen:comun/marca.png}}`. Sólo la portada usa las dos imágenes de la raíz
(`uni-tools-logo.png` y `uni-tools-marca.png`), y `src/comun/portada.js` prueba si carga la segunda para
saber si la portada está al lado.

Cada página trae una **política de seguridad del contenido** (`src/comun/seguridad.html`, y la misma
copiada en `index.html`): no se puede cargar ni mandar nada afuera, y sólo corre el `<script>` de la página,
por su hash. Lo calcula `node src/construir.js`, también el de `index.html`: **hay que correrlo después de
tocar cualquier script, o la página no anda**. Un `onclick="…"` no se ejecuta (los botones
«Cerrar» llevan `data-cerrar="id"`), y lo que se interpola en un `innerHTML` pasa siempre por `esc()`,
también los números.

## Las fuentes viven en `src/` y las páginas se arman

Para no repetir código entre las herramientas (acordado con el dueño en octubre de 2026), los
HTML de la raíz **se arman** a partir de `src/` con `node src/construir.js`: Node pelado, sin npm ni
dependencias. El script pega los pedazos en un solo HTML; no transforma ni minifica nada.

| carpeta | qué tiene |
|---|---|
| `src/comun/` | lo compartido: `base.css` (que incluye `avisos.css`: avisos, ventanas y teclas), el modo oscuro (`tema.css`, `tema.html` y `tema.js`, en todas las herramientas; la portada tiene su copia), pedazos de HTML (barra, ventana Abrir) y los módulos de JS (historial, ids, copiar/pegar, teclado, zoom, gestos táctiles, doble clic, abrir/exportar, autoguardado, `mis-diagramas.js` (varios guardados con nombre), panel, `ventanas.js` (el foco y Esc de toda ventana), `portada.js` (a dónde lleva «Inicio»); y para bloques y simulador también colores, área de impresión, recuadros y cajas; el ruteo ortogonal, y para bloques y señales, los puertos y el ruteo de flechas de bloques; `tramos.*`, correr a mano los tramos de una conexión en ángulo recto (bloques, simulador y clases); `polinomios.js`, complejos, polinomios y raíces (LGR y respuesta en frecuencia); y `utiles.js`) |
| `src/bloque/`, `src/simulador/`, `src/senales/` | lo propio de cada una: `pagina.html` (la plantilla, que dice qué se incluye y en qué orden), `estilos.css`, `herramienta.js` (lo que el código común necesita saber de ella) y sus módulos |
| `src/lgr/` | el simulador del LGR: `pagina.html`, `estilos.css`; sin DOM (lo prueba `tests/unidades/lgr.test.js`): `entrada.js` (lo que se escribe), `formato.js`, `analisis.js` (los pasos de la teoría), `trazado.js` (las ramas) y `modelo.js` (ejemplos y armado); con DOM: `estado.js`, `dibujo.js`, `puntero.js`, `detalles.js`, `documento.js` (autoguardado, Abrir, Guardar, Inicio, ayuda y atajos), `barra.js` y `arranque.js`. De `src/comun/` usa `lienzo.js` (`$`, `svg`, `el`, `esc`, `toast`), `avisos.css`, `inicio.html` y el modo oscuro (`tema.*`); el resto de lo común supone un diagrama con nodos e historial |

- `src/uml/` es lo común a los diagramas UML (y lo usa `src/pantallas/`, que no es UML); `src/casos/`,
  `src/clases/`, `src/secuencia/` y `src/estados/`, lo de cada uno. Cada página define un objeto `UML` (tipos, relaciones, trazado, panel, revisión y ganchos de
  interacción) que lee el código común. `sintaxis.js`, `grafos.js`, `cruce.js` y los `reglas.js` no tocan el DOM: los
  prueba `tests/unidades/` con los ejemplos de la norma. Tampoco `casos/descripcion.js`, `clases/crc.js`,
  `clases/codigo.js`, `clases/patrones.js`, `estados/maquina.js` ni `pantallas/warnier.js`.
- `src/frecuencia/`: `calculo.js` y `ejercicios.js` no tocan el DOM (`tests/unidades/frecuencia.test.js`);
  `graficos.js`, `herramienta.js` y `arranque.js`, sí.
- Una herramienta nueva se agrega a `PAGINAS` (`src/construir.js`) y a la portada. Con eso ya la cubren
  las pruebas de humo, modo oscuro y fuentes y, si es de diagramas, las de contrato
  (`tests/specs/contrato.spec.js`), sin escribir nada.
- **Nunca se editan a mano los HTML de la raíz**: se edita `src/` y se corre `node src/construir.js`.
  Las páginas armadas se commitean junto con sus fuentes (Pages publica la raíz tal cual).
- `node src/construir.js --comprobar` falla si alguna página no coincide con sus fuentes; lo corren
  los dos workflows y `tests/specs/fuentes.spec.js`.
- GitHub Pages publica sólo lo que arma `node src/sitio.js _sitio`: los HTML de la raíz y los
  archivos locales que piden (falla si falta alguno). `static.yml` despliega
  sólo cuando «Pruebas» (`tests.yml`) terminó bien en `main`; a mano, desde Actions, se puede publicar igual.
- Todo el JS de una página termina en un único `<script>` clásico, así que los módulos comparten el
  ámbito global como antes: importa el **orden** de inclusión en `pagina.html` para las
  `const`/`let` que se usan al cargar. Y ningún nombre declarado al nivel de arriba puede repetirse
  entre dos módulos de la misma página: `construir.js` falla si pasa (una función pisaría a la otra
  sin error). Para pisar algo a propósito, el módulo que pisa lo dice con `/* @pisa nombre */`.

## Cómo se trabaja

- **Los cambios van a una rama `features/*`.** `main` es lo que se publica en GitHub Pages y sólo se
  toca cuando el dueño ya comprobó que la rama de trabajo anda bien (pull request o merge suyo).
- **Se puede commitear, pero nunca pushear.** Hacer commits está permitido (en `features/*`, con mensajes
  claros y las páginas armadas junto con sus fuentes); `git push`, en cualquiera de sus formas y a
  cualquier rama, no: lo hace el dueño. Al terminar, avisar qué commits quedaron listos para pushear.
- El código y los comentarios están **en español**, igual que la interfaz. Los nombres de variables
  y funciones también (`nodos`, `ramas`, `acomodarRamas`, `esMarco`).
- Los cambios se hacen en `src/` y después `node src/construir.js` (ver arriba).
- Los archivos usan fin de línea LF. Si un script parchea y el diff sale entero, casi seguro
  convirtió los saltos de línea: hay que respetarlos.
- **No se rompe lo que anda.** Todo cambio se verifica con la suite de pruebas (ver abajo) antes de
  darlo por terminado; un arreglo de un bug trae su prueba.

## Para probar cambios

Conviene servir las páginas por HTTP, como en el sitio: con `file://` Firefox le da a cada archivo su propio almacenamiento.

```bash
python -m http.server 8765
```

Y al recargar conviene agregar `?v=2` a la URL, porque el navegador cachea el HTML y es fácil pasar
media hora depurando una versión vieja.

Antes de dar algo por terminado, armar las páginas (`node src/construir.js`), correr las pruebas
(sección siguiente) y chequear que el JS parsea (el workflow de Actions hace lo mismo con todas
las páginas):

```bash
node -e "const s=require('fs').readFileSync('diagrama-bloque.html','utf8');new (require('vm').Script)(s.match(/<script>\r?\n([\s\S]*?)<\/script>/)[1]);console.log('OK')"
```

## Pruebas automáticas

Viven en `tests/` (Playwright, Node ≥ 18) y se corren con:

```bash
cd tests
npm install                       # una sola vez
npx playwright install chromium firefox   # una sola vez (o usar CHROMIUM_PATH=/ruta/a/chromium)
npm test
```

La suite corre en **Chromium y Firefox**. Además de los comportamientos, `tests/specs/correccion.spec.js`
verifica la exactitud de los resultados (Mason, simplificación, tablas de verdad, biestables y
ecuaciones) contra referencias independientes: si se toca un cálculo, tiene que seguir pasando.
`tests/servidor.js` levanta solo el servidor estático; no hace falta abrir nada a mano. En GitHub
corren solas con `.github/workflows/tests.yml` en cada push a `main` o `features/**` y en cada pull
request. Detalle de qué cubre cada spec y cómo agregar pruebas: `tests/README.md`.

Los cálculos puros (Mason, la lógica del simulador, las ecuaciones de los bloques, el ruteo, el LGR, la respuesta en frecuencia, la sintaxis y las reglas de UML, las máquinas de estados, el código desde las clases y el Warnier-Orr) también tienen pruebas unitarias que corren sin navegador ni dependencias: `node --test "tests/unidades/*.test.js"` (Node ≥ 20). Cargan esos archivos de `src/` en un contexto de Node, así que no pueden empezar a tocar el DOM al cargarse.

**Esto no rompe la regla de arriba:** `npm` existe únicamente dentro de `tests/`, es sólo para
desarrollo, y las herramientas siguen siendo HTML sueltos sin dependencias. La raíz del repo no
tiene `package.json` (`src/construir.js` es Node sin paquetes).

## Más detalle

Para tocar el código de cualquiera de las herramientas está la skill **uni-tools**
(`.claude/skills/uni-tools/SKILL.md`): tiene la arquitectura compartida, dónde se engancha cada tipo
de cambio y las trampas conocidas.
