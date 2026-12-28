/* Las páginas de la raíz se arman con src/construir.js: tienen que estar al día con sus
   fuentes y no pueden quedar con restos del armado. */
const { test, expect } = require("@playwright/test");
const { execFileSync } = require("child_process");
const fs = require("fs"), path = require("path");

const RAIZ = path.resolve(__dirname, "..", "..");
const { ARMADAS: PAGINAS } = require("./ayudas");

test("las páginas de la raíz coinciden con lo que arma src/construir.js", () => {
  // si falla: correr «node src/construir.js» y commitear las páginas que cambien
  const salida = execFileSync(process.execPath, [path.join(RAIZ, "src", "construir.js"), "--comprobar"], { encoding: "utf8" });
  expect(salida).toContain("al día");
});

for (const p of PAGINAS) {
  test(`${p}: sin directivas ni parámetros sin resolver, con LF y un solo <script>`, () => {
    const html = fs.readFileSync(path.join(RAIZ, p), "utf8");
    expect(html).not.toMatch(/@incluir/);
    expect(html).not.toMatch(/\{\{[\w-]+\}\}/);
    expect(html).not.toContain("\r");
    expect(html.match(/<\/head>/g)).toHaveLength(1);
    expect(html.match(/<script>/g)).toHaveLength(1);
    expect(html).not.toMatch(/<script\s+src|<link[^>]+stylesheet/);
  });
}

