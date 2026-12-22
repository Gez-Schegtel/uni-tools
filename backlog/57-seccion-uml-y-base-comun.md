# Spec 57 — Sección UML en la Portada y Base Común de los Diagramas UML

- **ID:** `SPEC-57`
- **Estado:** ✅ Completada
- **Origen:** Pedido del dueño, 2026-12-22 («¿no estaría bueno que haya un apartado que diga UML y allí se puedan hacer los diagramas que nombré?» y «seguir las últimas especificaciones de UML o la normativa vigente es algo importante para cada spec»)
- **Prioridad:** Alta
- **Esfuerzo estimado:** Alto
- **Depende de ella:** `SPEC-58` (casos de uso), `SPEC-59` (clases), `SPEC-60` (secuencia)
- **Archivos afectados:** `index.html`, `src/uml/`, `src/comun/tramos.*`, `src/construir.js`, pruebas y documentación

---

## 1. Historia de Usuario

> **Como** estudiante de una materia de análisis y diseño,
> **quiero** un apartado UML con los diagramas que me piden en la cursada,
> **para** dibujarlos, corregirlos y exportarlos con la notación de la norma y no con la «más o menos parecida» de un editor genérico.

---

## 2. Normativa

### 2.1 Qué norma rige

| Norma | Estado al 2026-12-22 | Uso en estas specs |
|---|---|---|
| **OMG UML 2.5.1**, documento `formal/2017-12-05`, diciembre de 2017 | Es la última versión formal de UML. La revisión 2.6 tiene grupo de trabajo y problemas abiertos, pero no se publicó. | **La que se sigue.** Los números de cláusula de estas specs son los suyos. |
| **ISO/IEC 19505-1 y -2:2012** | Edición vigente (ISO la confirmó en 2025). Es de 2012, anterior a UML 2.5, y ordena las cláusulas de otra manera. | Referencia. Donde difiera de la 2.5.1 manda la 2.5.1, por ser la más nueva. |

El sitio de la OMG bloquea la descarga automática del PDF. El texto se leyó de una copia del mismo documento (portada, fecha y número `formal/2017-12-05` coinciden); la referencia oficial es <https://www.omg.org/spec/UML/2.5.1>.

### 2.2 Qué parte de la norma es común a los tres diagramas

| Cláusula | Qué dice | Cómo se cumple |
|---|---|---|
| 7.2.4 | Un comentario (nota) es un rectángulo con la esquina **superior derecha** doblada; se une a lo que comenta con una línea **rayada**, sin punta. | Elemento «Nota» y relación «Anclaje de nota» en los tres. |
| 7.5.4 | Multiplicidad: `[inferior..]superior`, `*` es sin límite; `1` equivale a `1..1` y `*` a `0..*`. En un extremo de asociación va sin corchetes; en un atributo, entre corchetes. | `leerMultiplicidad()` valida la sintaxis y que el mínimo no supere al máximo. |
| 7.7.4 | Dependencia: flecha rayada de punta abierta, del cliente al proveedor, con palabra clave entre comillas angulares. | Punta «abierta» y trazo rayado; las comillas « » las pone la herramienta. |
| 9.2.4 | Generalización: línea continua con triángulo **hueco** que apunta al clasificador general. El nombre de un clasificador abstracto va en cursiva (o con `{abstract}`). | Punta «triángulo» y casilla «Abstracto». |
| Anexo A | Un diagrama puede llevar un marco con el encabezado `[<tipo>]<nombre>[<parámetros>]` en una etiqueta con la esquina cortada. Abreviaturas: `uc`, `sd`, `pkg`… Para clases no hay abreviatura: es `class`. | Marco opcional en los tres. Si se quita el marco se quita también el encabezado, como pide el anexo. |

### 2.3 Revisión normativa

Los tres diagramas tienen una **revisión**: una lista de lo que en el dibujo no cumple la norma, con su cláusula y un clic para ir al elemento. Avisa, no bloquea: un diagrama a medio hacer siempre está incompleto. Sólo se impide lo que no tendría significado (por ejemplo, un «include» entre dos actores).

La revisión mira la notación y las restricciones del metamodelo que se pueden comprobar en el dibujo. **No** dice si el modelo es bueno.

---

## 3. Alcance

1. **Portada:** los accesos se separan en dos grupos, «Sistemas de control y lógica» (los que ya estaban) y «UML» (los tres nuevos). Los enlaces y avisos de autoguardado de siempre no cambian.
2. **Tres páginas**, una por diagrama, cada una un HTML autocontenido como manda la regla del proyecto: `uml-casos-de-uso.html`, `uml-clases.html` y `uml-secuencia.html`.
3. **Base común** en `src/uml/`: sintaxis de la norma (sin DOM, con pruebas unitarias), puntas y adornos de línea, texto medido, barra, exportación y revisión.
4. **Lo que ya tienen las otras herramientas**, con el mismo código de `src/comun/`: deshacer y rehacer, copiar, cortar y pegar, duplicar, zoom, gestos táctiles, doble clic para editar, SVG, PNG y JSON que se vuelven a abrir, autoguardado, área de impresión, colores, modo oscuro y atajos.

---

## 4. Rendimiento

- Arrastrar un elemento en un diagrama de 60 clases y 80 relaciones: menos de **16 ms** de mediana por paso (un cuadro a 60 Hz) y cargar y dibujar todo, menos de 500 ms.
- Medir el texto cuesta: cada texto se mide una vez y se recuerda, con tope.

---

## 5. Plan de Pruebas

- Unitarias (`tests/unidades/uml.test.js`): sintaxis y reglas contra ejemplos **tomados de la norma**.
- De navegador (`tests/specs/uml.spec.js`): lo común a las tres páginas, más lo de cada una (ver sus specs).
- Las tres páginas entran a las pruebas que ya recorren todas: humo, política de seguridad, modo oscuro con contraste medido, archivos dañados, ventanas y fuentes.

---

## 6. Criterios de Aceptación

- [x] La portada tiene un apartado «UML» con los tres diagramas, usable en claro, en oscuro y en el celular.
- [x] Cada página abre sola con doble clic, sin pedir nada afuera.
- [x] Lo exportado a SVG se vuelve a abrir idéntico, y un archivo dañado no rompe la página.
- [x] Un archivo de otra herramienta se rechaza sin tocar el diagrama abierto.
- [x] La revisión nombra la cláusula de cada observación.
- [x] Las herramientas anteriores siguen pasando toda su suite.
