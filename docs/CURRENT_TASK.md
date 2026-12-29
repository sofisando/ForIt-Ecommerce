# Tarea actual

## Objetivo

Fase 5 — Extras:
- **5.1 Favoritos:** implementado y verificado en local (2026-12-23).
- **5.2 Variantes:** implementado y verificado en local (2026-12-23): una sola opción seleccionable por producto, con stock propio y precio propio opcional (fallback al precio base del producto).
- **5.3 Imágenes por variante y limpieza automática de assets:** implementado y verificado con tests/builds + smoke directo de Cloudinary (2026-12-27); commiteado en `f52c78a` (sin push). Sin videos por decisión de la usuaria.
- **Home estilo marketplace + “Lo más vendido”:** implementado y verificado con tests/builds (2026-12-28), en working tree local sin commit.
- **Reviews/valoraciones y dashboard analítico:** postergados según pedido de la usuaria.

Los cambios de Fase 5 (favoritos + variantes) están commiteados/pusheados en `57cc46a` sobre `origin/add_frontend`; 5.3 quedó commiteada en `f52c78a` (sin push) y la home/catálogo estilo marketplace quedó en working tree local (pendiente de pedido explícito para commit).

## Estado de la rama y el entorno (2026-12-28)

- Rama `add_frontend`; último commit local conocido de la usuaria: `f52c78a feat: add variant images and automatic image cleanup (phase 5.3)` (sin push).
- Desarrollo local con PostgreSQL local `for_it`/`sofi`; al cerrar esta sesión PostgreSQL local y los servidores de desarrollo (backend 3000 / Vite 5173) no estaban levantados.
- Migraciones locales aplicadas: `20261224010920_fase5_favorites`, `20261224020000_fase5_variants` y `20261224032153_variant_images_cleanup`. Prisma Client regenerado. La home no agregó migraciones.
- Docker/PostgreSQL 17/roles `forit_*` siguen pospuestos; las tres migraciones de Fase 5 quedan pendientes en Docker.

## Implementado — Favoritos (5.1)

- Dominio: entidad `Favorite` y `FavoriteRepository`.
- Backend: modelo Prisma `Favorite` (unique `userId+productId`, cascade), repo/mapper, use cases `listFavorites`/`addFavorite`/`removeFavorite` (solo `CLIENT`, idempotentes), rutas `GET /favorites`, `POST /favorites/:productId`, `DELETE /favorites/:productId`.
- Frontend: `features/favorites`, `FavoriteButton` en tarjetas/detalle (oculto ADMIN, anónimo → login), página `/favoritos` y links en navbar/menú; toggle optimista + invalidación.

## Implementado — Variantes (5.2)

- Dominio: `Variant` (`name`, `price: Money | null`, `stock`, `productId`), `VariantRepository`; errores `VariantNotFoundError`/`InvalidVariantError`; líneas de carrito y snapshots de pedido con `variantId`/`variant { id, name }`.
- Backend: Prisma `Variant` (unique `productId+name`, cascade) y `CartItem.variantId`; `VariantMapper`/`VariantRepositoryPrisma`; variantes embebidas en create/update/response de producto; `resolveProductVariant` valida selección/precio/stock en carrito y checkout; checkout/transición `CANCELED` descuentan/repone stock por variante; ofertas/cupones sobre precio efectivo de la opción.
- Frontend: selector de opción en detalle con precio/stock en vivo; carrito/pedido con etiqueta “Opción” y key por variante; admin con `useFieldArray` (nombre, precio opcional, stock); tarjetas muestran “Desde” la opción más barata.

## Implementado — Imágenes por variante y limpieza automática (5.3, 2026-12-27)

### Decisiones

