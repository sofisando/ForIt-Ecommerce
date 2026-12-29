# API ForIt Ecommerce

Base URL local: `http://localhost:3000` (el frontend de desarrollo lo consume vía proxy `/api`).

## Convenciones generales

- Formato: JSON (`Content-Type: application/json`) salvo la subida de imágenes (`multipart/form-data`).
- Fechas: ISO 8601 (strings generados por JSON a partir de `Date`).
- Autenticación: cookie httpOnly `access_token` (JWT) que setea `POST /users/login`.
- Roles: `ADMIN`, `CLIENT`.
- Errores de autenticación: `401` si falta token o es inválido; `403` si el rol autenticado no tiene permiso.
- Los controllers no usan `try/catch`: Express 5 reenvía los errores al `errorHandler` central.

### Paginación estándar

Todos los endpoints de listado (`GET /products`, `/categories`, `/users`, `/carts`, `/orders`, `/orders/myOrders`, `/discounts`, `/discounts/offers`, `/discounts/coupons`) aceptan:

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
- El orden es estable: productos, categorías y usuarios por nombre ascendente (desempate por `id`); carritos por `createdAt` ascendente (desempate por `id`); pedidos por fecha descendente (desempate por `id`); descuentos por `dateFrom` descendente (desempate por `id`).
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
| `400` | Validación de entrada, JSON inválido, `PasswordReuseError`, carrito vacío, transición de estado de pedido inválida, `InvalidDiscountError`, `InvalidCouponError` (`"Invalid or expired coupon"`), variante inválida/faltante (`InvalidVariantError`, p. ej. producto con opciones sin `variantId`), imagen inválida/faltante/demasiado grande o `imagePublicId` no registrado/vencido/URL no coincidente (`InvalidImageError`) |
| `401` | Falta/invalidación de autenticación, contraseña incorrecta |
| `403` | Usuario autenticado sin permiso para el rol (incluye `UnauthorizedError` de use cases) |
| `404` | Usuario/producto/categoría/variante/carrito/ítem de carrito/pedido/descuento no encontrado, o ruta inexistente |
| `409` | Usuario/categoría/carrito ya existente, stock insuficiente, o código de descuento duplicado |
| `500` | Error inesperado (se loguea en consola; no se exponen detalles) |
| `502` | Falló la subida o el borrado en el proveedor de imágenes (`ImageUploadError`/`ImageDeleteError`) |
| `503` | Almacenamiento de imágenes sin configurar (`ImageStorageNotConfiguredError`) |

## Entidades de respuesta

### ProductResponseDTO

```json
{
  "id": "uuid",
  "name": "Notebook Air 14",
  "description": "Notebook liviana con 16 GB de RAM",
  "imageUrl": "https://placehold.co/600x600",
  "price": 1299.99,
  "finalPrice": 1039.99,
  "discount": {
    "id": "uuid",
    "name": "20% en Notebooks",
    "type": "PERCENTAGE",
    "value": 20
  },
  "stock": 12,
  "categoryId": "uuid",
  "variants": [
    {
      "id": "uuid-variante",
      "name": "Talle M",
      "price": 1399.99,
      "effectivePrice": 1399.99,
      "finalPrice": 1119.99,
      "discount": {
        "id": "uuid",
        "name": "20% en Notebooks",
        "type": "PERCENTAGE",
        "value": 20
      },
      "stock": 4,
      "imageUrl": "https://placehold.co/600x600/ff0000"
    }
  ]
}
```

