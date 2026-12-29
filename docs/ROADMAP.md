# Roadmap y criterios de trabajo

Documento de planificación. Define **en qué orden conviene construir** y **qué criterios usar para no descarrilar**.
El detalle de bugs/pendientes concretos vive en `docs/implementacion.md`; el estado de la tarea actual en `docs/CURRENT_TASK.md`.

## Preferencias del proyecto (fijas)

- **Backend primero en lo estructural.** Es la parte más ordenada y está pensada con Clean Architecture/DDD; se prioriza mantenerla mantenible antes que sumar features rápido.
- **Frontend: se va a rehacer/refactorizar.** Hay cosas que gustan y muchas otras no (estética e implementación). No invertir tiempo en pulir la UI actual; sirve como referencia funcional.
- **No agregar dependencias sin consultar** (backend y frontend).
- **No usar MinIO.** El objetivo es desplegar en servicios gratuitos; MinIO es self-hosted y necesita servidor + disco persistente. Alternativas de storage a evaluar más adelante (R2/Supabase/Cloudinary).
- **Mantenibilidad > velocidad.** Casos de uso chicos, contratos claros, tests donde aportan, sin abstracciones innecesarias.
- **Cambios locales protegidos.** El frontend nuevo está trackeado en la rama `add_frontend` (pusheada a `origin` el 2026-12-23); no commitear ni borrar cambios nuevos sin pedido explícito. El legacy en `legacy/frontend-legacy/` sigue ignorado por git.
- **Desarrollo local; Docker para producción/pruebas de integración (2026-12-19).** El día a día usa PostgreSQL local (`for_it`, usuario `sofi`) + backend/frontend locales. Docker (PostgreSQL 17, roles `forit_*`, imágenes) se retoma recién cuando se quiera probar como producción; no se reconstruyen imágenes en cada cambio.

## Estilo de acompañamiento esperado

- Dar recomendaciones concretas sobre **cómo implementar**, no solo ejecutar lo pedido.
- Avisar cuando algo esté **mal planteado o no convenga**, explicando el porqué y una alternativa.
- Priorizar **mantenibilidad y claridad** sobre cantidad de features.
- Proponer el orden de trabajo y frenar cuando se esté abriendo demasiados frentes.
- Consultar antes de agregar dependencias o tomar decisiones estructurales.
- Explicar trade-offs en lenguaje claro, sin sobreingeniería.

## Estrategia recomendada: contratos primero + vertical slices

No conviene “terminar todo el backend y recién después el frontend”, ni tampoco “ir haciendo el frontend sobre contratos inestables”.

1. **Estabilizar contratos de backend** (DTOs de respuesta, errores, auth, validación, paginación). Es barato ahora y evita rehacer todo después.
2. **Primer slice vertical de frontend** (auth + catálogo + admin de productos/categorías) sobre esos contratos. Valida el diseño y da progreso visible.
3. **Slices siguientes end-to-end** (carrito + stock + checkout + pedidos; después descuentos; después imágenes). Cada feature se cierra backend + frontend + tests + documentación.
4. **Extras** (favoritos, variantes, dashboard) recién cuando el núcleo esté estable.

Regla: **una fase a la vez**, sin abrir frentes en paralelo. Si una decisión no está clara, se anota en `docs/implementacion.md` y se consulta antes de codificar.

## Fases

### Fase 0 — Fundaciones de backend (prioridad máxima)

Objetivo: que la API tenga un contrato limpio y consistente antes de que el frontend dependa de ella.

> Estado (2026-12-19): 0.1–0.6 **implementados y verificados** (build dominio/backend + 71 tests unitarios + prueba manual de API local con 44 comprobaciones). 0.7 parcial: hay tests unitarios de validación/paginación/errores/use cases; falta test de integración automatizado con DB. Docker/roles/PG17 quedan pospuestos para pruebas de producción. Ver `docs/CURRENT_TASK.md`.

