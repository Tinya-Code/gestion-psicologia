# Mejoras aplicadas y roadmap — Paquetes `@tinya-code/gas-admin` y `@tinya-code/gas-admin-ui`

Documento técnico con las mejoras genéricas y declarativas implementadas en los repositorios locales de ambos paquetes para soportar paneles multi-rol, aislamiento por propietario y autenticación federada con Firebase sin acoplar lógica de dominio al motor.

> **Seguridad:** la verificación de tokens de Firebase en Google Apps Script **no requiere** una clave privada de service account. Nunca almacenar archivos de credenciales de service account en el repositorio ni en Script Properties.

---

## 1. Mejoras implementadas en `@tinya-code/gas-admin`

### 1.1 Motor RBAC declarativo con paridad frente a `@tinya-code/gas-admin-ui`
- **Archivos:** `src/core/auth/rbac.js`, `src/core/auth/authorize.js`, `src/index.js`.
- Evaluación *fail-closed* de 8 pasos alineada con `RbacManifest` del frontend:
  1. Sin identidad o sin configuración RBAC → denegado.
  2. Capacidad no declarada → denegado.
  3. Guardia global `when` (AND) evaluada incluso antes del bypass de superadmin.
  4. `superAdminBypass` (`true`, `{ claim }`, `{ roles }` o función) y rol `root`.
  5. Resolución de `effectiveRole` mediante `effectiveRole.claim`.
  6. Soporte de `'*'`, listas planas de roles (coincidencia exacta por defecto) y jerarquía explícita opcional mediante `roleOrder`.
  7. Reglas mixtas `{ allow, conditional, when }`.
  8. Cadenas de fallback por operación CRUD (`list`/`get` → `read`, `create`/`update` → `write`, `delete` → `remove` → `write`).
- Validación de arranque `validateRbacConfig(config.rbac)` integrada en `validateManifest`.
- Compatibilidad total con llamadas heredadas `authorize(schema, action, 'admin')`.

### 1.2 Alcance por fila (*row-level scope*) y control por campo
- **Archivos:** `src/core/auth/row-scope.js`, `src/core/schema/types.js`, `src/core/schema/schema.js`.
- Nuevo bloque declarativo `scope` en `schema(name, { ..., scope })`:
  - `bypassRoles`: roles que omiten el filtro (p. ej. `['admin', 'superadmin']`).
  - `byRole`: mapa `rol → [{ field, op, value }]` con resolución de marcadores `$user.<ruta>` (p. ej. `$user.id`). *Fail-closed* si falta regla para el rol o el claim no resuelve.
  - `enforceOnWrite`: en `create` inyecta/sobrescribe el campo de pertenencia; en `update` rechaza con `FORBIDDEN` intentos de reasignar ese campo.
- Nuevo método encadenable `.access({ read, write })` en los builders de campos del DSL:
  - En lectura elimina campos restringidos del registro devuelto.
  - En escritura rechaza con `FORBIDDEN` (listando `details.fields`) cualquier intento de modificar campos restringidos.

### 1.3 Sesiones firmadas sin estado + verificación Firebase ID Token
- **Archivos:** `src/core/auth/base64url.js`, `src/core/auth/session.js`, `src/core/auth/firebase.js`, `src/core/auth/auth-handlers.js`, `src/core/auth/authenticate.js`.
- **Tokens de sesión:** HMAC-SHA256 con payload mínimo (`sub`, `sid`, `v`, `iat`, `exp`, `orig`, `aud`), sin incrustar el rol en el token (el rol siempre se lee desde snapshot cacheado de la tabla de usuarios por 60 s). Incluye renovación deslizante (`meta.renewedToken`) y revocación best-effort por `sid` en caché.
- **Verificación Firebase (`POST /auth/firebase`):** valida estructura JWT, `exp`, `aud` y `iss` (si `FIREBASE_PROJECT_ID` está configurado) y confirma el `idToken` contra `identitytoolkit.googleapis.com/v1/accounts:lookup` usando únicamente `FIREBASE_API_KEY`. Cruza el correo contra el recurso de usuarios (configurable vía `auth.usersResource`, default `'users'`) y verifica `active !== false` y `tokenVersion`.
- **Endpoints integrados:** `/auth/firebase`, `/auth/me` y `/auth/logout`.
- **OAuth scope automático:** `calculate-scopes.js` agrega `script.external_request` cuando `config.auth.firebase` está habilitado.

