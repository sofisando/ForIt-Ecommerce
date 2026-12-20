# Tarea actual

## Objetivo

Fase 0 del `docs/ROADMAP.md` cerrada en lo funcional (0.1–0.6) usando **desarrollo local**, con build, tests unitarios y prueba manual de API contra PostgreSQL local. 0.7 queda parcial (falta integración automatizada con DB). Docker queda pospuesto para pruebas de producción.

## Decisiones de entorno (2026-12-19)

- **Desarrollo diario local:** PostgreSQL local en `localhost:5432`, base `for_it`, usuario `sofi` (PostgreSQL 14.25), configuración en `.dev.env`.
- Backend local: `pnpm --filter backend run dev` (o build + Node para pruebas) leyendo `.dev.env`.
- Frontend local: `cd apps/frontend && npm run dev` (no está en Docker Compose).
- **Docker reservado para pruebas de integración/producción:** PostgreSQL 17, base `forit_db` y roles `forit_app`/`forit_migrator`/`forit_admin` creados por `docker/postgres/init/01-create-roles.sh`. No se reconstruyen imágenes para cambios diarios.
- La base local `for_it` y la base Docker `forit_db` son independientes. Los roles `forit_*` **no** existen en local (solo `postgres` y `sofi`); `sofi` es dueño de las tablas y tiene `CREATEDB`, pero no es superusuario.
- El mismo código sirve para ambas porque Prisma lee `DATABASE_URL`; local usa `.dev.env` y Docker usa variables de `.env`.

## Estado de datos local (for_it)

- Seed ejecutado en la base local con `pnpm --filter backend seed` (dos veces para verificar idempotencia).
- `SEED_ADMIN_PASSWORD` y `SEED_CLIENT_PASSWORD` quedaron agregados a `.dev.env` (no versionado).
- Usuarios demo: `admin@forit.local` (ADMIN) y `cliente@forit.local` (CLIENT). Los datos previos de la base se preservaron.
- Conteos actuales: `User=6`, `Category=8`, `Product=18`, `Cart=2`, `Order=0` (los dos carritos: uno previo y uno del cliente demo creado en la prueba de API, con 2 unidades del producto seed). No quedaron productos/categorías de prueba (`0 test leftovers`).

## Implementado

### Fase 0.1–0.6

- **0.1 DTOs + mappers:** `ProductResponseDTO`, `CategoryResponseDTO`, `UserResponseDTO` (sin `DNI` ni `passwordHash`), `CartSummaryResponseDTO`/`CartResponseDTO`; mappers en `infra/mappers`; fix `getCartByUserId` con `Money.toNumber()`.
- **0.2 Errores centralizados:** `presentation/controllers/middleware/error.middleware.ts` con `errorHandler` y `mapDomainError`; `ZodError` → 400 con `{ message, errors: [{ field, message }] }`; not found 404, already exists 409, `IncorrectPasswordError` 401, `PasswordReuseError` 400, `UnauthorizedError` 403, JSON inválido 400, desconocido 500; rutas inexistentes 404 JSON.
- **0.3 Auth de presentación:** `requireRole`, `getMe`, `GET /users/me`; rutas protegidas en products/categories/users/carts; `addItemToCart` responde 204.
- **0.4 Validación zod:** `zod@^4.6.7`; schemas en `presentation/validation/` (`common`, `product`, `category`, `user`, `cart`); controllers parsean query/params/body.
- **0.5 Paginación:** `Repository.getAll(filters, { skip, take }) → { items, total }`; envelope `{ items, total, page, limit }`; default `page=1`, `limit=20`, máximo `100`; repos Prisma con `findMany` + `count` y orden estable; mocks actualizados; frontend legacy adaptado con `getItems(data)` y `limit=100` en listados.
- **0.6 Seed:** `apps/backend/src/infra/prisma/seed.ts` idempotente (admin/cliente demo, 4 categorías, 8 productos); configurado en `prisma.config.ts` y script `pnpm --filter backend seed`; variables de ejemplo en `.dev-example.env`.
- **Documentación:** `docs/API.md` con endpoints, DTOs, paginación, validaciones, errores y seed; `docs/ARCHITECTURE.md`, `docs/ROADMAP.md`, `docs/implementacion.md`, `AGENTS.md` actualizados.
- **Bug extra corregido durante la prueba funcional:** `Money` (`domain/src/ValueObjects/Money.ts`) rechazaba valores válidos como `19.99` por precisión flotante (`19.99 * 100 = 1998.999...`). Se cambió la comprobación de 2 decimales a tolerancia `1e-8` y se agregó `domain/src/ValueObjects/Money.test.ts`.
- **Tests nuevos/actualizados:** `getProducts.test.ts`, `getCategories.test.ts`, `getUsers.test.ts`, `getCarts.test.ts`, `delete-{product,category,user}.test.ts`, `getMe.test.ts`, `validation.test.ts`, `error.middleware.test.ts`, `Money.test.ts`. Los 8 tests legacy de carrito comentados se conservan como baseline.

