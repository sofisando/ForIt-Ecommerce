# Tarea actual

## Objetivo

Fase 3 — Descuentos reales: reglas/cupones en backend, CRUD admin, aplicación en carrito/checkout y conexión del frontend (`/ofertas`, `/cupones`, catálogo, carrito, detalle de pedidos y admin de descuentos) a datos reales. Los cambios se commitearon y se pushearon a `origin/add_frontend` el 2026-12-23.

## Estado de la rama y el entorno (2026-12-23)

- Rama `add_frontend`; Fase 3 commiteada y pusheada a `origin/add_frontend` (commits en inglés: backend/dominio, frontend y docs). Push anterior de referencia: Fase 2 + detalle de pedidos en `f9893db`.
- Desarrollo local: PostgreSQL local `for_it`/`sofi`; migraciones `20261223180000_fase3_discounts` y `20261223190000_order_coupon_snapshot` aplicadas con `prisma migrate deploy`; cliente Prisma regenerado; seed reejecutado (4 descuentos demo).
- La base local conserva usuarios/productos/pedidos manuales previos; los datos de smoke se crearon con usuario temporal y se borraron al final.
- Docker/PostgreSQL 17/roles `forit_*` y migraciones en Docker siguen pospuestos mientras se sigan haciendo features.

## Implementado

### Dominio (`@forit/domain`)

- `Discount` admite `code` opcional (`null` = oferta automática; con código = cupón), con validaciones de nombre, valor, decimales, porcentaje 1..100, patrón de código y fechas; helpers `isCoupon`, `isGlobal`, `isValidAt`, `appliesToProduct`.
- `domain/src/services/discount-pricing.ts`: `roundMoney`, `findBestOfferForItem`, `priceCartWithDiscounts`. Reglas: mejor oferta automática por ítem (sin acumular ofertas); un cupón por pedido aplicado después de las ofertas sobre ítems elegibles; monto fijo topeado al subtotal elegible; total nunca negativo.
- `Cart.couponCode` + `applyCoupon`/`removeCoupon`; `Order`/`ProductInOrder` con `subtotal`, `offerDiscount`, `couponDiscount`, `couponCode`, `coupon`, `originalPrice`, `discountApplied`; errores `DiscountNotFoundError`, `DiscountAlreadyExistsError`, `InvalidDiscountError`, `InvalidCouponError`; `DiscountRepository` (`findByCode`, `getActiveAt`) y `discountMock`.

### Backend

- Prisma: `Discount.value Decimal(10,2)`, `Discount.code String? @unique`, `active`, índice por vigencia; `Cart.couponCode`; `Order.subtotal/offerDiscount/couponDiscount/couponCode/couponSnapshot`; backfill de `Order.subtotal = total`. Migraciones locales aplicadas.
- Carrito: `resolveCartPricing`/`toCartResponse`/`buildCartResponse` calculan descuentos y arman `CartResponseDTO`; `POST /carts/applyCoupon` valida cupón activo/vigente/aplicable y `DELETE /carts/removeCoupon` lo quita; `clear` y `checkout` limpian el cupón. Si un cupón guardado dejó de aplicar, `GET /carts` muestra `couponCode` con `coupon: null`; `checkout` lanza `InvalidCouponError` (400 `"Invalid or expired coupon"`).
- Checkout: recalcula ofertas + cupón, persiste snapshots por ítem y totales/cupón en el pedido; el pedido conserva sus descuentos aunque la regla cambie o se elimine.
- Catálogo: `ProductResponseDTO` incluye `finalPrice` y `discount` (mejor oferta automática) en listado, detalle, create y update.
- Admin/público: `GET /discounts/offers`, `GET /discounts/coupons`, `GET /discounts` (admin, `search` + `kind` + paginación), `GET /discounts/getById/:id`, `POST /discounts/create`, `PATCH /discounts/update/:id`, `DELETE /discounts/delete/:id`; validación de alcance (productos/categorías existentes), código duplicado → 409. Errores nuevos mapeados en `error.middleware`.
- Validación zod nueva (`discount.schema.ts`, `applyCouponSchema`) y tests de validación/error middleware.
- Seed idempotente con 4 descuentos demo: `20% en Notebooks` y `10% en Audio` (automáticas por categoría), `BIENVENIDO10` (10% global) y `CELULARES50` ($50 en Celulares).

