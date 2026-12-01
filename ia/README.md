# Uso de IA en la prueba

## Herramientas

| Herramienta | Uso |
|---|---|
| Claude Code (app de escritorio, modelo Claude Opus 5.5) | Análisis del alcance, revisión del ADR, scaffolding del monorepo, implementación asistida |

## Cómo se usó

1. **Análisis antes de programar.** Revisión del PDF, el CSV, el `docker-compose.yml` y el `.env.example` para detectar contradicciones, riesgos y problemas de datos. El resultado está en [`docs/observaciones/`](../docs/observaciones/README.md).
2. **Decisiones de arquitectura.** La IA propone opciones con una recomendación; la decisión final la tomo yo y queda registrada en [`docs/ADR.md`](../docs/ADR.md) y en el README del proyecto.
3. **Implementación.** Scaffolding y código generados con la IA, revisados antes de cada commit.

Los prompts están en [`prompts/`](prompts/) y los planes generados en [`planes/`](planes/).

## Qué acepté, modifiqué y descarté

| # | Propuesta | Resultado | Por qué |
|---|---|---|---|
| 1 | Monorepo con pnpm workspaces, sin Turborepo/Nx ni paquete compartido | Aceptada | Una sola entrega, un solo evaluador; la configuración extra no aporta a este tamaño |
| 2 | Fijar Node 22 (propuesta previa) frente a Node 24/26 (mi ADR) | Modificada | `.nvmrc` = 22 y `engines: >=22` para el evaluador; desarrollo en Node 26. La 22 aún tiene soporte hasta abril de 2027, así que el ADR se corrige |
| 3 | ORM: TypeORM | Aceptada | Integración oficial con Nest y migraciones con SQL explícito (`CHECK`, llaves foráneas, `timestamptz`) |
| 4 | Usar Nest 11 + Jest para cumplir HU-E1 al pie de la letra | **Descartada** | Elegí Nest 12 (última versión, ESM) con Vitest, que es el runner que trae por defecto. La API de tests es la misma de Jest (`describe`/`it`/`expect`); la desviación se justifica en el README |
| 5 | Dependencias que agrega Nest CLI 12 (`@nestjs/observe`, `@nestjs/mau`) | Descartadas | Envían telemetría o despliegan en servicios externos; no son parte de la prueba |
| 6 | `.gitattributes` con `eol=lf` | Aceptada | El git local tiene `autocrlf`, que convertía el CSV a CRLF en Windows |
| 7 | Correcciones al ADR | Modificada | La reescritura del ADR la hice yo; la IA solo lo alineó con TypeORM, Vitest y Nest 12 ESM ([prompt 02](prompts/02-correccion-adr.md)) |
| 8 | Versionar el `.env` con valores de prueba, como pide el PDF §10 (la IA lo había propuesto y aplicado) | **Descartada** | Decidí no publicar nunca un `.env`, aunque sea de prueba: solo `.env.example` con valores dummy y `pnpm env:init`. Se reescribió el historial y se recreó el repositorio ([prompt 03](prompts/03-secretos-e-historial.md)) |
| 9 | Mantener `@nestjs/jwt` y guards propios, y documentar `@nestjs/authentication` y `@nestjs/authorization` como evolución (recomendación de la IA por el plazo) | **Descartada** | Decidí adoptar los paquetes oficiales de NestJS 12. La IA resolvió los choques con el PDF: token en el body, bcrypt, secreto de 32 bytes y mensajes en español ([prompt 05](prompts/05-autenticacion-nest-12.md)) |
| 10 | Mensaje genérico en el login (SEC-10) | **Descartada** | Elegí mensajes distintos, como pide el PDF, con límite de intentos ([prompt 04](prompts/04-implementacion-hu.md)) |
| 11 | `/load` sin `X-Jwt-Secret` (implementación inicial de la IA) | **Modificada** | Se adoptó API-09 opción B del agente de diseño, que coincide con mi ADR-11: solo `/health` queda sin el header ([prompt 06](prompts/06-merge-salud-y-readme.md)) |
| 12 | Cumplir las trampas del PDF "mitigadas" (login por GET con no-store, X-Jwt-Secret comparado, token en el body, localStorage, mensajes de login distintos) | **Descartada** | Una trampa mitigada sigue siendo una trampa. Se eliminaron todas: sesión en cookie httpOnly, sin secreto en el cliente y mensaje genérico ([prompt 07](prompts/07-eliminar-trampas-del-pdf.md)) |
