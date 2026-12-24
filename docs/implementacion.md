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
- **Pedidos y stock de producto → Implementado (Fase 2, 2026-12-23):** `Product.stock`; `Order`/`OrderItem` cableados con `OrderRepositoryPrisma` (checkout transaccional con descuento condicional de stock, snapshot, vaciado de carrito, transiciones de estado y reposición de stock al cancelar), use cases `order/*`, `OrderMapper`, validation y rutas `/orders`. Enum Prisma `ACEPTED` renombrado a `ACCEPTED`.
- **Descuentos y cupones → Implementado (Fase 3, 2026-12-23):** ver sección “Fase 3 — Descuentos y cupones”.
- **Imágenes de productos → Implementado (Fase 4, 2026-12-23):** ver sección “Fase 4 — Imágenes con Cloudinary”.
- **Favoritos → Implementado (Fase 5, 2026-12-23):** ver sección “Fase 5 — Extras”.
- **Pendientes:** el modelo `Stock` (comentado en `schema.prisma`, variantes/sucursales) sigue sin cablear; las variantes simples ya están implementadas en Fase 5. `Order.branchId` queda como `null` fijo (sin sucursales por ahora).

### Carrito
- **Implementado (Fase 2, 2026-12-23):** `POST /carts/addItem` valida producto/stock y devuelve `CartResponseDTO`; `PATCH /carts/updateItem`, `DELETE /carts/removeItem/:productId`, `POST /carts/clear` y `getByUserId` comparten `buildCartResponse` (precios numéricos vía `Money.toNumber()` y `stock` por ítem). Validaciones zod y errores de dominio mapeados. Los viejos endpoints comentados `getById`/`delete`/`update` siguen sin exponerse.
- **Cupones (Fase 3, 2026-12-23):** `Cart.couponCode` guarda un cupón por carrito; `POST /carts/applyCoupon` valida código/vigencia/alcance y `DELETE /carts/removeCoupon` lo quita. Todas las respuestas de carrito recalculan `subtotal`, `offerDiscount`, `couponDiscount`, `discountTotal`, `total`, `coupon` y el descuento por ítem con `priceCartWithDiscounts`.

### Consistencia de backend
- `infra/container/repositories.ts` instancia product, cart, order, discount y category; user instancia sus repos en controllers. Unificar criterio si se sigue ampliando.
- Manejo de errores centralizado → **Implementado (Fase 0.2, 2026-12-18)** en `error.middleware.ts`; los controllers no usan `try/catch`.
- Validación de entrada con zod → **Implementado (Fase 0.4, 2026-12-19)** en `presentation/validation/*.schema.ts`; `ZodError` → 400 con `{ field, message }`. Cuidado con decimales en `price`: tanto el schema zod como `Money` (`domain/src/ValueObjects/Money.ts`) usan tolerancia `1e-8` porque `19.99 * 100` en JS no es entero exacto. `Money` tiene test de regresión (`domain/src/ValueObjects/Money.test.ts`).
- Paginación estándar → **Implementado (Fase 0.5, 2026-12-19)**: `Repository.getAll(filters, { skip, take })` devuelve `{ items, total }`; envelope `{ items, total, page, limit }` (`page=1`, `limit=20` default, max `100`); repos Prisma con `orderBy` estable + `count`.
- Seed demo idempotente → **Implementado (Fase 0.6, 2026-12-19)** en `infra/prisma/seed.ts`; requiere `SEED_ADMIN_PASSWORD`/`SEED_CLIENT_PASSWORD` en `.dev.env`; configuración en `prisma.config.ts` y script `pnpm --filter backend seed`.
- Tests legacy vacíos de carrito eliminados (2026-12-23); los reemplazaron suites activas de Fase 2 (`cart-fase2.test.ts`, `order/checkout.test.ts`) y Fase 3 (`order/discounts-fase3.test.ts`, validación/error middleware ampliados). `pnpm --filter backend test` corre la suite completa.
- `domain/src/use-cases/` está comentado; decidir si se elimina definitivamente o se documenta como legacy.