### 1.4 Adaptador dual de protocolo (`rpc` + `admin-rest`) y empaquetado de `actions`/`hooks`
- **Archivos:** `src/core/router/parse-request.js`, `src/core/pipeline/serialize.js`, `src/core/pipeline/handle.js`, `src/core/engine.js`, `src/cli/commands/build.js`, `src/cli/lib/entry-template.js`, `src/cli/lib/generate-manifest.js`.
- El motor acepta sin cambios tanto el sobre RPC clásico (`{ v: 1, r, a, params, key }`) como el sobre REST-over-GAS de `@tinya-code/gas-admin-ui` (`{ token, method, path, payload }`):
  - Rutas `/auth/firebase`, `/auth/me`, `/auth/logout`.
  - Rutas `/admin/:resource`, `/admin/:resource/:id` y `/admin/:resource/:id/actions/:actionName`.
  - Respuestas `{ items, total, page, size, meta? }` en listados y `{ error: { status, code, message, errors? } }` en fallos.
- `build.js` genera `_jobs.js`, `_actions.js` y `_hooks.js` con un único helper reutilizable e inyecta acciones y hooks en `createEngine(...)`.

### 1.5 Script Properties requeridas en Google Apps Script
Para proyectos que utilicen autenticación Firebase sobre `gas-admin`:

| Propiedad | Obligatoria | Propósito |
| --- | --- | --- |
| `AUTH_SECRET` | Sí | Secreto aleatorio (mínimo 16 caracteres) para firmar tokens HMAC-SHA256 de sesión. |
| `FIREBASE_API_KEY` | Sí | Web API Key pública del proyecto Firebase para llamar a `identitytoolkit.googleapis.com/v1/accounts:lookup`. |
| `FIREBASE_PROJECT_ID` | Recomendada | Valida estrictamente los claims `aud` e `iss` del JWT de Firebase. |

---

## 2. Mejoras implementadas en `@tinya-code/gas-admin-ui`

Todas las mejoras son aditivas, genéricas y libres de referencias de dominio:

### 2.1 Visibilidad RBAC por widget y widget `callout`
- **Archivos:** `src/lib/core/models/schema/widgets.model.ts`, `src/lib/widgets/callout/*`, `src/lib/widgets/descriptors.ts`, `src/lib/pages/dashboard/dashboard.ts`.
- `WidgetBase` incorpora `capability?: string` y `access?: ResourceAccess` (UX-only). `Dashboard` filtra declarativamente los widgets según los permisos del usuario activo.
- Nuevo widget `callout` (`tone: 'info' | 'warning' | 'success' | 'neutral'`, `title`, `body`, `bodyField`) para avisos y recordatorios operativos en paneles.

### 2.2 Layout distinto en creación y edición (`createMode` / `editMode`)
- **Archivos:** `src/lib/core/models/schema/resource.model.ts`, `src/lib/pages/form-view/form-view.ts`.
- `ResourceLayout` agrega `createMode?: LayoutMode` y `editMode?: LayoutMode`, permitiendo, por ejemplo, usar `steps` al crear y `tabs` al editar sin duplicar schemas.

### 2.3 Drawer declarativo de payload en `TriggerAction` (`fields` + `submitLabel`)
- **Archivos:** `src/lib/core/models/schema/resource.model.ts`, `src/lib/pages/drawer-form/drawer-form.ts`, `src/lib/actions/action-registry.ts`, `src/lib/actions/action-service.ts`, `src/lib/actions/descriptors.ts`, `src/lib/pages/detail-view/detail-view.ts`.
- `DrawerForm` incorpora tres inputs opcionales: `initialValue`, `submitLabel` y `localSubmit`.
- `TriggerAction` acepta `fields?: FieldSchema[]` y `submitLabel?: string`. Al disparar la acción desde `DetailView`, se abre un drawer validado que recolecta el payload y lo envía en `POST /admin/<recurso>/:key/actions/<nombre>` sin doble confirmación.

