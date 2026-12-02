# Actividades extra

Registro de lo que pide la prueba técnica **Catálogo de Productos UPC** además de las historias obligatorias HU-01 a HU-04:
- las historias extra HU-E1 a HU-E3;
- los entregables del §10;
- la sesión de defensa del §11.

Cada actividad se contrasta con lo que ya hay en el repositorio.

**Fuentes revisadas:** `PruebaTecnica_Productos_UPC.pdf` (v1.0, §2, §8, §10 y §11), el código en `main` (`85ad9c7`), el README, `ia/` y el estado del repositorio en GitHub, el 2026-12-01. Estados actualizados el 2026-12-02 a las 01:58 UTC, con `main` en `cb8c74f`.

**Cómo se usa esta carpeta** (igual que [`observaciones/`](../observaciones/README.md))
1. Cada actividad tiene un ID (`EXT-01`, `ENT-03`…) y sigue la [plantilla](_plantilla.md).
2. El estado dice cuánto está cumplido hoy. La «Decisión final» queda en _Pendiente_ hasta que se decida qué hacer.
3. Al decidir, se llena «Decisión final» y se cambia el estado aquí y en el archivo. Si la decisión cambia algo, se refleja en el README del proyecto, en el `ADR.md` o en `ia/`.

## Peso en la evaluación (PDF §11)

| Criterio | Peso | Dónde se revisa |
|---|---|---|
| Funcionalidad obligatoria (carga, CRUD, login JWT, front) | 30 % | HU-01 a HU-04 en [`requerimientos/`](../requerimientos/README.md) |
| Historial de commits y claridad de los mensajes | 15 % | ENT-02, ENT-05 |
| Uso de IA documentado en `ia/` | 15 % | ENT-03 |
| Calidad de código y arquitectura en NestJS y Next.js | 15 % | [`ADR.md`](../ADR.md); DEF-02 |
| Validaciones y manejo de errores | 10 % | [`observaciones/`](../observaciones/README.md); EXT-01 |
| README y facilidad para levantar el proyecto | 5 % | ENT-04 |
| Extras (HU-E1 a HU-E3) | 10 % | EXT-01 a EXT-03 |

Los extras «dan puntos adicionales solo si lo obligatorio está completo». La defensa técnica no tiene peso propio, pero «confirma o ajusta la calificación final».

## Resumen

| Estado | Cantidad |
|---|---|
| Cumplida | 7 |
| Parcial | 1 |
| Pendiente de revisión | 3 |
| **Total** | **11** |

**Para revisar primero, antes de la hora límite:** ENT-05 (subir los documentos sin commitear). Después de la entrega: DEF-01 a DEF-03, para preparar la defensa.

## Índice

### [01 · Historias extra](01-historias-extra.md)

| ID | Actividad | Prioridad | Estado |
|---|---|---|---|
| EXT-01 | HU-E1 Pruebas automatizadas | Media | Cumplida |
| EXT-02 | HU-E2 `/health` y healthcheck en el compose | Baja | Cumplida |
| EXT-03 | HU-E3 Selección dependiente Categoría → SubCategoría | Baja | Cumplida |

### [02 · Entregables](02-entregables.md)

| ID | Actividad | Prioridad | Estado |
|---|---|---|---|
| ENT-01 | Repositorio público | Alta | Cumplida |
| ENT-02 | Historial de commits incremental | Media | Cumplida |
| ENT-03 | Carpeta `ia/` | Alta | Cumplida |
| ENT-04 | README del proyecto | Media | Cumplida |
| ENT-05 | Hora límite y documentos sin commitear | Alta | Pendiente de revisión |

### [03 · Sesión de defensa técnica](03-defensa-tecnica.md)

| ID | Actividad | Prioridad | Estado |
|---|---|---|---|
| DEF-01 | Explicar la solución y las desviaciones del PDF | Alta | Pendiente de revisión |
| DEF-02 | Cambio en vivo sobre el código | Alta | Pendiente de revisión |
| DEF-03 | Entorno listo para la sesión | Media | Parcial |
