# Plantilla de actividad extra

Copia este bloque al final del archivo de la categoría que corresponda y asígnale el siguiente ID libre.

```markdown
### <PREFIJO>-<NN> · <Título corto y descriptivo>

| Campo | Valor |
|---|---|
| Tipo | Historia extra · Entregable · Defensa |
| Prioridad | Alta · Media · Baja |
| Peso en la evaluación | <criterio del PDF §11 y su porcentaje> |
| Fuente | PDF §<n> / HU-E<n> |
| Estado | Pendiente de revisión · Cumplida · Parcial · No iniciada · Descartada |
| Relacionada con | <IDs de observaciones, HU, CU o decisiones del ADR> |

**Qué pide el PDF**
Resumen breve del requisito, con sus criterios de aceptación.

**Estado actual**
Lo que ya hay en el repositorio, verificado con una lectura o una ejecución (con la fecha). Rutas a los archivos.

**Qué falta o conviene revisar**
Brechas concretas frente al PDF y riesgos para la evaluación o la defensa.

**Opciones**
- **A.** …
- **B.** …

**Propuesta**
La opción recomendada y por qué, con el costo estimado frente al tiempo que queda.

**Cómo se verifica**
Comandos o pasos que demuestran que está cumplida.

**Decisión final**
_Pendiente._ (Al decidir: opción elegida, fecha y dónde queda reflejada: código, README, ADR o `ia/`).
```

## Prefijos

| Prefijo | Archivo | Alcance |
|---|---|---|
| `EXT` | [01-historias-extra.md](01-historias-extra.md) | Historias HU-E1 a HU-E3 (puntos adicionales) |
| `ENT` | [02-entregables.md](02-entregables.md) | Repositorio, historial de commits, carpeta `ia/`, README y hora límite (PDF §10) |
| `DEF` | [03-defensa-tecnica.md](03-defensa-tecnica.md) | Sesión de defensa técnica y cambio en vivo (PDF §11) |

## Criterios de prioridad

| Prioridad | Significado |
|---|---|
| Alta | Si no se atiende antes de la hora límite, se pierden puntos o la entrega queda incompleta |
| Media | Suma puntos o evita una pregunta difícil en la defensa; conviene hacerla si hay tiempo |
| Baja | Pulido; no cambia la evaluación de forma visible |