### Frontend (`apps/frontend`)

- Tipos/query keys ampliados: descuentos, `Cart` con desglose/cupón/descuento por ítem, `Order` con totales/snapshots/cupón, `Product.finalPrice/discount`.
- Catálogo y detalle: precio final, precio original tachado y badge de oferta.
- Carrito: aplicar/quitar cupón con errores inline, aviso si el cupón guardado no aplica, precios por ítem con descuento y resumen subtotal/ofertas/cupón/total.
- Pedidos: `OrderItemsList` y `OrderTotals` muestran descuentos snapshot por ítem y desglose (cliente y admin).
- Público: `/ofertas` y `/cupones` reales con alcance por categorías/productos, vigencia y botón de copiar código; se eliminó `ComingSoonPage`.
- Admin: `/admin/descuentos` (listado con búsqueda, filtro oferta/cupón, paginación en URL, estado activo/programado/vencido/inactivo, borrado con confirmación), `/admin/descuentos/nuevo` y `/admin/descuentos/:id/editar` (form zod, tipo/valor/código opcional/vigencia/activo/alcance multi-selección); invalidación de descuentos, productos, carrito y catálogo. Nueva entrada en `AdminLayout`.
- Tests nuevos: `features/admin/discounts/schemas.test.ts`, `features/orders/order-discounts.test.tsx`; `routes.test.tsx` actualizado (ofertas/cupones reales, admin descuentos, mock de pedido).

## Verificación (2026-12-23)

- `pnpm --filter @forit/domain build`: **OK**.
- `pnpm --filter backend build`: **OK**.
- `pnpm --filter backend test`: **99 tests passed en 25 archivos** (incluye `order/discounts-fase3.test.ts`, validación y error middleware).
- Seed local: **OK** (`categories=4, products=8, discounts=4`).
- Smoke de API local contra backend en puerto 3000 con PostgreSQL local (`/tmp/opencode/smoke-fase3.mjs`): registro/login temporal, ofertas/cupones públicos, filtros admin, `finalPrice`/`discount` en catálogo, carrito con oferta 20% + cupón `BIENVENIDO10`, rechazo de cupón inexistente y de alcance no aplicable (`400`), quitar/re-aplicar cupón, checkout con snapshot persistido y lectura por `getById` idéntica, 409 por código duplicado y CRUD admin temporal con borrado (`204`). Usuario, pedidos, carritos y descuento temporales eliminados al final con SQL.
- `cd apps/frontend && npx tsc --noEmit`: **OK**.
- `cd apps/frontend && npm run lint`: **OK**.
- `cd apps/frontend && npm run test`: **45 tests passed en 8 archivos**.
- `cd apps/frontend && npm run build`: **OK** (`tsc --noEmit` + Vite; warnings conocidos de chunk >500 kB y comentarios de zod).
- Temperatura durante la verificación: 53–59 °C; sin corridas pesadas en paralelo.

## Pendiente / no verificado

- **Prueba manual en navegador** de Fase 3: `/ofertas`, `/cupones`, precios tachados en catálogo/detalle, aplicar/quitar cupones en carrito, error al finalizar con cupón vencido/inválido, desglose en detalle de pedido, `/admin/descuentos` (alta/edición con alcance, filtros, borrado).
- **Docker/PostgreSQL 17/roles `forit_*` y migraciones acumuladas** (Fase 2 + Fase 3) en Docker: pendiente para integración/producción.
- **Fase 0.7:** falta test de integración automatizado con DB; **E2E/CI:** sin suite e2e ni pipeline.
- Fuera de alcance: pagos, favoritos, uploads, gestión de usuarios, variantes.

## Próximos pasos

1. Probar manualmente en navegador los flujos de Fase 3 (público, cliente y admin).
2. Seguir con Fase 0.7 (test de integración con DB) o Fase 4 (imágenes) según prioridad, manteniendo migraciones locales y seed.
3. Recordar la convención registrada en `AGENTS.md`: todo seguimiento en Git/GitHub (commits, PRs, issues, ramas) se escribe en inglés.