### Entorno de desarrollo local (decisión 2026-12-19)
- El desarrollo diario usa **PostgreSQL local** (`localhost:5432`, base `for_it`, usuario `sofi`; PostgreSQL 14.25) y backend/frontend locales. No hace falta Docker para iterar código.
- Docker (PostgreSQL 17 + roles `forit_app`/`forit_migrator`/`forit_admin` + imágenes) queda reservado para pruebas de integración/producción; los roles `forit_*` no existen en la base local. El volumen Docker `forit_ecomerce_postgres_data` y la base `forit_db` son independientes de la base local.
- El seed se reejecutó en la base local el 2026-12-23 con `admin@tienda.local` / `cliente@tienda.local`, productos genéricos y stock; no borra los usuarios/datos previos `@forit.local`. Las contraseñas siguen en `.dev.env`, no versionado.
- Motivo de la diferencia Docker vs local: la imagen del backend congela el código compilado y requiere rebuild; PostgreSQL escribe datos/esquema en el volumen en caliente. La imagen de PostgreSQL no se reconstruye por datos ni migraciones.
- Docker se retoma cuando se quiera validar PostgreSQL 17, permisos por rol o el armado de imágenes antes de desplegar. Decisión 2026-12-23: posponer la actualización de Docker/migración en Docker mientras se sigan haciendo cambios de features (Fase 3, etc.); aplicar migraciones acumuladas y rebuild de imágenes al retomar integración/producción.