### 2.4 Filtros dinámicos y en cascada (`source` + `dependsOn`)
- **Archivos:** `src/lib/core/models/schema/resource.model.ts`, `src/lib/pages/list-view/list-view.ts`, `src/lib/pages/list-view/list-view.html`.
- `ListFilter` incorpora `source?: DataSource`, `dependsOn?: string` y `dependsOnField?: string`.
- `ListView` carga las opciones dinámicas vía `DataSourceService`, filtra los hijos según el filtro padre y limpia automáticamente selecciones dependientes que quedan inválidas.

### 2.5 Pestañas maestro-detalle embebidas (`DetailViewSchema.related`)
- **Archivos:** `src/lib/core/models/schema/resource.model.ts`, `src/lib/pages/detail-view/related-records-panel.ts`, `src/lib/pages/detail-view/detail-view.ts`, `src/public-api.ts`.
- Nueva interfaz `RelatedResourceTab` (`id`, `label`, `resource`, `foreignKey`, `columns?`, `allowCreate?`, `capability?`).
- `RelatedRecordsPanel` renderiza pestañas filtradas por RBAC, consulta los registros hijos filtrados por `foreignKey`, permite navegar al hijo y ofrece alta rápida mediante `DrawerForm` con `initialValue` pre-rellenado.

---

## 3. Mejoras pendientes para futuras iteraciones (roadmap)

Elementos identificados en el prototipo de referencia que conviene abordar en una fase posterior, manteniendo siempre un diseño genérico:

1. **Grilla de edición inline por lotes** (`editableColumns` en `ListView` o `RelatedRecordsPanel`): útil para actualizar múltiples celdas (p. ej. fecha y estado de asistencia, o notas y feedback de revisión) sin abrir un formulario por fila.
2. **Columnas calculadas y formato barra de progreso** (`format: 'progress'` / `compute` en `ListColumn` y `DetailView`): permite mostrar métricas derivadas (p. ej. edad desde fecha de nacimiento, avance de cuotas/paquete `completadas / total`) sin duplicar datos en la base.
3. **Modo de vista en tarjetas en escritorio** (`viewMode: 'table' | 'cards'` configurable en `ListView`): hoy el modo tarjetas se usa solo en móvil (`ListMobileCardList`).
4. **Acción de duplicar registro / clonar último hijo** (`cloneFromLatest` en `DrawerForm` / `RelatedResourceTab`): agiliza flujos repetitivos como copiar planificación de una sesión anterior.
5. **Integración de `TriggerAction.fields` en `ListView`**: actualmente el drawer de payload está conectado en `DetailView`; extenderlo también a acciones de fila/cabecera en `ListView`.
6. **Aprovisionamiento automático de usuarios (opcional, backend externo):** si en el futuro se requiere crear cuentas de Firebase Auth desde el admin sin entrar a la consola, implementarlo como microservicio/Cloud Function aparte usando Firebase Admin SDK (no exponer service account keys en Apps Script ni en el frontend).
7. **Resolución de rutas relativas en `gas-admin build <dir>` (`src/cli/commands/build.js`):** usar `pathToFileURL(resolve(cwd, 'tinya', 'tinya.config.js')).href` al importar la configuración para que rutas relativas como `gas-admin build api` no caigan silenciosamente a los roles por defecto.
8. **Respetar `cwd` en `claspPush`/`claspDeploy` (`src/cli/lib/clasp.js`):** pasar `{ cwd }` a `execFile('clasp', args, { cwd })` para que `gas-admin push api` / `gas-admin deploy api` operen sobre el proyecto indicado y no sobre la raíz del frontend.
9. **Login federado puro y personalizable en `gas-admin-ui` (`pages/login/login.ts`):** omitir el divisor `"o"` y el `<form>` de usuario/contraseña cuando `'password'` no está en `auth.providers` (moviendo la alerta de error fuera del `<form>`), y permitir personalización visual declarativa (`subtitle`, `background`, `layout` split/centered) y enlace de soporte integrado.

---

## 4. Verificación realizada

- **`@tinya-code/gas-admin`**: `56` archivos de test / `404` tests en verde (`clasp.test.js` excluido por timeout previo de entorno), `check:arch OK` y `check:dup OK`.
- **`@tinya-code/gas-admin-ui`**: `121` archivos de test / `1078` tests en verde (`ng test gas-admin-ui --watch=false`) y build de librería en verde (`ng build gas-admin-ui`).
