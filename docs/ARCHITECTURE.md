# Arquitectura

## Stack
- Node.js 22, TypeScript 5.9 (strict), pnpm 10 (workspaces: `domain`, `apps/*`).
- Backend: Express 5, cookie-parser, JWT (`jsonwebtoken`), bcryptjs, zod (validación), Prisma 7 + adapter-pg, PostgreSQL 17, multer 2 + Cloudinary (subida de imágenes), Vitest 4.
- Dominio compartido: `@forit/domain` (workspace).
- Frontend nuevo (`apps/frontend`, trackeado en rama `add_frontend`): React 19 + TypeScript strict + Vite 6 + React Router 7 + TanStack Query 5 + react-hook-form 7 + zod 4 + Tailwind 4 (tokens propios en `@theme`) + primitivas Radix + sonner + lucide-react. Tests con Vitest 4 + jsdom + Testing Library. El legacy quedó en `legacy/frontend-legacy/` (ignorado por git, referencia local).
- Infra local: Docker Compose (`postgres`, `migration`, `backend`, y `studio` en profile `admin`).

## Mapa de carpetas

```text
domain/src/                      @forit/domain — núcleo sin Express/Prisma
├── entities/                    User, Product, Category, Cart, CartItem, Order, OrderItem, Discount, Variant, Stock
├── ValueObjects/                Email, DNI, Money, Password, PasswordHash
├── repos/                       Interfaces de repositorio (contratos que implementa infra)
├── services/                    Interfaces de servicios + `discount-pricing.ts` (reglas de descuentos) + `image-storage.ts` (contrato de upload/borrado y validación de imágenes)
├── errors/                      types-errors.ts (errores de dominio)
├── utils/                       Entity base, tipos de repositorio
├── use-cases/                   LEGACY comentado (no se usa)
└── index.ts                     Barrel público de entidades, errores, repos, services, utils, VOs

apps/backend/src/
├── index.ts                     Express: json, cookieParser, monta /products /categories /users /carts /orders /discounts /uploads /favorites; puerto 3000
├── application/
│   ├── DTOs/                    DTOs de entrada/salida (product, user, category, cart, order, discount, favorite, upload, pagination)
│   └── use-cases/               Casos de uso activos (product, user, category, cart, order, discount, favorite, upload: subir/liberar/limpiar imágenes) + tests colocados
├── presentation/
│   ├── controllers/             Reciben Request/Response, validan con zod, inyectan repos, llaman use cases; responden con response DTOs (mappers)
│   │   └── middleware/          authMiddleware (cookie JWT → req.user), requireRole(rol...), uploadImageMiddleware (multer), errorHandler centralizado
│   ├── validation/              Schemas zod por recurso (common, product, category, user, cart, order, discount, favorite, upload) + tests
│   └── routes/                  Mapea método+path → authMiddleware/requireRole → controller
├── infra/
│   ├── prisma/                  schema.prisma, migrations/, prisma.ts (cliente), seed.ts
│   ├── generated/prisma/        Cliente generado por Prisma (ignorado por git)
│   ├── repos/                   Implementaciones Prisma de repos (product, variant, cart, order, discount, favorite, imageUpload) + mocks en repos/mocks/
│   ├── mappers/                 toDomain / toPrisma / toResponseDTO (o toSummaryDTO) por entidad
│   ├── services/                BcryptPasswordHasher, JwtTokenProvider, CloudinaryImageStorage (subida/borrado con invalidate; factory con fallback sin configurar) + mocks
│   └── container/               Instancias compartidas de repositorios (product, variant, cart, order, discount, category, favorite, imageUpload) y `imageStorage`
├── types/express.d.ts           Extiende Request con `user` (AuthenticatedUser)
├── index-test.ts                Script test:db
└── dist/                        Build (ignorado por git)

apps/frontend/src/               React 19 + TS strict (nuevo; rama add_frontend)
├── main.tsx                     Monta QueryClientProvider + RouterProvider + Toaster
├── app/
│   ├── routes.tsx               Árbol de rutas (layouts anidados + guards + errorElement)
│   ├── router.tsx               createBrowserRouter(routes)
│   ├── RootLayout.tsx           Envuelve las rutas con AuthProvider
│   ├── query-client.ts          QueryClient (staleTime, reintentos solo 5xx/red)
│   ├── layouts/                 PublicLayout, AuthLayout, AdminLayout
│   └── pages/                   ForbiddenPage (403), NotFoundPage (404), RouteErrorPage
├── features/
│   ├── auth/                    AuthProvider, auth-context, use-auth, guards, api, schemas, routing, Login/Register
│   ├── catalog/                 api, hooks (useProducts/useProduct/useCategories/useBestSellers), ProductCard/Image/Filters/GridSkeleton, carruseles (CategoryCarousel/ProductCarousel/CategoryProductsSection), CatalogPage/ProductDetailPage
│   ├── cart/                    api (crear/agregar/actualizar/eliminar/vaciar/cupón/ver), hooks, AddToCartButton, CartBadge, CartPage editable con cupón y desglose
│   ├── orders/                  api, hooks (useMyOrders/useAdminOrders/useUpdateOrderState), order-status, OrderItemsList/OrderTotals, MyOrdersPage, AdminOrdersPage, detalle cliente/admin
│   ├── marketing/               api/hooks de ofertas y cupones públicos, OffersPage (`/ofertas`), CouponsPage (`/cupones`)
│   ├── account/                 api (update perfil/changePassword), schemas, ProfileForm, PasswordForm, AccountPage
│   ├── favorites/               API/hooks/componente de corazón y página `/favoritos` (toggle optimista con TanStack Query)
│   └── admin/                   dashboard (productos/categorías/descuentos/pedidos), products (CRUD + stock + subida de imagen principal y por variante con preview/liberación de pendientes), categories (CRUD + dialog), discounts (CRUD de ofertas/cupones)
├── shared/
│   ├── api/                     client.ts (fetch + ApiError + handler 401), types.ts (DTOs), query-keys.ts
│   ├── lib/                     cn(), format (money/fecha/iniciales)
│   └── ui/                      Sistema propio: Button, Input, Select, Field, Card, Badge, Dialog, ConfirmDialog, DropdownMenu, Avatar, Table, Pagination, Skeleton, Spinner, EmptyState, ErrorState, PageHeader, Logo
├── styles/globals.css           Tailwind 4 + tokens @theme + animaciones CSS
└── test/setup.ts                jest-dom + cleanup
legacy/frontend-legacy/          Frontend legacy archivado (ignorado por git; solo referencia)
apps/backend/src/                ver mapa de arriba (index.ts → presentation → application → infra/Prisma)
docker/postgres/init/            01-create-roles.sh: crea forit_app (DML), forit_migrator (DDL), forit_admin (ALL)
```

