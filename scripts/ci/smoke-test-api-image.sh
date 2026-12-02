#!/usr/bin/env bash
# Prueba de humo de la imagen de la API: arranca el contenedor contra la base del job (el CMD aplica
# las migraciones), espera a que /health responda 200 y comprueba que corre sin root y envía las
# cabeceras de seguridad.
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
  -e CORS_ORIGIN -e TRUST_PROXY -e NODE_ENV -e OTEL_SDK_DISABLED -e SEED_ADMIN_PASSWORD -e SEED_MANAGER_PASSWORD \
  "$image" >/dev/null

for _ in $(seq 1 30); do
  if curl -fsS -o /dev/null "$url"; then break; fi
  if [ "$(docker inspect -f '{{.State.Running}}' "$container")" != "true" ]; then
    fail "El contenedor de la API terminó antes de responder /health"
  fi
  sleep 2
done
curl -fsS -o /dev/null "$url" || fail "La API no respondió 200 en /health después de 60 segundos"

# Sin root: si alguien llega a ejecutar algo en el contenedor, no tiene privilegios (OWASP A02).
user="$(docker exec "$container" id -un)"
[ "$user" != "root" ] || fail "La imagen de la API corre como root"
docker exec "$container" sh -c 'test ! -w dist/main.js' || fail "El proceso de la API puede modificar su propio código"

# Las cabeceras de seguridad tal como las envía la imagen, con el NODE_ENV del job.
headers="$(curl -fsS -D - -o /dev/null "$url" | tr -d '\r')"
require_header() {
  grep -qi "^$1" <<<"$headers" || fail "La API no envía la cabecera $1"
}
if grep -qi '^x-powered-by:' <<<"$headers"; then
  fail "La API anuncia X-Powered-By"
fi
require_header "x-content-type-options: nosniff"
require_header "x-frame-options: DENY"
require_header "content-security-policy: default-src 'none'; frame-ancestors 'none'"
if [ "$NODE_ENV" = "production" ]; then
  require_header "strict-transport-security: max-age="

  # En producción, la imagen se niega a arrancar con la contraseña pública del enunciado (SEG-09).
  set +e
  refused="$(docker run --rm --network host \
    -e DATABASE_URL -e API_PORT -e JWT_SECRET -e JWT_EXPIRES_IN -e JWT_ISSUER -e JWT_AUDIENCE \
    -e CORS_ORIGIN -e TRUST_PROXY -e NODE_ENV -e OTEL_SDK_DISABLED -e SEED_MANAGER_PASSWORD \
    -e SEED_ADMIN_PASSWORD='Admin123!' "$image" 2>&1)"
  refused_exit=$?
  set -e
  [ "$refused_exit" -ne 0 ] || fail "La imagen arrancó en producción con la contraseña pública del administrador"
  grep -q "SEED_ADMIN_PASSWORD no puede ser una contraseña pública del enunciado" <<<"$refused" \
    || fail "La imagen no explicó por qué rechazó la contraseña pública: $refused"
fi

echo "Imagen de la API verificada: migra, arranca como $user sin poder escribir su código, responde /health con las cabeceras de seguridad y, en producción, rechaza las contraseñas públicas."