test("index.html tampoco tiene <script src> ni hojas de estilo externas", () => {
  const html = fs.readFileSync(path.join(RAIZ, "index.html"), "utf8");
  expect(html).not.toMatch(/<script[^>]+\bsrc\s*=/i);
  expect(html).not.toMatch(/<link[^>]+rel=["']stylesheet["']/i);
});

test("src/sitio.js publica las páginas y sus imágenes, y nada de src/, tests/ ni backlog/", () => {
  const lista = execFileSync(process.execPath, [path.join(RAIZ, "src", "sitio.js")], { encoding: "utf8" }).trim().split("\n");
  const paginas = fs.readdirSync(RAIZ).filter((f) => f.endsWith(".html"));
  for (const p of paginas) expect(lista).toContain(p);
  expect(lista).toContain("uni-tools-marca.png");
  expect(lista.filter((a) => /^(src|tests|backlog|\.github|\.claude)\//.test(a) || /\.md$/.test(a))).toEqual([]);
});

test("el armado detecta dos módulos que declaran el mismo nombre global", () => {
  const { colisiones } = require(path.join(RAIZ, "src", "construir.js"));
  expect(colisiones([{ nombre: "comun/vista.js", texto: "function fit() {}\nconst a = 1;" },
                     { nombre: "senales/interaccion.js", texto: "  function local() {}\nfunction fit() {}" }]))
    .toEqual(["«fit» está en comun/vista.js y en senales/interaccion.js"]);
  // pisar a propósito se declara con @pisa
  expect(colisiones([{ nombre: "a.js", texto: "function fit() {}" }, { nombre: "b.js", texto: "/* @pisa fit */\nfunction fit() {}" }])).toEqual([]);
});

test("los enlaces del backlog y de la documentación apuntan a archivos que existen", () => {
  const rotos = [];
  const md = ["README.md", "CLAUDE.md", "tests/README.md", ".claude/skills/uni-tools/SKILL.md"]
    .concat(fs.readdirSync(path.join(RAIZ, "backlog")).filter((f) => f.endsWith(".md")).map((f) => "backlog/" + f));
  for (const f of md) {
    const texto = fs.readFileSync(path.join(RAIZ, f), "utf8");
    for (const [, url] of texto.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
      if (/^[a-z]+:/i.test(url)) continue;                       // enlaces de afuera
      if (!fs.existsSync(path.resolve(path.dirname(path.join(RAIZ, f)), decodeURI(url)))) rotos.push(f + " → " + url);
    }
  }
  expect(rotos).toEqual([]);
});

test("los workflows declaran permisos, tienen tope de tiempo y no dejan el token en el checkout", () => {
  const dir = path.join(RAIZ, ".github", "workflows");
  for (const f of fs.readdirSync(dir).filter((x) => /\.ya?ml$/.test(x))) {
    const y = fs.readFileSync(path.join(dir, f), "utf8");
    expect(y, f).toMatch(/^permissions:/m);
    expect(y, f).toMatch(/timeout-minutes:/);
    expect(y, f).not.toMatch(/pull_request_target/);                 // correría código de forks con permisos
    const checkouts = y.split("uses: actions/checkout@").length - 1;
    expect(y.split("persist-credentials: false").length - 1, f).toBe(checkouts);
  }
});

test("el sitio se publica sólo si «Pruebas» terminó bien, por un push a main de este repo y con lo último", () => {
  const leer = (f) => fs.readFileSync(path.join(RAIZ, ".github", "workflows", f), "utf8"), y = leer("static.yml");
  expect(leer("tests.yml")).toMatch(/^name: Pruebas$/m);                // workflow_run lo busca por este nombre
  expect(y).toMatch(/^  workflow_run:\n    workflows: \["Pruebas"\]\n    types: \[completed\]\n    branches: \["main"\]$/m);
  expect(y).not.toMatch(/^  push:/m);
  for (const c of ["conclusion == 'success'", "event == 'push'", "head_repository.full_name == github.repository", "head_sha == github.sha"]) expect(y).toContain("github.event.workflow_run." + c);
});

test("el hash de la política de seguridad es el del script, y cambia con él", () => {
  const { conHash } = require(path.join(RAIZ, "src", "construir.js"));
  const pag = (js, h) => `<meta content="script-src '${h}'"><script>\n${js}\n</script>`;
  const a = conHash(pag("let a = 1;", "{{hash-del-script}}"), "x");
  expect(a).toContain("'sha256-" + require("crypto").createHash("sha256").update("\nlet a = 1;\n").digest("base64") + "'");
  expect(conHash(a, "x")).toBe(a);                                     // volver a armar no cambia nada
  expect(conHash(a.replace("a = 1", "a = 2"), "x")).not.toContain(a.match(/sha256-[^']+/)[0]);
  expect(() => conHash(pag("1", "unsafe-inline"), "x")).toThrow(/hash/);
});

test("las acciones de los workflows están fijadas por el SHA del commit, con la versión al lado", () => {
  // una etiqueta (@v6) la puede mover su dueño; al actualizar, cambiar las dos cosas: el SHA y la versión
  const dir = path.join(RAIZ, ".github", "workflows");
  for (const f of fs.readdirSync(dir).filter((x) => /\.ya?ml$/.test(x))) {
    const usos = fs.readFileSync(path.join(dir, f), "utf8").split(/\r?\n/).filter((l) => /^\s*(- )?uses:/.test(l));
    expect(usos.length, f).toBeGreaterThan(0);
    for (const l of usos) expect(l.trim(), f).toMatch(/uses: [\w.-]+\/[\w./-]+@[0-9a-f]{40}  # v\d+\.\d+\.\d+$/);
  }
});

test("src/sitio.js falla si una página pide un archivo que no existe (un logo renombrado no llega roto a Pages)", () => {
  const { archivosDelSitio } = require(path.join(RAIZ, "src", "sitio.js"));
  const tmp = fs.mkdtempSync(path.join(require("os").tmpdir(), "sitio-"));
  fs.writeFileSync(path.join(tmp, "index.html"), '<img src="logo.png"><a href="otra.html">x</a><img src="https://afuera/x.png">');
  expect(() => archivosDelSitio(tmp)).toThrow(/index\.html pide logo\.png/);
  fs.writeFileSync(path.join(tmp, "logo.png"), "");
  expect(archivosDelSitio(tmp)).toEqual(["index.html", "logo.png"]);      // los enlaces y lo de afuera no se copian
});

test("src/sitio.js no borra la raíz del repo ni una carpeta que la contenga", () => {
  for (const destino of [".", "..", "/", path.dirname(RAIZ)]) {
    expect(() => execFileSync(process.execPath, [path.join(RAIZ, "src", "sitio.js"), destino], { cwd: RAIZ, stdio: "pipe" }), destino).toThrow(/el destino no puede/);
  }
  expect(fs.existsSync(path.join(RAIZ, "index.html"))).toBe(true);
});

test("la portada copia el modo oscuro de comun/tema.*: la misma clave, la misma lógica y los mismos íconos", () => {
  const index = fs.readFileSync(path.join(RAIZ, "index.html"), "utf8");
  const js = fs.readFileSync(path.join(RAIZ, "src", "comun", "tema.js"), "utf8");
  const boton = fs.readFileSync(path.join(RAIZ, "src", "comun", "tema.html"), "utf8");
  const sinEspacios = (s) => s.replace(/\s+/g, " ").trim();
  // de tema.js, desde la clave hasta el final (sin el comentario de arriba)
  const logica = js.slice(js.indexOf("const CLAVE_TEMA")).replace("  if (!b) return;\n", "");
  expect(sinEspacios(index)).toContain(sinEspacios(logica));
  for (const svg of boton.match(/<svg[^]*?<\/svg>/g)) expect(index).toContain(svg);
});
