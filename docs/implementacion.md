# Implementación — ideas y decisiones

Documento de trabajo para que las ideas de implementación no se pierdan al compactar la sesión.
**No todo está implementado.** Cada punto indica su estado: `Idea`, `En análisis`, `Implementado` o `Descartado`.

> Orden de trabajo y prioridades: `docs/ROADMAP.md`. Este documento guarda el detalle de decisiones y pendientes; el roadmap define qué va primero.

## Cómo usar este documento

- Agregar ideas con contexto suficiente para retomarlas sin releer toda la conversación.
- Al implementar algo, moverlo a `Implementado` con archivos afectados; si quedó obsoleto, a `Descartado`.
- No es historial de tareas (eso va en `docs/CURRENT_TASK.md`); es diseño y pendientes.

## Ideas / pendientes técnicos (estado: Idea, sin implementar)

### Órdenes y descuentos
- `Order`, `OrderItem`, `Discount`, `Variant` y `Stock` existen en dominio/schema Prisma pero no tienen repos/use cases/controllers/routes en backend.
- Falta definir flujo de creación de pedido desde carrito, snapshot de productos y aplicación de descuentos.
- `Stock` está comentado en `schema.prisma`; revisar diseño (producto vs variante vs sucursal) antes de activarlo.

### Carrito
- Endpoints sin implementar/comentados en `cart.routes.ts`: `getById`, `delete`, `update`.
- `CartItem` tiene `variantId` comentado; definir si las variantes entran al carrito y ajustar unique `(cartId, productId, variantId)`.

### Consistencia de backend
- `infra/container/repositories.ts` solo instancia product y cart; user/category instancian repos en controllers. Unificar criterio si se sigue ampliando.
- Manejo de errores centralizado → **Implementado (Fase 0.2, 2026-12-18)** en `error.middleware.ts`; los controllers no usan `try/catch`.
- Validación de entrada con zod → **Implementado (Fase 0.4, 2026-12-19)** en `presentation/validation/*.schema.ts`; `ZodError` → 400 con `{ field, message }`. Cuidado con decimales en `price`: tanto el schema zod como `Money` (`domain/src/ValueObjects/Money.ts`) usan tolerancia `1e-8` porque `19.99 * 100` en JS no es entero exacto. `Money` tiene test de regresión (`domain/src/ValueObjects/Money.test.ts`).
- Paginación estándar → **Implementado (Fase 0.5, 2026-12-19)**: `Repository.getAll(filters, { skip, take })` devuelve `{ items, total }`; envelope `{ items, total, page, limit }` (`page=1`, `limit=20` default, max `100`); repos Prisma con `orderBy` estable + `count`.
- Seed demo idempotente → **Implementado (Fase 0.6, 2026-12-19)** en `infra/prisma/seed.ts`; requiere `SEED_ADMIN_PASSWORD`/`SEED_CLIENT_PASSWORD` en `.dev.env`; configuración en `prisma.config.ts` y script `pnpm --filter backend seed`.
- Revisar tests de cart comentados/legacy y decidir si se recuperan o se eliminan con autorización.
- `domain/src/use-cases/` está comentado; decidir si se elimina definitivamente o se documenta como legacy.

### Entorno de desarrollo local (decisión 2026-12-19)
- El desarrollo diario usa **PostgreSQL local** (`localhost:5432`, base `for_it`, usuario `sofi`; PostgreSQL 14.25) y backend/frontend locales. No hace falta Docker para iterar código.
- Docker (PostgreSQL 17 + roles `forit_app`/`forit_migrator`/`forit_admin` + imágenes) queda reservado para pruebas de integración/producción; los roles `forit_*` no existen en la base local. El volumen Docker `forit_ecomerce_postgres_data` y la base `forit_db` son independientes de la base local.
- El seed ya se ejecutó en la base local con los usuarios viejos `admin@forit.local` / `cliente@forit.local`; no borra los datos previos. Desde 2026-12-23 el seed usa `admin@tienda.local` / `cliente@tienda.local` y productos genéricos: hay que reejecutarlo para actualizar la base local (las contraseñas siguen en `.dev.env`, no versionado).
- Motivo de la diferencia Docker vs local: la imagen del backend congela el código compilado y requiere rebuild; PostgreSQL escribe datos/esquema en el volumen en caliente. La imagen de PostgreSQL no se reconstruye por datos ni migraciones.
- Docker se retoma cuando se quiera validar PostgreSQL 17, permisos por rol o el armado de imágenes antes de desplegar.

