# Backlog Ordenado de Especificaciones e Historias de Usuario — `uni-tools`

Este directorio contiene el backlog completo derivado de [`INFORME_ANALISIS.md`](../INFORME_ANALISIS.md) más los requerimientos adicionales de UX y dominio solicitados, desglosado en **75 especificaciones técnicas e historias de usuario autocontenidas** (las `34` a `39` salen de la auditoría del 2026-11-03, hecha al integrar el simulador del LGR del proyecto original, las `40` a `46` de la revisión de estructura y estilo del mismo día, las `47` a `52` de la auditoría de seguridad y de la suite de pruebas, y las `53` en adelante del pedido del dueño sobre rendimiento, flechas, vista previa de conexión y modo oscuro) para poder trabajarlas una por una de forma ordenada, incremental y verificable.

## Criterio de Priorización y Ordenamiento

El orden (`01` a `33`; las `34` a `46` se agregaron después y tienen su propio orden sugerido más abajo) combina tres factores:
1. **Riesgo e Impacto (Primero lo crítico):** Primero se resuelven los bugs que provocan pérdida silenciosa de datos (`01`), caídas por `TypeError` (`02`), corrupción de estado al cargar (`03`, `04`), resultados incorrectos en tablas de verdad (`05`), bloqueo de edición con el reloj (`06`) o congelamiento del navegador (`07`).
2. **Relación Impacto / Esfuerzo (Quick Wins temprano):** A continuación (`08` a `16`) se ubican las correcciones rápidas de unas pocas líneas en CSS, HTML y manejadores de eventos que tienen bajo riesgo de regresión y alto valor percibido.
3. **Dependencias lógicas:** Las mejoras de dominio (`17` a `19`) y de arquitectura/rendimiento (`20` a `22`) van antes del saneamiento final de la suite de pruebas (`23` a `25`) y del cierre de documentación e higiene (`26`, `27`).

> **Nota sobre los tests:** Cada spec individual (`01` a `22`) incluye su propia sección **"Plan de Pruebas"** con los tests unitarios o E2E que deben agregarse o actualizarse al resolver ese ítem. Además, las specs `23`, `24` y `25` abordan específicamente la corrección de falsos positivos, la eliminación de tests redundantes y la cobertura de funciones que hoy no tienen tests.

---

## Tabla Maestra del Backlog

### Bloque 1 — Bugs Críticos y de Alta Severidad (Integridad de Datos, Caídas y Bloqueos)

| # | Estado | Archivo | Ref. Informe | Tipo | Esfuerzo | Resumen |
| :-: | :-: | :--- | :---: | :---: | :---: | :--- |
| **01** | ✅ Hecho | [`01-rechazo-documentos-cruzados-y-preservacion.md`](./01-rechazo-documentos-cruzados-y-preservacion.md) | `BUG-01` + Test `5.2.1` | Bug Crítico + Test | Bajo (15 min) | Evitar que abrir un JSON/SVG de `simulador` en `bloques` (o viceversa) borre el diagrama actual y pise el autoguardado. |
| **02** | ✅ Hecho | [`02-validacion-puertos-y-extremos-en-flechas-bloques.md`](./02-validacion-puertos-y-extremos-en-flechas-bloques.md) | `BUG-02` | Bug Crítico | Bajo (15 min) | Validar `from.port` y `to.port` en `depurarFlechas()` y prohibir flechas hacia `"marco"` para evitar `TypeError` en `routeAll()`. |
| **03** | ✅ Hecho | [`03-validacion-tipos-y-unicidad-en-nodos-senales.md`](./03-validacion-tipos-y-unicidad-en-nodos-senales.md) | `BUG-10` | Bug Alto | Bajo (15 min) | Validar `n.tipo` en `depurarNodos()` de señales (evitando el falso cartel `"SALIDA"`) y asegurar unicidad de entrada/salida. |
| **04** | ✅ Hecho | [`04-sanitizacion-hoja-recuadros-y-biestables-al-cargar.md`](./04-sanitizacion-hoja-recuadros-y-biestables-al-cargar.md) | `BUG-20` | Bug Medio/Alto | Bajo (25 min) | Endurecer `hojaValida()`, aplicar `completarMarco()` al cargar y sanitizar `pins`, `salida`, `salidaNeg` y `rot` en flip-flops. |
| **05** | ✅ Hecho | [`05-aislamiento-estado-secuencial-en-tabla-de-verdad.md`](./05-aislamiento-estado-secuencial-en-tabla-de-verdad.md) | `BUG-05` | Bug Alto | Bajo (20 min) | Reiniciar el estado secuencial (`q`, `clkPrev`, `clkArranque`) en cada fila de `truthTable()` para no contaminar filas siguientes. |
| **06** | ✅ Hecho | [`06-proteger-foco-inspector-con-reloj-automatico.md`](./06-proteger-foco-inspector-con-reloj-automatico.md) | `BUG-04` | Bug Alto | Medio (30 min) | Impedir que el pulso cada 400 ms del reloj automático destruya el DOM y el foco del panel derecho (`#insp`). |
| **07** | ✅ Hecho | [`07-cache-y-cotas-de-seguridad-en-mason.md`](./07-cache-y-cotas-de-seguridad-en-mason.md) | `BUG-03` | Bug Alto / Perf | Medio (40 min) | Cachear `analizar()` de Mason durante arrastres geométricos e imponer topes ante explosión combinatoria en grafos densos. *Revisada el 2026-11-03: topes más altos y sin transferencia si hay corte.* |

