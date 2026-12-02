# 14 · Harness y flujo del asistente

> Registrado el 2026-12-02, después de la hora límite de la entrega; describe trabajo que ya estaba en main.

**Herramienta:** Claude Code (app de escritorio, Claude Opus 5.5) con el MCP de Excalidraw, `actionlint`, `shellcheck` y Docker · **Fecha:** 2026-12-01 y 2026-12-02 (UTC)

## Prompt

Un hilo aparte del de desarrollo, dedicado a la configuración del asistente. Los pedidos principales:

> Este Harness debería estar en el .gitignore o sácalo en otro lado vale? Porque realmente quiero publicarlo en mi cuenta personal de GitHub, así como está, claude-harness vale?

> Algo más sencillo, sin GH porque eso de ahí pues es instalarte primero GH CLI verdad? Revisa cómo lo hacen otros repositorios similares como dotfiles o de skills para poder tenerlo listo vale?

> Agrega en el harness que para modificar variables sensibles como las de archivos .env debería negarse además que debería haber un apartado donde se pueda especificar cómo es el flujo de devsecops de la organización que use mi harness así el agente puede trabajar en automático y revisar vale? Apóyame con ese cambio

> Quiero que usando Excalidraw MCP crees el flujo devsecops que se tiene en el repositorio vale? Para poder integrar cambios y también el agente cómo se está manejando el tema del Harness, apóyame con eso y me muestras el PNG antes de seguir

> Además, revisa los workflows, hay rutas que no deberían tener scan como el tema de markdowns y documentación creo, porque no es código o no afecta directamente al código

> Agrega un install.sh para macOS y Linux

## Qué respondió la IA

- **Harness.** Empaquetó las reglas de trabajo, los permisos, los hooks y las skills en un repositorio propio, `ahincho/claude-harness`, que se instala en la raíz de cualquier proyecto con una línea: `irm .../bootstrap/get.ps1 | iex` en Windows y `curl -fsSL .../bootstrap/get.sh | bash` en macOS y Linux. No hace falta `gh` ni clonar: el script baja el zip o el tarball público a una carpeta temporal, instala y la borra. Volver a correrlo actualiza el harness.
- **Secretos.** Reglas `deny` en `settings.json` y un hook, `protect-secrets.sh`, que bloquean leer o modificar `.env` reales, llaves y credenciales, también desde la terminal. Las plantillas (`.env.example`) pasan.
- **Flujo DevSecOps.** Una plantilla, `.claude/devsecops.md`, donde cada organización describe sus controles, umbrales, excepciones y qué hace el asistente solo y qué pregunta. La skill `devsecops` la sigue antes de cada push o PR. Para GOES se completó con su flujo real: los 6 checks obligatorios del ruleset y su comando local.
- **Diagrama.** Lo armó con el MCP de Excalidraw en dos zonas: la integración en GitHub (ramas, PR, checks, ruleset) y el asistente en la sesión (reglas, hooks, skills, permisos). Mostró el PNG antes de abrir el PR.
- **Workflows.** Propuso saltar los controles de código cuando un PR solo cambia `docs/`, `ia/` o `.md`, con un job `detect-changes`, en lugar de filtrar el trigger.

## Qué se descartó o modificó

- **El plugin de Claude Code.** La primera versión fue un plugin. La persona pidió algo más ligero, instalable por proyecto con un comando, y el plugin se reemplazó por el harness.
- **Instalar con `gh`.** Exigía instalar y autenticar GitHub CLI primero. La persona eligió «Público + irm (Recomendado)»: el repositorio del harness pasó a público y la instalación usa solo PowerShell o curl.
- **Publicar el harness con su historial original.** Los primeros commits incluían datos de este proyecto. La persona respondió «Commits atómicos vale? Además es un estándar mío»: se rehízo como un historial limpio, sin nombres de proyectos ni datos internos.
- **`paths-ignore` en el trigger de los workflows.** Descartado por la IA: un workflow que no arranca deja los checks obligatorios en espera y bloquea el merge. Se usó `detect-changes`, y los jobs saltados cuentan como aprobados.
- **El primer PNG del diagrama.** Los rótulos de algunas flechas se encimaban y las etiquetas tomaban el color del borde. Se corrigió antes de publicarlo.

## Qué quedó

- En `main`:
  - PR #31: `docs/diagramas/flujo-devsecops-y-agente.png` y `.excalidraw` (el `.excalidraw` es el fuente), y la sección «Flujo DevSecOps» de `docs/SEGURIDAD.md`.
  - PR #34: el diagrama actualizado con SEG-19 resuelto.
  - PR #37: `scripts/ci/detect-code-changes.sh` y el job `detect-changes` en `catalogo-upc-ci.yml` y `catalogo-upc-codeql.yml`.
  - PR #39 y #41: la excepción de los PR solo de documentación, en `docs/SEGURIDAD.md` y en el diagrama.
- Fuera del repositorio, a propósito: `CLAUDE.md` y `.claude/` (incluido `.claude/devsecops.md`) están en `.git/info/exclude`, y el clon del harness en `/claude-harness` está en el `.gitignore`. Son configuración local del asistente, no del producto. El harness es público en `ahincho/claude-harness`.

## Verificación

- PR #39, que solo cambia documentación: los 4 jobs de código saltados, CodeQL en 5 s y `gh pr checks --required` con código de salida 0. `actionlint` limpio en los dos workflows.
- Hook `protect-secrets.sh`: 42 casos, entre lecturas bloqueadas y comandos que solo mencionan `.env` y pasan.
- Instalación en Windows con `irm | iex`, sin `gh` y con la política de ejecución en `Restricted`. `install.sh` en un contenedor Alpine con las herramientas de busybox: 14 casos de hooks y la línea con curl en 6 escenarios.
- El diagrama se revisó en el PNG exportado antes de cada PR.
- Sin probar: macOS real (bash 3.2). La verificación (`check.ps1`) todavía no tiene versión para macOS y Linux.