## Flujo de una petición

```text
HTTP request
  → index.ts (montaje de rutas)
  → presentation/routes/*.routes.ts      (endpoint + authMiddleware y requireRole si es protegida)
  → presentation/controllers/*.controller.ts
      - toma req.user / req.body / req.params / req.query
      - valida y parsea con un schema zod (@presentation/validation) → DTO de entrada (@app/DTOs)
      - inyecta dependencias: { productRepository } desde infra/container o instanciadas en el controller
      - llama al caso de uso
      - responde con response DTO plano vía mapper (nunca la entidad cruda)
  → application/use-cases/*/*.ts
      - valida actor/rol, construye entidades/VOs del dominio
      - opera contra interfaces de repositorio
  → infra/repos/*-repo-implementation.ts
      - Prisma + mapper toDomain/toPrisma
  → PostgreSQL

Errores: los controllers no hacen try/catch; Express 5 reenvía el error (incluido `ZodError` síncrono dentro de un handler async)
al errorHandler central (presentation/controllers/middleware/error.middleware.ts), que mapea errores de dominio (@forit/domain)
y de validación a status HTTP (400/401/403/404/409/500; 502/503 para fallas/ausencia de configuración del storage de imágenes). Si `res.headersSent`, delega con `next(error)`.
```

Respuesta: el controller devuelve JSON (o 204) con un response DTO plano (no la entidad con campos privados).