### Frontend nuevo (Implementado en rama `add_frontend`, 2026-12-20)
- **Reescritura desde cero** en `apps/frontend/` (trackeado en rama `add_frontend`). El frontend legacy se movió a `legacy/frontend-legacy/` (ignorado por `.gitignore`) como referencia local; no se pule ni se commitea.
- **Stack:** React 19 + TypeScript strict + Vite 6; React Router 7 (data router con layouts anidados y `errorElement`); TanStack Query 5; react-hook-form 7 + zod 4 + `@hookform/resolvers`; Tailwind 4 con tokens propios en `@theme`; primitivas Radix (sin kit shadcn prearmado); sonner; lucide-react; clsx + tailwind-merge + class-variance-authority. Tests: Vitest 4 + jsdom + Testing Library (se mockea `fetch` con `vi`; no se instaló MSW). Lint: ESLint 9 flat config + typescript-eslint.
- **Dependencias/instalación:** `npm install` dentro de `apps/frontend` con `package-lock.json` propio. En la raíz se quitó `workspaces` de `package.json` y `pnpm-workspace.yaml` quedó con `domain` + `apps/backend` para que el frontend no entre al workspace pnpm.
- **Seguridad:** cookie httpOnly `access_token` (`credentials: "include"`, proxy Vite `/api` → `http://localhost:3000`); el token nunca toca JS. Una sola hidratación con `GET /users/me`: 200 → `authenticated`, 401 → `anonymous`, 5xx/red → `error` con reintento sin cerrar sesión. `AuthProvider` registra un handler de 401 en el cliente API (`setUnauthorizedHandler`) que limpia sesión/cache y redirige a `/login?from=...`; las llamadas de auth (`login`, `register`, `me`, `logout`) usan `skipAuthRedirect`. Un 403 no desloguea: muestra `/sin-permiso`. Logout real con `POST /users/logout`, limpieza de `QueryClient` y redirección a login. No se usa localStorage para sesión ni datos sensibles. Sin TinyMCE, sin `dangerouslySetInnerHTML`/`innerHTML`; `imageUrl` acepta solo http/https o vacío y se renderiza con `<img>` + fallback.
- **Estado:** TanStack Query para estado de servidor; sin Redux ni contextos de carrito/filtros. Claves: `me`, `products(filters)`, `product(id)`, `categories`, `cart`, `adminProducts(filters)`, `adminProduct(id)`, `adminCategories`. Filtros, búsqueda y paginación en la URL (`searchParams`). El carrito sale de `["cart"]`; 404 de `GET /carts/getByUserId` = carrito vacío; al agregar se crea on demand (`POST /carts/create`, tolerando 409) y se llama `POST /carts/addItem` (el backend incrementa cantidad).
- **Limitaciones del carrito:** el backend no tiene endpoints para actualizar cantidad, eliminar ítem ni vaciar; la UI muestra cantidades de solo lectura y el botón de checkout deshabilitado.
- **Rutas:** públicas `/`, `/productos/:id`, `/login`, `/registro`; CLIENT `/carrito`, `/mi-cuenta`; ADMIN `/admin`, `/admin/productos`, `/admin/productos/nuevo`, `/admin/productos/:id/editar`, `/admin/categorias`; sistema `/sin-permiso`, `*` 404. Guards (`RequireRole`) solo para UX: anónimo en ruta protegida → `/login?from=<ruta>`; autenticado en login/registro → home del rol; ADMIN en `/carrito` o `/mi-cuenta` → `/admin`; CLIENT en `/admin/*` → `/sin-permiso`. El backend sigue siendo la autoridad final.
- **Alcance:** catálogo + detalle, login/registro/logout, carrito (crear/agregar/ver), mi cuenta (datos + cambio de contraseña), admin de productos y categorías. Sin pedidos, checkout, pagos, descuentos, favoritos, uploads ni gestión de usuarios.
- **Estética:** sistema propio en `src/shared/ui` (Button, Input, Select, Field, Card, Badge, Dialog, ConfirmDialog, DropdownMenu, Avatar, Table, Pagination, Skeleton, Spinner, EmptyState, ErrorState, PageHeader, Logo). Tokens en `src/styles/globals.css`; layouts Public/Auth/Admin; mobile-first con tablas admin que pasan a tarjetas; animaciones CSS respetando `prefers-reduced-motion`.
- **Tests agregados (25 tests en 5 archivos):** `routing.test.ts` (matriz de acceso y `from` seguro), `client.test.ts` (401/403, skipAuthRedirect, errores por campo, 204), `routes.test.tsx` (redirects por rol, login ADMIN → /admin, error 500 sin logout, 404), `schemas.test.ts` de auth y producto.
- **Verificación (2026-12-20):** `npm run build` OK (tsc + Vite); `npm run test` → 25 tests pasaron (5 archivos); `npm run lint` OK. Prueba manual en navegador contra backend local/seed pendiente (no ejecutada por protocolo de temperatura). Detalle en `docs/CURRENT_TASK.md`.
- Detalle operativo y estado vigente en `docs/CURRENT_TASK.md`.