- Una imagen opcional por variante (`Variant.imageUrl`), con fallback a la imagen principal del producto en detalle/carrito/pedido cuando la opción no tiene imagen. Sin videos.
- `UploadedImage` pasa a `{ url, publicId }`; `ImageStorage` suma `deleteImage(publicId)` con `invalidate: true` en Cloudinary.
- Se registra cada subida en la tabla `ImageUpload` (pendiente de asociar) para validar `publicId` al guardar y limpiar assets huérfanos/abandonados (TTL 24 hs; ejecución al arrancar + cada hora + liberación explícita desde el formulario).
- Los borrados de assets viejos al reemplazar/eliminar/borrar producto son best-effort después de persistir: si Cloudinary falla se loguea y la operación principal no se revierte.
- **Sin URL manual en el formulario admin (2026-12-28):** se quitó el campo de URL manual; la imagen principal y las de variante se suben únicamente por archivo y las gestiona Cloudinary. En backend, toda imagen nueva/no vacía exige `imagePublicId` de una subida pendiente (se conservan las imágenes legacy/seed existentes si el `PATCH` no cambia su `imageUrl`).

### Dominio (`@forit/domain`)

- `domain/src/services/image-storage.ts`: `UploadedImage { url, publicId }`; `ImageStorage.deleteImage(publicId)`.
- `domain/src/errors/types-errors.ts`: `ImageDeleteError`.
- `domain/src/entities/product.ts`: `imagePublicId` (`changeImagePublicId`).
- `domain/src/entities/variant.ts`: `imageUrl`/`imagePublicId` (`changeImage`, ambos `null` si no hay URL).
- `domain/src/repos/image-upload-repository.ts`: `PendingImageUpload` e `ImageUploadRepository` (`save`, `findByPublicId`, `deleteByPublicId`, `findCreatedBefore`, `isPublicIdReferenced`).
- Mocks `productMock`/`variantMock` ampliados; build de dominio actualizado en `dist`.

### Backend

- Prisma: `Product.imagePublicId` nullable, `Variant.imageUrl`/`imagePublicId` nullable y modelo `ImageUpload { id, publicId @unique, url, createdAt }` con índice `createdAt`. Migración local `20261224032153_variant_images_cleanup` aplicada y Prisma Client regenerado.
- `CloudinaryImageStorage.uploadImage` devuelve `{ url, publicId }`; `deleteImage` llama `uploader.destroy(publicId, { resource_type: "image", invalidate: true })` y lanza `ImageDeleteError` (mapeada a `502`).
- `ImageUploadRepositoryPrisma` + `MockedImageUploadRepository`; `imageUploadRepository` en el container.
- `product-image.ts`: normalización, validación de `publicId` contra upload pendiente y URL coincidente, unicidad en el request, consumo de pendientes usados y borrado best-effort de assets (con log de fallas).
- `createProduct`: acepta `imagePublicId` de producto y `imageUrl`/`imagePublicId` por variante; toda `imageUrl` no vacía exige `publicId` pendiente y coincidente; valida y consume pendientes tras persistir.
- `updateProduct`: conserva imágenes no enviadas (incluidas legacy sin `publicId`); si cambia `imageUrl` a un valor no vacío exige `publicId` pendiente y coincidente; guarda imágenes por variante; borra assets reemplazados/eliminados de producto y variantes después de persistir.
- `deleteProduct`: borra assets del producto y de sus variantes después de eliminar el producto (los `publicId` se leen antes).
- `uploadImage`: registra upload pendiente (si falla el registro intenta borrar el asset recién subido y propaga el error) y responde `{ url, publicId }`.
- `releaseImage` (`DELETE /uploads/images?publicId=...`, ADMIN): si el asset está referenciado solo quita el registro pendiente; si no, lo borra en Cloudinary y quita el registro.
- `cleanupAbandonedImages`: TTL 24 hs; borra assets no referenciados y su fila, conserva referenciados (quita la fila) y reintenta fallidos; corre al iniciar `index.ts` y cada hora con timer `unref`.
- DTOs/mappers: `ProductResponseDTO.variants[].imageUrl` (nullable), variante expone `imageUrl`/`imagePublicId` en DTO Prisma interno, producto `imagePublicId`; `ProductMapper`/`VariantMapper` actualizados.
- Carrito (`cart-response.ts`) y checkout (`checkout.ts`): `imageUrl` de la línea/snapshot usa `variant.imageUrl ?? product.imageUrl`.
- Validación zod: `imagePublicId` opcional/anulable en producto y variantes; `releaseImageQuerySchema` para `DELETE /uploads/images`; error middleware suma `ImageDeleteError` → `502`.
- Rutas/controllers de producto y upload actualizados con las nuevas dependencias.

