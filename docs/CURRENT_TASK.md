# Tarea actual

## Objetivo

Fase 5 — Extras:
- **5.1 Favoritos:** implementado y verificado en local (2026-12-23).
- **5.2 Variantes:** implementado y verificado en local (2026-12-23): una sola opción seleccionable por producto, con stock propio y precio propio opcional (fallback al precio base del producto).
- **Reviews/valoraciones y dashboard analítico:** postergados según pedido de la usuaria.

Los cambios de Fase 5 (favoritos + variantes) quedaron incorporados a `add_frontend`.

## Estado de la rama y el entorno (2026-12-23)

- Rama `add_frontend`; Fase 4 commiteada en `6e80ccb` y Fase 5 (favoritos + variantes) incorporada el 2026-12-24.
- Desarrollo local con PostgreSQL local `for_it`/`sofi`.
- Migraciones locales aplicadas: `20261224010920_fase5_favorites` (tabla `Favorite`) y `20261224020000_fase5_variants` (columnas `Variant.price/stock`, `CartItem.variantId`, índices únicos y FKs). Prisma Client regenerado.
- Docker/PostgreSQL 17/roles `forit_*` siguen pospuestos; ambas migraciones de Fase 5 quedan pendientes en Docker.
- Hay servidores de desarrollo locales levantados en terminales de la usuaria (backend watch en puerto 3000 y Vite en 5173); no se cerraron.

## Implementado — Favoritos (5.1)

### Dominio (`@forit/domain`)

- `domain/src/entities/favorite.ts`: entidad `Favorite` (`userId`, `productId`, `createdAt`).
- `domain/src/repos/favorite-repository.ts`: `FavoriteRepository` (`getByUserId`, `findByUserAndProduct`, `save`, `deleteByUserAndProduct`).

### Backend

- Prisma: modelo `Favorite` con `@@unique([userId, productId])`, índice `(userId, createdAt)` y FK `onDelete: Cascade` a `User`/`Product`; relaciones `favorites` en ambos. Migración `20261224010920_fase5_favorites`.
- `infra/repos/favorite-repo-implementation.ts` + `infra/mappers/favorite.mapper.ts`; `favoriteRepository` en `infra/container/repositories.ts`.
- Use cases `application/use-cases/favorite/`: `listFavorites`, `addFavorite`, `removeFavorite` (solo `CLIENT`, alta/baja idempotentes, `404` si el producto no existe).
- Presentación: `favorite.controller.ts`, `favorite.routes.ts`, `favorite.schema.ts`; montado `/favorites` en `index.ts`.
  - `GET /favorites` (CLIENT) → `{ items: ProductResponseDTO[], total }` con mejor oferta activa calculada en controller.
  - `POST /favorites/:productId` (CLIENT) → `201 { productId, createdAt }` / `404`.
  - `DELETE /favorites/:productId` (CLIENT) → `204`.

### Frontend (`apps/frontend`)

- `features/favorites/api.ts`, `hooks/use-favorites.ts` (toggle optimista con rollback e invalidación), `components/FavoriteButton.tsx` (oculto para ADMIN; anónimo va a login con `from`), `pages/FavoritesPage.tsx`.
- `ProductCard` con corazón superpuesto; `ProductDetailPage` con botón de favoritos.
- `app/routes.tsx`: `/favoritos` protegida para CLIENT; `features/auth/routing.ts`: `canAccess` contempla `/favoritos`.
- Navbar (`PublicLayout`) y `UserMenu`: links de favoritos para CLIENT; `queryKeys.favorites`.

## Implementado — Variantes (5.2)

### Dominio (`@forit/domain`)

- `domain/src/entities/variant.ts`: `Variant` (`name`, `price: Money | null`, `stock`, `productId`), validaciones de nombre/stock/precio; `variantMock`.
- `domain/src/errors/types-errors.ts`: `VariantNotFoundError`, `InvalidVariantError`.
- `domain/src/repos/variant-repository.ts`: `VariantRepository` (`getByIds`, `getByProductId`, `getByProductIds`, `getAll`, `save`, `delete`).
- `Cart`/`CartItem`: identidad de línea por `productId` + `variantId`; `Order`/`ProductInOrder`: snapshot `variant?: { id, name }`.
- `domain/src/services/discount-pricing.ts`: `variantId` en líneas; el descuento se calcula sobre el precio efectivo de la opción.

### Backend

