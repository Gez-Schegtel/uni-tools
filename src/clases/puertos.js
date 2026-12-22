/* ======================= por dónde sale una relación de una clase =======================
   Un puerto es el lado, a qué distancia del medio y cuánto lo aleja un calificador: "r@-20+38"
   sale por la derecha, 20 más arriba del medio y 38 afuera del borde. Así varias relaciones se
   reparten por un mismo lado. Lo usa comun/ruteo-bloques.js en lugar de comun/puertos.js. */
const DIRS = { l: { x: -1, y: 0 }, r: { x: 1, y: 0 }, t: { x: 0, y: -1 }, b: { x: 0, y: 1 } };
const ALTO_PESTANA = 20;
function portPoint(n, port) {
  const d = DIRS[port[0]] || DIRS.b, m = /@(-?[\d.]+)(?:\+([\d.]+))?/.exec(port), k = m ? +m[1] : 0, lejos = m && m[2] ? +m[2] : 0;
  let x = d.x ? n.x + d.x * (n.w / 2 + lejos) : n.x + k, y = d.y ? n.y + d.y * (n.h / 2 + lejos) : n.y + k;
  // arriba de un paquete, a la derecha de la pestaña, el borde está más abajo
  if (n.pestana && d.y < 0 && x > n.x - n.w / 2 + n.pestana) y += ALTO_PESTANA;
  return { x, y };
}