- [x] **0.1 DTOs de respuesta + mappers** para `Product`, `Category`, `User`, `Cart`.
  - Se agregaron `ProductResponseDTO`, `CategoryResponseDTO`, `UserResponseDTO`, `CartSummaryResponseDTO` y métodos `toResponseDTO`/`toSummaryDTO` en `infra/mappers`. `UserResponseDTO` no expone `DNI` ni `passwordHash`; el registro ahora devuelve DTO público.
- [x] **0.2 Manejo centralizado de errores** (middleware): error de dominio → status HTTP; eliminar `try/catch` repetidos en controllers.
  - `presentation/controllers/middleware/error.middleware.ts`; `UnauthorizedError` (roles) → 403; JSON inválido → 400; desconocido → 500.
- [x] **0.3 Auth de presentación**: `GET /users/me` y middleware `requireRole`.
  - `GET /users/me` en `user.routes.ts` + use case `getMe`; `role.middleware.ts` aplicado a productos, categorías, usuarios y carritos. Las reglas siguen también en los use cases.
- [x] **0.4 Validación de entrada**: zod (`zod@^4.6.7`) en `presentation/validation/*.schema.ts`; controllers parsean query/params/body y `errorHandler` mapea `ZodError` → 400 con errores por campo. Reglas detalladas en `docs/API.md`.
- [x] **0.5 Paginación estándar** para listados: envelope `{ items, total, page, limit }`, `page` default 1 y `limit` default 20 (máximo 100). Implementada en dominio (`Repository.getAll`), use cases, repos Prisma/mocks y controllers.
- [x] **0.6 Seed de datos demo** (admin, cliente, categorías, productos) idempotente en `infra/prisma/seed.ts`, configurado en Prisma y documentado en `docs/API.md`; credenciales por `SEED_*` en `.dev.env`.
- [ ] **0.7 Tests** de los puntos anteriores: hechos los unitarios (use cases, validación zod, Money, mappers/errores) y la prueba manual de API local (44 comprobaciones); **falta** test de integración automatizado de controllers/repos/seed con DB.

**Criterio de salida:** contratos documentados en `docs/API.md`, frontend puede consumir sin normalizadores, errores HTTP consistentes.

### Fase 1 — Frontend base (cascarón nuevo)

> Estado (2026-12-23): **implementado y probado** en `apps/frontend/` (reescritura completa; legacy archivado en `legacy/frontend-legacy/`) + polish como plantilla genérica: marca configurable `VITE_STORE_NAME` (default `Mi Tienda`), navbar con buscador/dropdown de categorías, home con secciones por categoría y panel animado en login/registro. `/ofertas` y `/cupones` ya están conectados a datos reales desde Fase 3. Lint + tests + build OK; rama `add_frontend` pusheada a `origin`. Ver `docs/CURRENT_TASK.md`.

Objetivo: reemplazar la UI legacy por una base limpia sobre contratos estables.

- [x] **1.1 Decidir reescritura vs refactor**: reescritura desde cero aprobada; legacy movido a `legacy/frontend-legacy/` (ignorado por git, solo referencia local).
- [x] **1.2 Definir stack de UI**: React 19 + TS strict + Vite 6, React Router 7, TanStack Query 5, react-hook-form + zod, Tailwind 4 con tokens propios y primitivas Radix, sonner, lucide-react; Vitest + Testing Library. Dependencias aprobadas por la usuaria.
- [x] **1.3 Layout, navegación y sistema de componentes**: layouts Public/Auth/Admin, componentes propios en `src/shared/ui`, sin Bootstrap CDN, React UMD ni TinyMCE; rutas en minúscula con layouts anidados.
- [x] **1.4 Auth**: login, registro, logout, rehidratación con `/users/me`, redirect 401 con `from`, 403 sin logout, guards por rol; ADMIN va a `/admin` y no ve carrito.
- [x] **1.5 Catálogo**: listado, búsqueda, filtro por categoría, rango de precios, paginación y detalle; filtros en URL; estados loading/empty/error; fallback de imágenes. Renovado (2026-12-28) con home estilo marketplace (carruseles de categorías, ofertas, lo más vendido y por categoría), categoría solo desde navbar, sidebar de precio y panel mobile de filtros.
- [x] **1.6 Admin**: dashboard, CRUD de productos y categorías con confirmación de borrado y errores 400/404/409.
- [x] **1.7 Tests mínimos**: matriz de acceso, redirects por rol, flujo login ADMIN, cliente API 401/403, schemas de auth/producto.
- [x] **1.8 Carrito y cuenta (adelanto Fase 2 solo con backend actual)**: carrito server-side crear/agregar/ver y mi cuenta (datos + contraseña), dentro de las limitaciones del backend.

