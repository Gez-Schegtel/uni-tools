/* La caja que ocupa un elemento (en las clases es la de comun/ruteo-bloques.js, que es igual) */
function rectOf(n) {
  return { l: n.x - n.w / 2, r: n.x + n.w / 2, t: n.y - n.h / 2, b: n.y + n.h / 2, w: n.w, h: n.h, cx: n.x, cy: n.y };
}
function rutaAuto() {}                             // sólo las clases tienen recorridos a mano
