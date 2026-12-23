# Tarea actual

## Objetivo

Detalle de pedidos para cliente y admin: los clientes acceden a sus propios pedidos (listado y detalle individual, con restricción de acceso en backend) y el admin puede abrir cada pedido para ver el detalle y gestionar el estado. Base: Fase 2 ya implementada, probada y pusheada en `add_frontend`.

## Estado de la rama y el entorno (2026-12-23)

- Rama `add_frontend`, con Fase 2 en `f4f15e5`. Los cambios de esta tarea (detalle de pedidos, `customerName`/`customerEmail`, confirmación de cancelación, tests y docs) se commitearon y se pushearon a `origin/add_frontend` el 2026-12-23.
- Desarrollo local: PostgreSQL local `for_it`/`sofi`, backend en puerto 3000 y frontend Vite en 5173. La base local conserva pedidos de prueba manual de la usuaria; no se modificaron.
- Docker/PostgreSQL 17/roles `forit_*` y migraciones en Docker siguen pospuestos mientras se sigan haciendo features; la migración de Fase 2 solo está aplicada en la base local.

## Implementado

### Backend

- `GET /orders/getById/:id` (`authMiddleware`) mantiene la regla de acceso: dueño del pedido o `ADMIN`; otro cliente recibe `404` (`OrderNotFoundError`, no se revela existencia). `GET /orders/myOrders` filtra por el `userId` del token y solo permite `CLIENT`; `GET /orders` solo `ADMIN`.
- `OrderResponseDTO` agrega `customerName` y `customerEmail`: `OrderRepositoryPrisma` incluye `user { name, email }` en `getById`, `getAll`, `createFromCart` y `updateState`; `Order` admite `customer` opcional y `OrderMapper` lo mapea al DTO.
- Tests nuevos en `order/checkout.test.ts`: cliente puede leer su propio pedido, admin puede leer cualquiera, cliente no puede leer el de otro (`404`), pedido inexistente (`404`). Suite backend: **84 tests en 24 archivos**.

### Frontend

- Cliente:
  - `/mis-pedidos`: listado paginado con estado, fecha, total, ítems y botón “Ver detalle”.
  - `/mis-pedidos/:id`: detalle individual vía `GET /orders/getById/:id` con ítems, estado, fecha y total; si el backend responde `404` muestra “Pedido no encontrado”.
  - Navbar pública (desktop y mobile) muestra “Mis pedidos” a clientes autenticados, además del menú de usuario.
- Admin:
  - `/admin/pedidos`: la tabla y las tarjetas mobile muestran nombre/email del cliente, enlazan el ID y tienen “Ver detalle”.
  - `/admin/pedidos/:id`: detalle completo con productos, total, estado, datos del cliente (nombre, email, ID) y selector de cambio de estado con transiciones válidas; estados terminales quedan bloqueados. Cancelar un pedido (desde listado o detalle) pide confirmación explícita advirtiendo que es irreversible y que se repone el stock; recién al confirmar se envía el `PATCH`.
- Infra frontend: `getOrderById`, `useOrder`, `queryKeys.order(id)` e invalidación del detalle al cambiar estado; tipos `Order` con `customerName`/`customerEmail`; rutas nuevas en `routes.tsx` protegidas por `RequireRole` (detalle cliente solo `CLIENT`, admin solo `ADMIN`).
- Tests frontend: 4 casos nuevos en `routes.test.tsx` (detalle cliente, detalle admin con datos del cliente, CLIENT bloqueado en `/admin/pedidos/:id` y confirmación obligatoria antes de cancelar un pedido). Suite frontend: **38 tests en 6 archivos**.

## Verificación (2026-12-23)

- `pnpm --filter @forit/domain build`: **OK**.
- `pnpm --filter backend build`: **OK**.
- `pnpm --filter backend test`: **84 passed en 24 archivos**.
- Smoke de API local con backend compilado temporal en puerto 3100 contra PostgreSQL local (solo lectura sobre pedidos existentes): login admin/cliente, `GET /orders` admin con `customerName`/`customerEmail`, `GET /orders/getById/:id` admin OK, cliente sobre pedido ajeno → `404`, pedido inexistente → `404`, cliente en `GET /orders` → `403`. Servidor temporal detenido; sin procesos en segundo plano.
- `cd apps/frontend && npx tsc --noEmit`: **OK**.
- `cd apps/frontend && npm run lint`: **OK**.
- `cd apps/frontend && npm run test`: **38 passed en 6 archivos**.
- `cd apps/frontend && npm run build`: **OK** (`tsc --noEmit` + Vite; warnings de chunk >500 kB y comentarios en zod ya conocidos).
- Temperatura durante la verificación: 51–56 °C; sin tareas pesadas en paralelo.

## Pendiente / no verificado

- **Prueba manual en navegador** del nuevo flujo: cliente entra a “Mis pedidos” desde la navbar/menú, abre el detalle de un pedido propio y no puede acceder a uno ajeno; admin abre `/admin/pedidos`, entra al detalle de un pedido, ve cliente/ítems y cambia el estado (incluida la confirmación al cancelar).
- **Docker/PostgreSQL 17/roles `forit_*` y migraciones acumuladas en Docker:** retomar para integración/producción o antes de desplegar.
- **Fase 0.7:** falta test de integración automatizado de controllers/repos/seed con DB.
- **E2E/CI:** no hay suite e2e ni pipeline.
- Fuera de alcance: descuentos/cupones (Fase 3), pagos, favoritos, uploads, gestión de usuarios, variantes.

## Próximos pasos

1. Probar manualmente en navegador el listado/detalle de pedidos de cliente y admin y la confirmación al cancelar.
2. Seguir con Fase 3 (descuentos/cupones) o Fase 0.7 (test de integración con DB), manteniendo migraciones locales y seed.