**Criterio de salida:** auth + catálogo + admin funcionan contra la API estable, sin workarounds de normalización. **Estado:** código, verificación estática/unit y prueba manual en navegador contra backend local completados.

### Fase 2 — Carrito, stock y checkout (slice vertical)

> Estado (2026-12-23): **implementado, verificado y probado en navegador** (build dominio/backend, 84 tests backend en 24 archivos, smoke funcional de API local con carrito/stock/checkout/transiciones/cancelación, detalle de pedidos y restricción de acceso, lint + 38 tests + build frontend). Migración `20261223120000_fase2_cart_stock_orders` aplicada en PostgreSQL local y seed reejecutado; rama `add_frontend` pusheada a `origin`. Docker/migración en Docker quedan pospuestos hasta retomar integración/producción. Ver `docs/CURRENT_TASK.md` y `docs/API.md`.

Backend:
- [x] **2.1 Completar carrito**: actualizar cantidad, eliminar ítem, vaciar; `addItem` devuelve el carrito actualizado; corregir precios (`Money.toNumber()`).
- [x] **2.2 Definir stock** (ver decisiones): **stock a nivel producto** implementado (`Product.stock`); variantes en fase aparte.
- [x] **2.3 Checkout/Orders**: creación transaccional desde el carrito con snapshot de nombre/precio, descuento de stock y estados de pedido.
- [x] **2.4 Endpoints de pedidos**: cliente ve los propios; admin ve todos y cambia estado.

Frontend:
- [x] **2.5 Carrito real contra backend** (reemplazar localStorage).
- [x] **2.6 Checkout + “mis pedidos” + admin de pedidos**, con detalle individual para cliente (`/mis-pedidos/:id`) y admin (`/admin/pedidos/:id`).

**Criterio de salida:** compra end-to-end con stock y pedido persistido. **Estado:** cumplido; prueba manual en navegador realizada por la usuaria (2026-12-23).

### Fase 3 — Descuentos

> Estado (2026-12-23): **implementado y verificado en local** (build dominio/backend, 99 tests backend en 25 archivos, seed local con descuentos demo, smoke de API local, lint + 45 tests + build frontend). Reglas: `Discount` con código opcional (`null` = oferta automática; con código = cupón); alcance por producto/categoría/global; % (1..100) o monto fijo; mejor oferta automática por ítem sin acumular; un cupón por pedido aplicado después de ofertas; snapshot persistido en el pedido. Migraciones locales `20261223180000_fase3_discounts` y `20261223190000_order_coupon_snapshot` aplicadas; Docker queda pendiente. `/ofertas` y `/cupones` ya consumen endpoints públicos reales. Prueba manual en navegador pendiente. Ver `docs/CURRENT_TASK.md` y `docs/API.md`.

- [x] **3.1 Reglas de negocio**: alcance (producto/categoría/global), tipo (%/monto fijo), vigencia, acumulación.
- [x] **3.2 CRUD admin + aplicación en carrito/checkout + snapshot en el pedido.**
- [x] **3.3 Front**: administración, precios finales, `/ofertas`, `/cupones` y detalle de pedidos con descuentos.