### Frontend plantilla genérica y polish (Implementado, 2026-12-23)
- **Sin marca ForIt/curso:** la UI usa `STORE_NAME` configurable por `VITE_STORE_NAME` (default `Mi Tienda`) en `src/shared/config/store.ts`; logo (bolsa genérica), favicon, `index.html`, hero, auth, footer y placeholders de formularios quedaron genéricos, sin copy de tecnología fija ni “ForIt”. El seed de backend también dejó de usar “ForIt” en productos/admin y usa emails demo `admin@tienda.local` / `cliente@tienda.local` (los datos ya cargados en local requieren reejecutar el seed).
- **Navbar estilo marketplace:** header con buscador que navega a `/?q=...#catalogo`, dropdown de categorías con Radix DropdownMenu alimentado por `GET /categories`, links Ofertas/Cupones y menú móvil. En desktop la navegación va en una segunda fila.
- **Ofertas y Cupones:** rutas públicas `/ofertas` y `/cupones` con páginas “Próximamente” (`features/marketing/pages/ComingSoonPage.tsx`). No llaman a la API ni simulan funcionalidad; se conectarán cuando exista Fase 3 (descuentos/cupones en backend).
- **Home por categorías:** `CatalogPage` muestra secciones `CategoryProductsSection` con hasta 4 productos por categoría (`GET /products?categoryId=...&limit=4`) cuando no hay filtros/búsqueda activos; “Ver todo” lleva a `/?cat=<id>#catalogo`. Se apoya en el mismo `useProducts`/TanStack Query y no agrega endpoints.
- **Login/registro animado:** `AuthLayout` conserva una tarjeta dividida en desktop con panel de marca que se desliza (`translate-x`/`left`, 700 ms) según la ruta activa (`/login` o `/registro`), con CTA para cambiar de modo preservando `?from=`. Los formularios siguen siendo rutas independientes con react-hook-form/zod y fade al cambiar. En móvil se oculta el panel y queda el formulario con link para volver.
- **Verificación:** lint OK, 26 tests frontend OK (se agregó test de placeholders), build `tsc + vite` OK. Prueba manual en navegador pendiente.

### Backend detectado en la adaptación del frontend (detalle por punto)

1. **Serialización de entidades (campos privados expuestos) — Implementado (Fase 0.1, 2026-12-18)**
   - Antes: `Product` respondía `{ id, _name, _description, _imageUrl, _price: { value }, _categoryId }`; `Category` `{ id, _name }`; `POST /users/register` devolvía la entidad `User` con `_passwordHash`, `_DNI`, `_email`.
   - Ahora: response DTOs planos y mappers `toResponseDTO`/`toSummaryDTO` en `infra/mappers`; `UserResponseDTO` = `{ id, name, email, role }` (sin `DNI` ni `passwordHash`).
   - Pendiente front: los normalizadores de `src/api/client.js` se pueden simplificar cuando se rehaga el frontend.

2. **`GET /carts/getByUserId` devolvía `NaN` en precios — Implementado (Fase 0.1, 2026-12-18)**
   - Corregido en `getCartByUserId.ts`: usa `product.price.toNumber()` para `price` y `subtotal` (y por lo tanto `total`).
   - Pendiente: agregar test específico del caso (quedó en la verificación pendiente de Fase 0).

3. **Falta `GET /users/me` — Implementado (Fase 0.3, 2026-12-18)**
   - Nuevo endpoint protegido `GET /users/me` (use case `getMe`) que devuelve `{ id, name, email, role }`.
   - Pendiente front: reemplazar el workaround de `AuthGuard` (validar sesión con `/carts/getByUserId`) por `/users/me` y definir si el usuario se guarda en localStorage o solo en memoria. Nota: ahora los endpoints de carrito tienen `requireRole(CLIENT)`, así que un ADMIN recibe 403 en `/carts/getByUserId` (el guard actual lo sigue tomando como sesión válida).

