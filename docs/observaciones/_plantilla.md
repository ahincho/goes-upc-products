# Plantilla de observación

Copia este bloque al final del archivo de la categoría que corresponda y asígnale el siguiente ID libre.

```markdown
### <PREFIJO>-<NN> · <Título corto y descriptivo>

| Campo | Valor |
|---|---|
| Tipo | Seguridad · Contradicción · Ambigüedad · Calidad de datos · Entorno |
| Severidad | Crítica · Alta · Media · Baja · Info |
| Fuente | PDF §<n> / HU-<nn> CA<n> / CSV línea <n> / correo / ADR.md |
| Estado | Pendiente de revisión · Decidida · Descartada |
| Relacionada con | <IDs de otras observaciones o decisiones del ADR> |

**Qué pide o contiene la fuente**
Resumen breve de lo que dice el requisito o de lo que trae el dato.

**Problema o riesgo**
Por qué es un problema: qué puede salir mal, con un ejemplo concreto.

**Opciones**
- **A.** …
- **B.** …

**Propuesta**
La opción recomendada y por qué.

**Impacto en la evaluación**
Qué podría probar el evaluador y cómo queda cubierto (contrato, endpoints, pantallas).

**Decisión final**
_Pendiente._ (Al decidir: opción elegida, fecha y dónde queda reflejada: código, README "Supuestos y decisiones", ADR).
```

## Prefijos

| Prefijo | Archivo | Alcance |
|---|---|---|
| `SEC` | [01-seguridad.md](01-seguridad.md) | Autenticación, autorización, secretos, exposición de información |
| `API` | [02-contrato-api.md](02-contrato-api.md) | Endpoints, formatos, validaciones y reglas de negocio de la API |
| `CSV` | [03-datos-csv.md](03-datos-csv.md) | Calidad del archivo `data/productos.csv` y reglas de la carga inicial |
| `DB` | [04-modelo-datos.md](04-modelo-datos.md) | Diseño físico en PostgreSQL |
| `ENV` | [05-entorno-y-entrega.md](05-entorno-y-entrega.md) | Versiones, infraestructura, plazos y entregables |

## Criterios de severidad

| Severidad | Significado |
|---|---|
| Crítica | Compromete la seguridad o la integridad de todo el sistema si se implementa tal cual |
| Alta | Produce datos incorrectos, pérdida de información o una vulnerabilidad explotable |
| Media | Comportamiento incorrecto o frágil en casos concretos; requiere una decisión explícita |
| Baja | Mejora de calidad o convención; no bloquea |
| Info | Contexto útil para decidir o para la defensa técnica |
