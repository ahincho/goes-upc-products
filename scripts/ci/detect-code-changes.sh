#!/usr/bin/env bash
# Decide si un PR toca código o solo documentación, y lo deja en GITHUB_OUTPUT como code=true|false.
# Los jobs pesados se saltan con code=false. Un job saltado por su if cuenta como aprobado en los
# checks obligatorios, así que ante cualquier duda la respuesta es code=true: correr de más es
# barato, saltarse un control por error no.
#
# Fuera de un PR (push a main, schedule, manual) siempre es code=true.
# Uso: detect-code-changes.sh. Necesita el checkout del merge del PR con fetch-depth: 2.

set -uo pipefail

out="${GITHUB_OUTPUT:-/dev/stdout}"
summary="${GITHUB_STEP_SUMMARY:-/dev/null}"

decide() {
  echo "code=$1" >> "$out"
  echo "$2"
  printf '### Detección de cambios\n\n%s\n' "$2" >> "$summary"
  exit 0
}

if [ "${GITHUB_EVENT_NAME:-}" != "pull_request" ]; then
  decide true "Evento ${GITHUB_EVENT_NAME:-desconocido}: corren todos los controles."
fi

# El checkout de un PR es el commit de merge: su primer padre es la punta de la rama base.
if ! files=$(git diff --name-only HEAD^1 HEAD); then
  echo "::warning::No se pudo calcular el diff del PR; corren todos los controles."
  decide true "No se pudo calcular el diff: corren todos los controles."
fi
[ -n "$files" ] || decide true "El diff está vacío: corren todos los controles."

# Documentación: no se compila, no se prueba y no llega a la imagen.
while IFS= read -r f; do
  case "$f" in
    docs/* | ia/* | *.md) ;;
    *) decide true "Cambia código (\`$f\`): corren todos los controles." ;;
  esac
done <<< "$files"

decide false "Solo cambia documentación (docs/, ia/ o archivos .md): los controles de código se saltan."