4. **Carrito incompleto — Pendiente (Fase 2)**
   - Faltan endpoints para actualizar cantidad, eliminar ítem, vaciar y checkout (`cart.routes.ts` tiene `getById`, `delete`, `update` comentados).
   - `POST /carts/create` solo permite rol `CLIENT`; `addItemToCart` ahora responde `204` sin body (antes `200` con body vacío) y en Fase 2 debería devolver el carrito actualizado.
   - `getCartByUserId` devuelve 404 si el usuario no tiene carrito.
   - Impacto front: carrito local en localStorage con aviso; migrar a backend cuando estén los endpoints.

5. **Funciones sin backend**
   - Sin endpoints/repos/casos de uso para pedidos (`Order`), descuentos (`Discount`), favoritos, variantes/stock (`Stock` comentado en Prisma) ni subida de imágenes.
   - Front: secciones visibles con aviso (`UnavailableNotice`) o toast.

### Imágenes y almacenamiento (estado: En análisis — MinIO no se usa por ahora)
- Decisión actual: no usar MinIO. `Product.imageUrl` sigue siendo un string con URL manual desde el formulario de producto.
- Motivo: el destino es desplegar en servidores gratuitos; MinIO es self-hosted y necesita servidor + disco persistente, por lo que no encaja bien con hostings gratuitos típicos (serverless o instancias efímeras).
- Alternativas a evaluar cuando se implemente subida real (almacenamiento de objetos con free tier): Cloudflare R2 (compatible S3, sin egress), Supabase Storage, Cloudinary. Requieren agregar dependencia/endpoint de subida y consultar antes.
- Mientras tanto no hace falta tocar el backend: el campo URL alcanza.

### Frontend legacy (Descartado tras reescritura, 2026-12-20)
- El frontend legacy quedó archivado en `legacy/frontend-legacy/` (ignorado por git) solo como referencia; no se corrige ni se levanta.
- Problemas que motivaron la reescritura: `index.css` mezclaba Tailwind v4 con directivas v3; `index.html` cargaba React UMD y Bootstrap por CDN; `ProductosDetail.jsx` usaba `dangerouslySetInnerHTML` con HTML de TinyMCE; formularios con TinyMCE; búsqueda sin debounce; carrito local en localStorage duplicado con contextos; guards que validaban sesión con `/carts/getByUserId` y confiaban en el rol de localStorage; rutas y dependencias sin usar.
- Los normalizadores legacy (`src/api/client.js`, `getItems`) ya no existen en el frontend nuevo; el nuevo consume directo los DTOs y el envelope paginado de `docs/API.md`.

### Operación / documentación
- `docs/API.md` documenta endpoints, paginación, validaciones zod, errores y seed; mantenerlo actualizado al cambiar contratos. README queda para detalle operativo (Docker, roles, entorno).
- Flujo local conocido (en `zz- preguntas.txt`): `docker compose up` para todo; `docker compose --profile admin up studio` para editar rol a ADMIN en http://localhost:5555 y luego `docker compose stop studio`.
- Prueba manual local (Fase 0): **realizada (2026-12-19)** contra PostgreSQL local `for_it` con backend compilado: seed + smoke test de API con 44 comprobaciones (login, `/users/me`, paginación, validaciones 400, CRUD, 403, 401, 404, 409, carrito con precios numéricos).
- Prueba manual con Docker/PostgreSQL 17 y roles `forit_*`: **pospuesta** hasta que se quiera validar producción/integración.

### API — ejemplos de bodies (referencia, existentes en notas locales)
- Crear producto (`POST /products/create`, requiere header de auth/cookie):
  ```json
  {
    "userId": "38475932875",
    "name": "PRODUCTAZO",
    "description": "PEDAZO PRODUCTAZO",
    "imageUrl": "mansaimg",
    "price": 400.80,
    "categoryId": "2"
  }
  ```
  Nota: revisar si el use case actual espera `userId` en el body o toma `actor` del token; no asumir compatibilidad.
- Crear usuario (`POST /users/register`):
  ```json
  {
    "name": "carlitos",
    "DNI": "12345678",
    "email": "carlitos@gmail.com",
    "password": "12345678"
  }
  ```

### Preguntas abiertas (de notas locales)
- Dependencias que se llaman una sola vez: criterio de estilo anotado en Notion (definir si se mantiene).
- Criterio para mensajes de error (idioma/formato/centralización).