### Frontend nuevo (Implementado en rama `add_frontend`, 2026-12-20)
- **Reescritura desde cero** en `apps/frontend/` (trackeado en rama `add_frontend`). El frontend legacy se movió a `legacy/frontend-legacy/` (ignorado por `.gitignore`) como referencia local; no se pule ni se commitea.
- **Stack:** React 19 + TypeScript strict + Vite 6; React Router 7 (data router con layouts anidados y `errorElement`); TanStack Query 5; react-hook-form 7 + zod 4 + `@hookform/resolvers`; Tailwind 4 con tokens propios en `@theme`; primitivas Radix (sin kit shadcn prearmado); sonner; lucide-react; clsx + tailwind-merge + class-variance-authority. Tests: Vitest 4 + jsdom + Testing Library (se mockea `fetch` con `vi`; no se instaló MSW). Lint: ESLint 9 flat config + typescript-eslint.
- **Dependencias/instalación:** `npm install` dentro de `apps/frontend` con `package-lock.json` propio. En la raíz se quitó `workspaces` de `package.json` y `pnpm-workspace.yaml` quedó con `domain` + `apps/backend` para que el frontend no entre al workspace pnpm.
- **Seguridad:** cookie httpOnly `access_token` (`credentials: "include"`, proxy Vite `/api` → `http://localhost:3000`); el token nunca toca JS. Una sola hidratación con `GET /users/me`: 200 → `authenticated`, 401 → `anonymous`, 5xx/red → `error` con reintento sin cerrar sesión. `AuthProvider` registra un handler de 401 en el cliente API (`setUnauthorizedHandler`) que limpia sesión/cache y redirige a `/login?from=...`; las llamadas de auth (`login`, `register`, `me`, `logout`) usan `skipAuthRedirect`. Un 403 no desloguea: muestra `/sin-permiso`. Logout real con `POST /users/logout`, limpieza de `QueryClient` y redirección a login. No se usa localStorage para sesión ni datos sensibles. Sin TinyMCE, sin `dangerouslySetInnerHTML`/`innerHTML`; `imageUrl` acepta solo http/https o vacío y se renderiza con `<img>` + fallback.
- **Estado:** TanStack Query para estado de servidor; sin Redux ni contextos de carrito/filtros. Claves: `me`, `products(filters)`, `product(id)`, `categories`, `cart`, `myOrders(filters)`, `order(id)`, `adminOrders(filters)`, `adminProducts(filters)`, `adminProduct(id)`, `adminCategories`, `publicOffers(filters)`, `publicCoupons(filters)`, `adminDiscounts(filters)`, `adminDiscount(id)`. Filtros, búsqueda y paginación en la URL (`searchParams`). El carrito sale de `["cart"]`; 404 de `GET /carts/getByUserId` = carrito vacío; al agregar se crea on demand (`POST /carts/create`, tolerando 409) y se llama `POST /carts/addItem` (el backend incrementa cantidad).
- **Limitaciones iniciales del carrito (superadas en Fase 2/3):** actualizar cantidad, eliminar, vaciar, cupón, checkout y desglose de descuentos ya están implementados contra backend.
- **Rutas:** públicas `/`, `/productos/:id`, `/ofertas`, `/cupones`, `/login`, `/registro`; CLIENT `/carrito`, `/favoritos`, `/mi-cuenta`, `/mis-pedidos`, `/mis-pedidos/:id`; ADMIN `/admin`, `/admin/productos`, `/admin/productos/nuevo`, `/admin/productos/:id/editar`, `/admin/categorias`, `/admin/descuentos`, `/admin/descuentos/nuevo`, `/admin/descuentos/:id/editar`, `/admin/pedidos`, `/admin/pedidos/:id`; sistema `/sin-permiso`, `*` 404. Guards (`RequireRole`) solo para UX: anónimo en ruta protegida → `/login?from=<ruta>`; autenticado en login/registro → home del rol; ADMIN en `/carrito`, `/mi-cuenta` o `/mis-pedidos` → `/admin`; CLIENT en `/admin/*` → `/sin-permiso`. El backend sigue siendo la autoridad final.
- **Alcance:** catálogo + detalle, login/registro/logout, carrito con cupones y variantes, favoritos, checkout y pedidos (cliente/admin con detalle), mi cuenta, ofertas/cupones públicos, admin de productos (con subida de imagen y opciones/variantes), categorías y descuentos. Sin pagos, reviews, dashboard analítico ni gestión de usuarios.
- **Estética:** sistema propio en `src/shared/ui` (Button, Input, Select, Field, Card, Badge, Dialog, ConfirmDialog, DropdownMenu, Avatar, Table, Pagination, Skeleton, Spinner, EmptyState, ErrorState, PageHeader, Logo). Tokens en `src/styles/globals.css`; layouts Public/Auth/Admin; mobile-first con tablas admin que pasan a tarjetas; animaciones CSS respetando `prefers-reduced-motion`.
- **Tests agregados (25 tests en 5 archivos):** `routing.test.ts` (matriz de acceso y `from` seguro), `client.test.ts` (401/403, skipAuthRedirect, errores por campo, 204), `routes.test.tsx` (redirects por rol, login ADMIN → /admin, error 500 sin logout, 404), `schemas.test.ts` de auth y producto.
- **Verificación (2026-12-20):** `npm run build` OK (tsc + Vite); `npm run test` → 25 tests pasaron (5 archivos); `npm run lint` OK. Prueba manual en navegador contra backend local/seed pendiente (no ejecutada por protocolo de temperatura). Detalle en `docs/CURRENT_TASK.md`.
- Detalle operativo y estado vigente en `docs/CURRENT_TASK.md`.