### Frontend (`apps/frontend`)

- Tipos: `ProductVariant.imageUrl: string | null`; inputs admin con `imagePublicId` y `imageUrl`/`imagePublicId` por variante; `UploadImageResponse { url, publicId }`.
- `shared/api/client.ts`: opción `keepalive` en requests (usada por la liberación best-effort al abandonar el formulario).
- `admin/products/api.ts`: `releaseUploadedImage(publicId)` con `DELETE /uploads/images?publicId=...` y `keepalive: true`.
- `ProductFormPage`:
  - Imagen principal: solo subida por archivo (sin campo de URL manual); guarda `imageUrl`/`imagePublicId`; al reemplazar/quitar libera el upload pendiente previo.
  - Cada opción: subida/preview/quitar imagen opcional con aviso de fallback a imagen principal; al quitar opción libera su upload pendiente.
  - Limpieza de uploads provisionales al cancelar/volver/desmontar/`pagehide`; al guardar con éxito limpia la lista sin liberar lo ya consumido.
  - Ajuste visual: en las filas de variantes, `Precio propio` ya no muestra texto de ayuda debajo del input (el placeholder dice “Vacío = base”), y la fila usa alineación superior (`sm:items-start`) con el botón Quitar a la altura del input, así Nombre, Precio propio y Stock quedan siempre alineados a la misma altura aunque aparezca un error debajo de otro campo.
  - Ayudas contextuales (2026-12-28): `Field` admite `info` y muestra un icono `i` accesible al lado de cada label; al pasar el mouse o enfocar con teclado/tap aparece un tooltip con qué cargar y cómo funciona el precio/stock base. Todos los campos de `ProductFormPage` (incluidas las opciones) usan estas ayudas en lugar de hints inferiores. En `AdminDiscountFormPage` se agregaron solo donde hacía falta aclarar: Código de cupón (oferta automática vs cupón), Tipo (porcentaje vs monto fijo) y valor (rango y si aplica % o monto por unidad).
- `ProductDetailPage`: al elegir variante muestra `variant.imageUrl` si existe; si no, la imagen principal (alt incluye nombre de variante cuando hay imagen propia).
- Carrito/pedido ya renderizan `item.imageUrl`; ahora backend envía la imagen de la variante elegida con fallback.

## Implementado — Home estilo marketplace y “Lo más vendido” (2026-12-28)

### Decisiones

- Home de descubrimiento estilo Mercado Libre con carruseles horizontales propios (sin dependencias nuevas: `scroll-snap`, flechas accesibles y swipe nativo).
- La categoría se elige solo desde el navbar (`Categorías` y menú mobile); se quitaron los chips de categoría y el buscador duplicado del catálogo.
- Con `q`, `cat`, `min` o `max` activos se muestra vista de resultados (grilla + paginación) y se ocultan las secciones de descubrimiento.
- Filtro de precio en sidebar sticky a la izquierda en desktop y panel “Filtros” en mobile.
- “Lo más vendido” usa ranking real del backend: suma unidades vendidas de pedidos no cancelados.

### Backend

- Dominio: `ProductRepository.getBestSellers(limit)` (mock actualizado; build de dominio regenerado).
- `ProductRepositoryPrisma.getBestSellers` con `$queryRaw` sobre `OrderItem`/`Order`: suma `quantity` agrupando por `snapshot->>'productId'` donde `state <> 'CANCELED'`, ordena por ventas descendente y `productId`, limita y devuelve solo productos existentes (mapeados a dominio).
- `getBestSellers` use case + `GetBestSellersDTO`; validación zod `getBestSellersQuerySchema` (`limit` entero `1..20`, default `8`).
- `GET /products/best-sellers` público; controller extrae `mapProductsForResponse` compartido con `getProductsController` para aplicar ofertas activas y variantes al response.

### Frontend