---

### Bloque 2 — Quick Wins Visuales, HTML y de Interacción (Alta Facilidad / Bajo Riesgo)

| # | Estado | Archivo | Ref. Informe | Tipo | Esfuerzo | Resumen |
| :-: | :-: | :--- | :---: | :---: | :---: | :--- |
| **08** | ✅ Hecho | [`08-correcciones-rapidas-html-css-y-color-bifurcacion.md`](./08-correcciones-rapidas-html-css-y-color-bifurcacion.md) | `BUG-14`, `BUG-15`, `BUG-16` | Bug Bajo (×3) | Muy bajo (15 min) | Centrar la cruz `×` del sumador en CSS, borrar el `</head>` duplicado en `bloque/pagina.html` y copiar `color` en `splitEdge()`. |
| **09** | ✅ Hecho | [`09-autoguardado-en-deshacer-y-rehacer.md`](./09-autoguardado-en-deshacer-y-rehacer.md) | `BUG-19` | Bug Bajo | Muy bajo (10 min) | Llamar a `autoguardar()` al final de `undo()` y `redo()` para no depender sólo del evento `pagehide`. |
| **10** | ✅ Hecho | [`10-seleccion-por-banda-acumulativa-en-senales.md`](./10-seleccion-por-banda-acumulativa-en-senales.md) | `BUG-09` | Bug Medio | Muy bajo (15 min) | Respetar `Shift` y el modo selección múltiple (`X`) al seleccionar por banda en `diagrama-señales`. |
| **11** | ✅ Hecho | [`11-cierre-limpio-de-rama-nueva-curve-new-en-senales.md`](./11-cierre-limpio-de-rama-nueva-curve-new-en-senales.md) | `BUG-08` | Bug Medio | Bajo (25 min) | Confirmar con `commit()` y limpiar `drag` si el usuario pulsa `Esc` o cambia de herramienta durante `curve-new`. |
| **12** | ✅ Hecho | [`12-cancelacion-de-herramienta-pendiente-en-simulador.md`](./12-cancelacion-de-herramienta-pendiente-en-simulador.md) | `BUG-22` | Bug Bajo | Bajo (15 min) | Limpiar o priorizar `pendiente` en `simulador-logico` para que no se coloque una compuerta vieja al deseleccionar. |
| **13** | ✅ Hecho | [`13-antirebote-en-reloj-de-pulso-simulador.md`](./13-antirebote-en-reloj-de-pulso-simulador.md) | `BUG-17` | Bug Bajo | Bajo (20 min) | Evitar condiciones de carrera y pasos duplicados en `undoStack` al hacer clics rápidos sobre un reloj en modo pulso. |
| **14** | ✅ Hecho | [`14-sincronizacion-editor-doble-clic-al-desplazar-hoja.md`](./14-sincronizacion-editor-doble-clic-al-desplazar-hoja.md) | `BUG-18` | Bug Bajo | Bajo (15 min) | Reposicionar o confirmar el `.editor-hoja` de doble clic cuando se mueve el lienzo con la rueda del mouse. |
| **15** | ✅ Hecho | [`15-validacion-distribuir-y-grilla-en-alinear.md`](./15-validacion-distribuir-y-grilla-en-alinear.md) | `BUG-21` + Test `5.4.A.2` | Bug Bajo + Test | Bajo (25 min) | Exigir ≥ 3 elementos al distribuir (`dh`/`dv`), ajustar todas las alineaciones con `snapV()` y agregar tests de `alinear()`. |
| **16** | ✅ Hecho | [`16-inclusion-de-flechas-y-cables-en-recorte-bboxall.md`](./16-inclusion-de-flechas-y-cables-en-recorte-bboxall.md) | `BUG-12` | Bug Medio | Bajo (20 min) | Incluir los puntos `pts` de flechas y cables en `bboxAll()` para que los lazos externos no se corten al exportar a SVG/PNG. |
| **28** | ✅ Hecho | [`28-simplificacion-panel-sin-duplicar-ni-botones-flecha.md`](./28-simplificacion-panel-sin-duplicar-ni-botones-flecha.md) | Pedido Usuario (1 y 2) | Mejora UI / Panel | Bajo (20 min) | Quitar el botón `#n-dup` (`Duplicar`) en las 3 herramientas y quitar `#e-split`, `#e-alt` y `#e-reset` del panel de flechas (conservando `#e-flip`). |
| **29** | ✅ Hecho | [`29-estabilidad-puertos-sin-titileo-al-pasar-cursor.md`](./29-estabilidad-puertos-sin-titileo-al-pasar-cursor.md) | Pedido Usuario (3) | Bug UX / Interacción | Bajo (25 min) | Eliminar el titileo de los círculos `.port` al pasar el cursor por el perímetro de un elemento en `diagrama-bloque`. |
| **30** | ✅ Hecho | [`30-trayectoria-ortogonal-en-vista-previa-de-conexion.md`](./30-trayectoria-ortogonal-en-vista-previa-de-conexion.md) | Pedido Usuario (4) | Mejora UX / Lienzo | Bajo (25 min) | Hacer que la vista previa `.ghostline` al tirar una conexión salga en la dirección del puerto y se doble siguiendo al mouse. |
| **31** | ✅ Hecho | [`31-sumador-sin-contenido-texto-vacio-y-maximo-tres-signos.md`](./31-sumador-sin-contenido-texto-vacio-y-maximo-tres-signos.md) | Pedido Usuario (5, 6 y 7) | Dominio / UX | Bajo (25 min) | Quitar `Contenido` de los sumadores, cambiar `"—vacío—"` por `"vacío"` y exigir que tengan hasta 3 signos (1 lado siempre vacío). |
| **32** | ✅ Hecho | [`32-prohibir-flechas-sueltas-sin-conectar.md`](./32-prohibir-flechas-sueltas-sin-conectar.md) | Pedido Usuario (8) | Dominio / UX | Bajo (15 min) | Impedir que al soltar una flecha en el vacío quede una conexión/bifurcación suelta y avisar con `toast` el motivo. |
| **33** | ✅ Hecho | [`33-seleccion-de-conexiones-con-recuadro-banda.md`](./33-seleccion-de-conexiones-con-recuadro-banda.md) | Pedido Usuario (9) | UX / Interacción | Bajo (20 min) | Hacer que el recuadro de selección por banda seleccione también las flechas, cables y ramas que toque o cruce. |

