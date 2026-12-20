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

Todos los endpoints de listado (`GET /products`, `/categories`, `/users`, `/carts`) aceptan:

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
- El orden es estable: productos, categorías y usuarios por nombre ascendente (desempate por `id`); carritos por `createdAt` ascendente (desempate por `id`).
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
| `400` | Validación de entrada, JSON inválido, `PasswordReuseError` |
| `401` | Falta/invalidación de autenticación, contraseña incorrecta |
| `403` | Usuario autenticado sin permiso para el rol (incluye `UnauthorizedError` de use cases) |
| `404` | Usuario/producto/categoría/carrito no encontrado, o ruta inexistente |
| `409` | Usuario/categoría/carrito ya existente |
| `500` | Error inesperado (se loguea en consola; no se exponen detalles) |

## Entidades de respuesta

### ProductResponseDTO

```json
{
  "id": "uuid",
  "name": "Notebook ForIt Air 14",
  "description": "Notebook liviana con 16 GB de RAM",
  "imageUrl": "https://placehold.co/600x600",
  "price": 1299.99,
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
  "name": "Admin ForIt",
  "email": "admin@forit.local",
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
      "name": "Mouse inalámbrico ForIt Glide",
      "imageUrl": "https://placehold.co/600x600",
      "price": 49.99,
      "quantity": 2,
      "subtotal": 99.98
    }
  ],
  "createdAt": "2026-12-19T00:00:00.000Z",
  "updatedAt": "2026-12-19T00:00:00.000Z"
}
```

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
  "categoryId": "uuid"
}
```

Reglas de validación destacadas:
- `name`: requerido, hasta 120 caracteres.
- `description`: requerido, hasta 2000 caracteres.
- `imageUrl`: requerido; puede ser vacío (`""`) o una URL válida (`http`/`https` u otra parseable por `URL.canParse`).
- `price`: número finito, mayor a `0`, máximo 2 decimales.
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
| `POST` | `/carts/addItem` | `CLIENT` | body `{ productId, quantity }` | `204` |
| `GET` | `/carts/getByUserId` | `CLIENT` | — | `200` `CartResponseDTO` / `404` |

- `productId`: requerido.
- `quantity`: entero mayor a `0`.
- Un usuario puede tener un solo carrito (`409` si ya existe).
- `getByUserId` devuelve `404` si el usuario todavía no tiene carrito.
- Pendiente de Fase 2: actualizar cantidad, eliminar ítem, vaciar carrito y devolver el carrito actualizado en `addItem`.

## Seed de datos demo

El seed es idempotente y crea/actualiza:
- Usuario admin: email `SEED_ADMIN_EMAIL` (default `admin@forit.local`), rol `ADMIN`.
- Usuario cliente: email `SEED_CLIENT_EMAIL` (default `cliente@forit.local`), rol `CLIENT`.
- 4 categorías: Notebooks, Celulares, Audio, Accesorios.
- 8 productos de demo con IDs fijos (se actualizan si ya existen).

Variables requeridas en `.dev.env` (no commitear credenciales):

```text
SEED_ADMIN_PASSWORD=...
SEED_CLIENT_PASSWORD=...
# opcionales:
SEED_ADMIN_EMAIL=admin@forit.local
SEED_CLIENT_EMAIL=cliente@forit.local
```

Comandos:

```bash
pnpm --filter backend seed
# o usando Prisma:
pnpm --filter backend exec prisma db seed
```

## Próximas extensiones documentadas en el roadmap

- Fase 2: completar carrito + stock + checkout/pedidos.
- Fase 3: descuentos.
- Fase 4: imágenes en storage externo (R2/Supabase/Cloudinary), manteniendo `imageUrl` como contrato.
