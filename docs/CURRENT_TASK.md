# Tarea actual

## Objetivo

Fase 2 del roadmap **implementada y verificada en backend + frontend**: carrito completo, stock a nivel producto, checkout transaccional con pedidos, “mis pedidos” para clientes y gestión de pedidos para admin. Queda pendiente la prueba manual en navegador y el commit/push cuando se pida.

## Estado de la rama y el entorno (2026-12-23)

- Rama `add_frontend`; commits de frontend en `f127d6d`, documentación previa en `54ad4ee` y polish visual en `037ef6d`. Los cambios de Fase 2 (backend, frontend, tests, docs y toast) se commitearon y se pushearon a `origin/add_frontend` el 2026-12-23.
- Desarrollo local: PostgreSQL local `for_it`/`sofi`, backend en puerto 3000, frontend Vite en 5173 con proxy `/api`. Docker queda reservado para producción/integración.
- Se aplicó la migración local `20261223120000_fase2_cart_stock_orders` (`Product.stock`, `OrderState` con `ACEPTED` renombrado a `ACCEPTED`, default `PENDING`, índices), se regeneró el cliente Prisma y se reejecutó `pnpm --filter backend seed` (usuarios `admin@tienda.local` / `cliente@tienda.local`, 4 categorías, 8 productos con stock). Los usuarios/datos viejos `@forit.local` siguen en la base local.

## Implementado (Fase 2)

### Backend

- **Schema/dominio:** `Product.stock Int @default(0)` y validación `changeStock`; enum Prisma `OrderState.ACCEPTED` alineado con dominio; `Order.state @default(PENDING)` e índices en `Order(userId)`, `Order(date)`, `OrderItem(orderId)`. Entidad `Order` con snapshot de productos, `total` y transiciones `PENDING→ACCEPTED|CANCELED`, `ACCEPTED→READY|CANCELED`, `READY→DELIVERED|CANCELED` (terminales `DELIVERED`/`CANCELED`). Errores nuevos: `CartItemNotFoundError`, `CartEmptyError`, `InsufficientStockError`, `OrderNotFoundError`, `InvalidOrderStateError`; mapeados en `errorHandler` (400/404/409).
- **Productos:** DTOs/schemas/mappers/use cases exponen `stock` (entero `>= 0`, opcional al crear con default 0, editable por PATCH); seed carga stock inicial.
- **Carrito (CLIENT):** `POST /carts/addItem` ahora valida producto y stock y devuelve `CartResponseDTO`; nuevos `PATCH /carts/updateItem`, `DELETE /carts/removeItem/:productId`, `POST /carts/clear`, todos devolviendo el carrito actualizado. Validaciones zod y respuesta con `stock` por ítem; `buildCartResponse` usa `Money.toNumber()`.
- **Pedidos:** `POST /orders/checkout` (CLIENT, carrito no vacío, snapshot de nombre/imagen/precio, total, estado `PENDING`), `GET /orders/myOrders` (CLIENT paginado), `GET /orders` (ADMIN paginado con filtro `state`), `GET /orders/getById/:id` (propio o ADMIN; ajeno → 404), `PATCH /orders/updateState/:id` (ADMIN). `OrderRepositoryPrisma.createFromCart` corre en `$transaction`: descuento condicional de stock (`updateMany where stock >= quantity`), alta de `Order` + `OrderItem` y vaciado del carrito; `updateState` valida transición y repone stock al cancelar en la misma transacción. `OrderMapper` convierte dominio ↔ Prisma y response DTOs.
- **Tests backend:** 82 tests pasaron en 24 archivos (incluye nuevos `cart-fase2.test.ts`, `order/checkout.test.ts` y ampliaciones de validación/errores). Las 8 suites legacy vacías de carrito (comentadas, basadas en use cases legacy de dominio) se eliminaron el 2026-12-23; `pnpm --filter backend test` corre la suite completa sin fallos.

### Frontend

