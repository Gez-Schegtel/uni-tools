# Spec 75 — El dedo en UML, la política de seguridad y la publicación

- **ID:** `SPEC-75`
- **Estado:** ✅ Completada
- **Origen:** Pedido del dueño, 2026-12-28, sobre `T-15`, `U-8` y el resto de `U-7` de la [auditoría de diciembre](../auditoria/00-INDICE.md)
- **Prioridad:** Media
- **Esfuerzo estimado:** Medio
- **Depende de:** `SPEC-37`, `SPEC-48`, `SPEC-72`
- **Archivos afectados:** `src/construir.js`, `src/comun/seguridad.html`, `src/comun/avisos.css`, `src/uml/`, `src/secuencia/gestos.js`, `src/lgr/trazado.js`, `index.html`, `.github/workflows/` y las pruebas

---

## 1. Historia de Usuario

> **Como** estudiante que corrige un diagrama desde el celular,
> **quiero** elegir varios elementos con el dedo y acertarle a los botones,
> **para** no depender de la computadora.

> **Como** dueño del repositorio,
> **quiero** que no se publique una versión que falla sus pruebas,
> **para** que el sitio ande siempre.

---

## 2. Normativa

| Norma | Qué dice | Cómo se cumple |
|---|---|---|
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/), 2.5.8 (AA) | Lo que se toca mide 24 × 24 px o está separado de lo demás | Con el dedo (`pointer: coarse`) todo control mide 24 px o más, sin usar la excepción por separación |
| WCAG 2.2, 2.5.7 (AA) | Lo que se hace arrastrando se puede hacer sin arrastrar | Varios elementos se eligen tocándolos de a uno |
| [CSP nivel 3](https://www.w3.org/TR/CSP3/) | `script-src` con un hash corre sólo el script que coincide | La política lleva el SHA-256 del único `<script>` |

UML no aplica: no cambia ninguna notación.

---

## 3. Qué cambia

- **«Elegir varios» (`U-7`).** Un botón al principio de la paleta de los UML y de informes y pantallas, y la tecla `X`, como en bloques y señales. Cada toque suma o saca; un dedo en el fondo encierra; arrastrar uno de los elegidos los mueve a todos. Al salir, con el botón o con Esc, queda lo elegido.
- **Controles de 24 px (`U-7`)** en todas las páginas, sólo cuando se usa el dedo. Con el mouse nada cambia de tamaño.
- **Política de seguridad (`T-15`).** Un manejador o un `<script>` metidos en el HTML ya no corren. `construir.js` calcula el hash al armar, también el de `index.html`, y `--comprobar` falla si no está al día.
- **Publicación (`U-8`).** `static.yml` arranca cuando «Pruebas» termina bien, y sólo por un push a `main` de este repo con lo último de la rama. Si fallan, el sitio queda como estaba. A mano se puede publicar igual desde Actions. Cambia lo que había decidido la `SPEC-37`.
- **Pruebas unitarias sin reloj.** Los topes miden tiempo de procesador y el trazado «de un tirón» del LGR no tiene presupuesto de tiempo: una máquina ocupada ya no las hace fallar, y no frena una publicación. En la página, el LGR sigue cortando a los 1,5 s.

### 3.1 Lo que cuesta

- Quien cambie a mano el script de una página armada la deja sin andar. Hay que editar `src/` y armar, que ya era la regla; en `index.html`, correr `node src/construir.js` después de tocar su script.
- Publicar tarda unos minutos más: los de las pruebas.

### 3.2 Afuera

- Un botón para elegir varios en el simulador lógico.
- `style-src` sigue con `'unsafe-inline'`: las páginas usan `style="…"`.
- Safari y un teléfono de verdad: no se probaron.

---

## 4. Plan de Pruebas

- `con-el-dedo.spec.js`: elegir, sacar, mover y encerrar con toques en las cinco herramientas, y el tamaño de cada control en todas las páginas.
- `humo.spec.js`: en cada página no corren un `onerror`, un `onclick` ni un `<script>` agregados.
- `fuentes.spec.js`: el hash y las condiciones de `static.yml`.
- La publicación encadenada sólo se puede ver andando con un push a `main`.

---

## 5. Criterios de Aceptación

- [x] En UML se eligen y se mueven varios elementos sin teclado ni mouse.
- [x] Ningún control mide menos de 24 px con el dedo.
- [x] Sólo corre el script de la página.
- [x] El sitio se publica después de las pruebas (visto en GitHub con el commit `4abb869`).