**Criterio de salida:** descuento aplicado, persistido y visible en el pedido. **Estado:** cumplido a nivel código/tests/smoke local; falta prueba manual en navegador.

### Fase 4 — Imágenes

> Estado (2026-12-23): **implementado y verificado en local** (build dominio/backend, 107 tests backend en 26 archivos, smoke de API local de `/uploads/images`, lint + 47 tests + build frontend). Proveedor **Cloudinary**; dominio `ImageStorage` + validación JPEG/PNG/WebP/5 MB/firma real; endpoint `POST /uploads/images` (ADMIN) con multer; adapter Cloudinary (carpeta `forit/products`, límite 1200×1200, URL optimizada); frontend admin con subida, preview, quitar imagen y URL manual de respaldo. `Product.imageUrl` sigue siendo el contrato y no hubo migración. Credenciales cargadas y subida real verificada en local (2026-12-24); en deploy resta configurar `CLOUDINARY_*`. Ver `docs/CURRENT_TASK.md` y `docs/API.md`.

- [x] **4.1 Definir proveedor gratuito** (R2/Supabase/Cloudinary) y política de tamaños/formatos: Cloudinary; máximo 5 MB; JPEG/PNG/WebP (sin SVG); optimización a 1200 px con `q_auto,f_auto`.
- [x] **4.2 Puerto `ImageStorage` + adapter Cloudinary + endpoint `POST /uploads/images` (ADMIN).**
- [x] **4.3 Front**: subida con preview (la URL manual de respaldo se quitó en 5.3, 2026-12-28); `Product.imageUrl` se mantiene como contrato.

### Fase 5 — Extras (en curso desde 2026-12-23)

> Estado (2026-12-28): **favoritos, variantes, imágenes por variante con limpieza automática y home estilo marketplace con lo más vendido implementados y verificados en local** (build dominio/backend/frontend, 132 tests backend en 30 archivos, lint + 58 tests frontend; migraciones locales `20261224010920_fase5_favorites`, `20261224020000_fase5_variants` y `20261224032153_variant_images_cleanup`; subida y borrado reales verificados con Cloudinary local). El formulario admin de productos quedó solo con subida de archivos (sin URL manual). La home/catálogo tiene carruseles de categorías, ofertas, lo más vendido (endpoint real) y productos por categoría, con filtro de precio lateral; `5.3` está commiteada en `f52c78a` y la home quedó en working tree local. **Reviews y dashboard analítico postergados** por pedido de la usuaria. Ver `docs/implementacion.md` y `docs/CURRENT_TASK.md`.

- [x] **5.1 Favoritos**: modelo `Favorite` (`userId+productId` único, cascade), endpoints `GET /favorites`, `POST /favorites/:productId`, `DELETE /favorites/:productId` (CLIENT), corazón en catálogo/detalle, página `/favoritos`, toggle optimista y links en navbar/menú.
- [x] **5.2 Variantes**: una opción seleccionable por producto con stock propio y precio propio opcional (fallback al precio base), persistida en `CartItem` y snapshot del pedido, validada en carrito/checkout y descontada/repuesta en variante; selector en detalle, líneas de carrito/pedido con opción y filas de opciones en admin.
- [x] **5.3 Imágenes por variante y limpieza automática**: imagen opcional por variante con fallback a la principal (sin videos), `publicId` de Cloudinary en `Product`/`Variant`, tabla `ImageUpload`, liberación de subidas abandonadas y borrado automático best-effort al reemplazar/eliminar; admin solo con subida de archivos.
- [ ] **5.4 Reviews/valoraciones**: estrellas + comentario de clientes, promedio y moderación (idea, no iniciada).
- [ ] **5.5 Dashboard analítico**: ventas, más vendidos, ticket promedio, estados y evolución (postergado; el catálogo público ya tiene ranking real de más vendidos vía `/products/best-sellers`).
- [ ] Documentación OpenAPI/Swagger si el proyecto crece.

## Decisiones tomadas