- `shared/ui/carousel.tsx`: `HorizontalCarousel` reutilizable con flechas (ocultas en mobile), `role="region"` con `aria-label`, scroll-snap y swipe táctil nativo.
- `CategoryCarousel`: tarjetas de categorías con enlace `/?cat=<id>#catalogo`.
- `ProductCarousel`: sección reutilizable con título/subtítulo, “Ver todo”, skeleton, error con reintento y tarjetas `ProductCard` de ancho fijo.
- `CategoryProductsSection`: carrusel por categoría con hasta 8 productos, subtítulo con total y “Ver todo”.
- `CatalogPage`: home con hero compacto, carrusel de categorías, carrusel de ofertas (productos con `discount`), carrusel “Lo más vendido” (`useBestSellers(8)`) y carruseles por categoría, sin sección de catálogo/grilla al pie; vista de resultados con título contextual (`q`/categoría), grilla y paginación (y el `useProducts` general queda deshabilitado en el home). El filtro de precio actualiza `min`/`max`/`page` en la URL.
- `CatalogFilters`: sidebar sticky de precio (mínimo/máximo, aplicar, limpiar) y botón/panel “Filtros” en mobile, con indicador si hay filtro activo.
- API/hooks: `getBestSellers`, `useBestSellers`, `queryKeys.bestSellers`, `useProducts` con opción `enabled`; tipo `ProductListResponse`; utilidad CSS `.no-scrollbar`.

## Verificación (2026-12-28)

- `pnpm --filter @forit/domain build`: **OK**.
- `pnpm --filter backend build`: **OK**.
- Backend tests: **132 passed en 30 archivos** (`pnpm --filter backend test`), incluyendo `getBestSellers.test.ts` y validación de `limit` en `validation.test.ts`.
- Frontend: `npm run lint` **OK**, `npm run test` **58 passed en 8 archivos**, `npm run build` (`tsc --noEmit && vite build`) **OK** (warnings conocidos de chunk >500 kB y comentarios de zod). `routes.test.tsx` cubre carruseles del home, “Lo más vendido”, enlace de categoría, sidebar de precio y ocultamiento de descubrimiento/buscador duplicado en resultados.
- Temperatura: corridas secuenciales controladas; picos ~52–58 °C, sin superar 60 °C.
- Verificación previa de 5.3 (2026-12-27): dominio/backend build OK; backend 129 tests; frontend lint/57 tests/build OK; smoke directo Cloudinary (subida → `deleteImage` → 404).

## Pendiente / no verificado

- **Prueba manual en navegador:** home estilo marketplace (carruseles, flechas/swipe, ofertas, más vendidos, secciones por categoría), selector de categoría desde navbar, vista de resultados con sidebar/panel de filtros y responsive.
- **Smoke integral de API/DB local:** no ejecutado al cerrar porque PostgreSQL local y el backend no estaban levantados; falta probar `GET /products/best-sellers` con pedidos reales (incluidos cancelados) y el flujo completo de imágenes/limpieza de 5.3.
- **Commit/push de la home:** requiere pedido explícito de la usuaria (mensajes en inglés); `f52c78a` (5.3) también está local sin push.
- **Docker/PostgreSQL 17/roles `forit_*` y migraciones acumuladas** (`20261224010920_fase5_favorites`, `20261224020000_fase5_variants`, `20261224032153_variant_images_cleanup`): pendientes.
- **Producción/Cloudinary:** configurar `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET` en deploy (`.env` local no se commitea).
- **Fase 0.7:** falta test de integración automatizado con DB; sin e2e ni CI.
- **Reviews y dashboard analítico:** definir más adelante.

## Próximos pasos

1. Con PostgreSQL/backend levantados, probar en navegador la home/resultados y correr smoke de API/DB de `best-sellers` y del flujo de imágenes/limpieza.
2. Si la usuaria lo pide, commitear la home estilo marketplace y pushear `add_frontend` (mensajes en inglés).
3. Retomar Docker/PostgreSQL 17 con las migraciones nuevas o seguir con Fase 0.7 (integración con DB) / reviews / dashboard según prioridad.
