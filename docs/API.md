# API ForIt Ecommerce

Base URL local: `http://localhost:3000` (el frontend de desarrollo lo consume vía proxy `/api`).

## Convenciones generales

- Formato: JSON (`Content-Type: application/json`).
- Fechas: ISO 8601 (strings generados por JSON a partir de `Date`).
- Autenticación: cookie httpOnly `access_token` (JWT) que setea `POST /users/login`.
- Roles: `ADMIN`, `CLIENT`.
- Errores de autenticación: `401` si falta token o es inválido; `403` si el rol autenticado no tiene permiso.
- Los controllers no usan `try/catch`: Express 5 reenvía los errores al `errorHandler` central.

### Paginación estándar

Todos los endpoints de listado (`GET /products`, `/categories`, `/users`, `/carts`, `/orders`, `/orders/myOrders`) aceptan:

| Query | Tipo | Default | Reglas |
|---|---|---|---|
| `page` | entero | `1` | `>= 1` |
| `limit` | entero | `20` | `1..100` |

Respuesta:

```json
{
  "items": [],
  "total": 42,
  "page": 1,
  "limit": 20
}
```

- `total` es la cantidad total de elementos que cumplen los filtros, no la cantidad de la página.
- El orden es estable: productos, categorías y usuarios por nombre ascendente (desempate por `id`); carritos por `createdAt` ascendente (desempate por `id`); pedidos por fecha descendente (desempate por `id`).
- Si no hay resultados: `items: []`, `total: 0`.

### Error de validación (zod)

Los DTOs de entrada se validan con zod en `presentation/validation/`. Un error de validación responde `400`:

```json
{
  "message": "Validation error",
  "errors": [
    {
      "field": "price",
      "message": "price must be greater than zero"
    }
  ]
}
```

### Tabla de status

| Status | Cuándo |
|---|---|
| `400` | Validación de entrada, JSON inválido, `PasswordReuseError`, carrito vacío, transición de estado de pedido inválida |
| `401` | Falta/invalidación de autenticación, contraseña incorrecta |
| `403` | Usuario autenticado sin permiso para el rol (incluye `UnauthorizedError` de use cases) |
| `404` | Usuario/producto/categoría/carrito/ítem de carrito/pedido no encontrado, o ruta inexistente |
| `409` | Usuario/categoría/carrito ya existente, o stock insuficiente |
| `500` | Error inesperado (se loguea en consola; no se exponen detalles) |

## Entidades de respuesta

### ProductResponseDTO

```json
{
  "id": "uuid",
  "name": "Notebook Air 14",
  "description": "Notebook liviana con 16 GB de RAM",
  "imageUrl": "https://placehold.co/600x600",
  "price": 1299.99,
  "stock": 12,
  "categoryId": "uuid"
}
```

### CategoryResponseDTO

```json
{ "id": "uuid", "name": "Notebooks" }
```

### UserResponseDTO

```json
{
  "id": "uuid",
  "name": "Administrador",
  "email": "admin@tienda.local",
  "role": "ADMIN"
}
```

Nunca incluye `passwordHash` ni `DNI`.

### CartSummaryResponseDTO

```json
{
  "id": "uuid",
  "userId": "uuid",
  "totalItems": 3,
  "createdAt": "2026-12-19T00:00:00.000Z",
  "updatedAt": "2026-12-19T00:00:00.000Z"
}
```

### CartResponseDTO

```json
{
  "id": "uuid",
  "userId": "uuid",
  "totalItems": 2,
  "total": 149.98,
  "items": [
    {
      "productId": "uuid",
      "name": "Mouse inalámbrico Glide",
      "imageUrl": "https://placehold.co/600x600",
      "price": 49.99,
      "stock": 20,
      "quantity": 2,
      "subtotal": 99.98
    }
  ],
  "createdAt": "2026-12-19T00:00:00.000Z",
  "updatedAt": "2026-12-19T00:00:00.000Z"
}
```

### OrderResponseDTO

```json
{
  "id": "uuid",
  "userId": "uuid",
  "customerName": "Cliente Demo",
  "customerEmail": "cliente@tienda.local",
  "state": "PENDING",
  "total": 3799.98,
  "date": "2026-12-23T12:00:00.000Z",
  "items": [
    {
      "productId": "uuid",
      "name": "Notebook Pro 16",
      "imageUrl": "https://placehold.co/600x600",
      "unitPrice": 1899.99,
      "quantity": 2,
      "subtotal": 3799.98
    }
  ]
}
```

Estados posibles: `PENDING`, `ACCEPTED`, `READY`, `CANCELED`, `DELIVERED`.

## Productos (`/products`)