## Responsabilidades y dónde buscar

| Necesito... | Buscar en |
|---|---|
| Endpoint HTTP / middleware / status codes | `apps/backend/src/presentation/` |
| Regla de negocio de un caso de uso | `apps/backend/src/application/use-cases/<entidad>/` |
| Entidad, Value Object, error de dominio | `domain/src/entities/`, `ValueObjects/`, `errors/types-errors.ts` |
| Contrato de persistencia | `domain/src/repos/` |
| Consulta Prisma concreta | `apps/backend/src/infra/repos/` |
| Conversión dominio ↔ Prisma | `apps/backend/src/infra/mappers/` |
| Tablas, relaciones, enums | `apps/backend/src/infra/prisma/schema.prisma` |
| JWT / hash / token | `apps/backend/src/infra/services/` |
| Roles y permisos de DB / Docker | `docker-compose.yml`, `docker/postgres/init/01-create-roles.sh` |
| UI React | `apps/frontend/src/` (nuevo; `features/*`, `app/layouts`, `shared/ui`) |
| Endpoint / contrato que consume el front | `docs/API.md` y `shared/api/types.ts` |

## Decisiones y particularidades importantes

- **Aliases backend:** `@app/*`, `@infra/*`, `@presentation/*` (tsconfig y vitest.config). Imports relativos a archivos compilados usan extensión `.js`.
- **@forit/domain se consume compilado:** `main: dist/index.js`. Cambios en `domain/src` no se reflejan en backend hasta `pnpm --filter @forit/domain build`.
- **Use cases viven en backend**, no en domain (los de `domain/src/use-cases` están comentados). `domain/src/index.ts` no exporta use-cases.
- **Casos de uso con inyección manual:** cada use case recibe `{ repo }` y payload `{ actor, dto }`; no hay framework de DI. `infra/container/repositories.ts` cubre product, cart, order, discount y category; user controller instancia sus repos/servicios.
- **Auth:** login setea cookie httpOnly `access_token` con JWT; `authMiddleware` verifica y setea `req.user = { userId, role }`. `requireRole(...roles)` rechaza temprano con 401/403 en rutas; además los use cases siguen validando `actor.role` como invariante (ADMIN para productos/categorías/gestión de usuarios; CLIENT para carrito).
- **Entidades:** constructor con validaciones (ej. `Product.validateName`, `Email`, `DNI`, `Money`); setters como `changeName()`.
- **Errores:** centralizados en `errorHandler` (`error.middleware.ts`): `ZodError` → 400 con `{ message: "Validation error", errors: [{ field, message }] }`; not found (usuario/producto/categoría/carrito/ítem/pedido/descuento) → 404; already exists (incluido código de descuento duplicado) → 409; `InsufficientStockError` → 409; `CartEmptyError`/`InvalidOrderStateError`/`PasswordReuseError`/`InvalidDiscountError`/`InvalidCouponError`/`InvalidImageError` → 400; `ImageUploadError`/`ImageDeleteError` → 502; `ImageStorageNotConfiguredError` → 503; `IncorrectPasswordError` → 401; `UnauthorizedError` (rol) → 403; JSON inválido → 400; desconocido → 500 (se loguea). Los 5xx mapeados y los desconocidos se loguean. Las rutas inexistentes responden 404 JSON.
- **Validación (zod):** schemas en `presentation/validation/*.schema.ts`; cada controller hace `schema.parse(req.body | req.params | req.query)` y pasa el resultado tipado al use case. Validar en presentación evita acoplar `domain`/`application` a zod y devuelve 400 antes de tocar repos. Reglas HTTP (paginación, refinamientos de filtros, mensajes) viven en schemas; invariantes de negocio siguen en entidades/VOs/use cases.
- **Paginación:** `Repository.getAll(filters, { skip, take })` en `domain/src/utils/types/repository.ts` devuelve `{ items, total }`. Query `page` (default 1), `limit` (default 20, max 100); DTOs `PaginationQueryDTO`/`PaginatedResponseDTO<T>` en `application/DTOs/pagination.dto.ts`; los controllers responden `{ items, total, page, limit }` con `items` mapeados a response DTO. Repos Prisma usan `findMany` + `count` con `orderBy` estable.
- **Modelo Prisma:** User (role ADMIN/CLIENT, passwordHash), Product (price Decimal 10,2, stock Int default 0, `imagePublicId` nullable), Category, Variant (`name`, `price` Decimal 10,2 nullable = usa precio base, `stock` Int, `imageUrl`/`imagePublicId` nullable, `productId` cascade, unique `productId+name`), ImageUpload (`publicId` @unique, `url`, `createdAt` indexado; subidas aún no asociadas), Discount (PERCENTAGE/FIXED_AMOUNT, `value` Decimal 10,2, `code` String? @unique, `active`, `dateFrom`/`dateTo`, M2M con productos y categorías), Favorite (userId+productId únicos, `createdAt`, cascade al borrar usuario/producto), Cart 1-1 User (`couponCode`), CartItem (`variantId` nullable con cascade, unique `cartId+productId+variantId`), Order (state, `subtotal`/`offerDiscount`/`couponDiscount`/`total`, `couponCode`, `couponSnapshot` Json, índices userId/date), OrderItem (snapshot Json con `originalPrice`/`discountApplied`/`variant { id, name }`, índice orderId). `OrderState` = `PENDING|ACCEPTED|READY|CANCELED|DELIVERED`. `Stock` (variantes/sucursales) sigue comentado.
- **Pedidos (Fase 2 + detalle 2026-12-23):** `OrderRepositoryPrisma.createFromCart` ejecuta en `$transaction` el descuento condicional de stock por producto (`updateMany where stock >= quantity` → si count 0 lanza `InsufficientStockError`), crea `Order` + `OrderItem` con snapshot, y vacía ítems y cupón del carrito. `updateState` carga el pedido, aplica transiciones del dominio (`Order.changeState`) y repone stock si pasa a `CANCELED`. Los errores de dominio revierten la transacción. Las consultas incluyen `user` (`name`/`email`) y `OrderMapper` los expone como `customerName`/`customerEmail`; `getOrderById` permite dueño o `ADMIN` y devuelve `404` para pedidos ajenos.
- **Descuentos (Fase 3, 2026-12-23):** entidad `Discount` con `code` opcional: `code = null` → oferta automática; con código → cupón canjeable en el carrito. Cálculo centralizado en `domain/src/services/discount-pricing.ts`: por ítem se elige la **mejor** oferta automática vigente (no se acumulan ofertas); luego un cupón por pedido se aplica sobre el subtotal ya descontado de los ítems elegibles, topeado al subtotal elegible y con total nunca negativo. `resolveCartPricing`/`toCartResponse` calculan los precios en cada respuesta de carrito; `POST /carts/applyCoupon` valida y guarda `Cart.couponCode` (un cupón por carrito). `checkout` recalcula ofertas+cupón, revalida el cupón (`InvalidCouponError` 400 si venció/no aplica) y persiste snapshots por ítem (`originalPrice`, `discountApplied`), totales del pedido (`subtotal`, `offerDiscount`, `couponDiscount`, `couponCode`) y `couponSnapshot`. Las consultas de productos calculan `finalPrice`/`discount` con la mejor oferta automática. CRUD admin + endpoints públicos `/discounts/offers` y `/discounts/coupons`. Seed agrega 4 descuentos demo idempotentes.
- **Imágenes (Fase 4, 2026-12-23; ampliado 2026-12-27):** proveedor **Cloudinary** (se descartó MinIO por requerir servidor/disco persistente). Dominio: `ImageStorage` (`uploadImage` → `{ url, publicId }`, `deleteImage(publicId)`), `validateImageUpload` (JPEG/PNG/WebP, 5 MB, firma real del archivo) y errores `InvalidImageError`/`ImageUploadError`/`ImageDeleteError`/`ImageStorageNotConfiguredError`. Backend: `POST /uploads/images` (ADMIN, `multipart/form-data`, campo `image`) con multer en memoria; `uploadImage` valida rol/archivo, sube con `CloudinaryImageStorage` (carpeta `forit/products`, resize 1200×1200 con `crop: limit`, URL con `q_auto,f_auto`), registra la subida en `ImageUpload` y responde `{ url, publicId }`; si falla el registro intenta borrar el asset. `DELETE /uploads/images?publicId=...` (ADMIN) libera un upload pendiente: si está referenciado por producto/variante solo borra la fila; si no, borra el asset con `invalidate: true`. La factory devuelve `UnconfiguredImageStorage` si faltan `CLOUDINARY_CLOUD_NAME`/`CLOUDINARY_API_KEY`/`CLOUDINARY_API_SECRET`, así el backend arranca sin credenciales y responde `503` al intentar subir/borrar. `Product.imageUrl`/`Product.imagePublicId` y `Variant.imageUrl`/`Variant.imagePublicId` persisten las imágenes; toda imagen nueva/no vacía enviada al crear/actualizar producto exige un `imagePublicId` que exista como upload pendiente y coincida con la URL (las imágenes legacy/seed sin `publicId` se conservan si el `PATCH` no cambia su `imageUrl`; no se admiten URLs manuales nuevas). `createProduct`/`updateProduct`/`deleteProduct` consumen pendientes usados y borran best-effort los assets reemplazados/eliminados después de persistir (un fallo de Cloudinary se loguea y no revierte la operación). `cleanupAbandonedImages` (TTL 24 hs) corre al arrancar y cada hora para borrar assets abandonados no referenciados. Frontend admin: solo subida con validación cliente (sin campo de URL manual), preview (`ProductImage`) y quitar para producto y por variante; `Field` admite icono `i` con tooltip accesible para explicar cada campo y el funcionamiento del precio/stock base; los uploads provisionales se liberan al reemplazar/quitar/cancelar/desmontar/`pagehide` mediante `releaseUploadedImage` (`keepalive`); `api.postForm` envía `FormData` sin forzar JSON. Migración local `20261224032153_variant_images_cleanup`; pendiente en Docker.
- **Home estilo marketplace y lo más vendido (2026-12-28):** `GET /products/best-sellers?limit=N` (público, `1..20`, default `8`) suma unidades vendidas de `OrderItem` en pedidos no cancelados (`ProductRepository.getBestSellers` con `$queryRaw`, devuelve productos existentes con ofertas/variantes mapeadas igual que el catálogo). Frontend `CatalogPage`: sin filtros muestra home de descubrimiento (hero compacto, carrusel de categorías, carrusel de ofertas, carrusel “Lo más vendido” y carruseles por categoría con “Ver todo”, sin catálogo/grilla al pie); con `q`, `cat`, `min` o `max` muestra vista de resultados con grilla, paginación y `CatalogFilters` como sidebar sticky de precio en desktop y panel “Filtros” en mobile (sin buscador ni chips de categoría duplicados; la categoría se elige desde el navbar). Carruseles propios sin dependencias (`shared/ui/carousel.tsx` con scroll-snap, flechas y swipe nativo).
- **Imágenes por variante y limpieza (Fase 5.3, 2026-12-27):** cada `Variant` tiene `imageUrl` opcional con fallback a la imagen principal del producto. `ProductResponseDTO.variants[].imageUrl` expone la imagen de la opción; carrito (`cart-response`) y snapshot de pedido (`checkout`) usan `variant.imageUrl ?? product.imageUrl`. Detalle muestra la imagen de la variante seleccionada si existe. Sin videos (decisión de la usuaria). El borrado de assets en Cloudinary al reemplazar/quitar/eliminar imágenes es automático y best-effort; las subidas abandonadas del formulario se limpian por endpoint de liberación y por TTL en backend.
- **Variantes (Fase 5, 2026-12-23):** una sola opción seleccionable por producto (p. ej. “Talle M”), con `stock` propio y `price` opcional que hereda del producto si es `null`. Dominio: entidad `Variant`, `VariantRepository` y errores `VariantNotFoundError`/`InvalidVariantError`. Backend: `VariantRepositoryPrisma`/`VariantMapper`, variantes embebidas en `CreateProductDTO`/`UpdateProductDTO` y `ProductResponseDTO` (precio/precio final/stock por opción y suma de stock en el producto), `resolveProductVariant` para validar selección/stock/precio en carrito y checkout; `CartItem` distingue líneas por `productId+variantId`; el descuento se aplica al precio efectivo de la opción; checkout guarda `variant` en el snapshot y descuenta/repone stock de la variante. Frontend: selector de opción en detalle con precio/stock en vivo, líneas de carrito y pedido con variante, formulario admin con filas de opciones (nombre, precio opcional, stock), y tarjeta/detalle con “Desde” cuando hay variantes. Migración local `20261224020000_fase5_variants`; pendiente en Docker.
- **Favoritos (Fase 5, 2026-12-23):** `Favorite` (entidad/repo en dominio), `FavoriteRepositoryPrisma`, use cases `listFavorites`/`addFavorite`/`removeFavorite` (solo `CLIENT`, alta/baja idempotentes), rutas `GET /favorites`, `POST /favorites/:productId`, `DELETE /favorites/:productId` (requireRole CLIENT además del invariante en use cases). La lista devuelve `ProductResponseDTO` con ofertas activas resueltas en controller. Migración local `20261224010920_fase5_favorites`; pendiente aplicarla en Docker. Frontend: `features/favorites` con `FavoriteButton` (corazón en catálogo/detalle/home, redirige a login si es anónimo, oculto para ADMIN), `/favoritos`, actualización optimista + invalidación de `["favorites"]`, links en navbar y menú de usuario.
- **Entidades/dominio sin cablear al backend:** Stock (variantes/sucursales) sigue comentado en Prisma y sin cablear. User, Product, Category, Variant, Cart, Order, Discount, Favorite e ImageStorage sí están cableados.
- **Tests backend:** `pnpm --filter backend test` corre las 29 suites activas (129 tests). `vitest.config.ts` excluye `dist/**`; `tsconfig.json` excluye `src/**/*.test.ts` del build.
- **Prisma:** cliente generado en `src/infra/generated/prisma` (ignorado). Migraciones en `src/infra/prisma/migrations`. Docker usa `forit_migrator` para `migrate deploy` y `forit_app` para el backend; `studio` usa `forit_admin` en 127.0.0.1:5555.
- **Seed:** `src/infra/prisma/seed.ts` (idempotente) crea admin/cliente demo, categorías, productos y descuentos demo. Requiere `SEED_ADMIN_PASSWORD` y `SEED_CLIENT_PASSWORD` (emails con default `admin@tienda.local` / `cliente@tienda.local`); comando `pnpm --filter backend seed` o `prisma db seed`. Detalle en `docs/API.md`.
- **Frontend nuevo (2026-12-20, polish + Fase 2 + Fase 3 + Fase 4 + Fase 5 favoritos y variantes 2026-12-23 + imágenes por variante 2026-12-27):** plantilla de ecommerce genérica configurable con `VITE_STORE_NAME` (default `Mi Tienda`), sin marca/curso ni copy de tecnología fija; home con secciones de productos por categoría, navbar con buscador y dropdown de categorías; `/ofertas` muestra ofertas automáticas públicas (`GET /discounts/offers`) con alcance y vigencia, y `/cupones` muestra cupones activos (`GET /discounts/coupons`) con código copiable; auth con panel lateral animado según `/login` o `/registro`. Rutas en minúscula con layouts anidados (`/`, `/productos/:id`, `/ofertas`, `/cupones`, `/login`, `/registro`, `/carrito`, `/favoritos`, `/mi-cuenta`, `/mis-pedidos`, `/mis-pedidos/:id`, `/admin`, `/admin/productos`, `/admin/productos/nuevo`, `/admin/productos/:id/editar`, `/admin/categorias`, `/admin/descuentos`, `/admin/descuentos/nuevo`, `/admin/descuentos/:id/editar`, `/admin/pedidos`, `/admin/pedidos/:id`, `/sin-permiso`, 404). `AuthProvider` hidrata una sola vez con `GET /users/me` (200 auth, 401 anónimo, 5xx/red error con reintento) y registra `setUnauthorizedHandler` en `shared/api/client.ts`: 401 limpia sesión/cache y va a `/login?from=...`; 403 muestra `/sin-permiso` sin logout; las llamadas de auth usan `skipAuthRedirect`. Sin Redux ni contextos de carrito/filtros: TanStack Query para servidor, `searchParams` para filtros/paginación. Catálogo y detalle muestran `finalPrice`, precio original tachado y badge de oferta; los descuentos siempre los calcula el backend. Carrito server-side: 404 de `getByUserId` = vacío; alta on demand (`create` tolerando 409 + `addItem`); cantidades editables, eliminar, vaciar, aplicar/quitar cupón (`POST /carts/applyCoupon`, `DELETE /carts/removeCoupon`), desglose de subtotal/ofertas/cupón/total y aviso si el cupón guardado no aplica; checkout devuelve/actualiza el carrito cacheado (`queryKeys.cart`); stock visible y validado en UI (backend autoridad). `features/orders` cubre `POST /orders/checkout`, `GET /orders/myOrders` (CLIENT), `GET /orders/getById/:id` para detalle individual (cliente dueño o `ADMIN`), `GET /orders` + `PATCH /orders/updateState/:id` (ADMIN) con filtro de estado/paginación en URL y transiciones válidas; checkout redirige a `/mis-pedidos`; `/mis-pedidos` y `/admin/pedidos` enlazan a sus páginas de detalle con ítems, descuentos snapshot, desglose de totales, estado y (admin) datos del cliente/cambio de estado. Admin de descuentos: listado con búsqueda/filtro tipo/paginación en URL, alta/edición con zod (tipo, valor, código opcional, vigencia, activo y alcance por categorías/productos) y borrado con confirmación; invalida descuentos, productos y carrito al mutar. La navbar pública ofrece “Favoritos” y “Mis pedidos” a clientes autenticados; el corazón de favoritos aparece en las tarjetas y en el detalle (oculto para ADMIN, redirige a login si es anónimo). Admin de productos: permite subir imagen principal y una imagen opcional por variante (JPEG/PNG/WebP hasta 5 MB) con preview y quitar, sin URL manual; la subida llama `POST /uploads/images` (devuelve `url` + `publicId`) y los uploads provisionales se liberan con `DELETE /uploads/images?publicId=...` al reemplazar/quitar/abandonar el formulario (`keepalive` en `pagehide`). Variantes: el formulario admin administra opciones del producto (nombre, precio propio opcional con fallback al precio base indicado en el placeholder, stock, imagen opcional) y el detalle muestra botones de opción con precio/stock en vivo y la imagen de la opción seleccionada (fallback a la principal); el carrito y los pedidos identifican cada línea por `productId` + variante, muestran el nombre de la opción y usan su imagen con fallback; las tarjetas indican “Desde” el precio de la opción más barata. Seguridad: cookie httpOnly (token nunca en JS), sin localStorage, sin `dangerouslySetInnerHTML`/TinyMCE; `imageUrl` solo http/https o vacío con fallback; el backend valida firma real del archivo, no confía en el MIME del navegador. Guards solo UX; el backend sigue siendo autoridad. El legacy quedó en `legacy/frontend-legacy/` (ignorado) y `npm install` del frontend corre dentro de `apps/frontend` con lockfile propio (raíz sin `workspaces`, pnpm workspace limitado a `domain` + `apps/backend`). Ver `docs/API.md`, `docs/implementacion.md` y `docs/CURRENT_TASK.md`.
- **Tests del frontend:** Vitest + jsdom + Testing Library con `fetch` mockeado (`vi.stubGlobal`): routing, `shared/api/client` (incluido `postForm` multipart), `app/routes.test.tsx` (incluye `/favoritos` y quitar favorito), auth/schemas, admin/products/schemas (incluida validación de imagen), admin/discounts/schemas, orders/order-status, orders/order-discounts (57 tests). No hay e2e ni CI.
- No hay tests e2e ni CI de pruebas; verificación funcional manual.