---

### Bloque 3 — Mejoras de Dominio y Paridad entre Herramientas (Complejidad Media)

| # | Estado | Archivo | Ref. Informe | Tipo | Esfuerzo | Resumen |
| :-: | :-: | :--- | :---: | :---: | :---: | :--- |
| **17** | ✅ Hecho | [`17-reglas-completas-de-conexion-en-diagrama-de-bloques.md`](./17-reglas-completas-de-conexion-en-diagrama-de-bloques.md) | `BUG-07` | Bug Medio / Dominio | Medio (45 min) | Completar reglas de conexión en bloques (validar `#e-flip`, entradas en `node`/`io`, salidas únicas, signos de sumador y lazos). |
| **18** | ✅ Hecho | [`18-paridad-de-recuadros-marco-en-simulador-logico.md`](./18-paridad-de-recuadros-marco-en-simulador-logico.md) | `BUG-11` | Bug Medio / UI | Medio (45 min) | Habilitar el área de agarre, los tiradores de tamaño y el dibujo por arrastre para recuadros (`marco`) en el simulador. |
| **19** | ✅ Hecho | [`19-mejoras-topologicas-en-equivalente-en-bloques.md`](./19-mejoras-topologicas-en-equivalente-en-bloques.md) | `BUG-13` | Bug Medio | Medio (35 min) | Insertar bifurcación antes del rótulo de salida cuando salen lazos de una salida sumada y limpiar bifurcaciones 1→1 superfluas. |

---

### Bloque 4 — Saneamiento Arquitectónico y Rendimiento

