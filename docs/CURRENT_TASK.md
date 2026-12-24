# Tarea actual

## Objetivo

Fase 4 — Imágenes: proveedor Cloudinary aprobado, subida de imágenes desde el admin de productos con preview y URL manual de respaldo, manteniendo `Product.imageUrl` como contrato y sin migración de base de datos. Los cambios de Fase 4 se commitearon y se pushearon a `origin/add_frontend` el 2026-12-23.

## Estado de la rama y el entorno (2026-12-23)

- Rama `add_frontend`; Fase 4 commiteada y pusheada a `origin/add_frontend` (commits en inglés: backend/dominio, frontend y docs/config). Push anterior de referencia: Fase 3 en `03a2a95`.
- Desarrollo local con PostgreSQL local `for_it`/`sofi`; Fase 4 no agregó columnas ni migraciones.
- Credenciales Cloudinary cargadas localmente en `.dev.env` y `.env` (ignorados por git; no se versionan).
- Dependencias agregadas al backend (aprobadas por la usuaria): `cloudinary` y `multer`; dev `@types/multer`. Frontend sin dependencias nuevas.
- Hay servidores de desarrollo locales levantados en terminales de la usuaria (backend watch en puerto 3000 y Vite en 5173); no se cerraron.
- Docker/PostgreSQL 17/roles `forit_*` siguen pospuestos. `docker-compose.yml` ya pasa `CLOUDINARY_*` al backend desde `.env`.

## Implementado

### Dominio (`@forit/domain`)

- `domain/src/services/image-storage.ts`: contrato `ImageStorage.uploadImage({ data, mimeType })`, `MAX_IMAGE_SIZE_BYTES = 5 MB`, MIME permitidos (`image/jpeg`, `image/png`, `image/webp`), `detectImageMimeType` (firma real JPEG/PNG/WebP) y `validateImageUpload` (no vacío, tamaño, MIME y coincidencia con la firma). Sin dependencia de Express/Prisma/Cloudinary.
- Errores nuevos en `types-errors.ts`: `InvalidImageError`, `ImageUploadError`, `ImageStorageNotConfiguredError`.

### Backend

- Caso de uso `application/use-cases/upload/uploadImage.ts`: exige `actor.role === ADMIN`, valida el archivo y delega en `ImageStorage`; devuelve `UploadImageResponseDTO { url }`.
- Adapter `infra/services/cloudinary-image-storage.ts`: `CloudinaryImageStorage` sube en memoria con `upload_stream` a la carpeta `forit/products`, limita a 1200×1200 (`crop: limit`) y arma la URL segura con `quality: auto` y `fetch_format: auto` (`q_auto,f_auto`). `UnconfiguredImageStorage` se usa cuando faltan credenciales: el backend arranca normal y el endpoint responde `503`.
- `infra/container/services.ts`: instancia compartida `imageStorage`.
- Presentación: `POST /uploads/images` (auth + `requireRole(ADMIN)` + multer memoryStorage con 1 archivo y límite 5 MB + controller). El middleware traduce errores de multer a `InvalidImageError` (tamaño, campo inesperado, etc.); el controller rechaza archivo faltante y pasa `buffer`, `mimetype` y `size`.
- `errorHandler`: `InvalidImageError` → 400 con mensaje, `ImageUploadError` → 502 `"Image upload failed"`, `ImageStorageNotConfiguredError` → 503 `"Image storage is not configured"`; los 5xx mapeados se loguean.
- Variables nuevas: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` en `.dev.env` (local) y `.env` (Docker). `.example.env` actualizado.
- Mock de storage para tests: `infra/services/mocks/mock-image-storage.ts`.

### Frontend (`apps/frontend`)

- `shared/api/client.ts`: `request` acepta `formData` y `timeoutMs`; `api.postForm` envía `multipart/form-data` sin forzar `Content-Type: application/json`.
- `features/admin/products/api.ts` y `hooks/use-product-mutations.ts`: `uploadProductImage(file)` hacia `POST /uploads/images` (timeout 30 s) y hook `useUploadProductImage`.
- `ProductFormPage`: bloque de imagen con input de archivo (`image/jpeg,image/png,image/webp`), validación cliente (`validateImageFile` en `schemas.ts`: tipo, vacío, 5 MB), estado “Subiendo...”, preview con `ProductImage`, botón “Quitar imagen”, campo de URL manual como alternativa y mensajes específicos para 502/503. La URL devuelta se carga en `imageUrl` y se persiste al guardar el producto.
- Tests nuevos/ampliados: `features/admin/products/schemas.test.ts` (validación de archivo) y `shared/api/client.test.ts` (`postForm` multipart).

## Verificación (2026-12-23)

- `pnpm --filter @forit/domain build`: **OK**.
- `pnpm --filter backend build`: **OK**.
- `pnpm --filter backend test -- --run`: **107 tests passed en 26 archivos** (incluye `upload/uploadImage.test.ts` y nuevos casos de `error.middleware.test.ts`).
- Smoke de API local contra el backend existente en puerto 3000 (`/tmp/opencode/smoke-fase4.mjs`): `401` sin auth; `403` con CLIENT; `400` para archivo faltante, campo incorrecto, SVG, MIME falso (JPEG declarado PNG) y archivo > 5 MB; `503` con PNG válido en el momento del smoke, cuando todavía no había credenciales cargadas. No se modificaron datos de la base.
- `cd apps/frontend && npx tsc --noEmit`: **OK**.
- `cd apps/frontend && npm run lint`: **OK**.
- `cd apps/frontend && npm run test`: **47 tests passed en 8 archivos**.
- `cd apps/frontend && npm run build`: **OK** (warning conocido de chunk >500 kB y comentarios de zod).
- Temperatura: la corrida de tests backend llegó a 60 °C y se frenó; se esperó a ≤50 °C y se siguió de a una verificación. El resto se mantuvo ≤57 °C.

## Pendiente / no verificado

- **Subida real a Cloudinary**: credenciales cargadas en `.dev.env`/`.env`; falta reiniciar el backend para que tome las variables y validar una subida real (repetir `/tmp/opencode/smoke-fase4.mjs` con `CLOUDINARY_API_KEY` cargada, que exige `201` + URL de `res.cloudinary.com`, o probar desde el navegador).
- **Prueba manual en navegador**: `/admin/productos/nuevo` y edición → subir imagen, ver preview, guardar producto, ver imagen en catálogo/detalle; probar quitar imagen y URL manual.
- **Docker/PostgreSQL 17/roles `forit_*` y migraciones acumuladas**: siguen pendientes; las variables `CLOUDINARY_*` de `.env` ya están conectadas en `docker-compose.yml`.
- **Fase 0.7:** falta test de integración automatizado con DB; sin e2e ni CI.

## Próximos pasos

1. Reiniciar el backend con `.dev.env` actualizado y probar subida real a Cloudinary + flujo completo en navegador.
2. Seguir con Fase 0.7 (test de integración con DB) o Fase 5 (extras) según prioridad.