### Frontend plantilla genérica y polish (Implementado, 2026-12-23)
- **Sin marca ForIt/curso:** la UI usa `STORE_NAME` configurable por `VITE_STORE_NAME` (default `Mi Tienda`) en `src/shared/config/store.ts`; logo (bolsa genérica), favicon, `index.html`, hero, auth, footer y placeholders de formularios quedaron genéricos, sin copy de tecnología fija ni “ForIt”. El seed de backend también dejó de usar “ForIt” en productos/admin y usa emails demo `admin@tienda.local` / `cliente@tienda.local` (los datos ya cargados en local requieren reejecutar el seed).
- **Navbar estilo marketplace:** header con buscador que navega a `/?q=...#catalogo`, dropdown de categorías con Radix DropdownMenu alimentado por `GET /categories`, links Ofertas/Cupones y menú móvil. En desktop la navegación va en una segunda fila.
- **Ofertas y Cupones (actualizado en Fase 3, 2026-12-23):** `/ofertas` lista ofertas automáticas activas (`GET /discounts/offers`) y `/cupones` lista cupones activos (`GET /discounts/coupons`) con alcance, vigencia y botón de copiar código; reemplazaron las páginas “Próximamente”.
- **Home por categorías:** `CatalogPage` muestra secciones `CategoryProductsSection` con hasta 4 productos por categoría (`GET /products?categoryId=...&limit=4`) cuando no hay filtros/búsqueda activos; “Ver todo” lleva a `/?cat=<id>#catalogo`. Se apoya en el mismo `useProducts`/TanStack Query y no agrega endpoints.
- **Login/registro animado:** `AuthLayout` conserva una tarjeta dividida en desktop con panel de marca que se desliza (`translate-x`/`left`, 700 ms) según la ruta activa (`/login` o `/registro`), con CTA para cambiar de modo preservando `?from=`. Los formularios siguen siendo rutas independientes con react-hook-form/zod y fade al cambiar. En móvil se oculta el panel y queda el formulario con link para volver.
- **Verificación:** lint OK, 26 tests frontend OK (se agregó test de placeholders), build `tsc + vite` OK. Prueba manual en navegador pendiente.

### Fase 2 — Carrito, stock y pedidos (Implementado, 2026-12-23)

- **Decisión de stock:** stock simple a nivel producto (`Product.stock Int @default(0)`, entero `>= 0`); variantes/sucursales quedan para fases posteriores (actualizado en Fase 5: variantes simples por producto implementadas; el stock base se ignora si el producto tiene opciones). El stock se expone en `ProductResponseDTO` y en cada ítem de `CartResponseDTO`; los casos de uso de carrito/checkout lo validan y el backend es la autoridad final (la UI deshabilita cantidades fuera de rango).
- **Migración:** `20261223120000_fase2_cart_stock_orders` — `Product.stock`, `ALTER TYPE "OrderState" RENAME VALUE 'ACEPTED' TO 'ACCEPTED'`, `Order.state DEFAULT 'PENDING'`, índices `Order_userId_idx`, `Order_date_idx`, `OrderItem_orderId_idx`. Aplicada en PostgreSQL local; falta aplicarla en el volume Docker cuando se retome.
- **Carrito:** `POST /carts/addItem` (200 con `CartResponseDTO`), `PATCH /carts/updateItem`, `DELETE /carts/removeItem/:productId`, `POST /carts/clear`; todos validan carrito/producto/stock y devuelven el carrito actualizado. Errores: producto fuera del carrito → `CartItemNotFoundError` (404); cantidad > stock → `InsufficientStockError` (409).
- **Checkout y pedidos:** `POST /orders/checkout` (solo CLIENT, carrito no vacío, snapshot de nombre/imagen/precio/subtotal, estado inicial `PENDING`); `OrderRepositoryPrisma.createFromCart` hace todo en `$transaction` (descuento condicional de stock por ítem con `updateMany where stock >= quantity`, alta de pedido + ítems, vaciado de ítems del carrito). `GET /orders/myOrders`, `GET /orders?state=...` (ADMIN), `GET /orders/getById/:id` (propio o ADMIN; ajeno → 404 para no filtrar existencia), `PATCH /orders/updateState/:id` (ADMIN). Transiciones en dominio (`Order.changeState`): `PENDING→ACCEPTED|CANCELED`, `ACCEPTED→READY|CANCELED`, `READY→DELIVERED|CANCELED`; `DELIVERED`/`CANCELED` terminales. Cancelar repone stock en la misma transacción; una transición inválida → `InvalidOrderStateError` (400).
- **Frontend:** carrito editable con `+/-`, eliminar, vaciar con confirmación y checkout → `/mis-pedidos`; stock visible y bloqueo sin stock; `features/orders` con listado cliente y admin (filtro de estado y paginación en URL, cambio de estado limitado a transiciones válidas); formulario/listado admin de productos con `stock`; dashboard con total de pedidos.
- **Detalle de pedidos (2026-12-23):** el backend incluye `customerName`/`customerEmail` en `OrderResponseDTO` y mantiene la restricción de `GET /orders/getById/:id` (dueño o `ADMIN`; otro cliente → `404`). Frontend: `/mis-pedidos` enlaza a `/mis-pedidos/:id`, `/admin/pedidos` enlaza a `/admin/pedidos/:id` con detalle, datos del cliente y cambio de estado; navbar pública muestra “Mis pedidos” a clientes. `useOrder` cachea por `queryKeys.order(id)` y se invalida al cambiar estado. Cancelar un pedido abre `ConfirmDialog` advirtiendo que es irreversible y que se repone stock; el `PATCH` solo se envía al confirmar.
- **Verificación:** build dominio/backend, migración + seed local, smoke de API local (script en `/tmp/opencode/smoke-fase2.mjs`, pedido de prueba borrado al final), 82 tests backend en 24 archivos (`pnpm --filter backend test` completo), lint + 34 tests + build frontend. Temperatura ≤55 °C. Prueba manual en navegador realizada por la usuaria (2026-12-23). Detalle en `docs/CURRENT_TASK.md`.

