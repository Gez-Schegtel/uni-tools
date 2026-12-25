# Spec 67 — UML: de las clases al código

- **ID:** `SPEC-67`
- **Estado:** ✅ Completada
- **Origen:** Pedido del dueño, 2026-12-25, sobre `F-10` de [`auditoria/01`](../auditoria/01-funcionalidades-diseno-de-sistemas.md)
- **Prioridad:** Media
- **Esfuerzo estimado:** Medio
- **Depende de:** `SPEC-59`
- **Archivos afectados:** `src/clases/codigo.js`, `src/clases/ver-codigo.js`, `tests/unidades/codigo.test.js`

---

## 1. Historia de Usuario

> **Como** estudiante que pasa un diagrama de clases a pseudocódigo,
> **quiero** ver qué guarda cada clase y de qué línea sale,
> **para** entender la navegabilidad y no sólo copiar el resultado.

---

## 2. Normativa

**UML no define cómo se pasa a código.** De OMG UML 2.5.1 (`formal/2017-12-05`) sale qué quiere decir cada cosa del diagrama: navegabilidad y multiplicidad en 11.5.4, clase asociación en 11.5.3, visibilidad en 7.4.3. La equivalencia es de esta spec. El estilo «Java» sigue [Java SE 21](https://docs.oracle.com/javase/specs/jls/se21/html/index.html).

| En el diagrama | En el código |
|---|---|
| Flecha hacia una clase, multiplicidad mayor que 1 | `private List<Pago> pagos` |
| Flecha hacia una clase, multiplicidad hasta 1 | `private Tutor tutor` |
| Flechas en los dos extremos | Las dos clases se guardan |
| Composición o agregación **sin flechas** | El todo guarda sus partes; la parte no sabe del todo |
| Asociación sin flecha ni rombo | Nada: se avisa que no está dicho quién guarda a quién |
| Rol | El nombre del atributo, con su visibilidad |
| Calificador | `Map<Integer, Pago>` |
| Clase asociación | La clase del medio guarda una de cada lado |
| Generalización, realización | `extends`, `implements` |
| Relaciones de una clase de la que heredan otras | `protected`, para que las hijas las vean |

Que el todo guarde sus partes sin flecha es una convención: para UML la navegabilidad no está dicha. Por eso cada renglón lleva escrito de dónde sale.

**Afuera:** el camino inverso, de código a diagrama, y las asociaciones n-arias.

---

## 3. Interacción

En clases, «Código». Se elige pseudocódigo o Java. Un clic en un renglón que sale de una relación lleva a ella. Arriba se listan las decisiones que faltan: una asociación sin flecha, una multiplicidad que no está, un dato que está como atributo y también como relación.

---

## 4. Plan de Pruebas

- Unitarias: cada fila de la tabla, los avisos, y las clases de los once patrones.
- En el navegador: cambiar de estilo, copiar e ir a la relación.

---

## 5. Criterios de Aceptación

- [x] La misma relación con la flecha del otro lado da el código al revés.
- [x] Lo que el diagrama no dice se avisa y no se inventa.
