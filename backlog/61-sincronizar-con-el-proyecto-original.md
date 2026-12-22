# Spec 61 — Traer lo Nuevo del Proyecto Original

- **ID:** `SPEC-61`
- **Estado:** ✅ Completada
- **Origen:** Pedido del dueño, 2026-12-22 («fijate si podés sincronizar mi repo con las cosas nuevas del repositorio original; me interesan las funcionalidades»)
- **Prioridad:** Alta
- **Esfuerzo estimado:** Alto
- **Archivos afectados:** `src/comun/tramos.*`, `src/comun/utiles.js`, `src/comun/polinomios.js`, `src/frecuencia/`, `src/senales/`, `src/simulador/`, `src/bloque/`, `index.html`, `respuesta-frecuencia.html`, pruebas

---

## 1. Qué se hizo

El original (`juli-sz/uni-tools`) no tiene `src/`: escribe los HTML a mano. Mezclar las ramas habría pisado la arquitectura de este repo, así que se **portaron las funcionalidades** a los módulos de `src/`.

| Funcionalidad | Dónde quedó |
|---|---|
| Página nueva «Respuesta en frecuencia»: Bode, polar, márgenes, K para un margen de fase, teoría y ejercicios | `src/frecuencia/` |
| Los atajos del pie se pueden apretar | las tres herramientas de diagramas |
| Correr a mano los tramos de los cables del simulador | `src/comun/tramos.js`, el mismo código que usan las flechas de bloques |
| Trazo, grosor y punta de las ramas; trazo y grosor de los cables | `src/senales/`, `src/simulador/` |
| «Insertar bifurcación» en una rama del diagrama de señales | `src/senales/` |

## 2. Normativa

Los márgenes, los cruces y el criterio de Nyquist siguen la convención de los libros de la materia (Ogata, *Ingeniería de control moderna*): el margen de fase se mide desde −180° en el cruce de ganancia, el de ganancia en el cruce de fase, y `Z = N + P` con `N` contado en sentido horario.

## 3. Defectos del original que no se copiaron

- El sentido de giro en Nyquist estaba al revés para la fórmula que mostraba.
- Un mensaje de error se insertaba en la página sin escapar.
- Un cruce tangente a −180° se informaba como cruce de fase.
- «Sin solución» y «no hay cruce» se mostraban igual.
- La escala del gráfico polar dejaba la zona de −1 en un punto cuando la ganancia era grande.

## 4. Lo que no se trajo

- El orden de la portada del original (circuitos lógicos primero): acá la portada se agrupa por tema (`SPEC-57`).
- «Duplicar», «Ruta alternativa», «Ruta automática» e «Insertar bifurcación» en el panel de **bloques**: se quitaron a pedido del dueño en `SPEC-28`.

## 5. Criterios de Aceptación

- [x] Cada funcionalidad de la tabla anda en Chromium y en Firefox, con su prueba.
- [x] Las pruebas que ya había siguen pasando.
- [x] Los cálculos de frecuencia coinciden con casos resueltos a mano (`tests/unidades/frecuencia.test.js`).