## Endpoints actuales (montados en index.ts)

| Prefijo | Públicos | Protegidos (cookie JWT) |
|---|---|---|
| `/products` | `GET /`, `GET /getById/:id` | `POST /create`, `PATCH /update/:id`, `DELETE /delete/:id` |
| `/categories` | `GET /`, `GET /getById/:id` | `POST /create`, `PATCH /update/:id`, `DELETE /delete/:id` |
| `/users` | `POST /register`, `POST /login`, `POST /logout` | `GET /me` (autenticado); `GET /`, `GET /getById/:id`, `DELETE /delete/:id` (ADMIN); `PATCH /update/:id` (propio o ADMIN); `PATCH /changePassword` (propio) |
| `/carts` | — | `GET /` (ADMIN); `POST /create`, `POST /addItem`, `PATCH /updateItem`, `DELETE /removeItem/:productId`, `POST /clear`, `POST /applyCoupon`, `DELETE /removeCoupon`, `GET /getByUserId` (CLIENT) |
| `/orders` | — | `POST /checkout`, `GET /myOrders` (CLIENT); `GET /` (ADMIN, filtro `state`); `GET /getById/:id` (propio o ADMIN); `PATCH /updateState/:id` (ADMIN) |
| `/discounts` | `GET /offers`, `GET /coupons` | `GET /`, `GET /getById/:id`, `POST /create`, `PATCH /update/:id`, `DELETE /delete/:id` (ADMIN) |
| `/uploads` | — | `POST /images` (ADMIN, `multipart/form-data`, campo `image`); `DELETE /images?publicId=...` (ADMIN, liberar upload pendiente) |
| `/favorites` | — | `GET /`, `POST /:productId`, `DELETE /:productId` (CLIENT) |

