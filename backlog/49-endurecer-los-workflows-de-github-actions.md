# Spec 49 — Endurecer los Workflows de GitHub Actions

- **ID:** `SPEC-49`
- **Estado:** ✅ Completada
- **Origen:** Auditoría de seguridad del 2026-11-03 (segunda parte)
- **Prioridad:** Media / Baja
- **Esfuerzo estimado:** Bajo (~20 minutos)
- **Archivos afectados:** `.github/workflows/static.yml`, `.github/workflows/tests.yml`, `tests/specs/fuentes.spec.js`

---

## 1. Historia de Usuario

> **Como** dueño del repositorio,
> **quiero** que los workflows tengan los permisos justos y no dejen credenciales a mano,
> **para** que una acción comprometida o un paso nuevo descuidado no pueda tocar el repo ni el sitio.

---

## 2. Descripción del Problema

Lo que ya estaba bien: los dos workflows declaran `permissions` (pruebas: sólo `contents: read`; Pages: `pages: write` e `id-token: write`, lo justo para desplegar), corren con `pull_request` (no `pull_request_target`, que ejecutaría código de forks con permisos) e instalan las dependencias de prueba con `npm ci` desde el `package-lock.json`.

Lo que faltaba:

1. `actions/checkout` deja por defecto el token de GitHub guardado en `.git/config` para el resto del trabajo. Ningún paso empuja nada, así que no hace falta.
2. El despliegue no tenía `timeout-minutes` (el de pruebas sí).
3. Las acciones se usan por etiqueta (`actions/checkout@v6`), que su dueño puede mover. Lo más seguro es fijarlas por el SHA del commit.

---

## 3. Lo que se hizo

### 3.1. Hecho

- `persist-credentials: false` en los dos `checkout`.
- `timeout-minutes: 10` en el despliegue.
- `tests/specs/fuentes.spec.js` comprueba en cada workflow: `permissions` declarado, `timeout-minutes`, nada de `pull_request_target` y `persist-credentials: false` en cada `checkout`.

### 3.2. Acciones fijadas por SHA (2026-12-22)

Cada `uses:` nombra el commit exacto, con la versión en un comentario. Son los mismos commits a los que apuntaban las etiquetas ese día, así que no cambia lo que corre:

| Acción | Versión | Commit |
| :--- | :---: | :--- |
| `actions/checkout` | v6.1.0 | `d23441a48e516b6c34aea4fa41551a30e30af803` |
| `actions/setup-node` | v6.5.0 | `249970729cb0ef3589644e2896645e5dc5ba9c38` |
| `actions/configure-pages` | v6.0.0 | `45bfe0192ca1faeb007ade9deae92b16b8254a0d` |
| `actions/upload-pages-artifact` | v5.0.1 | `184611a949513b20f61dfa428290541c8711cfdf` |
| `actions/deploy-pages` | v5.0.1 | `368f82528645a54fb793d4d04e342629a3f51346` |
| `actions/upload-artifact` | v6.0.0 | `b7c566a772e6b6bfb58ed0dc250532a479d7789f` |

Para actualizar una: buscar el commit de la versión nueva (`gh api repos/actions/<nombre>/commits/<versión> --jq .sha`) y cambiar el SHA y el comentario en los dos workflows. `fuentes.spec.js` falla si alguna vuelve a quedar por etiqueta.

No se sumó Dependabot, que avisaría de versiones nuevas abriendo pull requests solo: lo decide el dueño.

---

## 4. Plan de Pruebas

- `fuentes.spec.js`, «los workflows declaran permisos, tienen tope de tiempo y no dejan el token en el checkout», y «las acciones de los workflows están fijadas por el SHA del commit, con la versión al lado».
- La próxima corrida de `tests.yml` en el PR confirma que el checkout sin credenciales no rompe nada.

---

## 5. Criterios de Aceptación

- [x] Ningún workflow deja el token en el checkout.
- [x] Los dos tienen tope de tiempo y permisos declarados.
- [x] Las acciones están fijadas por SHA (3.2).
