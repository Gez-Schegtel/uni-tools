/* ======================= historial =======================
   snapshot() es el documento entero (docDatos() de la herramienta, más el contador de
   ids) y commit() lo apila sólo si cambió. La regla: cambiar el estado y después
   llamar a commit() y render(). Lo que no esté en docDatos() no sobrevive un deshacer.
   Cómo se vuelve a una foto lo decide restore() de cada herramienta. */
let undoStack = [], redoStack = [], lastSnap = null;
const snapshot = () => JSON.stringify(Object.assign(docDatos(), { uidc }));
/* La regla es «cambiar el estado, commit() y render()». Lo que render() recalcula (rutas de
   flechas y cables, curvas de las ramas) no entra al documento, así que no importa que todavía
   no esté al día; lo que sí entra y depende de otra cosa lo actualiza la herramienta acá. */
function commit() {
  if (HERRAMIENTA.actualizarDerivados) HERRAMIENTA.actualizarDerivados();
  const s = snapshot();
  if (s === lastSnap) return;
  if (lastSnap !== null) { undoStack.push(lastSnap); if (undoStack.length > 120) undoStack.shift(); }
  redoStack = []; lastSnap = s;
  autoguardar();
}
/* Lo que se mueve con las flechas del teclado entra al historial cuando se deja de apretar */
let _pendiente = 0;
function commitPronto() { clearTimeout(_pendiente); _pendiente = setTimeout(commitPendiente, 400); }
function commitPendiente() { if (_pendiente) { clearTimeout(_pendiente); _pendiente = 0; commit(); } }
function undo() {
  commitPendiente();
  if (!undoStack.length) return;
  redoStack.push(snapshot());
  const s = undoStack.pop(); restore(s); lastSnap = s; render();
  autoguardar();
}
function redo() {
  commitPendiente();
  if (!redoStack.length) return;
  undoStack.push(snapshot());
  const s = redoStack.pop(); restore(s); lastSnap = s; render();
  autoguardar();
}
