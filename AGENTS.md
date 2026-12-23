# AGENTS.md

## Proyecto
ForIt Ecommerce — backend de e-commerce con Clean Architecture y DDD.
Stack: Node.js 22 + TypeScript + Express + PostgreSQL 17 + Prisma 7, monorepo pnpm (`apps/backend`, `apps/frontend`, `domain` como `@forit/domain`), Docker Compose.

## Inicio de sesión (contexto mínimo)
1. Leer este archivo.
2. Leer `docs/cuidados_compu.md`.
3. Leer `docs/CURRENT_TASK.md`.
4. Leer `docs/ARCHITECTURE.md` si la tarea toca código, arquitectura, DB o Docker.
5. Leer `docs/ROADMAP.md` si la tarea es planificar, elegir próximos pasos o iniciar una feature nueva.
6. Revisar `docs/implementacion.md` solo si se buscan ideas/decisiones pendientes.
7. Leer `README.md` para detalle operativo (Docker, roles de PostgreSQL, entorno).

No leer documentación de forma indiscriminada.

## Comandos
- `pnpm install`
- Backend dev: `pnpm --filter backend run dev` (carga `../../.dev.env`, puerto 3000)
- Build backend: `pnpm --filter backend build`
- Build dominio: `pnpm --filter @forit/domain build`
- Tests backend: `pnpm --filter backend test` (Vitest)
- Test DB: `pnpm --filter backend run test:db`
- Prisma generate: `pnpm --filter backend exec prisma generate --schema src/infra/prisma/schema.prisma`
- Prisma migrate dev: `pnpm --filter backend exec prisma migrate dev --name <nombre>`
- Docker: `docker compose up --build`; Studio: `docker compose --profile admin up studio` (http://localhost:5555)
- Frontend (en `apps/frontend`, aparte, instalado con npm):
  - dev: `cd apps/frontend && npm run dev`
  - build: `npm run build` · lint: `npm run lint` · tests: `npm run test`

## Entorno de desarrollo (decisión 2026-12-19)
- Desarrollo diario **local**: PostgreSQL local (`localhost:5432`, base `for_it`, usuario `sofi` con `.dev.env`), backend con `pnpm --filter backend run dev` y frontend en `apps/frontend` con `npm run dev`.
- Docker queda **reservado para pruebas de integración/producción** (PostgreSQL 17, roles `forit_app`/`forit_migrator`/`forit_admin`, imágenes y servicio de migración). No reconstruir imágenes Docker para cambios diarios.
- Seed local: `pnpm --filter backend seed` (lee `.dev.env`; requiere `SEED_ADMIN_PASSWORD` y `SEED_CLIENT_PASSWORD`). La base local ya tiene los datos demo cargados.

## Cuidados de la máquina
- Leer y aplicar `docs/cuidados_compu.md` en cada sesión.
- Por defecto, no ejecutar builds, servidores, navegadores, tests ni pruebas pesadas; son la excepción y requieren pedido explícito o necesidad justificada.
- Mantener el CPU por debajo de 60 °C: ideal 48 °C, aceptable hasta 55 °C. A 60 °C, detener procesos y avisar.
- No dejar procesos en segundo plano (docker, servidores, watchers); cerrarlos al terminar.

## Verificación (no confundir)
- **Tipos/build backend:** `pnpm --filter backend build`.
- **Tipos dominio:** `pnpm --filter @forit/domain build`.
- **Tests backend:** `pnpm --filter backend test` (suite completa activa; no hay e2e ni integración con DB real; no asumir que todo está cubierto).
- **Frontend:** `cd apps/frontend && npm run build` (tipos + Vite), `npm run lint`, `npm run test` (Vitest + Testing Library con fetch mockeado).
- **Prueba funcional:** manual contra la API/Docker o frontend en navegador; no hay suite e2e.
- Antes de ejecutar una verificación, revisar `docs/cuidados_compu.md`.
- Una tarea no está "verificada" solo por pasar tipos o build. Indicar siempre qué se comprobó y qué quedó pendiente.

## Protección de cambios locales
- Antes de modificar archivos, revisar `git status`.
- Nunca descartar, sobrescribir ni revertir cambios locales preexistentes sin autorización explícita.
- `apps/frontend/` es el frontend nuevo (React 19 + TS + Vite, trackeado en la rama `add_frontend` desde `f127d6d`): no commitear cambios nuevos ni volver a estilos legacy sin pedido explícito. El legacy está archivado en `legacy/frontend-legacy/` (ignorado por git) solo como referencia local; no pulirlo ni levantarlo.
- `Z-CLEAN-ARQUITECTURA` y `zz- preguntas.txt` son notas locales (ignoradas por git): no borrarlas ni reescribirlas sin pedido.
- Preservar modificaciones no relacionadas con la tarea actual.

## Reglas de trabajo
- Antes de iniciar una feature, ubicarla en `docs/ROADMAP.md` y respetar la fase/criterio de salida.
- Investigar antes de modificar. No reescribir sistemas que funcionan ni introducir abstracciones innecesarias.
- **No agregar dependencias sin consultar antes con el usuario.**
- Frontend: el backend es la autoridad de permisos; guards solo UX. Sin `dangerouslySetInnerHTML`/`innerHTML`/TinyMCE, sin guardar sesión/DNI/tokens en localStorage. Estado de servidor con TanStack Query; filtros/paginación en URL. `npm install` del frontend va dentro de `apps/frontend` (lockfile propio; raíz sin `workspaces` npm y pnpm limitado a `domain` + `apps/backend`).
- Respetar las capas: `domain` no depende de Express/Prisma; `application` (casos de uso) depende de interfaces del dominio; `infra` implementa repos/servicios/mappers; `presentation` maneja HTTP.
- Los casos de uso activos viven en `apps/backend/src/application/use-cases/`; `domain/src/use-cases/` está comentado/legacy, no revivir sin consultar.
- El backend importa `@forit/domain` desde `domain/dist`: si se cambia el dominio, hay que rebuildearlo para que el backend lo vea.
- El cliente Prisma se genera en `apps/backend/src/infra/generated/prisma/` (ignorado por git): si cambia el schema, regenerar.
- Mantener el idioma y estilo del archivo editado (código/identificadores mayormente en inglés, comentarios y mensajes en español).
- **Seguimiento en Git/GitHub en inglés (2026-12-23):** todos los mensajes de commit, nombres de ramas/PRs, descripciones de PRs, issues y cualquier texto de seguimiento en Git/GitHub deben escribirse en inglés en este proyecto. La documentación interna del repo (`docs/`, `AGENTS.md`) y los comentarios/mensajes de la app siguen en español.
- No eliminar logs de depuración existentes salvo pedido explícito.
- Secretos y credenciales solo por variables de entorno (`.env`, `.dev.env`); no hardcodear ni commitear.

## Mantenimiento de la memoria
- `AGENTS.md`: solo si cambian reglas o convenciones permanentes.
- `docs/ARCHITECTURE.md`: solo ante cambios arquitectónicos reales (nuevas capas, servicios, modelos, flujos).
- `docs/CURRENT_TASK.md`: al finalizar o cambiar una tarea significativa; reemplazar el estado anterior, sin acumular historial.
- `docs/implementacion.md`: ideas y decisiones de diseño que conviene no perder entre compactaciones; marcar claramente qué está implementado y qué no.
- `docs/ROADMAP.md`: orden de fases, prioridades y criterios para no descarrilar; actualizar cuando cambien prioridades o se cierre una fase.
- `docs/cuidados_compu.md`: solo si cambian las preferencias de temperatura o el protocolo de trabajo.

## Referencias
- Cuidados de la computadora: `docs/cuidados_compu.md`.
- Arquitectura y mapa del código: `docs/ARCHITECTURE.md`.
- Estado actual del desarrollo: `docs/CURRENT_TASK.md`.
- Ideas y decisiones de implementación: `docs/implementacion.md`.
- Plan por fases y prioridades: `docs/ROADMAP.md`.
- Detalle operativo (Docker, roles, entorno): `README.md`.