### Fase 3 — Descuentos y cupones (Implementado, 2026-12-23)

- **Modelo:** `Discount` con `code` opcional (`null` = oferta automática; presente = cupón) y CRUD admin compartido. `type` `PERCENTAGE` (1..100) o `FIXED_AMOUNT` (mayor a 0), `value` Decimal(10,2), `active`, `dateFrom`/`dateTo`, alcance por productos y/o categorías (vacío = todo el catálogo). `value` y `code` validados en dominio y zod; código normalizado a mayúsculas y único (`DiscountAlreadyExistsError` → 409). Migraciones locales `20261223180000_fase3_discounts` (backfill `Order.subtotal = total`) y `20261223190000_order_coupon_snapshot` (`Order.couponSnapshot` Json). Aplicadas en PostgreSQL local; pendientes en Docker.
- **Reglas de cálculo:** `domain/src/services/discount-pricing.ts` (`findBestOfferForItem`, `priceCartWithDiscounts`). Por ítem se aplica solo la mejor oferta automática vigente (las ofertas no se acumulan); el mejor descuento se compara por monto ahorrado. Un cupón por pedido se aplica después de las ofertas, sobre el subtotal ya descontado de los ítems elegibles; monto fijo topeado al subtotal elegible y total nunca negativo. Redondeo monetario a 2 decimales con `roundMoney`.
- **Carrito/checkout:** `Cart.couponCode` (uno por carrito); `POST /carts/applyCoupon` valida código activo/vigente/aplicable y que efectivamente descuente algo, `DELETE /carts/removeCoupon` lo quita; `clear` y `checkout` limpian el cupón. `cart-response.ts` recalcula todas las respuestas. Si un cupón guardado deja de aplicar entre carrito y checkout, `checkout` responde `InvalidCouponError` (`400 "Invalid or expired coupon"`); si ya no aplica en `GET /carts`, se expone `couponCode` con `coupon: null`.
- **Snapshot en pedidos:** `Order` guarda `subtotal`, `offerDiscount`, `couponDiscount`, `couponCode` y `couponSnapshot` (nombre/tipo/valor/monto del cupón); `OrderItem`/`ProductInOrder` guardan `originalPrice`, `discountApplied` (id/nombre/tipo/valor/monto de la oferta), precio final y subtotal. El detalle de pedido sigue mostrando los descuentos aunque la regla se edite o elimine. `OrderResponseDTO` expone `coupon` y los totales.
- **Catálogo:** `ProductResponseDTO` agrega `finalPrice` y `discount` (mejor oferta automática vigente) en listado/detalle/create/update.
- **Endpoints:** públicos `GET /discounts/offers` y `GET /discounts/coupons` (solo activos y vigentes); admin `GET /discounts` (paginado, `search`, `kind=offer|coupon`), `GET /discounts/getById/:id`, `POST /discounts/create`, `PATCH /discounts/update/:id`, `DELETE /discounts/delete/:id`. Errores nuevos mapeados: `InvalidDiscountError` 400, `InvalidCouponError` 400, `DiscountNotFoundError` 404, `DiscountAlreadyExistsError` 409.
- **Seed:** 4 descuentos demo idempotentes: `20% en Notebooks` y `10% en Audio` (automáticas por categoría), `BIENVENIDO10` (10% global) y `CELULARES50` ($50 en Celulares).
- **Frontend:** catálogo/detalle muestran precio final, original tachado y badge de oferta; carrito permite aplicar/quitar cupón con errores inline, aviso si el cupón guardado no aplica, precios por ítem con descuento y desglose subtotal/ofertas/cupón/total; detalle de pedido cliente/admin muestra snapshots por ítem (`OrderItemsList`) y desglose (`OrderTotals`); `/ofertas` y `/cupones` consumen endpoints públicos reales (con copia de código); admin de descuentos con listado (búsqueda, filtro oferta/cupón, paginación en URL), formulario zod (tipo, valor, código opcional, vigencia, activo, alcance por categorías/productos) y borrado con confirmación, invalidando descuentos/productos/carrito/catálogo.
- **Tests:** backend `order/discounts-fase3.test.ts` (reglas de negocio, validación de dominio, cupones en carrito, checkout con snapshots y cupón inválido, CRUD/filtrado público) + casos de validación zod y error middleware. Frontend `features/admin/discounts/schemas.test.ts` y `features/orders/order-discounts.test.tsx`; rutas actualizadas (ofertas/cupones reales y admin descuentos).