- Sin variantes: `variants: []`; `stock` es el stock base, `finalPrice`/`discount` se calculan sobre `price`.
- Con variantes: cada opción tiene su propio `stock`; `price` puede ser `null` (hereda el precio base del producto) o un precio propio; `effectivePrice` es el precio antes de ofertas y `finalPrice`/`discount` aplican la mejor oferta automática vigente sobre ese precio. En el producto, `stock` es la suma del stock de sus opciones y `finalPrice`/`discount` reflejan la opción más barata.
- `variants[].imageUrl` es la imagen opcional de la opción (`null` si no tiene); el cliente usa la imagen principal del producto como fallback.
- `stock` y `finalPrice` son siempre calculados por el backend; los cupones no se reflejan en el catálogo, solo en carrito/checkout.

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
  "subtotal": 1299.98,
  "offerDiscount": 129.99,
  "couponDiscount": 117.00,
  "discountTotal": 246.99,
  "total": 1052.99,
  "couponCode": "BIENVENIDO10",
  "coupon": {
    "code": "BIENVENIDO10",
    "name": "Bienvenido 10%",
    "type": "PERCENTAGE",
    "value": 10,
    "discount": 117.00
  },
  "items": [
    {
      "productId": "uuid",
      "name": "Notebook Air 14",
      "imageUrl": "https://placehold.co/600x600",
      "stock": 12,
      "quantity": 1,
      "originalPrice": 1299.99,
      "price": 1039.99,
      "originalSubtotal": 1299.99,
      "subtotal": 1039.99,
      "discount": 260.00,
      "discountApplied": {
        "id": "uuid",
        "name": "20% en Notebooks",
        "type": "PERCENTAGE",
        "value": 20,
        "amount": 260.00
      },
      "variantId": "uuid-variante",
      "variant": { "id": "uuid-variante", "name": "Talle M" }
    }
  ],
  "createdAt": "2026-12-19T00:00:00.000Z",
  "updatedAt": "2026-12-19T00:00:00.000Z"
}
```

Los precios y descuentos siempre los calcula el backend: primero la mejor oferta automática por ítem (sin acumular ofertas entre sí) y luego el cupón (uno por pedido) sobre el subtotal ya con ofertas. Si el cupón guardado en el carrito dejó de estar vigente o de aplicar, la respuesta lo expone en `couponCode` con `coupon: null` y sin descuento; `checkout` en ese caso falla con `InvalidCouponError` (`400`). En ítems con variante, `originalPrice`/`price`/`stock` corresponden a la opción elegida (`variantId`/`variant` solo aparecen cuando hay variante). `imageUrl` del ítem usa la imagen de la variante elegida si existe; si no, la imagen principal del producto. Lo mismo aplica al snapshot `imageUrl` de `OrderItem`.

### OrderResponseDTO

```json
{
  "id": "uuid",
  "userId": "uuid",
  "customerName": "Cliente Demo",
  "customerEmail": "cliente@tienda.local",
  "state": "PENDING",
  "subtotal": 3799.98,
  "offerDiscount": 760.00,
  "couponDiscount": 303.99,
  "discountTotal": 1063.99,
  "couponCode": "BIENVENIDO10",
  "coupon": {
    "code": "BIENVENIDO10",
    "name": "Bienvenido 10%",
    "type": "PERCENTAGE",
    "value": 10,
    "amount": 303.99
  },
  "total": 2736.00,
  "date": "2026-12-23T12:00:00.000Z",
  "items": [
    {
      "productId": "uuid",
      "name": "Notebook Pro 16",
      "imageUrl": "https://placehold.co/600x600",
      "originalUnitPrice": 1899.99,
      "unitPrice": 1519.99,
      "discount": 760.00,
      "discountApplied": {
        "id": "uuid",
        "name": "20% en Notebooks",
        "type": "PERCENTAGE",
        "value": 20,
        "amount": 760.00
      },
      "quantity": 2,
      "subtotal": 3039.98,
      "variant": { "id": "uuid-variante", "name": "Talle M" }
    }
  ]
}
```

Los campos de descuento, la variante (`variant: { id, name }`) y `imageUrl` son snapshots persistidos al hacer checkout: siguen visibles aunque la regla, la opción o las imágenes del producto se modifiquen/eliminen después. `imageUrl` toma la imagen de la variante elegida si existe; si no, la del producto. `variant` se omite en ítems sin opción. `coupon` guarda nombre/tipo/valor/monto del cupón aplicado (o `null`).

Estados posibles: `PENDING`, `ACCEPTED`, `READY`, `CANCELED`, `DELIVERED`.

### DiscountResponseDTO

```json
{
  "id": "uuid",
  "name": "20% en Notebooks",
  "type": "PERCENTAGE",
  "value": 20,
  "code": null,
  "active": true,
  "dateFrom": "2026-11-23T00:00:00.000Z",
  "dateTo": "2027-03-23T00:00:00.000Z",
  "productsApplied": [],
  "categoriesApplied": ["uuid-categoria-notebooks"]
}
```

- `type`: `PERCENTAGE` (1..100, hasta 2 decimales) o `FIXED_AMOUNT` (mayor a 0, hasta 2 decimales).
- `code`: `null` = oferta automática; con código = cupón (`3..30` caracteres `[A-Z0-9_-]`, se normaliza a mayúsculas).
- `productsApplied` / `categoriesApplied`: alcance; si ambos están vacíos aplica a todo el carrito.
- `active` indica si está habilitado; además debe estar dentro de `dateFrom..dateTo`.

## Productos (`/products`)

| Método | Ruta | Auth | Entrada | Respuesta |
|---|---|---|---|---|
| `GET` | `/products` | Público | query: `page`, `limit`, `search`, `categoryId`, `minPrice`, `maxPrice` | `200` paginado de `ProductResponseDTO` |
| `GET` | `/products/best-sellers` | Público | query: `limit` (entero `1..20`, default `8`) | `200` `{ items: ProductResponseDTO[] }` |
| `GET` | `/products/getById/:id` | Público | param `id` | `200` `ProductResponseDTO` / `404` |
| `POST` | `/products/create` | `ADMIN` | body `CreateProductDTO` | `201` `ProductResponseDTO` |
| `PATCH` | `/products/update/:id` | `ADMIN` | param `id`, body parcial | `200` `ProductResponseDTO` / `404` |
| `DELETE` | `/products/delete/:id` | `ADMIN` | param `id` | `204` / `404` |

`CreateProductDTO`:

```json
{
  "name": "Producto",
  "description": "Descripción",
  "imageUrl": "https://res.cloudinary.com/.../forit/products/principal.jpg",
  "imagePublicId": "forit/products/principal",
  "price": 1299.99,
  "stock": 10,
  "categoryId": "uuid",
  "variants": [
    { "name": "Talle S", "price": null, "stock": 3 },
    {
      "name": "Talle M",
      "price": 1399.99,
      "stock": 5,
      "imageUrl": "https://res.cloudinary.com/.../forit/products/talle-m.jpg",
      "imagePublicId": "forit/products/talle-m"
    }
  ]
}
```

Reglas de validación destacadas:
- `name`: requerido, hasta 120 caracteres.
- `description`: requerido, hasta 2000 caracteres.
- `imageUrl`: requerido; puede ser vacío (`""`) o una URL válida (`http`/`https` u otra parseable por `URL.canParse`).
- `imagePublicId`: opcional/anulable; si `imageUrl` no está vacía es obligatorio que corresponda a una subida registrada por `POST /uploads/images` con exactamente la misma URL (si falta, no existe o no coincide → `400 InvalidImageError`). Es el mecanismo para que backend borre el asset al reemplazar/quitar/eliminar. Si `imageUrl` es `""`, `imagePublicId` debe omitirse/`null`. No se admiten URLs manuales nuevas.
- `price`: número finito, mayor a `0`, máximo 2 decimales.
- `stock`: entero `>= 0`; opcional al crear (default `0`) y editable por `PATCH`. Cuando el producto tiene variantes, el stock disponible para la venta es el de cada variante (el stock base queda ignorado).
- `categoryId`: requerido.
- `variants`: opcional (hasta 50 opciones). Cada opción tiene `name` (requerido, hasta 80 caracteres, único por producto sin distinguir mayúsculas), `price` (precio propio opcional; `null`, `undefined` o vacío en el form hereda el precio base), `stock` (entero `>= 0`), `imageUrl` (opcional/anulable; `""`/`null` = sin imagen propia → fallback a la imagen principal) e `imagePublicId` (opcional/anulable con las mismas reglas que el del producto). En `PATCH`, enviar `variants` reemplaza el conjunto: las opciones con `id` se actualizan, las que no lo tienen se crean y las omitidas se eliminan (`404` si un `id` no pertenece al producto). Si el producto tiene variantes, el cliente debe elegir una para agregarlo al carrito.
- En `PATCH`, si `imageUrl` no cambia se conserva el `imagePublicId` existente (permite seguir editando productos legacy/seed con imágenes externas sin `publicId`); si la imagen cambia a una URL no vacía se exige el `publicId` pendiente nuevo de una subida. Al persistir un reemplazo/eliminación se borran automáticamente los assets anteriores en Cloudinary (best-effort: un fallo se loguea sin revertir la operación). `DELETE /products/delete/:id` también borra las imágenes del producto y sus variantes.
- No se admiten videos.
- `PATCH`: todos los campos son opcionales, pero se exige al menos uno.
- Filtros: `search` busca en nombre y descripción (case-insensitive); `minPrice` no puede ser mayor que `maxPrice`.
- `GET /products/best-sellers`: ranking real calculado sumando `quantity` de `OrderItem` de pedidos con estado distinto de `CANCELED` (snapshot del producto), ordenado de mayor a menor ventas y desempatado por `productId`. Devuelve solo productos que siguen existiendo, con ofertas activas/variantes aplicadas igual que `GET /products`; si no hay ventas responde `{ "items": [] }`.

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
| `POST` | `/carts/addItem` | `CLIENT` | body `{ productId, quantity, variantId? }` | `200` `CartResponseDTO` / `400` / `404` / `409` |
| `PATCH` | `/carts/updateItem` | `CLIENT` | body `{ productId, quantity, variantId? }` | `200` `CartResponseDTO` / `400` / `404` / `409` |
| `DELETE` | `/carts/removeItem/:productId` | `CLIENT` | param `productId`, query opcional `variantId` | `200` `CartResponseDTO` / `404` |
| `POST` | `/carts/clear` | `CLIENT` | — | `200` `CartResponseDTO` / `404` |
| `POST` | `/carts/applyCoupon` | `CLIENT` | body `{ code }` | `200` `CartResponseDTO` / `400` / `404` |
| `DELETE` | `/carts/removeCoupon` | `CLIENT` | — | `200` `CartResponseDTO` / `404` |
| `GET` | `/carts/getByUserId` | `CLIENT` | — | `200` `CartResponseDTO` / `404` |

- `productId`: requerido.
- `quantity`: entero mayor a `0`.
- `variantId`: opcional/`null` en productos sin variantes. Si el producto tiene variantes es obligatorio (`400 InvalidVariantError` si falta); debe pertenecer al producto (`404 VariantNotFoundError` si no existe). Cada combinación producto + variante es una línea distinta del carrito; los ítems sin variante se identifican solo por `productId`.
- Un usuario puede tener un solo carrito (`409` si ya existe).
- `getByUserId` devuelve `404` si el usuario todavía no tiene carrito.
- `addItem` verifica que el producto/variante exista (`404`) y que la cantidad resultante no supere el stock de la variante o del producto (`409`); devuelve el carrito actualizado.
- `updateItem` reemplaza la cantidad del ítem (misma identidad `productId` + `variantId`); ítem fuera del carrito → `404`; cantidad mayor al stock → `409`; devuelve el carrito actualizado.
- `removeItem` elimina el ítem indicado por `productId` y `variantId` (query); si no está en el carrito → `404`; devuelve el carrito actualizado.
- Precio y stock de cada línea con variante salen de la variante (precio propio o precio base como fallback), no del stock base del producto.
- `clear` deja el carrito sin ítems (sin borrar el carrito) y devuelve `CartResponseDTO` vacío (también quita el cupón guardado).
- Los ítems del carrito incluyen `stock` actual del producto para que el front muestre disponibilidad.
- `applyCoupon` valida que el código exista, sea cupón, esté activo y vigente, y que aplique al contenido del carrito; si no, `400 InvalidCouponError`. Reemplaza el cupón anterior (uno por carrito) y devuelve el carrito con el descuento calculado.
- `removeCoupon` quita el cupón guardado y recalcula el carrito.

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
- Recalcula las ofertas automáticas vigentes y revalida el cupón guardado; si el cupón ya no es válido o no aplica, devuelve `400 InvalidCouponError` sin crear el pedido (el frontend debe quitarlo o corregirlo).
- Valida producto, variante y stock antes de crear el pedido (`404`/`409`, y `400` si falta variante); dentro de una transacción descuenta stock con control condicional (`stock >= quantity`) de la variante elegida o del producto si no tiene variantes, crea `Order` + `OrderItem` con snapshot de nombre/imagen/precio original/precio final/descuento aplicado/variante (`{ id, name }`), guarda en el pedido `subtotal`, `offerDiscount`, `couponDiscount`, `couponCode` y `coupon` (snapshot), y vacía los ítems y el cupón del carrito. Si falla el stock o cualquier paso, no se persiste nada.
- El pedido nace en estado `PENDING`; `total` y los precios guardados usan los valores calculados por el backend al momento del checkout.
- `myOrders` devuelve solo los pedidos del cliente autenticado (filtrado por `userId` en el backend; el `state` opcional no se aplica por ahora en este endpoint).
- `GET /orders` permite filtrar por `state` (`PENDING|ACCEPTED|READY|CANCELED|DELIVERED`); el listado se ordena por fecha descendente.
- `getById` sirve para el detalle individual: el dueño del pedido o un `ADMIN` reciben `200`; si el pedido no existe o pertenece a otro cliente se responde `404` (no se revela su existencia). El cliente no puede listar pedidos ajenos (`GET /orders` → `403`).
- Las respuestas de pedidos incluyen `customerName` y `customerEmail` del usuario dueño (útiles en el detalle/admin).
- Transiciones válidas: `PENDING → ACCEPTED | CANCELED`; `ACCEPTED → READY | CANCELED`; `READY → DELIVERED | CANCELED`; `CANCELED` y `DELIVERED` son terminales. Cualquier otra transición → `400`.
- Al pasar un pedido a `CANCELED` se repone el stock de sus ítems en la misma transacción (en la variante correspondiente si el snapshot la incluye). El estado `ACCEPTED` reemplaza al antiguo valor `ACEPTED` del enum Prisma.

## Descuentos y cupones (`/discounts`)

| Método | Ruta | Auth | Entrada | Respuesta |
|---|---|---|---|---|
| `GET` | `/discounts/offers` | Público | query: `page`, `limit` | `200` paginado de ofertas automáticas activas y vigentes |
| `GET` | `/discounts/coupons` | Público | query: `page`, `limit` | `200` paginado de cupones activos y vigentes |
| `GET` | `/discounts` | `ADMIN` | query: `page`, `limit`, `search`, `kind` (`offer`\|`coupon`) | `200` paginado de `DiscountResponseDTO` |
| `GET` | `/discounts/getById/:id` | `ADMIN` | param `id` | `200` `DiscountResponseDTO` / `404` |
| `POST` | `/discounts/create` | `ADMIN` | body `CreateDiscountDTO` | `201` `DiscountResponseDTO` / `400` / `404` / `409` |
| `PATCH` | `/discounts/update/:id` | `ADMIN` | param `id`, body parcial | `200` `DiscountResponseDTO` / `400` / `404` / `409` |
| `DELETE` | `/discounts/delete/:id` | `ADMIN` | param `id` | `204` / `404` |

`CreateDiscountDTO`:

```json
{
  "name": "20% en Notebooks",
  "type": "PERCENTAGE",
  "value": 20,
  "code": null,
  "active": true,
  "dateFrom": "2026-11-23T00:00:00.000Z",
  "dateTo": "2027-03-23T00:00:00.000Z",
  "productsApplied": [],
  "categoriesApplied": ["uuid-categoria"]
}
```

Reglas de negocio y validación:
- Alcance: productos y/o categorías específicas; si ambos arrays están vacíos, aplica a todo el carrito. Los IDs se validan (`404` si producto/categoría no existe).
- Ofertas automáticas (`code: null`): se aplica solo la **mejor** oferta por ítem; las ofertas no se acumulan entre sí. Se reflejan en `finalPrice`/`discount` del catálogo y en el carrito.
- Cupones (`code` presente): uno por pedido/carrito; se aplica después de las ofertas automáticas sobre el subtotal ya descontado de los ítems alcanzados. Un monto fijo se topea al subtotal elegible y el total nunca queda negativo.
- `value`: para `PERCENTAGE` entre `1` y `100`; para `FIXED_AMOUNT` mayor a `0`; máximo 2 decimales.
- `code`: opcional; si viene vacío o `null` es oferta automática. Si existe, se normaliza a mayúsculas, debe tener 3..30 caracteres `[A-Z0-9_-]` y ser único (`409`).
- `dateFrom` debe ser anterior a `dateTo`; `PATCH` exige al menos un campo.
- Los descuentos se calculan siempre en backend; los eliminar/modificar no alteran pedidos ya hechos porque el pedido guarda snapshots.

## Favoritos (`/favorites`)

| Método | Ruta | Auth | Entrada | Respuesta |
|---|---|---|---|---|
| `GET` | `/favorites` | `CLIENT` | — | `200` `{ items: ProductResponseDTO[], total }` (más recientes primero, con ofertas activas calculadas por el backend) |
| `POST` | `/favorites/:productId` | `CLIENT` | param `productId` | `201` `{ productId, createdAt }` / `404` producto inexistente |
| `DELETE` | `/favorites/:productId` | `CLIENT` | param `productId` | `204` (idempotente) |

Reglas:
- Un usuario puede guardar un producto una sola vez (`@@unique([userId, productId])`); repetir `POST` o `DELETE` no duplica ni falla (idempotente).
- Solo `CLIENT`; `ADMIN` recibe `403` y sin sesión `401`.
- Al eliminar un producto o usuario, sus favoritos se borran en cascada (`onDelete: Cascade`).
- Los favoritos no reservan stock ni afectan el carrito/pedidos.

## Subida de imágenes (`/uploads`)

| Método | Endpoint | Rol | Entrada | Respuestas |
|---|---|---|---|---|
| `POST` | `/uploads/images` | `ADMIN` | `multipart/form-data` con campo `image` (un archivo) | `201` `{ "url": "https://...", "publicId": "forit/products/..." }` / `400` / `401` / `403` / `502` / `503` |
| `DELETE` | `/uploads/images` | `ADMIN` | query `publicId` (requerido) | `204` / `400` / `401` / `403` / `502` / `503` |

- Formatos permitidos: **JPEG, PNG o WebP**. Se valida el MIME y la firma real del archivo (magic bytes), así que un archivo renombrado o con MIME falso se rechaza con `400`.
- Tamaño máximo: **5 MB** (`5 * 1024 * 1024` bytes). Archivo vacío, campo distinto de `image` o más de un archivo → `400`.
- El backend sube la imagen a **Cloudinary** (carpeta `forit/products`), limita el tamaño a 1200×1200 px (`crop: limit`) y devuelve una URL segura con optimización automática (`q_auto,f_auto`) más su `publicId`.
- Cada subida se registra en la tabla `ImageUpload` como pendiente de asociar. `Product.imageUrl`/`imagePublicId` y `Variant.imageUrl`/`imagePublicId` persisten las imágenes; el formulario admin de productos sube únicamente archivos (sin campo de URL manual). No hay soporte de videos.
- `DELETE /uploads/images?publicId=...`: si el asset ya está referenciado por un producto o variante, solo elimina el registro pendiente; si no está referenciado, lo borra en Cloudinary (`invalidate: true`) y elimina el registro. Es idempotente: un `publicId` sin registro pendiente devuelve `204`.
- **Limpieza automática de abandonados:** las subidas pendientes con más de **24 hs** se revisan al arrancar el backend y cada hora (`cleanupAbandonedImages`): se borran en Cloudinary las no referenciadas y se conserva el asset (quitando la fila) si quedó referenciado por un fallo parcial; los fallos de borrado se reintentan en la próxima corrida.
- Si faltan `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` o `CLOUDINARY_API_SECRET`, el backend arranca normal y estos endpoints responden `503 {"message":"Image storage is not configured"}`. Si Cloudinary rechaza/falla la subida o el borrado → `502` (`"Image upload failed"` / `"Image deletion failed"`).

Ejemplo:

```bash
curl -X POST http://localhost:3000/uploads/images \
  -b cookies.txt \
  -F "image=@foto-producto.jpg"

curl -X DELETE "http://localhost:3000/uploads/images?publicId=forit%2Fproducts%2Fabc123" \
  -b cookies.txt
```

Respuesta de subida:

```json
{
  "url": "https://res.cloudinary.com/<cloud>/image/upload/c_limit,h_1200,w_1200,f_auto,q_auto/v.../forit/products/....jpg",
  "publicId": "forit/products/...."
}
```

## Seed de datos demo

El seed es idempotente y crea/actualiza:
- Usuario admin: email `SEED_ADMIN_EMAIL` (default `admin@tienda.local`), rol `ADMIN`.
- Usuario cliente: email `SEED_CLIENT_EMAIL` (default `cliente@tienda.local`), rol `CLIENT`.
- 4 categorías: Notebooks, Celulares, Audio, Accesorios.
- 8 productos de demo con IDs fijos y stock inicial (se actualizan si ya existen).
- 4 descuentos de demo con IDs fijos (vigencia ±30/90 días, se actualizan si ya existen): ofertas automáticas `20% en Notebooks` y `10% en Audio`; cupones global `BIENVENIDO10` (10%) y `CELULARES50` ($50 en Celulares).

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

- Fase 5: reviews/valoraciones, dashboard analítico y OpenAPI/Swagger.
