# Cuidados de la computadora

Estas reglas aplican a todas las sesiones y tareas. La prioridad es mantener la máquina liviana y por debajo de los 60 °C.

## Límites de temperatura

| Estado | Temperatura | Acción |
|---|---|---|
| Ideal | **48 °C** | Trabajar normalmente. |
| Aceptable | **hasta 55 °C** | Se puede continuar con trabajo liviano. |
| Precaución | **56–59 °C** | No iniciar tareas pesadas. Terminar lo actual y esperar. |
| Crítico | **60 °C o más** | Detener procesos pesados, avisar y esperar a bajar de 55 °C. |

Nunca dejar que la temperatura llegue a 60 °C. Si hay duda, medir antes de empezar.

## Fuente de los datos

psensor lee los sensores del kernel mediante `lm-sensors`. Se puede consultar la misma información con:

```bash
sensors
```

Valores de referencia:

- `Package id 0`: temperatura del paquete del CPU.
- `Core 0`, `Core 1`: núcleos.
- `pch_skylake-virtual-0`: sensor virtual del chipset/PCH.

No hace falta abrir psensor. Alcanza con leer esos sensores cuando se necesite. Evitar bucles de monitoreo permanentes; consultar de forma puntual antes y después de una tarea pesada.

## Reglas de trabajo

- **Por defecto no ejecutar tareas pesadas:** nada de `pnpm dev`, `pnpm build`, `tsc --noEmit`, `pnpm test`, levantar Docker/PostgreSQL, navegadores headless, automatización de pruebas ni procesos en paralelo.
- Trabajar principalmente leyendo y editando archivos.
- Las verificaciones son la excepción, no la norma. Hacerlas solo si el usuario las pide o si son imprescindibles para no romper algo.
- Cuando se autorice una verificación:
  - revisar la temperatura primero;
  - ejecutar una sola tarea pesada por vez, sin paralelizar;
  - cerrar servidores, contenedores, navegadores y procesos temporales apenas termine;
  - volver a medir y reportar el resultado.
- No dejar procesos en segundo plano. Si se levantó un servidor, watcher o contenedor para probar, cerrarlo al terminar.
- Si la temperatura ya está en 55 °C o más, no empezar una tarea pesada: informar y esperar.
- Si la temperatura llega a 60 °C, detener los procesos de prueba y avisar de inmediato.

## Excepciones

Un caso excepcional requiere que el usuario lo pida explícitamente. Aun así:

- se mide la temperatura antes;
- se hace la menor cantidad de trabajo posible;
- se cierran todos los procesos al finalizar;
- se indica qué se ejecutó y qué quedó pendiente.