| Método | Ruta | Auth | Entrada | Respuesta |
|---|---|---|---|---|
| `GET` | `/products` | Público | query: `page`, `limit`, `search`, `categoryId`, `minPrice`, `maxPrice` | `200` paginado de `ProductResponseDTO` |
| `GET` | `/products/getById/:id` | Público | param `id` | `200` `ProductResponseDTO` / `404` |
| `POST` | `/products/create` | `ADMIN` | body `CreateProductDTO` | `201` `ProductResponseDTO` |
| `PATCH` | `/products/update/:id` | `ADMIN` | param `id`, body parcial | `200` `ProductResponseDTO` / `404` |
| `DELETE` | `/products/delete/:id` | `ADMIN` | param `id` | `204` / `404` |

`CreateProductDTO`:

```json
{
  "name": "Producto",
  "description": "Descripción",
  "imageUrl": "https://example.com/imagen.jpg",
  "price": 1299.99,
  "stock": 10,
  "categoryId": "uuid"
}
```

Reglas de validación destacadas:
- `name`: requerido, hasta 120 caracteres.
- `description`: requerido, hasta 2000 caracteres.
- `imageUrl`: requerido; puede ser vacío (`""`) o una URL válida (`http`/`https` u otra parseable por `URL.canParse`).
- `price`: número finito, mayor a `0`, máximo 2 decimales.
- `stock`: entero `>= 0`; opcional al crear (default `0`) y editable por `PATCH`.
- `categoryId`: requerido.
- `PATCH`: todos los campos son opcionales, pero se exige al menos uno.
- Filtros: `search` busca en nombre y descripción (case-insensitive); `minPrice` no puede ser mayor que `maxPrice`.

## Categorías (`/categories`)

| Método | Ruta | Auth | Entrada | Respuesta |
|---|---|---|---|---|
| `GET` | `/categories` | Público | query: `page`, `limit`, `search` | `200` paginado de `CategoryResponseDTO` |
| `GET` | `/categories/getById/:id` | Público | param `id` | `200` `CategoryResponseDTO` / `404` |
| `POST` | `/categories/create` | `ADMIN` | body `{ "name": "..." }` | `201` `CategoryResponseDTO` / `409` |
| `PATCH` | `/categories/update/:id` | `ADMIN` | param `id`, body `{ "name": "..." }` | `200` / `404` |
| `DELETE` | `/categories/delete/:id` | `ADMIN` | param `id` | `204` / `404` |

- `name`: requerido, recortado, entre 1 y 100 caracteres.
- `PATCH`: `name` opcional, pero el body no puede estar vacío.

## Usuarios (`/users`)

| Método | Ruta | Auth | Entrada | Respuesta |
|---|---|---|---|---|
| `POST` | `/users/register` | Público | body `CreateUserDTO` | `201` `UserResponseDTO` / `409` |
| `POST` | `/users/login` | Público | body `{ email, password }` | `201` `{ token, user }` + cookie `access_token` |
| `POST` | `/users/logout` | Público | — | `200` `{ message }` |
| `GET` | `/users/me` | Autenticado | — | `200` `UserResponseDTO` |
| `GET` | `/users` | `ADMIN` | query: `page`, `limit`, `search` | `200` paginado de `UserResponseDTO` |
| `GET` | `/users/getById/:id` | `ADMIN` | param `id` | `200` `UserResponseDTO` / `404` |
| `PATCH` | `/users/update/:id` | Autenticado (propio o `ADMIN`) | param `id`, body parcial | `200` `UserResponseDTO` / `404` |
| `PATCH` | `/users/changePassword` | Autenticado | body `{ currentPassword, newPassword }` | `200` `UserResponseDTO` |
| `DELETE` | `/users/delete/:id` | `ADMIN` | param `id` | `204` / `404` |

Validaciones destacadas:
- `name`: requerido en registro; 1..100 caracteres.
- `DNI`: 7 u 8 dígitos.
- `email`: email válido.
- `password`: entre 8 y 72 caracteres (límite de bcrypt).
- `PATCH /users/update/:id`: permite `name`, `DNI` y/o `email`; body vacío → `400`. No permite cambiar `role` ni `password` por esta vía.
- `search` en `GET /users`: busca por nombre o email (case-insensitive).
- Login: body inválido → `400`; usuario inexistente → `404`; contraseña incorrecta → `401`.
- La cookie `access_token` es httpOnly, dura 24 horas y no está marcada `secure` en desarrollo.

## Carritos (`/carts`)

| Método | Ruta | Auth | Entrada | Respuesta |
|---|---|---|---|---|
| `GET` | `/carts` | `ADMIN` | query: `page`, `limit` | `200` paginado de `CartSummaryResponseDTO` |
| `POST` | `/carts/create` | `CLIENT` | — | `201` `CartSummaryResponseDTO` / `409` |
| `POST` | `/carts/addItem` | `CLIENT` | body `{ productId, quantity }` | `200` `CartResponseDTO` / `404` / `409` |
| `PATCH` | `/carts/updateItem` | `CLIENT` | body `{ productId, quantity }` | `200` `CartResponseDTO` / `404` / `409` |
| `DELETE` | `/carts/removeItem/:productId` | `CLIENT` | param `productId` | `200` `CartResponseDTO` / `404` |
| `POST` | `/carts/clear` | `CLIENT` | — | `200` `CartResponseDTO` / `404` |
| `GET` | `/carts/getByUserId` | `CLIENT` | — | `200` `CartResponseDTO` / `404` |