### Fase 4 — Imágenes con Cloudinary (Implementado, 2026-12-23)

- **Proveedor y decisión:** **Cloudinary** aprobado por la usuaria (se descartó MinIO por requerir servidor/disco persistente y R2/Supabase por más fricción para este caso). Dependencias nuevas aprobadas: backend `cloudinary` y `multer` (+ `@types/multer` dev); frontend sin dependencias nuevas. La base sigue guardando solo la URL en `Product.imageUrl`, sin migración.
- **Dominio:** `domain/src/services/image-storage.ts` define `ImageStorage.uploadImage({ data, mimeType })`, constantes de límites (`MAX_IMAGE_SIZE_BYTES = 5 MB`, MIME permitidos), `validateImageUpload` (archivo no vacío, tamaño, MIME y firma real JPEG/PNG/WebP) y `detectImageMimeType`. Errores nuevos: `InvalidImageError` (400), `ImageUploadError` (502), `ImageStorageNotConfiguredError` (503).
- **Backend:** use case `uploadImage` valida `actor.role === ADMIN`, valida el archivo y delega en `ImageStorage`. Adapter `CloudinaryImageStorage` sube en memoria con `upload_stream` a la carpeta `forit/products`, limita a 1200×1200 (`crop: limit`) y devuelve URL segura con `q_auto,f_auto`; la factory `createCloudinaryImageStorage()` usa `UnconfiguredImageStorage` si faltan credenciales (el backend arranca igual y responde 503 al subir). Ruta `POST /uploads/images` (ADMIN, `multipart/form-data`, campo `image`, multer memoryStorage, 1 archivo, 5 MB); `uploadImageMiddleware` traduce errores de multer a `InvalidImageError`; controller `upload.controller.ts`; DTO `UploadImageResponseDTO { url }`; `errorHandler` mapea nuevos errores y loguea 5xx mapeados. Variables: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (`.dev.env` local; `.env` + `docker-compose.yml` para Docker; `.example.env` actualizado).
- **Frontend:** `shared/api/client.ts` soporta `formData`/`api.postForm` (sin `Content-Type` JSON, timeout 30 s) y test de cliente. `features/admin/products/api.ts` expone `uploadProductImage`; hook `useUploadProductImage`; `ProductFormPage` agrega input de archivo con validación cliente (`validateImageFile` en `schemas.ts`: tipo, vacío, 5 MB), preview con `ProductImage`, estado subiendo, quitar imagen, campo de URL manual y mensajes específicos para 502/503. La imagen subida queda en el formulario y se persiste al guardar el producto; toast aclara que hay que guardar.
- **Verificación:** build dominio/backend; backend 107 tests en 26 archivos (incluye `upload/uploadImage.test.ts` y error middleware); frontend `tsc --noEmit`, lint, 47 tests en 8 archivos (incluye validación de imagen y `postForm`) y `npm run build`; smoke de API local `/uploads/images`: 401 sin auth, 403 CLIENT, 400 por archivo faltante/campo incorrecto/SVG/MIME falso/oversize y 503 con imagen válida al no haber credenciales cargadas. **Subida real:** verificada por la usuaria con credenciales Cloudinary en local (2026-12-24). Pendiente: configurar `CLOUDINARY_*` en el entorno de deploy.