| # | Estado | Archivo | Ref. Informe | Tipo | Esfuerzo | Resumen |
| :-: | :-: | :--- | :---: | :---: | :---: | :--- |
| **20** | ✅ Hecho | [`20-saneamiento-ciclo-commit-render-y-datos-derivados.md`](./20-saneamiento-ciclo-commit-render-y-datos-derivados.md) | `BUG-06` + Sec. `2.2.B` | Arquitectura | Medio (45 min) | Actualizar geometrías antes de `snapshot()` en `commit()` y no serializar `e.pts` automáticos en `docDatos()`. |
| **21** | ✅ Hecho | [`21-optimizacion-hover-sin-redibujado-completo-y-caches-acotadas.md`](./21-optimizacion-hover-sin-redibujado-completo-y-caches-acotadas.md) | Sec. `4.1`, `4.2`, `4.3` | Rendimiento | Medio (45 min) | Evitar redibujar todo el SVG y `#insp` en `pointermove` sin arrastre, acotar `_mcache`/`_bcache` y quitar `unescape()`. |
| **22** | ✅ Hecho | [`22-deduplicacion-vista-y-geometria-entre-herramientas.md`](./22-deduplicacion-vista-y-geometria-entre-herramientas.md) | Sec. `4.4` | Mantenibilidad | Medio (40 min) | Unificar `fit()` e `instalarRueda()` de `senales` con `src/comun/vista.js` y centralizar helpers repetidos. |

---

### Bloque 5 — Saneamiento, Optimización y Ampliación de la Suite de Pruebas (`tests/`)

| # | Estado | Archivo | Ref. Informe | Tipo | Esfuerzo | Resumen |
| :-: | :-: | :--- | :---: | :---: | :---: | :--- |
| **23** | ✅ Hecho | [`23-correccion-tests-xss-datos-invalidos-y-esperas-fijas.md`](./23-correccion-tests-xss-datos-invalidos-y-esperas-fijas.md) | Sec. `5.2.2` a `5.2.5` | Tests (Calidad) | Bajo (30 min) | Seleccionar conexiones en el test XSS, corregir `pin: "o"` → `"o0"` en `logica.test.js` y usar `page.clock` en esperas fijas. |
| **24** | ✅ Hecho | [`24-eliminacion-de-tests-redundantes-y-migracion-a-unitarios.md`](./24-eliminacion-de-tests-redundantes-y-migracion-a-unitarios.md) | Sec. `5.3` | Tests (Velocidad) | Medio (35 min) | Consolidar `simplify()` y `limpiarNombre()` en `tests/unidades/` y eliminar tests duplicados de pan/rueda y área de impresión. |
| **25** | ✅ Hecho | [`25-nuevos-tests-faltantes-de-interaccion-y-oscilacion.md`](./25-nuevos-tests-faltantes-de-interaccion-y-oscilacion.md) | Sec. `5.4` | Tests (Cobertura) | Medio (40 min) | Agregar tests de detección de oscilación (`OSC === true`), rotación/pines de compuertas y botones `#e-reroute`/`#e-auto`. |

---

### Bloque 6 — Documentación e Higiene del Repositorio

| # | Estado | Archivo | Ref. Informe | Tipo | Esfuerzo | Resumen |
| :-: | :-: | :--- | :---: | :---: | :---: | :--- |
| **26** | ✅ Hecho | [`26-actualizacion-documentacion-tests-atajos-y-workflows.md`](./26-actualizacion-documentacion-tests-atajos-y-workflows.md) | Sec. `6.1` | Documentación | Bajo (30 min) | Restaurar `CLAUDE.md`, actualizar `tests/README.md`, completar atajos en modales de ayuda (`?`) y ajustar `tests.yml`. |
| **27** | ✅ Hecho | [`27-limpieza-de-archivos-huerfanos-y-peso-del-repositorio.md`](./27-limpieza-de-archivos-huerfanos-y-peso-del-repositorio.md) | Sec. `6.2` | Higiene Git | Muy bajo (10 min) | Eliminar `uni-tools-logo.jpg` (2.03 MB sin uso) de Git y limpiar `/node_modules` y `/test-results` huérfanos en la raíz. |

---

### Bloque 7 — Auditoría del 2026-11-03 (LGR integrado, publicación e higiene)

