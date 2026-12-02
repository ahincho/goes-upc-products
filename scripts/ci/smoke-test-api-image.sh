#!/usr/bin/env bash
# Prueba de humo de la imagen de la API: arranca el contenedor contra la base del job (el CMD aplica
# las migraciones) y espera a que /health responda 200, lo que confirma que la API llega a la base.
# Uso: smoke-test-api-image.sh <imagen>. Lee la configuración de la API del entorno del job.
set -euo pipefail

image="$1"
container="catalogo-upc-api-smoke"
url="http://localhost:${API_PORT}/health"

cleanup() {
  docker rm -f "$container" >/dev/null 2>&1 || true
}
trap cleanup EXIT

fail() {
  echo "::error::$1"
  echo "--- logs del contenedor ---"
  docker logs "$container" 2>&1 || true
  exit 1
}

# --network host: el contenedor llega a la base del job por localhost, igual que las pruebas.
docker run -d --name "$container" --network host \
  -e DATABASE_URL -e API_PORT -e JWT_SECRET -e JWT_EXPIRES_IN -e JWT_ISSUER -e JWT_AUDIENCE \
  -e CORS_ORIGIN -e NODE_ENV -e OTEL_SDK_DISABLED \
  "$image" >/dev/null

for _ in $(seq 1 30); do
  if curl -fsS -o /dev/null "$url"; then break; fi
  if [ "$(docker inspect -f '{{.State.Running}}' "$container")" != "true" ]; then
    fail "El contenedor de la API terminó antes de responder /health"
  fi
  sleep 2
done
curl -fsS -o /dev/null "$url" || fail "La API no respondió 200 en /health después de 60 segundos"

echo "Imagen de la API verificada: aplica las migraciones, arranca y responde 200 en /health."
