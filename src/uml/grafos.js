/* ======================= ciclos entre relaciones =======================
   Los grupos de elementos que se alcanzan entre sí siguiendo relaciones de ese tipo (una herencia
   en círculo, un include que vuelve). Sin DOM: lo prueba tests/unidades/uml.test.js. */
function ciclos(nodes, edges, tipo) {
  const sigue = new Map(nodes.map(n => [n.id, []]));
  for (const e of edges) if (e.type === tipo && sigue.has(e.from.id) && sigue.has(e.to.id)) sigue.get(e.from.id).push(e.to.id);
  const alcanza = new Map(nodes.map(n => {         // todo a lo que se llega desde n, con al menos un paso
    const vistos = new Set(), cola = sigue.get(n.id).slice();
    while (cola.length) { const x = cola.pop(); if (!vistos.has(x)) { vistos.add(x); cola.push(...sigue.get(x)); } }
    return [n.id, vistos];
  }));
  const listos = new Set(), grupos = [];
  for (const n of nodes) if (!listos.has(n.id) && alcanza.get(n.id).has(n.id)) {
    const g = nodes.filter(m => alcanza.get(n.id).has(m.id) && alcanza.get(m.id).has(n.id));
    g.forEach(m => listos.add(m.id)); grupos.push(g);
  }
  return grupos;
}
