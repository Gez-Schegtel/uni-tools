# Auditoría de uni-tools, diciembre de 2026

> **Foto del 24 de diciembre de 2026**, sobre `main` en el commit `587f419`. Son hallazgos y propuestas para decidir: no cambia código.

| Documento | De qué trata |
|---|---|
| [01 · Funcionalidades](01-funcionalidades-diseno-de-sistemas.md) | Qué conviene agregar para Diseño de Sistemas en la UTN de Resistencia: qué pide la materia, qué falta y en qué orden lo haría |
| [02 · Técnica](02-tecnica-errores-y-rendimiento.md) | 16 errores, cada uno con sus pasos, su causa y el arreglo propuesto, y las mediciones de rendimiento |
| [03 · Accesibilidad, uso y publicación](03-accesibilidad-uso-y-publicacion.md) | Lo que agregué por mi cuenta: teclado, contraste, celular, el archivo suelto y cómo se publica el sitio |

## Lo más importante

1. **Dos pestañas de la misma herramienta se pisan y se pierde trabajo** ([T-1](02-tecnica-errores-y-rendimiento.md#t-1)). Arreglo chico, ya probado en una copia.
2. **La revisión de secuencia marca errores en diagramas bien hechos** ([T-2](02-tecnica-errores-y-rendimiento.md#t-2)). Le pasa al `alt` más común: validar y contestar una cosa u otra.
3. **En LibreOffice, el SVG pierde textos** ([T-3](02-tecnica-errores-y-rendimiento.md#t-3)). Se van los nombres de los mensajes, las multiplicidades, «include» y «extend». Arreglo chico, ya probado.
4. **En Firefox, lo que se escribe en el panel no entra en el historial** ([T-4](02-tecnica-errores-y-rendimiento.md#t-4)). Arreglo chico, ya probado en clases.
5. **Con el teclado solo no se puede guardar** ([U-2](03-accesibilidad-uso-y-publicacion.md#u-2)). Arreglo chico.
6. **Lo que más falta para la materia** es comparar la secuencia con las clases ([F-12](01-funcionalidades-diseno-de-sistemas.md#f-12)), y la descripción del caso de uso con sus tarjetas CRC ([F-13](01-funcionalidades-diseno-de-sistemas.md#f-13)). Un prototipo de lo primero ya encontró un error en un caso resuelto.

El rendimiento está bien: no hace falta tocarlo para el tamaño de un trabajo práctico.

## Cómo la hice

- Leí todas las fuentes de `src/`, las pruebas, los workflows, el backlog y el informe de octubre.
- Corrí la suite completa y las unitarias, y las seis herramientas de dibujo con un programa que las usa al azar.
- Reproduje cada error en un navegador automatizado, en Chromium y casi siempre también en Firefox, o en Node cuando la función no toca la pantalla.
- Abrí los SVG exportados en LibreOffice, Inkscape y `rsvg`, y pasé axe-core por las nueve páginas.
- Leí en la norma cada cláusula de UML que cito.
- Pasé a la herramienta diagramas de la materia ya resueltos: 4 de casos de uso, 6 de clases y 17 de secuencia.

Donde una spec ya había decidido algo, lo digo. No repito lo que el informe de octubre y las 62 specs ya resolvieron.

## Lo que no pude comprobar

- Los SVG en Word y en Google Docs.
- Safari, un teléfono de verdad y un lector de pantalla.
- La publicación atada a las pruebas ([U-8](03-accesibilidad-uso-y-publicacion.md#u-8)): hay que probarla con un push.

## Qué cambió después de la primera versión

El mismo 24 de diciembre rehíce el documento 01 con el programa 2026 de Resistencia y material de la cursada. La primera versión, en el commit `adb480d`, usaba los programas de otras regionales. En el 02 sumé un detalle a [T-16](02-tecnica-errores-y-rendimiento.md#t-16). El 03 no cambió.

## Cómo seguir

Los códigos (T, U y F) son para citarlos. Lo que apruebes se puede pasar a specs, desde la 63, con su norma y su plan de pruebas como las demás.
