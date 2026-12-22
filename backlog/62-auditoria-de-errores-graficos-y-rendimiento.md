# Spec 62 — Auditoría de Errores, Gráficos y Rendimiento

- **ID:** `SPEC-62`
- **Estado:** ✅ Completada (queda anotado lo de la sección 4)
- **Origen:** Pedido del dueño, 2026-12-22 («analizá de forma profunda y extensa; que nada quede bugeado o que haya errores gráficos; es necesario que el rendimiento sea bueno; todo lo mejorable dejalo asentado y luego trabajá sobre ello»)
- **Prioridad:** Alta
- **Esfuerzo estimado:** Alto
- **Archivos afectados:** `src/comun/`, `src/bloque/`, `src/simulador/`, `src/senales/`, `src/lgr/`, `.github/workflows/tests.yml`, pruebas

---

## 1. Rendimiento

Medido en la misma máquina, antes y después. «Paso» es lo que tarda en redibujarse el diagrama cada vez que se mueve el mouse al arrastrar.

| Qué | Antes | Ahora |
|---|---|---|
| Simulador con 100 compuertas y 180 cables, un paso | 44 ms | 8 ms |
| Ruteo de 159 flechas en diagramas al azar (bloques, clases y equivalente de señales) | 17,8 s | 1,4 s |
| Clases con 60 clases y 80 relaciones, un paso | 44 ms | 5 ms |
| Mason con un grafo muy denso | la página quedaba trabada | corta y avisa |
| Señales: cada paso rehacía el panel entero | sí | no |

Cómo:

- **Ruteo** (`ortogonal.js`, `ruteo-bloques.js`): lo ya ruteado se agrupa por franjas, así cada tramo se compara con los que tiene al lado y no con todos; el rodeo (A*) usa arreglos en lugar de mapas con claves de texto. Las rutas son idénticas: se compararon con la versión anterior sobre diagramas al azar.
- **Simulador** (`geometria.js`): al arrastrar se rutean sólo los cables afectados, y si nada se movió (elegir algo, un pulso del reloj) no se rutea. Al soltar se rutea todo, así que el resultado final es el mismo.

## 2. Errores gráficos

| Defecto | Arreglo |
|---|---|
| Al arrastrar un bloque, la flecha **saltaba** entre dos rutas igual de buenas (12 veces en 246 pasos): el empate lo decidía el error de la coma flotante. | El puntaje se redondea; ante un empate gana siempre la primera. Un cable recto que empataba puede doblar ahora en el otro candidato. |
| Los SVG de bloques y del simulador dependían de variables CSS: un programa que no las entiende no tiene de dónde sacar el color. | Se exportan con los colores escritos. |
| En el celular, al encuadrar, la paleta tapaba parte del dibujo. | Se descuenta su ancho. |
| El pie y el aviso de herramienta activa de señales quedaban desfasados. | Se actualizan juntos. |

## 3. Errores de comportamiento

| Defecto | Arreglo |
|---|---|
| Las rutas a mano de bloques quedaban atrás al mover todo el grupo. | Van con el grupo. |
| `Esc` o un puntero cancelado a mitad de un arrastre dejaba el cambio a medias en señales y simulador. | Se restaura lo que había. |
| Exportar el LGR con el trazado a medio hacer daba un gráfico incompleto. | El trazado se termina antes de exportar. |
| La simplificación de expresiones dependía del reloj: en una máquina cargada daba otro resultado. | El tope es por cantidad de pasos. |

## 4. Queda anotado

- Algunas pruebas miden milisegundos. Las que fallaban con la máquina cargada toman ahora el mejor de tres intentos y, en el simulador, cuentan además cuántos cables se rutean. En una máquina muy exigida todavía puede fallar alguna; en GitHub Actions hay un reintento.
- En un diagrama de clases muy apretado (clases chicas, un calificador y varias líneas en el mismo lado) los rótulos se pueden encimar: se resuelve separando las clases.

## 5. Pruebas de regresión

- **`contrato.spec.js`**: lo que toda herramienta de diagramas tiene que cumplir (ida y vuelta por JSON y SVG, SVG que se ve sin variables, deshacer y rehacer, borrar, duplicar, rechazar documentos ajenos, `Esc` a mitad de un arrastre, texto malicioso y un «mono» de semilla fija que la usa al azar). Corre sola sobre cada página de diagramas que arma `src/construir.js`: **una herramienta nueva queda cubierta sin escribir nada**.
- `ruteo.test.js`: el puntaje rápido da lo mismo que la cuenta directa, y la flecha no salta entre empates.
- `simulador.spec.js`: con 100 compuertas las rutas finales son las del ruteo completo, y qué cosas vuelven a rutear y cuáles no.
- El workflow de pruebas reparte la suite en cuatro partes que corren a la vez.

## 6. Criterios de Aceptación

- [x] Todo lo de las secciones 1 a 3 está corregido y tiene su prueba.
- [x] Las rutas del ruteo optimizado son idénticas a las del anterior, salvo los empates de la sección 2.
- [x] La suite pasa en Chromium y en Firefox.