### Fase 5 — Extras (en curso desde 2026-12-23)

- **Favoritos — Implementado (2026-12-23):**
  - **Modelo:** `Favorite` (`id`, `userId`, `productId`, `createdAt`) con `@@unique([userId, productId])`, índice `(userId, createdAt)` y FK `onDelete: Cascade` a `User`/`Product`. Migración local `20261224010920_fase5_favorites` aplicada en PostgreSQL local; pendiente en Docker.
  - **Dominio/backend:** entidad `Favorite`, `FavoriteRepository`, `FavoriteRepositoryPrisma`, `FavoriteMapper`, DTOs; use cases `listFavorites`/`addFavorite`/`removeFavorite` (solo `CLIENT`, alta/baja idempotentes, `ProductNotFoundError` 404 si el producto no existe). Rutas `GET /favorites`, `POST /favorites/:productId`, `DELETE /favorites/:productId` con `authMiddleware` + `requireRole(CLIENT)`; la lista mapea a `ProductResponseDTO` incluyendo la mejor oferta activa. `favoriteRepository` sumado al container.
  - **Frontend:** `features/favorites` (`api`, hooks, `FavoriteButton`, `FavoritesPage`); corazón en `ProductCard` y botón en el detalle (oculto para ADMIN; anónimo va a login con `from`), página `/favoritos` protegida para CLIENT, links en navbar/menú y `canAccess`. Toggle optimista sobre la caché `["favorites"]` con rollback + invalidación; sin dependencias nuevas.
  - **Verificación:** dominio/backend build OK; backend 113 tests en 27 archivos (nuevo `favorite/favorites-fase5.test.ts`); frontend `tsc --noEmit`, lint, 49 tests en 8 archivos y smoke de API local `/favorites` (401 anónimo, 403 ADMIN, alta/idempotencia/listado/baja y 404 producto inexistente, limpiando el favorito de prueba). Build frontend OK junto con variantes en Fase 5; pendiente prueba manual en navegador.