## Verificación

- `pnpm --filter @forit/domain build`: OK.
- `pnpm --filter @forit/domain test -- run`: **3 tests pasaron** (1 archivo, `Money.test.ts`).
- `pnpm --filter backend build` (`tsc` + `tsc-alias`): OK.
- `pnpm --filter backend exec vitest run`: **71 tests pasaron en 22 archivos**.
  - **8 suites fallan** con `No test suite found`: son los tests legacy de carrito completamente comentados; hacen que el comando termine con exit 1. No se tocaron.
- **Prueba manual de API local (2026-12-19):** backend compilado contra PostgreSQL local `for_it`, **44 comprobaciones pasaron**:
  - login admin/cliente y cookie;
  - `GET /users/me` autenticado y 401 sin cookie;
  - `GET /products` paginado (`page/limit/total/items`) y `limit=101` → 400;
  - validación zod: precio 0 → 400 con campo `price`, cantidad 0 en carrito → 400;
  - `GET /users` admin paginado, `GET /categories`;
  - alta/duplicado/borrado de categoría (201/409/204);
  - alta/edición/listado/borrado de producto y 404 posterior; `PATCH` con `19.99` aceptado;
  - registro con email existente → 409;
  - cliente en `GET /users` → 403;
  - carrito: crear, agregar ítem, `getByUserId`, precios/subtotal/total numéricos sin `NaN`; admin `GET /carts` paginado;
  - ruta inexistente → 404 JSON.
- Seed ejecutado dos veces: conteos estables (`User=6`, `Category=8`, `Product=18`, `Cart=2`).
- Temperatura: 50–59 °C durante las corridas (pico 59 °C en la última suite de backend, por debajo de 60 °C); se dejó enfriar y se verificó sin procesos colgados.
- Sin procesos de backend/Vitest/tsx al terminar; puerto 3000 libre. El servicio PostgreSQL local queda corriendo (a cargo del usuario).

## Pendiente / no verificado

- **Docker/PostgreSQL 17/roles `forit_*`/imágenes:** pospuesto explícitamente hasta pruebas de producción o integración. No se levantó Docker ni se ejecutó seed en `forit_db` en esta sesión.
- **Frontend:** no se levantó la UI legacy ni se probó manualmente en navegador; solo se adaptó al envelope paginado.
- **0.7:** falta test de integración automatizado de controllers/repos/seed con DB (la prueba manual 44 checks no está versionada en el repo).
- No se hizo commit; rama `add_frontend`; `apps/frontend/` sigue sin trackear.

## Próximos pasos

1. Arrancar Fase 1: frontend nuevo sobre los contratos de `docs/API.md` (ver `docs/ROADMAP.md`).
2. Cuando se acerque un despliegue o se quiera validar permisos/versión: prueba puntual con Docker (PostgreSQL 17 + roles + imágenes).
3. Opcional: agregar test de integración automatizado con DB para cerrar 0.7.