Notas de contrato: respuestas planas vía DTOs (`ProductResponseDTO` con `finalPrice`/`discount`/`stock`, `CategoryResponseDTO`, `UserResponseDTO = { id, name, email, role }`, `CartSummaryResponseDTO`, `CartResponseDTO` con desglose de descuentos y cupón, `OrderResponseDTO` con totales y snapshots de descuentos, `DiscountResponseDTO`). Los listados devuelven el envelope paginado `{ items, total, page, limit }` (`page=1`, `limit=20`, máximo `100`). Ver detalle de endpoints, validaciones y errores en `docs/API.md`.

## Comandos y entorno

- Backend dev: `pnpm --filter backend run dev` (lee `.dev.env` vía `--env-file`).
- Frontend dev: `cd apps/frontend && npm run dev` (Vite en 5173, proxy `/api` → 3000).
- Frontend build/lint/tests: `npm run build`, `npm run lint`, `npm run test` dentro de `apps/frontend`.
- Seed: `pnpm --filter backend seed` (lee `.dev.env`; requiere `SEED_ADMIN_PASSWORD` y `SEED_CLIENT_PASSWORD`).
- Docker Compose lee `.env`; ver `.example.env`. El backend Docker recibe `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET` desde `.env`.
- Orden de build Docker: instalar deps → build domain → prisma generate → build backend → imagen producción con `forit_app`.
- Frontend no está incluido en `docker-compose.yml`.