| # | Estado | Archivo | Origen | Tipo | Esfuerzo | Resumen |
| :-: | :-: | :--- | :---: | :---: | :---: | :--- |
| **34** | ✅ Hecho | [`34-lgr-cancelaciones-polo-cero.md`](./34-lgr-cancelaciones-polo-cero.md) | Auditoría LGR | Bug Medio / Dominio | Medio (45 min) | Con un polo y un cero cancelados, no dibujar ángulos ni ramas sobre el par y explicar el modo cancelado en la conclusión. |
| **35** | ✅ Hecho | [`35-lgr-paridad-con-las-otras-herramientas.md`](./35-lgr-paridad-con-las-otras-herramientas.md) | Auditoría LGR | Paridad / UX | Alto (2 h, en 3 pasos) | Inicio y ayuda `?` comunes, autoguardado con la clave común y aviso en la portada, guardar/abrir JSON, SVG con datos y leyenda, PNG 3×. |
| **36** | ✅ Hecho | [`36-lgr-entrada-ambigua-coma-y-k.md`](./36-lgr-entrada-ambigua-coma-y-k.md) | Auditoría LGR | UX / Entrada | Bajo (20 min) | Avisar cuando `1,2` en una lista se lee como decimal y no aceptar `K` dentro de un polinomio. |
| **37** | ✅ Hecho | [`37-publicacion-en-pages-solo-con-pruebas-verdes.md`](./37-publicacion-en-pages-solo-con-pruebas-verdes.md) | Auditoría CI | CI / Publicación | Bajo (25 min) | Que Pages publique sólo páginas e imágenes, y sólo si las páginas coinciden con `src/` (o con las pruebas en verde). |
| **38** | ✅ Hecho | [`38-ventana-de-mason-con-delta-compacto.md`](./38-ventana-de-mason-con-delta-compacto.md) | Revisión SPEC-07 | Rendimiento / UX | Medio (40 min) | Mostrar Δ resumido cuando tiene muchos términos, para poder subir el tope de combinaciones disjuntas. |
| **39** | ✅ Hecho | [`39-higiene-del-backlog-y-del-informe.md`](./39-higiene-del-backlog-y-del-informe.md) | Auditoría | Documentación | Muy bajo (15 min) | Quitar el PDF del índice, fechar el informe, citar funciones en vez de líneas y actualizar las prioridades «n / 27». |

---

### Bloque 8 — Revisión de Estructura y Estilo del 2026-11-03

| # | Estado | Archivo | Origen | Tipo | Esfuerzo | Resumen |
| :-: | :-: | :--- | :---: | :---: | :---: | :--- |
| **40** | ✅ Hecho | [`40-detectar-colisiones-de-nombres-globales.md`](./40-detectar-colisiones-de-nombres-globales.md) | Informe `2.2.A` | Arquitectura / CI | Bajo (30 min) | Que el armado falle si dos módulos de una página declaran el mismo nombre global (hoy una función pisaría a otra en silencio). |
| **41** | ✅ Hecho | [`41-redibujo-por-capas.md`](./41-redibujo-por-capas.md) | Informe `4.1` | Rendimiento | Alto (2 h) | Partir `render()` por capas para que arrastrar, seleccionar o tipear no rearme todo el SVG y el panel. Depende de `20` y `21`. |
| **42** | ✅ Hecho (ruteo) | [`42-equivalente-en-bloques-con-el-ruteo-de-bloques.md`](./42-equivalente-en-bloques-con-el-ruteo-de-bloques.md) | Informe `4.4` | Mantenibilidad | Medio / Alto (1 h) | Que la vista previa del equivalente en bloques use el ruteo y el dibujo de `diagrama-bloque` en vez de copias propias. |
| **43** | ✅ Hecho | [`43-vocabulario-del-modelo-con-accesos-comunes.md`](./43-vocabulario-del-modelo-con-accesos-comunes.md) | Informe `2.2.C` | Mantenibilidad | Bajo / Medio (40 min) | Accesos comunes (`nodosDe`, `conexionesDe`, `etiquetaDe`…) para no repetir condicionales por herramienta, sin tocar el formato de los archivos. |
| **44** | ✅ Hecho | [`44-lgr-organizacion-y-estilo-del-codigo.md`](./44-lgr-organizacion-y-estilo-del-codigo.md) | Revisión LGR | Mantenibilidad | Medio (1 h) | Partir `interfaz.js` y `calculo.js` en módulos, nombres claros en vez de `V`, `Rg`, `t`, y estilo como el resto. |
| **45** | ✅ Hecho | [`45-lgr-trazado-sin-trabar-la-pagina.md`](./45-lgr-trazado-sin-trabar-la-pagina.md) | Auditoría LGR | Rendimiento / UX | Medio (45 min) | Trazado incremental y cancelable: hoy un grado 20 traba la página 1,5 s con cada tecla. |
| **46** | ✅ Hecho | [`46-lgr-tolerancias-de-ruptura-y-cruce.md`](./46-lgr-tolerancias-de-ruptura-y-cruce.md) | Auditoría LGR | Exactitud numérica | Medio (40 min) | Escalar el problema antes de analizarlo para que las tolerancias fijas de ruptura, cruce y raíces nulas no fallen con escalas extremas. |

**Estado:** todo lo de los bloques 1 a 8 está hecho.

### Bloque 9 — Auditoría de seguridad, robustez y de la suite de pruebas (2026-11-03, segunda parte)