- `productId`: requerido.
- `quantity`: entero mayor a `0`.
- Un usuario puede tener un solo carrito (`409` si ya existe).
- `getByUserId` devuelve `404` si el usuario todavía no tiene carrito.
- `addItem` verifica que el producto exista (`404`) y que la cantidad resultante no supere el stock (`409`); devuelve el carrito actualizado.
- `updateItem` reemplaza la cantidad del ítem; producto fuera del carrito → `404`; cantidad mayor al stock → `409`; devuelve el carrito actualizado.
- `removeItem` elimina el ítem indicado; si no está en el carrito → `404`; devuelve el carrito actualizado.
- `clear` deja el carrito sin ítems (sin borrar el carrito) y devuelve `CartResponseDTO` vacío.
- Los ítems del carrito incluyen `stock` actual del producto para que el front muestre disponibilidad.

## Pedidos (`/orders`)

| Método | Ruta | Auth | Entrada | Respuesta |
|---|---|---|---|---|
| `POST` | `/orders/checkout` | `CLIENT` | — | `201` `OrderResponseDTO` / `400` / `404` / `409` |
| `GET` | `/orders/myOrders` | `CLIENT` | query: `page`, `limit` | `200` paginado de `OrderResponseDTO` |
| `GET` | `/orders` | `ADMIN` | query: `page`, `limit`, `state` | `200` paginado de `OrderResponseDTO` |
| `GET` | `/orders/getById/:id` | Autenticado (propio o `ADMIN`) | param `id` | `200` `OrderResponseDTO` / `404` |
| `PATCH` | `/orders/updateState/:id` | `ADMIN` | param `id`, body `{ state }` | `200` `OrderResponseDTO` / `400` / `404` |

Reglas de negocio:
- `checkout` exige rol `CLIENT` y un carrito con al menos un ítem (`CartEmptyError` → `400`).
- Valida producto y stock antes de crear el pedido (`404`/`409`); dentro de una transacción descuenta stock con control condicional (`stock >= quantity`), crea `Order` + `OrderItem` con snapshot de nombre/imagen/precio/subtotal, y vacía los ítems del carrito. Si falla el stock o cualquier paso, no se persiste nada.
- El pedido nace en estado `PENDING`; `total` y `unitPrice` usan precios del producto al momento del checkout.
- `myOrders` devuelve solo los pedidos del cliente autenticado (filtrado por `userId` en el backend; el `state` opcional no se aplica por ahora en este endpoint).
- `GET /orders` permite filtrar por `state` (`PENDING|ACCEPTED|READY|CANCELED|DELIVERED`); el listado se ordena por fecha descendente.
- `getById` sirve para el detalle individual: el dueño del pedido o un `ADMIN` reciben `200`; si el pedido no existe o pertenece a otro cliente se responde `404` (no se revela su existencia). El cliente no puede listar pedidos ajenos (`GET /orders` → `403`).
- Las respuestas de pedidos incluyen `customerName` y `customerEmail` del usuario dueño (útiles en el detalle/admin).
- Transiciones válidas: `PENDING → ACCEPTED | CANCELED`; `ACCEPTED → READY | CANCELED`; `READY → DELIVERED | CANCELED`; `CANCELED` y `DELIVERED` son terminales. Cualquier otra transición → `400`.
- Al pasar un pedido a `CANCELED` se repone el stock de sus ítems en la misma transacción. El estado `ACCEPTED` reemplaza al antiguo valor `ACEPTED` del enum Prisma.

## Seed de datos demo

El seed es idempotente y crea/actualiza:
- Usuario admin: email `SEED_ADMIN_EMAIL` (default `admin@tienda.local`), rol `ADMIN`.
- Usuario cliente: email `SEED_CLIENT_EMAIL` (default `cliente@tienda.local`), rol `CLIENT`.
- 4 categorías: Notebooks, Celulares, Audio, Accesorios.
- 8 productos de demo con IDs fijos y stock inicial (se actualizan si ya existen).

Variables requeridas en `.dev.env` (no commitear credenciales):

```text
SEED_ADMIN_PASSWORD=...
SEED_CLIENT_PASSWORD=...
# opcionales:
SEED_ADMIN_EMAIL=admin@tienda.local
SEED_CLIENT_EMAIL=cliente@tienda.local
```

Comandos:

```bash
pnpm --filter backend seed
# o usando Prisma:
pnpm --filter backend exec prisma db seed
```

## Próximas extensiones documentadas en el roadmap

- Fase 3: descuentos.
- Fase 4: imágenes en storage externo (R2/Supabase/Cloudinary), manteniendo `imageUrl` como contrato.