- Prisma: `Variant` `{ name, price Decimal(10,2)?, stock Int @default(0), productId }` con unique `(productId, name)` y FK cascade; `CartItem.variantId` nullable con relación cascade y unique `(cartId, productId, variantId)`. Migración `20261224020000_fase5_variants` aplicada en local y Prisma Client regenerado.
- `VariantMapper`, `VariantRepositoryPrisma` y `variantRepository` en el container; mock de tests `mock-variant-repo.ts`.
- Productos: DTOs de entrada/salida con `variants`; `ProductMapper.toResponseDTO` devuelve por opción `price`, `effectivePrice`, `finalPrice`, `discount`, `stock` y en el producto suma de stock y `finalPrice` de la opción más barata. `createProduct`/`updateProduct` validan nombres únicos y sincronizan opciones (crear/actualizar/eliminar); schema zod valida `variants` (máx. 50).
- `resolveProductVariant`: si el producto tiene variantes exige `variantId` (`400 InvalidVariantError`), valida pertenencia (`404 VariantNotFoundError`) y resuelve precio (`variant.price ?? product.price`) y stock de la variante.
- Carrito: `addItemToCart`, `updateCartItemQuantity`, `removeCartItem`, `clearCart`, `getCartByUserId`, `applyCoupon`, `removeCouponFromCart` reciben `variantRepository`; endpoints aceptan `variantId` (query en `DELETE /carts/removeItem/:productId`); `cart-response` devuelve `variantId`/`variant` cuando corresponde.
- Checkout/pedidos: valida variante y stock; `checkout` guarda `variant` en el snapshot; `OrderRepositoryPrisma.createFromCart` descuenta stock de la variante (o del producto si no hay variante); `updateState(CANCELED)` repone stock de la variante; `OrderMapper` parsea el snapshot. Productos sin variantes conservan el comportamiento anterior.
- Error middleware: `VariantNotFoundError` → `404`, `InvalidVariantError` → `400`.

### Frontend (`apps/frontend`)

- Tipos `ProductVariant`, `ItemVariantSnapshot` y variante en `Product`, `CartItem` y `OrderItem`.
- `ProductDetailPage`: selector `radiogroup` de opciones con precio/stock en vivo, selección inicial de la primera opción con stock, precio original/descuento por opción y envío de `variantId` a `AddToCartButton`.
- `ProductCard`: muestra “Desde” el precio de la opción más barata cuando hay variantes.
- Carrito: `api.ts`/`use-cart.ts` envían `variantId` en add/update/remove; `CartPage` usa key y acciones por `productId` + variante, muestra “Opción: …” y labels accesibles con variante.
- Admin de productos: `schemas.ts` valida filas de opciones (nombre único, precio opcional vacío = precio base, stock entero ≥ 0); `ProductFormPage` usa `useFieldArray` para agregar/quitar opciones y envía `variants` en create/update; `api.ts` tipa `ProductVariantInput`.
- `OrderItemsList`: key por `productId` + variante y muestra `· nombre variante`.

## Verificación (2026-12-23)

- `pnpm --filter @forit/domain build`: **OK**.
- `pnpm --filter backend build`: **OK**.
- Backend tests: **120 passed en 28 archivos** (nuevo `variants-fase5.test.ts` con 7 tests: creación con variantes/precio fallback, nombres duplicados/rol, update sync, carrito con líneas por variante/stock/precio, checkout snapshot, respuesta de producto y pricing; más expectativas de errores de variante en middleware).
- Smoke de API local de variantes (`/tmp/opencode/smoke-variants.mjs`): alta de producto con 2 opciones, respuesta pública con variantes, `400` sin variante, `404` variante inexistente, dos líneas de carrito con precios/stock por opción, actualización de cantidad, `409` por exceso de stock, checkout con snapshot y stock descontado por variante, cancelación con stock repuesto y limpieza de producto/pedido temporales.
- Smoke de API local `/favorites` (`/tmp/opencode/smoke-favorites.mjs`): 401 anónimo, 403 ADMIN, alta/listado/idempotencia/baja y 404 producto inexistente; favorito de prueba eliminado.
- Frontend: `npx tsc --noEmit` **OK**, `npm run lint` **OK**, `npm run test` **54 tests passed en 8 archivos** (nuevos casos de schema de variantes, detalle + selector + addToCart con `variantId`, alta y edición admin con opciones conservando ids y render de variante en pedido), `npm run build` **OK** (warning conocido de chunk >500 kB y comentarios de zod).
- Cloudinary: credenciales cargadas en `.dev.env`/`.env` (ignorados por git) y subida real de imagen verificada por la usuaria en local (2026-12-24).
- Temperatura: corridas secuenciales controladas; picos ~50–53 °C, sin superar 60 °C.

## Pendiente / no verificado

- **Prueba manual en navegador:** favoritos y variantes (alta/edición de opciones en admin, selector en detalle, carrito/pedido con variante, stock/checkout/cancelación), además de flujos de fases anteriores.
- **Reviews y dashboard analítico:** definir más adelante.
- **Commit/push de Fase 5 (favoritos + variantes):** requiere pedido explícito de la usuaria (seguimiento en inglés).
- **Docker/PostgreSQL 17/roles `forit_*` y migraciones acumuladas** (`20261224010920_fase5_favorites`, `20261224020000_fase5_variants`): siguen pendientes.
- **Producción/Cloudinary:** pasar `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET` en el entorno de deploy (el `.env` local no se commitea).
- **Fase 0.7:** falta test de integración automatizado con DB; sin e2e ni CI.

## Próximos pasos

1. Probar manualmente favoritos y variantes en navegador contra el backend local.
2. Si la usuaria lo pide, commitear y pushear Fase 5 en `add_frontend` (mensajes en inglés).
3. Retomar Docker/PostgreSQL 17 con las migraciones nuevas o seguir con Fase 0.7 (integración con DB) / reviews / dashboard según prioridad.