| # | Estado | Archivo | Origen | Tipo | Esfuerzo | Resumen |
| :-: | :-: | :--- | :---: | :---: | :---: | :--- |
| **47** | ✅ Hecho | [`47-etiquetas-absurdas-no-rompen-la-herramienta.md`](./47-etiquetas-absurdas-no-rompen-la-herramienta.md) | Auditoría de seguridad | Bug / Robustez | Bajo (30 min) | Una etiqueta con miles de paréntesis o de un megabyte (de un archivo armado a propósito) desbordaba la pila en cada dibujo y, por el autoguardado, la herramienta quedaba en blanco también al recargar. |
| **48** | ✅ Hecho | [`48-defensa-en-profundidad-contra-html-inyectado.md`](./48-defensa-en-profundidad-contra-html-inyectado.md) | Auditoría de seguridad | Seguridad | Medio (45 min) | La auditoría no encontró agujeros, pero la seguridad dependía de que cada número llegara saneado. Ahora todo lo interpolado pasa por esc(), no hay onclick en el HTML y cada página tiene una CSP que no deja cargar ni mandar nada afuera. |
| **49** | ✅ Hecho | [`49-endurecer-los-workflows-de-github-actions.md`](./49-endurecer-los-workflows-de-github-actions.md) | Auditoría de seguridad | Seguridad / CI | Bajo (20 min) | persist-credentials: false en los checkout, tope de tiempo en el despliegue y las acciones fijadas por SHA; una prueba lo vigila. |
| **50** | ✅ Hecho | [`50-sitio-js-no-borra-lo-que-no-debe.md`](./50-sitio-js-no-borra-lo-que-no-debe.md) | Auditoría de seguridad | Bug / Seguridad | Muy bajo (15 min) | src/sitio.js borra la carpeta destino antes de copiar y sólo se negaba con la raíz del repo: «node src/sitio.js ..» o «/» borraba todo. Ahora rechaza cualquier carpeta que contenga el repo, y el caso del archivo faltante tiene su prueba. |
| **51** | ✅ Hecho | [`51-lgr-entrar-y-salir-no-deja-autoguardado.md`](./51-lgr-entrar-y-salir-no-deja-autoguardado.md) | Auditoría de seguridad | Bug | Muy bajo (10 min) | Al salir de la página, el LGR guardaba aunque no se hubiera tocado nada, y la portada mostraba «Tenés un ejercicio guardado» a quien sólo entró a mirar. Lo encontró una prueba nueva de la auditoría de pruebas. |
| **52** | ✅ Hecho | [`52-auditoria-de-la-suite-de-pruebas.md`](./52-auditoria-de-la-suite-de-pruebas.md) | Auditoría de seguridad | Pruebas | Medio (1 h) | Pruebas significativas (10 mutaciones del código, todas detectadas), dos redundancias quitadas y las que faltaban agregadas (ruteo de bloques, atajos del LGR, recorte de tablas de Mason, sitio.js). Encontró el bug de SPEC-51. |

### Bloque 10 — Rendimiento, flechas, vista previa de conexión y modo oscuro (pedido del dueño, 2026-11-03)

| # | Estado | Archivo | Origen | Tipo | Esfuerzo | Resumen |
| :-: | :-: | :--- | :---: | :---: | :---: | :--- |
| **53** | ✅ Hecho | [`53-rendimiento-con-muchos-bloques.md`](./53-rendimiento-con-muchos-bloques.md) | Pedido del dueño | Rendimiento | Medio (1 h) | Con 160 bloques cada paso de arrastre tardaba 80 ms y seleccionar algo, 101 ms (el ruteo de todas las flechas). Ahora 5 ms y 4 ms, con las rutas finales idénticas a las de antes. |
| **54** | ✅ Hecho | [`54-flechas-que-esquivan-cuando-el-menu-fijo-choca.md`](./54-flechas-que-esquivan-cuando-el-menu-fijo-choca.md) | Pedido del dueño | Bug / Ruteo | Medio (1,5 h) | Las flechas se elegían de un menú fijo de rutas; si todas atravesaban algún bloque, quedaba la menos mala y la flecha pasaba por encima. Ahora, en ese caso, un A* sobre los bordes de los obstáculos busca un rodeo: en 25 diagramas en grilla, 0 flechas atraviesan un bloque (antes, el 2,9 %). |
| **55** | ✅ Hecho | [`55-vista-previa-de-conexion-que-sigue-al-cursor.md`](./55-vista-previa-de-conexion-que-sigue-al-cursor.md) | Pedido del dueño | Mejora de UX | Medio (1 h) | La línea de trazos al tirar una conexión volvía por encima del elemento de origen con el cursor detrás del puerto, y no mostraba por dónde iba a ir la flecha. Ahora rodea el origen, sobre un destino muestra la ruta real (bloques y simulador) y en señales se engancha al borde de los nodos. |
| **56** | ✅ Hecho | [`56-modo-oscuro.md`](./56-modo-oscuro.md) | Pedido del dueño | Funcionalidad / UX | Alto (2 h) | Modo oscuro en las cinco páginas con un botón que pasa de la luna al sol; se recuerda para todas. La interfaz cambia por tokens (el claro quedó idéntico píxel por píxel salvo el ícono nuevo) y el dibujo se ve invertido sólo en pantalla: lo exportado no cambia. Una prueba mide el contraste de todo texto visible. |

