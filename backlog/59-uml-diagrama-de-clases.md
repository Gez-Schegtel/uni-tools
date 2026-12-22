# Spec 59 — UML: Diagrama de Clases

- **ID:** `SPEC-59`
- **Estado:** ✅ Completada
- **Origen:** Pedido del dueño, 2026-12-22 («escribir una spec para hacer diagramas de clase»)
- **Prioridad:** Alta
- **Esfuerzo estimado:** Alto
- **Depende de:** `SPEC-57`
- **Archivos afectados:** `src/uml/`, `src/clases/`, `uml-clases.html`, pruebas

---

## 1. Historia de Usuario

> **Como** estudiante que modela un dominio o un diseño,
> **quiero** dibujar clases con sus atributos, operaciones y relaciones,
> **para** tener un diagrama que se lea igual en cualquier libro y que me avise si escribí mal una multiplicidad o una herencia.

---

## 2. Normativa

**Norma:** OMG UML 2.5.1 (`formal/2017-12-05`), cláusulas **9** (clasificadores), **10** (tipos de dato e interfaces) y **11.4–11.5** (clases y asociaciones). Lo común está en `SPEC-57`.

### 2.1 Clasificadores

| Elemento | Qué pide la norma | Cómo se dibuja |
|---|---|---|
| Clase | Rectángulo con el nombre centrado y en **negrita**; compartimentos separados por líneas. Sin palabra clave (9.2.4, 11.4.4). | Igual. |
| Compartimentos | **attributes** arriba, **operations** abajo y **receptions** al final. Se pueden suprimir, y entonces no se dibuja su línea (9.2.4). | Los tres, con casilla para mostrarlos u ocultarlos. |
| Abstracta | Nombre en cursiva, o `{abstract}` (9.2.4). | Cursiva. |
| Activa | Una barra vertical más a cada lado (11.4.4). | Igual. |
| Interfaz | «interface» sobre el nombre (10.4.4). | Igual. |
| Enumeración | «enumeration» y los literales, uno por renglón, en un compartimento debajo de las operaciones (10.2.4). | Atributos y operaciones suprimidos si están vacíos, como es usual. |
| Tipo de dato y primitivo | «dataType» y «primitive» (10.2.4). | Igual. |
| Miembro estático | **Subrayado** (9.4.4). | Se marca anteponiendo `static`, que no se dibuja. |
| Paquete | Carpeta; el nombre va en el cuerpo si no muestra miembros y en la **pestaña** si los muestra (12.2.4). | Cambia solo, según tenga algo adentro. |

### 2.2 Sintaxis de atributos y operaciones

```text
atributo   ::= [visibilidad] ['/'] nombre [':' tipo] ['[' multiplicidad ']'] ['=' valor] ['{' modificador [',' …] '}']     (9.5.4)
operación  ::= [visibilidad] nombre '(' [parámetros] ')' [':' [tipo] ['[' multiplicidad ']'] ['{' propiedad [',' …] '}']]    (9.6.4)
parámetro  ::= ['in' | 'out' | 'inout'] nombre ':' tipo ['[' multiplicidad ']'] ['=' valor] ['{' propiedad '}']             (9.4.4)
visibilidad ::= '+' | '-' | '#' | '~'
```

Lo que no cumple se dibuja igual y lo avisa la revisión con el renglón. Una operación sin paréntesis se marca, porque sin ellos se lee como un atributo.

### 2.3 Relaciones

| Relación | Trazo | Extremo | Cláusula |
|---|---|---|---|
| Asociación | Continuo | Nombre, rol, multiplicidad y triángulo **lleno** de lectura opcionales | 11.5.4 |
| Navegabilidad | — | Punta **abierta** = navegable; **×** = no navegable; sin nada = **sin especificar** | 11.5.4 |
| Agregación | Continuo | Rombo **hueco** del lado del **todo** | 11.5.4 |
| Composición | Continuo | Rombo **lleno** del lado del **todo** | 11.5.4 |
| Calificador | — | Rectangulito pegado a la clase, con sus atributos | 11.5.4 |
| Asociación n-aria | Continuo | Rombo grande con una línea a cada clase | 11.5.4 |
| Clase asociación | Rayado | De la línea de la asociación a la clase, sin punta | 11.5.4 |
| Generalización | Continuo | Triángulo **hueco** en la general | 9.2.4 |
| Realización | Rayado | Triángulo **hueco** en la interfaz | 7.7.4, 10.4 |
| Dependencia | Rayado | Punta **abierta** en el proveedor; «use», «create»… | 7.7.4 |

La navegabilidad y a quién pertenece el extremo son cosas distintas: la convención vieja que las mezclaba está desaconsejada por la norma (11.5.4) y no se usa.

### 2.4 Reglas que mira la revisión

| Regla | Cláusula |
|---|---|
| La sintaxis de 2.2 y la de la multiplicidad; el mínimo no supera al máximo. | 9.5.4, 9.6.4, 7.5.4 |
| Una parte está a lo sumo en **un** compuesto a la vez: del lado del todo, la multiplicidad de una composición no pasa de 1. | 9.5.3 |
| La jerarquía de generalización no tiene ciclos. | 9.9.4 |
| Se generaliza entre clasificadores del mismo tipo. | 9.9.4 |
| Agregación y composición, sólo en asociaciones binarias y de un solo lado. | 11.5.3 |
| Una n-aria tiene tres extremos o más. | 11.5.4 |
| Una realización de interfaz termina en una interfaz. | 10.4 |
| Dos clasificadores del mismo paquete no se llaman igual. | 7.4 |

### 2.5 Lo que queda afuera

El punto que marca la propiedad del extremo (la norma aclara que no es obligatorio), la notación de chupetín y enchufe para interfaces, las plantillas, los conjuntos de generalización con nombre, el compartimento de estructura interna y la contención con el círculo y la cruz. Por el compartimento de estructura interna, que la norma cuenta entre los obligatorios, la herramienta cumple la notación de lo que dibuja pero **no** se presenta como conforme a la sintaxis concreta completa.

---

## 3. Interacción

- Paleta: clase (`C`), interfaz (`I`), enumeración (`E`), tipo de dato (`D`), paquete (`P`), n-aria (`R`), nota (`N`).
- Las relaciones van en ángulo recto, se reparten a lo largo del lado para no encimarse y esquivan las clases; se pueden correr a mano. También hay trazado recto.
- Atributos, operaciones, recepciones y literales se escriben en el panel, uno por renglón.

---

## 4. Plan de Pruebas

- Unitarias: los atributos y operaciones que la norma da como ejemplo (9.5.5, 9.6.5) se aceptan y se leen bien; casos inválidos de cada campo; ciclos de herencia; composición con `*` del lado del todo.
- De navegador: punta, trazo y lado de cada relación en la hoja y en el SVG; el estático subrayado y el abstracto en cursiva; ninguna línea atraviesa una clase en el ejemplo; el nombre del paquete pasa a la pestaña; el texto entra en la caja.
- Rendimiento: lo pedido en `SPEC-57`.

---

## 5. Criterios de Aceptación

- [x] Se pueden dibujar los elementos y relaciones de 2.1 y 2.3 con su notación.
- [x] Los ejemplos de sintaxis de la norma se aceptan sin observaciones.
- [x] La revisión detecta los casos de 2.4 y cita la cláusula.
- [x] El ejemplo que trae la página no tiene ninguna observación y ninguna línea pasa por encima de una clase.
