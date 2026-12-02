#!/bin/sh
# Arranque de grafana/otel-lgtm en el compose (ADR-08): valida la configuración obligatoria y
# después cede el control al script de la imagen. Se valida aquí y no con ${VAR:?} en el compose
# porque eso rompería cualquier comando del compose, también el que levanta solo la base.
#
# SMTP_USER y SMTP_PASSWORD pueden quedar vacíos: Mailpit, el servidor de correo local, no pide
# autenticación. Un servidor SMTP real sí las necesita.

missing=""
[ -n "$GF_SECURITY_ADMIN_PASSWORD" ] || missing="$missing GRAFANA_ADMIN_PASSWORD"
[ -n "$ALERT_EMAIL_TO" ] || missing="$missing ALERT_EMAIL_TO"
[ -n "$GF_SMTP_HOST" ] || missing="$missing SMTP_HOST"
[ -n "$GF_SMTP_FROM_ADDRESS" ] || missing="$missing SMTP_FROM"

if [ -n "$missing" ]; then
  echo "Faltan variables en el .env:$missing. pnpm env:init las crea desde .env.example; si ya tenías un .env, cópialas de ahí." >&2
  exit 1
fi

exec /otel-lgtm/run-all.sh