- **Frontend (2026-12-18):** app nueva limpia; el `apps/frontend` legacy quedó archivado en `legacy/frontend-legacy/` (ignorado por git) como referencia local.
- **Frontend nuevo (2026-12-20):** reescritura desde cero con React 19 + TS strict + Vite 6 + Router 7 + TanStack Query 5 + react-hook-form + zod 4 + Tailwind 4 con tokens propios + Radix + sonner + lucide-react; tests con Vitest + Testing Library. Rutas en minúscula con layouts anidados; carrito server-side; filtros en URL; sin Redux ni contextos de carrito/filtros; sin TinyMCE ni HTML crudo.
- **Fase 2 (2026-12-23):** stock a nivel producto (`Product.stock`), carrito completo (`addItem`/`updateItem`/`removeItem`/`clear` devuelven `CartResponseDTO`), checkout transaccional con snapshot y descuento condicional de stock, pedidos con estados `PENDING/ACCEPTED/READY/CANCELED/DELIVERED` y reposición de stock al cancelar; enum Prisma `ACEPTED` renombrado a `ACCEPTED`. Frontend con carrito editable, checkout, `/mis-pedidos` y `/admin/pedidos`. Ver `docs/API.md`.
- **Plantilla genérica (2026-12-23):** la tienda no usa marca ForIt fija: `VITE_STORE_NAME` con default `Mi Tienda`; seed y copys genéricos. Home con secciones por categoría, dropdown de categorías en navbar. Login/registro conservan animación de panel deslizante por ruta.
- **Fase 3 — Descuentos (2026-12-23):** `Discount.code` opcional (`null` = oferta automática, con código = cupón), alcance producto/categoría/global, tipo `PERCENTAGE` (1..100) o `FIXED_AMOUNT`, vigencia por fechas, mejor oferta por ítem sin acumular y un cupón por pedido aplicado luego de las ofertas; snapshots en `Order`/`OrderItem`/`Order.couponSnapshot`. Backend calcula todo; frontend solo muestra y administra. `/ofertas` y `/cupones` conectados a endpoints públicos.
- **Fase 4 — Imágenes (2026-12-23):** Cloudinary como proveedor (se descartó MinIO por self-hosted con disco persistente); `ImageStorage` en dominio, adapter `CloudinaryImageStorage`, multer en memoria, `POST /uploads/images` solo ADMIN, validación de MIME + firma real + 5 MB, JPEG/PNG/WebP, salida optimizada ~1200 px; la DB sigue guardando solo `Product.imageUrl`. Frontend admin con uploader y preview (la URL manual de respaldo se quitó en 5.3, 2026-12-28); variables `CLOUDINARY_*` por entorno.
- **Fase 5 — Favoritos (2026-12-23):** `Favorite` con unique `(userId, productId)` y FK cascade; endpoints CLIENT idempotentes (`GET /favorites`, `POST/DELETE /favorites/:productId`); lista devuelve productos con ofertas activas; frontend con corazón, `/favoritos`, toggle optimista; sin migración de datos existente.
- **Home estilo marketplace y más vendidos (2026-12-28):** carruseles propios sin dependencias (`scroll-snap` + flechas + swipe nativo); la categoría se elige solo desde el navbar (sin chips de categoría ni buscador duplicado en el catálogo); el filtro de precio queda en sidebar sticky en desktop y panel “Filtros” en mobile; búsqueda/categoría/precio/página siguen en la URL. “Lo más vendido” usa `GET /products/best-sellers` con ranking real por unidades vendidas de pedidos no cancelados.
- **Fase 5 — Variantes (2026-12-23):** una sola opción seleccionable por producto, `Variant` con `name`, `price` opcional (`null` hereda precio base) y `stock` propio; unique `(productId, name)`; `CartItem` con `variantId` nullable y unique `(cartId, productId, variantId)`; selección obligatoria si el producto tiene variantes; descuentos sobre el precio efectivo de la opción; snapshot `variant { id, name }` en `OrderItem`; stock de variante descontado en checkout y repuesto al cancelar; frontend con selector, carrito/pedido por línea y admin de opciones.
- **Paginación (2026-12-18):** se define ahora, para todos los listados, antes de que el frontend nuevo consuma la API.
- **Paginación (2026-12-19):** envelope `{ items, total, page, limit }`; `page` default 1, `limit` default 20 y máximo 100. El front puede pedir `limit=50` o `100` en catálogos/selects que necesiten todo.
- **Validación (2026-12-19):** zod en la capa de presentación; dependencia aprobada por el usuario.
- **Seed (2026-12-19):** script idempotente; contraseñas demo solo por variables de entorno `SEED_*`.
- **Arranque (2026-12-18):** Fase 0.1 + 0.2 + 0.3 (DTOs de respuesta, errores centralizados y `/users/me`).
- **Entorno (2026-12-19):** desarrollo diario local con PostgreSQL local (`for_it`/`sofi`) y apps locales; Docker (PG17 + roles `forit_*`) reservado para pruebas de producción. Seed ya ejecutado en la base local.