### Bloque 11 — UML, sincronización con el original y auditoría (pedido del dueño, 2026-12-22)

Cada spec de este bloque detalla la **norma** que sigue y cómo la cumple: es un pedido expreso del dueño para toda funcionalidad nueva.

| # | Estado | Archivo | Origen | Tipo | Esfuerzo | Resumen |
| :-: | :-: | :--- | :---: | :---: | :---: | :--- |
| **57** | ✅ Hecho | [`57-seccion-uml-y-base-comun.md`](./57-seccion-uml-y-base-comun.md) | Pedido del dueño | Funcionalidad | Alto | Apartado «UML» en la portada y la base común de los tres diagramas, según UML 2.5.1 de la OMG. |
| **58** | ✅ Hecho | [`58-uml-diagrama-de-casos-de-uso.md`](./58-uml-diagrama-de-casos-de-uso.md) | Pedido del dueño | Funcionalidad | Alto | Actores, casos, sistema, include, extend con su nota y generalización (cláusula 18). |
| **59** | ✅ Hecho | [`59-uml-diagrama-de-clases.md`](./59-uml-diagrama-de-clases.md) | Pedido del dueño | Funcionalidad | Alto | Clasificadores, sintaxis de atributos y operaciones, y todas las relaciones (cláusulas 7, 9, 10 y 11). |
| **60** | ✅ Hecho | [`60-uml-diagrama-de-secuencia.md`](./60-uml-diagrama-de-secuencia.md) | Pedido del dueño | Funcionalidad | Alto | Líneas de vida, mensajes, ejecuciones que se arman solas y fragmentos combinados (cláusula 17). |
| **61** | ✅ Hecho | [`61-sincronizar-con-el-proyecto-original.md`](./61-sincronizar-con-el-proyecto-original.md) | Pedido del dueño | Funcionalidad | Alto | Lo nuevo de `juli-sz/uni-tools`: respuesta en frecuencia, cables que se corren a mano, trazo y grosor, atajos del pie. |
| **62** | ✅ Hecho | [`62-auditoria-de-errores-graficos-y-rendimiento.md`](./62-auditoria-de-errores-graficos-y-rendimiento.md) | Pedido del dueño | Bugs / Rendimiento | Alto | Simulador de 44 a 8 ms por paso, flechas que ya no saltan al arrastrar, SVG que se ven en cualquier programa y pruebas de contrato para lo que se agregue. |

### Bloque 12 — Lo que pide Diseño de Sistemas (pedido del dueño, 2026-12-25)

Sale de la [auditoría de diciembre](../auditoria/00-INDICE.md), en el orden que propone.

