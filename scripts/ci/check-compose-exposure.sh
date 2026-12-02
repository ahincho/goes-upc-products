#!/usr/bin/env bash
# Revisa que el docker-compose no exponga nada a la red (SEG-02 y SEG-13 de docs/SEGURIDAD.md):
# todo puerto publicado va en 127.0.0.1, y Grafana no da acceso anónimo con rol Admin.
# Lee el compose ya resuelto, con todos los perfiles activos.
# Uso: check-compose-exposure.sh [archivo-compose]
set -euo pipefail

compose_file="${1:-docker-compose.yml}"
config="$(docker compose -f "$compose_file" --profile '*' config --format json)"
failed=0

# Un puerto sin host_ip, o con 0.0.0.0, queda abierto a toda la red.
exposed="$(jq -r '
  .services | to_entries[] | .key as $service | (.value.ports // [])[] |
  select((.host_ip // "") != "127.0.0.1") |
  "\($service): \(.host_ip // "todas las interfaces"):\(.published) -> \(.target)"
' <<<"$config")"
if [[ -n "$exposed" ]]; then
  while IFS= read -r line; do
    echo "::error::Puerto publicado fuera de 127.0.0.1: $line"
  done <<<"$exposed"
  failed=1
fi

# grafana/otel-lgtm activa el acceso anónimo con rol Admin salvo que se diga otra cosa.
grafana="$(jq -r '
  .services | to_entries[] | select((.value.image // "") | test("grafana")) |
  "\(.key) \(.value.environment.GF_AUTH_ANONYMOUS_ENABLED // "true") \(.value.environment.GF_AUTH_ANONYMOUS_ORG_ROLE // "Admin")"
' <<<"$config")"
while read -r service anonymous role; do
  [[ -z "$service" ]] && continue
  if [[ "$anonymous" != "false" && "$role" == "Admin" ]]; then
    echo "::error::$service permite el acceso anónimo con rol Admin: poner GF_AUTH_ANONYMOUS_ORG_ROLE=Viewer o GF_AUTH_ANONYMOUS_ENABLED=false"
    failed=1
  fi
done <<<"$grafana"

if [[ "$failed" -ne 0 ]]; then
  exit 1
fi
echo "El compose solo publica en 127.0.0.1 y Grafana no da acceso anónimo de administrador."