## Decisiones pendientes (condicionan el orden)

1. **Stock (resuelto 2026-12-23):** stock a nivel producto (`Product.stock`, entero `>= 0`); variantes quedan para Fase 5 si hacen falta talles/colores reales.
2. **Descuentos (resuelto 2026-12-23):** alcance por producto/categoría/global; `PERCENTAGE` 1..100 o `FIXED_AMOUNT` topeado al subtotal elegible; mejor oferta automática por ítem sin acumular; un cupón por pedido después de ofertas; snapshots en el pedido.
3. **Prueba manual del frontend nuevo** contra backend local (Fase 3: ofertas, cupones, admin de descuentos, checkout con descuentos; Fase 4: subida de imagen en admin de productos con credenciales Cloudinary; Fase 5: favoritos y variantes). Fases 3, 4 y 5 (favoritos + variantes) ya están commiteadas y pusheadas en `add_frontend`.
4. **Variantes (Fase 5):** resuelto 2026-12-23: una opción por producto con stock y precio propios opcionales, implementado en backend/frontend local; pendiente prueba manual en navegador y migración en Docker.
5. **Deploy gratuito**: storage definido (Cloudinary); falta definir proveedor de frontend, backend y DB.

## Primer paso concreto (recomendado)

1. Fases **0.1–0.6**, **1** (frontend nuevo), **2** (carrito + stock + checkout/pedidos), **3** (descuentos/cupones), **4** (imágenes), **5.1** (favoritos), **5.2** (variantes) y **5.3** (imágenes por variante + limpieza) implementadas y verificadas en local; Fases 0–4 y 5.1/5.2 pusheadas en `add_frontend`, 5.3 pendiente de commit/push y prueba manual en navegador.
2. Probar manualmente imágenes por variante, reemplazo/borrado de assets y flujos de Fase 5 (alta/edición de opciones, selector, carrito/pedido con variante, stock/cancelación). La subida y el borrado reales en Cloudinary ya quedaron verificados en local.
3. Seguir con Fase **0.7** (test de integración con DB), reviews o dashboard analítico según prioridad.
4. Docker/roles/PostgreSQL 17 y migraciones en Docker (incluidas `20261224010920_fase5_favorites`, `20261224020000_fase5_variants` y `20261224032153_variant_images_cleanup`): pospuestos mientras se sigan haciendo cambios; retomar para integración/producción o antes de desplegar (recordar pasar `CLOUDINARY_*` en `.env`).

## Reglas para no descarrilar

- Una fase a la vez; no mezclar refactors grandes con features.
- Cada endpoint nuevo: DTO + use case + repo + mapper + tests + documentación.
- No agregar features al frontend legacy.
- No introducir patrones “de moda” sin necesidad (event bus, CQRS, microservicios, etc.).
- Si algo no se puede explicar en una frase, probablemente sea demasiado para este momento.
