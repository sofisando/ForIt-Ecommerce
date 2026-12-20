# Tarea actual

## Objetivo

Frontend nuevo de ForIt implementado desde cero sobre los contratos de `docs/API.md` (Fase 1 del `docs/ROADMAP.md`), con el backend de Fase 0 ya cerrado en lo funcional. El legacy quedó archivado como referencia local. Falta la prueba manual en navegador contra el backend local y pushear la rama `add_frontend` (los commits locales ya están hechos).

## Estado de la rama y el entorno (2026-12-20)

- Rama `add_frontend`. Frontend nuevo commiteado en `f127d6d` y documentación en el commit siguiente; la rama todavía no se pusheó (`git push -u origin add_frontend` pendiente).
- Se quitó `workspaces` del `package.json` raíz y `pnpm-workspace.yaml` quedó con `domain` + `apps/backend` para que el npm del frontend tenga lockfile propio. El `.gitignore` raíz ignora `legacy/`.
- Legacy movido a `legacy/frontend-legacy/` (12 MB, ignorado por git); solo referencia, no se levanta ni se pule.
- Desarrollo local: PostgreSQL local `for_it`/`sofi` con seed ya cargado (usuarios demo `admin@forit.local` y `cliente@forit.local`, contraseñas en `.dev.env`); backend en puerto 3000; frontend Vite en 5173 con proxy `/api` → `http://localhost:3000`.
- Dependencias del frontend instaladas con `npm install` dentro de `apps/frontend` (`package-lock.json` propio, `.npmrc` eliminado).

## Implementado

### Backend Fase 0.1–0.6 (de tarea anterior)

- DTOs + mappers, errores centralizados, auth (`/users/me`, `requireRole`), validación zod, paginación estándar, seed idempotente, `docs/API.md`. Fix de `Money` con test de regresión. 71 tests unitarios OK (8 suites legacy comentadas siguen como baseline). Prueba manual de API local con 44 comprobaciones OK. 0.7 parcial: falta test de integración automatizado con DB.

### Frontend nuevo (Fase 1)

- **Base:** `apps/frontend/` con Vite 6, React 19, TypeScript strict, alias `@/`, Tailwind 4 con tokens propios, primitivas Radix sin kit shadcn, sonner, lucide-react, TanStack Query 5, React Router 7 (data router + layouts anidados + `errorElement`), react-hook-form 7 + zod 4, Vitest 4 + jsdom + Testing Library.
- **Auth y seguridad:** `features/auth/AuthProvider.tsx` con máquina `loading | authenticated | anonymous | error`; una sola hidratación con `GET /users/me`; handler global de 401 en `shared/api/client.ts` (`setUnauthorizedHandler`) que limpia sesión/cache y redirige a `/login?from=...`; llamadas de auth con `skipAuthRedirect`; 403 no desloguea; 5xx/red muestra error con reintento sin cerrar sesión; logout real `POST /users/logout`. Cookie httpOnly con `credentials: "include"`; sin localStorage; sin `dangerouslySetInnerHTML`/`innerHTML`/TinyMCE; `imageUrl` solo http/https o vacío con fallback.
- **Guards y rutas:** `/`, `/productos/:id`, `/login`, `/registro`; CLIENT `/carrito`, `/mi-cuenta`; ADMIN `/admin`, `/admin/productos`, `/admin/productos/nuevo`, `/admin/productos/:id/editar`, `/admin/categorias`; `/sin-permiso`, `*` 404. Anónimo en ruta protegida → `/login?from=<ruta>`; autenticado en login/registro → home del rol; ADMIN va a `/admin`, sin carrito y redirigido desde `/carrito` o `/mi-cuenta`; CLIENT en `/admin/*` → `/sin-permiso`.
- **Catálogo:** listado con búsqueda, categoría, rango de precios, paginación y filtros en URL; detalle de producto; skeletons, estados vacíos/error, fallback de imagen; admin en detalle con accesos de edición (sin compra).
- **Carrito (CLIENT):** server-side. `GET /carts/getByUserId` 404 = carrito vacío; agregar crea carrito on demand (`POST /carts/create` tolerando 409) y luego `POST /carts/addItem`; badge en header; página `/carrito` con ítems, cantidades de solo lectura y total. Sin update/remove/clear porque el backend no los tiene; botón de checkout deshabilitado.
- **Mi cuenta (CLIENT):** edición de nombre/email/DNI (DNI opcional) y cambio de contraseña con mapeo de errores 400/401/409.
- **Admin (ADMIN):** dashboard con totales y accesos; productos (listado con búsqueda/categoría/paginación, crear, editar, eliminar con confirmación); categorías (listado, crear/editar en diálogo, eliminar con confirmación); errores 400/404/409 mostrados en formularios/toasts.
- **UI:** componentes propios en `shared/ui`; layouts Public/Auth/Admin; responsive mobile-first (tablas admin pasan a tarjetas en mobile); animaciones CSS respetando `prefers-reduced-motion`.
- **Tests (25 en 5 archivos):** `features/auth/routing.test.ts`, `shared/api/client.test.ts`, `app/routes.test.tsx`, `features/auth/schemas.test.ts`, `features/admin/products/schemas.test.ts`.

## Verificación

- `cd apps/frontend && npm run build`: **OK** (`tsc --noEmit` + `vite build`; 1938 módulos; warning de chunk >500 kB y avisos de comentarios en zod, sin errores).
- `cd apps/frontend && npm run test`: **25 tests pasaron en 5 archivos** (tras corregir `canAccess` para `/mi-cuenta`).
- `cd apps/frontend && npm run lint`: **OK** (0 errores; se corrigieron unused import y warnings propios de fast-refresh/exhaustive-deps).
- Backend no se modificó en esta etapa; no se reejecutaron sus tests.
- Prueba manual en navegador contra backend local: **pendiente / no ejecutada**. No se levantaron servidores ni procesos en segundo plano.
- Temperatura: corridas con lecturas entre 49 y 56 °C y un pico de 62 °C durante el primer build fallido; se detuvieron tareas pesadas y se esperó a bajar antes de reintentar. Verificar sensores antes de cualquier build/test futuro y no dejar procesos.

## Pendiente / no verificado

- **Prueba funcional manual** del frontend nuevo contra backend local + PostgreSQL local con usuarios demo (login, catálogo, detalle, carrito, cuenta, admin CRUD, redirects, logout real). No hay e2e automatizado.
- **Push:** la rama `add_frontend` tiene commits locales; falta `git push -u origin add_frontend`.
- **Backend Fase 2:** completar carrito (update cantidad, remove ítem, clear; `addItem` devolviendo carrito), stock y checkout/pedidos. Recién entonces habilitar esas acciones en la UI.
- **Fase 0.7:** falta test de integración automatizado de controllers/repos/seed con DB.
- **Docker/PostgreSQL 17/roles `forit_*`:** pospuesto para pruebas de producción/integración.
- **Tests legacy de carrito comentados** (8 suites vacías) siguen en backend; decidir si se recuperan o eliminan con autorización.
- Fuera de alcance: pedidos, pagos, descuentos, favoritos, uploads, gestión de usuarios.

## Próximos pasos

1. Probar manualmente el frontend nuevo: backend local (`pnpm --filter backend run dev`) + `cd apps/frontend && npm run dev`, recorriendo flujos CLIENT y ADMIN con los usuarios demo.
2. Revisar resultado visual/responsive y corregir lo que surja; ya commiteado, pushear la rama `add_frontend` cuando se pida.
3. Iniciar Fase 2 del roadmap (carrito completo + stock + checkout/pedidos) en backend y después frontend.
