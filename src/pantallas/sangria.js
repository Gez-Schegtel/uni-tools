/* ======================= escribir con sangría =======================
   En el Warnier-Orr la sangría es lo que dice qué va adentro de qué: al bajar de renglón se mantiene,
   y Tab y Shift+Tab la agrandan y la achican en lo elegido. Con Esc se sale del campo. */
$("#insp").addEventListener("keydown", ev => {
  const t = ev.target, n = S.sel.length === 1 && getNode(S.sel[0]);
  if (!n || n.type !== "warnier" || t.id !== "f-label") return;
  if (ev.key === "Escape") { ev.stopPropagation(); t.blur(); return; }
  if (ev.key !== "Enter" && ev.key !== "Tab" || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  ev.preventDefault(); ev.stopPropagation();
  const a = t.selectionStart, b = t.selectionEnd, v = t.value, ini = v.lastIndexOf("\n", a - 1) + 1;
  if (ev.key === "Enter") t.setRangeText("\n" + /^[ \t]*/.exec(v.slice(ini, a))[0], a, b, "end");
  else {
    const fin = (v.indexOf("\n", Math.max(a, b - 1)) + 1 || v.length + 1) - 1, antes = v.slice(ini, fin).split("\n"), despues = antes.map(r => ev.shiftKey ? r.replace(/^( {1,2}|\t)/, "") : "  " + r);
    t.setRangeText(despues.join("\n"), ini, fin, "preserve");
    t.setSelectionRange(Math.max(ini, a + despues[0].length - antes[0].length), b + despues.join("\n").length - (fin - ini));
  }
  t.dispatchEvent(new Event("input", { bubbles: true }));
}, true);
