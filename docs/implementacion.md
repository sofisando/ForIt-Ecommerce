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
- El seed ya se ejecutó en la base local (`admin@forit.local` / `cliente@forit.local`); no borra los datos previos. `SEED_ADMIN_PASSWORD` y `SEED_CLIENT_PASSWORD` quedaron en `.dev.env` (no versionado).
- Motivo de la diferencia Docker vs local: la imagen del backend congela el código compilado y requiere rebuild; PostgreSQL escribe datos/esquema en el volumen en caliente. La imagen de PostgreSQL no se reconstruye por datos ni migraciones.
- Docker se retoma cuando se quiera validar PostgreSQL 17, permisos por rol o el armado de imágenes antes de desplegar.

### Frontend (estado: Implementado parcialmente en rama `add_frontend`)
- `apps/frontend/` sigue sin trackear. Se adaptó a la API actual con `src/api/client.js` (fetch con `credentials: "include"` + normalizadores), proxy de Vite `/api` → 3000, auth `/users/*`, catálogo `/products` y `/categories`, y alta/edición de productos con `imageUrl` única.
- Secciones sin backend (pedidos, descuentos, favoritos, variantes/stock, subida de imágenes, checkout) quedan visibles con aviso (`UnavailableNotice`) o toast (`FavButton`).
- Carrito: sigue siendo local (localStorage) con aviso; no usa los endpoints `/carts` porque faltan update/remove/clear (el fix de precios ya está en Fase 0.1).
- Pendientes de backend para completar el front: endpoints de pedidos/descuentos/favoritos/stock/imágenes y completar carrito. La serialización DTO, `/users/me` y el fix de precios del carrito ya se resolvieron en Fase 0 (ver detalle abajo). Los listados paginados se adaptan con `getItems(data)` en `src/api/client.js`.
- Detalle vigente en `docs/CURRENT_TASK.md`.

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

### Detalles de frontend a revisar (estado: Pendiente)
- `index.css` mezcla `@import "tailwindcss"` (v4) con directivas legacy `@tailwind base/components/utilities`; verificar en `npm run dev`/build si Tailwind v4 las acepta o hay que quitarlas.
- `index.html` carga React/ReactDOM UMD y Bootstrap por CDN además del bundle; revisar si son necesarios (posible duplicación/confusión).
- `ProductosDetail.jsx` renderiza la descripción con `dangerouslySetInnerHTML` (HTML de TinyMCE); evaluar sanitización si el contenido no es confiable.
- `FormProducto.jsx` + `DescripcionProducto.jsx`: TinyMCE con `value` + `onEditorChange`; verificar en edición que no pise la descripción cargada al montar.
- `Productos.jsx` busca en cada tecla (sin debounce); evaluar debounce si molesta.
- Archivos legacy sin uso: `FormProducto/{OpcionesDisponibles,ModalVariantes,VariantesStockForm,GaleriaImagenesForm,GaleriaProducto,ImagenPrincipal,ThumbnailCarousel}.jsx`, `ProductosDisplay.jsx` (adaptado pero sin uso), `src/setupProxy.js` (CRA, no lo usa Vite). Decidir si se borran más adelante.
- `utilities/DeleteItem.tsx` es TSX dentro de proyecto JS; Vite lo resuelve, pero revisar consistencia de extensiones.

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