- **Tipos/API/query keys:** `Product.stock`, `CartItem.stock`, tipos `Order`/`OrderItem`/`OrderState`/`OrderFilters`, `queryKeys.myOrders`/`adminOrders`; `features/orders/api.ts` (checkout, myOrders, admin orders, updateState) y hooks TanStack Query con invalidación de carrito/pedidos/productos; `features/orders/order-status.ts` con etiquetas, badges y transiciones.
- **Carrito (`/carrito`):** cantidades editables con `+/-` (valida stock, deshabilita en límites), eliminar ítem, vaciar con confirmación, checkout con feedback y redirección a `/mis-pedidos`; muestra stock por ítem y avisa si el stock actual es insuficiente.
- **Catálogo/detalle:** muestra stock disponible o “Sin stock”; `AddToCartButton` deshabilitado sin stock; tarjetas muestran badge “Sin stock”.
- **Mis pedidos (`/mis-pedidos`, CLIENT):** listado paginado con estado, fecha, total e ítems; acceso desde `UserMenu`.
- **Admin de pedidos (`/admin/pedidos`, ADMIN):** tabla + tarjetas mobile con filtro por estado y paginación en URL, cambio de estado solo a transiciones válidas (deshabilitado en terminales), total en dashboard y accesos en sidebar/menú/dashboard.
- **Admin de productos:** campo `stock` validado en formulario (`schemas.ts` con `parseStock`), columna/stock visible en listado y tarjetas mobile, payload de creación/edición con `stock`.
- **Tests frontend:** 34 tests pasaron en 6 archivos (nuevos casos de stock en schema, estados de pedido, rutas `/mis-pedidos` y `/admin/pedidos` y acceso denegado CLIENT).

## Verificación (2026-12-23, Fase 2)

- `pnpm --filter @forit/domain build`: **OK**.
- `pnpm --filter backend exec prisma migrate deploy && prisma generate`: **OK**; migración aplicada en PostgreSQL local; seed reejecutado **OK**.
- `pnpm --filter backend build`: **OK**.
- `pnpm --filter backend test`: **82 passed en 24 archivos** (suite completa, sin archivos vacíos; incluye nuevas suites de carrito/pedidos/validación/errores).
- Prueba funcional de API local (script `/tmp/opencode/smoke-fase2.mjs` contra backend compilado en puerto 3000): **OK** — login admin/cliente, stock semilla, crear/vaciar carrito, `addItem` sobre stock → 409, agregar/actualizar/eliminar, checkout vacío → 400, checkout con descuento de stock (6→4), carrito vacío, `myOrders`, admin list/filtro, cliente en `/orders` → 403, transición inválida → 400, `ACCEPTED`, cancelación con reposición de stock (4→6), estado terminal → 400, PATCH stock admin. Pedido de prueba eliminado de la DB local al terminar; sin procesos en segundo plano.
- `cd apps/frontend && npm run lint`: **OK**.
- `cd apps/frontend && npm run test`: **34 passed en 6 archivos**.
- `cd apps/frontend && npm run build`: **OK** (`tsc --noEmit` + Vite; warning de chunk >500 kB y avisos de comentarios en zod, sin errores).
- Temperatura durante la verificación: entre 51 y 55 °C; no se corrieron tareas pesadas en paralelo.
- **Prueba manual en navegador (usuaria, 2026-12-23):** flujo Fase 2 probado contra backend local + PostgreSQL local, sin observaciones reportadas. No hay e2e automatizado.

## Pendiente / no verificado

- **Docker/PostgreSQL 17/roles `forit_*` y migración en volume Docker:** pospuesto a pedido de la usuaria mientras se sigan haciendo cambios de features; la migración solo se aplicó a la base local. Retomar antes de probar como producción/desplegar (rebuild de imágenes + `migrate deploy`).
- **Fase 0.7:** falta test de integración automatizado de controllers/repos/seed con DB; los tests unitarios no cubren Prisma real.
- **E2E/CI:** no hay suite e2e ni pipeline; la verificación funcional depende de prueba manual/API.
- Fuera de alcance: descuentos/cupones (Fase 3; `/ofertas` y `/cupones` siguen como placeholders), pagos, favoritos, uploads, gestión de usuarios, variantes.

## Próximos pasos

1. Seguir con features en local (Fase 3 descuentos o Fase 0.7 integración con DB, según prioridad), manteniendo migraciones locales y seed.
2. Actualizar Docker/PostgreSQL 17/roles y aplicar migraciones acumuladas cuando se retome la validación de producción o antes de desplegar.
3. Commitear/pushear cada slice cerrado en `add_frontend` cuando se pida.
