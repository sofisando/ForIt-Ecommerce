# Tarea actual

## Objetivo

Frontend nuevo de ecommerce implementado sobre los contratos de `docs/API.md` (Fase 1 del `docs/ROADMAP.md`) y pulido el 2026-12-23 como plantilla genérica: sin marca ForIt/curso en la UI ni datos demo, home con secciones por categoría, navbar con dropdown de categorías + Ofertas/Cupones como placeholders y animación de panel en login/registro. Falta prueba manual en navegador y pushear la rama `add_frontend`.

## Estado de la rama y el entorno (2026-12-23)

- Rama `add_frontend`. Frontend nuevo commiteado en `f127d6d` y documentación en `54ad4ee`; los cambios de polish del 2026-12-23 están en el working tree sin commitear. La rama todavía no se pusheó (`git push -u origin add_frontend` pendiente).
- Se quitó `workspaces` del `package.json` raíz y `pnpm-workspace.yaml` quedó con `domain` + `apps/backend` para que el npm del frontend tenga lockfile propio. El `.gitignore` raíz ignora `legacy/`.
- Legacy movido a `legacy/frontend-legacy/` (12 MB, ignorado por git); solo referencia, no se levanta ni se pule.
- Desarrollo local: PostgreSQL local `for_it`/`sofi`; backend en puerto 3000; frontend Vite en 5173 con proxy `/api` → `http://localhost:3000`. El seed ahora usa emails demo `admin@tienda.local` y `cliente@tienda.local` y productos sin “ForIt”; hay que reejecutar `pnpm --filter backend seed` para actualizar los datos demo locales (las contraseñas siguen saliendo de `.dev.env`).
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
- **Polish plantilla genérica (2026-12-23):** `STORE_NAME` configurable con `VITE_STORE_NAME` (default `Mi Tienda`) en `shared/config/store.ts`; logo/favicon/título/copy genéricos sin “ForIt” ni tecnología fija; seed con productos y admin sin marca y emails demo `@tienda.local`; navbar con buscador, dropdown de categorías (Radix, datos de `/categories`), links Ofertas/Cupones y menú móvil; rutas placeholder `/ofertas` y `/cupones` (“Próximamente”, sin backend todavía); home con secciones de productos por categoría (hasta 4 por sección, `Ver todo` filtra el catálogo) cuando no hay filtros activos; `AuthLayout` con panel de marca que se desliza entre login y registro según la ruta y contenido con fade.
- **Tests (26 en 5 archivos):** `features/auth/routing.test.ts`, `shared/api/client.test.ts`, `app/routes.test.tsx` (incluye placeholder de Ofertas/Cupones), `features/auth/schemas.test.ts`, `features/admin/products/schemas.test.ts`.

## Verificación (2026-12-23, polish)

- `cd apps/frontend && npm run lint`: **OK** (0 errores/avisos).
- `cd apps/frontend && npm run test`: **26 tests pasaron en 5 archivos**.
- `cd apps/frontend && npm run build`: **OK** (`tsc --noEmit` + `vite build`; 1941 módulos; warning de chunk >500 kB y avisos de comentarios en zod, sin errores).
- Backend: solo se cambiaron strings del seed (`seed.ts`), no se reejecutó build ni tests del backend.
- Prueba manual en navegador contra backend local: **pendiente / no ejecutada**. No se levantaron servidores ni procesos en segundo plano.
- Temperatura: lecturas entre 53 y 55 °C durante lint/test/build; no se lanzaron tareas pesadas en paralelo.

## Pendiente / no verificado

- **Reejecutar seed local** (`pnpm --filter backend seed`) para actualizar nombres de productos y crear los usuarios demo `@tienda.local`; los usuarios viejos `@forit.local` no se borran automáticamente.
- **Prueba funcional manual** del frontend nuevo contra backend local + PostgreSQL local con usuarios demo (login/registro con animación, navbar/dropdown, Ofertas/Cupones, secciones por categoría, catálogo, detalle, carrito, cuenta, admin CRUD, redirects, logout real). No hay e2e automatizado.
- **Push:** la rama `add_frontend` tiene commits locales y cambios de polish sin commitear; falta commit y `git push -u origin add_frontend` cuando se pida.
- **Backend Fase 2:** completar carrito (update cantidad, remove ítem, clear; `addItem` devolviendo carrito), stock y checkout/pedidos. Recién entonces habilitar esas acciones en la UI.
- **Fase 0.7:** falta test de integración automatizado de controllers/repos/seed con DB.
- **Docker/PostgreSQL 17/roles `forit_*`:** pospuesto para pruebas de producción/integración.
- **Tests legacy de carrito comentados** (8 suites vacías) siguen en backend; decidir si se recuperan o eliminan con autorización.
- Fuera de alcance: pedidos, pagos, descuentos, favoritos, uploads, gestión de usuarios.

## Próximos pasos

1. Reejecutar el seed local y probar manualmente el frontend: backend local (`pnpm --filter backend run dev`) + `cd apps/frontend && npm run dev`, recorriendo flujos CLIENT y ADMIN y revisando navbar/secciones/animación auth.
2. Ajustar lo que surja de la prueba visual/responsive; commitear los cambios de polish y pushear la rama `add_frontend` cuando se pida.
3. Iniciar Fase 2 del roadmap (carrito completo + stock + checkout/pedidos) en backend y después frontend. Ofertas y Cupones quedan como placeholders hasta Fase 3 (descuentos).