- **Variantes — Implementado (2026-12-23):**
  - **Alcance confirmado con la usuaria:** una sola opción seleccionable por producto (p. ej. “Talle M” o “Blanca 350 ml”), con stock propio y precio propio opcional; `price = null` usa el precio base del producto.
  - **Modelo:** `Variant` pasa a `{ id, name, price Decimal(10,2)?, stock Int, productId }` con unique `(productId, name)` y cascade al borrar producto; `CartItem.variantId` nullable con FK cascade y unique `(cartId, productId, variantId)`. Migración local `20261224020000_fase5_variants` aplicada; pendiente en Docker.
  - **Dominio/backend:** entidad `Variant` (name/price/stock validados), `VariantRepository` + `VariantRepositoryPrisma`/`VariantMapper`; errores `VariantNotFoundError` (404) e `InvalidVariantError` (400). Variantes embebidas en `CreateProductDTO`/`UpdateProductDTO` (PATCH reemplaza el conjunto: actualiza con `id`, crea sin `id`, elimina omitidas) y `ProductResponseDTO` (por variante `price`, `effectivePrice`, `finalPrice`, `discount`, `stock`; producto con suma de stock y opción más barata como `finalPrice`). `resolveProductVariant` valida selección obligatoria, pertenencia y stock en carrito/checkout; las líneas se identifican por `productId` + `variantId`; ofertas/cupones se calculan sobre el precio efectivo de la opción; checkout guarda `variant { id, name }` en el snapshot `OrderItem` y descuenta/repone stock de la variante en la transacción; pedidos sin variantes conservan el comportamiento anterior.
  - **Frontend:** tipos `ProductVariant`/variante en carrito y pedido; selector `radiogroup` en detalle con precio/stock en vivo y envío de `variantId` al carrito (`addItem`/`updateItem`/`removeItem` con query `variantId`); carrito con key/acciones por línea y etiqueta “Opción”; `OrderItemsList` muestra la variante del snapshot; admin de productos con `useFieldArray` para agregar/quitar opciones (nombre, precio opcional vacío = base, stock) y validación zod; tarjetas muestran “Desde” cuando hay variantes.
  - **Verificación:** dominio/backend/frontend build OK; backend 120 tests en 28 archivos (nuevo `variants-fase5.test.ts` con 7 tests + error middleware); frontend tsc/lint, 54 tests en 8 archivos (schema de variantes, detalle+carrito con variante, alta/edición admin con opciones conservando ids, snapshot en pedido) y `npm run build`; smoke de API local (`/tmp/opencode/smoke-variants.mjs`) con alta de producto con 2 variantes, rechazo sin variante/inexistente, carrito con ambas líneas y stock por opción, override de precio, `409` por exceso de stock, checkout con snapshot/precios/descuento de stock por variante, cancelación con reposición y limpieza de datos temporales. Pendiente: prueba manual en navegador.
- **Reviews/valoraciones — Idea:** opiniones de clientes que compraron (1–5 estrellas + comentario opcional), promedio y lista en el detalle del producto, moderación admin. No iniciado.
- **Dashboard analítico — Idea:** métricas de ventas, productos más vendidos, ticket promedio, estados de pedidos y evolución temporal para decidir; postergado según pedido de la usuaria. No iniciado.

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

4. **Carrito incompleto — Implementado (Fase 2, 2026-12-23)**
   - Completados update cantidad, eliminar ítem, vaciar y `addItem` devolviendo `CartResponseDTO`; checkout en `/orders/checkout`. `getCartByUserId` sigue devolviendo 404 si no hay carrito. El frontend nuevo no usa localStorage para el carrito.

5. **Funciones sin backend**
   - Pedidos, stock, descuentos/cupones, imágenes, favoritos y variantes implementados en Fases 2–5. Siguen sin backend: `Stock` (comentado en Prisma), reviews, dashboard analítico, pagos y gestión de usuarios.

### Imágenes y almacenamiento (Implementado con Cloudinary en Fase 4, 2026-12-23)
- Decisión: no usar MinIO (self-hosted, necesita servidor + disco persistente, no encaja con deploy gratuito). Se eligió **Cloudinary** por free tier, optimización automática y subida firmada simple; el contrato `ImageStorage` permite cambiar de proveedor sin tocar catálogo, pedidos ni DB.
- Estado: ver “Fase 4 — Imágenes con Cloudinary”. Credenciales cargadas localmente en `.dev.env`/`.env` (ignorados por git) y subida real verificada en local (2026-12-24); falta configurar las mismas variables en el entorno de deploy.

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