| # | Estado | Archivo | Origen | Tipo | Esfuerzo | Resumen |
| :-: | :-: | :--- | :---: | :---: | :---: | :--- |
| **63** | ✅ Hecho | [`63-errores-de-la-auditoria-de-diciembre.md`](./63-errores-de-la-auditoria-de-diciembre.md) | Auditoría, doc. 02 | Bugs | Medio | Dos pestañas ya no se pisan, un `alt` bien hecho no tiene observaciones, el SVG se ve entero en LibreOffice y otros nueve arreglos. |
| **64** | ✅ Hecho | [`64-uml-imagen-imprimir-y-revision.md`](./64-uml-imagen-imprimir-y-revision.md) | Auditoría, F-1, F-2 y F-16 | UML | Medio | Copiar como imagen, imprimir sólo el dibujo, siete reglas nuevas, la × al pie, las puertas y las composiciones en árbol. |
| **65** | ✅ Hecho | [`65-uml-comparar-secuencia-y-clases.md`](./65-uml-comparar-secuencia-y-clases.md) | Auditoría, F-12 | UML | Medio | Que cada mensaje de la secuencia sea una operación de la clase que lo recibe, con un botón para agregar la que falta. |
| **66** | ✅ Hecho | [`66-uml-descripcion-y-tarjetas-crc.md`](./66-uml-descripcion-y-tarjetas-crc.md) | Auditoría, F-13 | UML | Medio | La descripción del caso de uso, con los números que se corrigen solos, y las tarjetas CRC con los colaboradores que salen de la secuencia. |
| **67** | ✅ Hecho | [`67-uml-de-las-clases-al-codigo.md`](./67-uml-de-las-clases-al-codigo.md) | Auditoría, F-10 | UML | Medio | Pseudocódigo o Java desde las clases, con el porqué de cada atributo que sale de una relación. |
| **68** | ✅ Hecho | [`68-uml-patrones-de-diseno.md`](./68-uml-patrones-de-diseno.md) | Auditoría, F-3 | UML | Bajo | Los once patrones del programa: cuándo sirven, qué cuestan y su estructura para insertar. |
| **69** | ✅ Hecho | [`69-uml-maquina-de-estados.md`](./69-uml-maquina-de-estados.md) | Auditoría, F-7 | UML | Alto | Máquinas de estados: se dibujan, se revisan, se hacen andar paso a paso y dan su tabla de estados y eventos. |
| **70** | ✅ Hecho | [`70-informes-y-pantallas.md`](./70-informes-y-pantallas.md) | Auditoría, F-17 | Página nueva | Alto | El layout de un informe con su diagrama de Warnier-Orr, que se comparan solos, y pantallas con sus decisiones numeradas. |
| **71** | ✅ Hecho | [`71-mis-diagramas.md`](./71-mis-diagramas.md) | Auditoría, F-11 | Todas las de dibujo | Medio | «Mis diagramas»: varios guardados con nombre en el navegador, que se actualizan solos y se descargan juntos. |
| **72** | ✅ Hecho | [`72-teclado-contraste-y-nombres.md`](./72-teclado-contraste-y-nombres.md) | Auditoría, U-1, U-2 y U-4 a U-7 | Todas | Chico | Ctrl+S y Ctrl+O, la barra con el teclado, grises con contraste suficiente y nombres para el lector de pantalla. |
| **73** | ✅ Hecho | [`73-repaso-contra-la-catedra-y-la-norma.md`](./73-repaso-contra-la-catedra-y-la-norma.md) | Pedido del dueño | UML, informes y pantallas | Chico | La descripción en el orden de la cátedra, `{xor}`, papel y dimensiones en el informe, y sugerencias de diseño que no son de la norma. |
| **74** | ✅ Hecho | [`74-fallas-chicas-que-quedaban.md`](./74-fallas-chicas-que-quedaban.md) | Auditoría, T-7, T-8, U-3, U-9 y U-10 | Todas | Medio | Los textos largos no se cortan al exportar, la tabla avisa si el circuito tiene memoria, Esc cierra toda ventana, la herramienta suelta se ve entera y la portada borra lo guardado. |
| **75** | ✅ Hecho | [`75-el-dedo-la-politica-de-seguridad-y-la-publicacion.md`](./75-el-dedo-la-politica-de-seguridad-y-la-publicacion.md) | Auditoría, T-15, U-7 y U-8 | Todas | Medio | En UML se eligen varios con el dedo, los controles miden 24 px al tocar, sólo corre el script de la página y el sitio se publica si pasan las pruebas. |

---

## Decisiones (lo que el informe señaló y no se va a hacer)

- **Renombrar las claves del modelo** (`nodes`/`nodos`, `edges`/`wires`/`ramas`, `label`/`nombre`; informe, sección `2.2.C`): no se hace. Cambiaría el formato de los archivos guardados y del autoguardado, y obligaría a migrar todos los JSON y SVG que ya tienen los estudiantes. Lo que sí se hace es esconder la diferencia detrás de accesos comunes (`SPEC-43`).
- **Sacar el ámbito global compartido** (informe, sección `2.2.A`): no se hace. Es consecuencia de la regla de un único `<script>` clásico sin bundler; el orden de inclusión está documentado en `CLAUDE.md`. Lo que sí se hace es detectar las colisiones de nombres al armar (`SPEC-40`).

---

## Flujo de Trabajo Recomendado para Cada Spec

1. Leer la spec correspondiente (`backlog/XX-....md`).
2. Realizar los cambios indicados en `src/` (y/o `tests/`).
3. Regenerar las páginas autocontenidas de la raíz cuando se toque `src/`:
   ```bash
   node src/construir.js
   ```
4. Ejecutar las pruebas unitarias y las especificaciones de Playwright afectadas en **ambos navegadores (Chromium y Firefox)**:
   ```bash
   npm --prefix tests run test:unidades
   cd tests && npx playwright test
   ```
5. Marcar los criterios de aceptación de la spec y realizar el commit atómico.
